// Arranque, vista previa, línea de tiempo y atajos.
import { ink, initTheme, themeDialog } from './theme.js';
import * as Mo from './model.js';
import { $, h, icon, toast, dialog, closeDlg, store } from './util.js';
import { render, plan, boxes, FONTS } from './engine.js';
import { importFile, attach, attachVoz, analyse, player, sync, liveSource, PPS, audible } from './media.js';
import * as Pa from './panels.js';
import { claude } from './speech.js';
import { demo } from './demo.js';
import * as Pr from './projects.js';
import { isBackup } from './backup.js';
import { voiceJob, hdDialog, hdBack, autoLight, setEnhanceActions } from './enhance.js';
import { setRecipes, loadRecipes } from './recetas.js';
import { setLonger } from './alargar.js';
import { setOut, exportDialog } from './salida.js';
import { setGroup, dup, copy, paste } from './grupo.js';
import { setHelp, helpDialog, helpIcon, welcome } from './guia.js';
import { setFondo } from './fondo.js';
import { setClips } from './clips.js';
import { setChurch, loadMarca, auto, reratio } from './iglesia.js';
import { newLay, panes, cropAt, setCrop } from './layout.js';
import { cropDialog, setCropActions, subject, framed } from './crop.js';
const { S, M, commit, clip, end, total, fmt, RATIOS } = Mo;
const view = $('view'), vx = view.getContext('2d', { alpha: false }), sc = $('scroll'), lanes = $('lanes');
let zoom = 60, snap = true, dirty = true, tlDirty = true, tab = 'medios', left = 64, drag = null;
const draw = () => { dirty = true; }, timeline = () => { tlDirty = true; };

// ---- Acciones ----
const A = {
  models: ['base'], ai: null, draw, timeline,
  refresh: () => ui(),
  seek(t) { player.seek(Math.max(0, Math.min(t, total()))); draw(); },
  play() { player.play(total()).then(ui); }, pause() { if (S.playing) { player.pause(); ui(); } },
  tab(t) { tab = document.body.dataset.tab = t; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); Pa.panel(t === 'clip' ? 'medios' : t); },
  trackName: t => ({ cap: 'Subtítulos', text: 'Texto', video: 'Video', audio: 'Audio' })[t.kind] + ' ' + (S.P.tracks.filter(k => k.kind === t.kind).reverse().indexOf(t) + 1),
  addMedia(m, at, track) {
    const main = Mo.mainTrack(), type = m.kind, c = Mo.makeClip(type, { media: m.id, dur: m.dur || 4 });
    if (at == null) at = type === 'audio' ? S.t : Mo.onTrack(main.id).reduce((a, k) => Math.max(a, end(k)), 0);
    if (type !== 'audio' && !track) track = main.id;
    Mo.place(c, track, at); S.P.clips.push(c); S.sel = c.id; S.cut = null; commit(); return c;
  },
  addText(preset) { const c = Mo.makeClip('text', { preset }); Mo.place(c, null, S.t); S.P.clips.push(c); S.sel = c.id; commit(); A.seek(c.start + .5); if (innerWidth <= 1080) A.tab('clip'); setTimeout(() => $('ttl')?.select()); },
  target() { const c = clip(S.cut) || (Mo.selClip() && 'trans' in Mo.selClip() ? Mo.selClip() : null); if (c) return c; const q = S.P.clips.filter(k => 'trans' in k && Mo.prevOf(k)); return q.sort((a, b) => Math.abs(a.start - S.t) - Math.abs(b.start - S.t))[0] || null; },
  preview(c) { A.seek(Math.max(0, c.start - 1)); A.play(); const stop = c.start + 1; const f = () => { if (!S.playing) return; if (player.now() > stop) return A.pause(); requestAnimationFrame(f); }; setTimeout(f, 400); },
  detach(c) { const m = Mo.mediaOf(c); if (!m?.hasAudio || c.type !== 'video' || c.silent) return toast('Selecciona un video que tenga sonido'); const a = Mo.makeClip('audio', { media: c.media, in: c.in, dur: c.dur, speed: c.speed, vol: c.vol, voz: c.voz, fadeIn: c.fadeIn, fadeOut: c.fadeOut }); c.silent = true; Mo.place(a, null, c.start); S.P.clips.push(a); S.sel = a.id; commit(); toast('Audio separado. Arrástralo para moverlo respecto al video.', 4500); },
  async save(blob, ext, name = S.P.name) {
    if (window.claude && ext === 'srt') ext = 'srt.txt';     // claude.ai no deja guardar .srt
    const f = (name || 'video').replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.' + ext;
    if (window.claude) { const d = await claude('downloads'); if (!d) return toast('Esta vista no permite guardar archivos. Abre la página en claude.ai desde un navegador.', 6000); try { await d.save({ filename: f, data: blob }); toast('Archivo guardado'); } catch (e) { if (e.code !== 'declined') toast('No se pudo guardar: ' + e.message, 6000); } }
    else { const a = h('a', { href: URL.createObjectURL(blob), download: f }); a.click(); }
  },
  pip(c) { c.trans = null; Mo.place(c, Mo.addTrack('video'), Math.min(S.t, Math.max(0, total() - .1))); Object.assign(c, { fit: 'contain', scale: .45, x: .22, y: -.26, rad: .15 }); tidy(); commit(); toast('Ahora va encima. Muévelo en la vista previa.'); },
  speed(c, e0) { const nx = Mo.onTrack(c.track).find(k => k !== c && k.start >= e0 - .05), d = nx ? end(c) - nx.start : 0; if (d > .001) for (const k of S.P.clips) if (k !== c && k.start >= e0 - .05 && (c.track === Mo.mainTrack().id || k.track === c.track)) k.start += d; commit(); },
  blank() { dialog(h('h2', {}, '¿Vaciar el proyecto?'), h('p', {}, 'Se quitan los clips y archivos de este proyecto. Tus archivos originales no se tocan.'), h('div', { className: 'row' }, h('button', { onclick: closeDlg }, 'Cancelar'), h('button', { className: 'go', onclick: () => { closeDlg(); fresh('Mi video'); } }, 'Vaciar'))); },
  del: r => del(r),
  fit() { const T = Math.max(4, total()); zoom = Math.max(.5, Math.min(400, (sc.clientWidth - left - 40) / T)); $('zoom').value = Math.log2(zoom); sc.scrollLeft = 0; timeline(); },
};
A.crop = c => cropDialog(c?.id ? c : undefined);
setOut(A, Pa.voiceReady); setGroup(A); setRecipes(A); setLonger(A); setHelp(A); setFondo(draw, t => toast(t, 7000)); setClips(A, () => { if (tab === 'magia') Pa.panel('magia'); }); setChurch(A, () => { if (tab === 'iglesia') Pa.panel('iglesia'); }); Pa.setActions(A); setCropActions(A); Pr.setProjectActions(A); setEnhanceActions(A); Object.assign(A, { voiceReady: Pa.voiceReady, voiceOpts: Pa.voiceOpts, cutFillers: Pa.cutFillers, tidy, voiceJob, hdDialog, hdBack, autoLight });
// Cambia el proyecto abierto. Lo que estuviera a medias en el anterior se detiene.
function swap(P, id, files) {
  if (sv) Pr.save().catch(() => {});                      // el último cambio del anterior, aunque llegue justo ahora
  Pa.leave(); player.pause(); player.clear(); for (const r of M.values()) URL.revokeObjectURL(r.url); M.clear();
  S.pid = id; S.P = P; S.sel = S.cut = null; S.many = []; S.t = 0; for (const [m, [f, v]] of files || []) { attach(m, f); if (v) attachVoz(m.id, v).then(draw).catch(console.warn); }
  Mo.resetHistory(); clearTimeout(sv); sv = null; size(); A.fit();
  for (const m of P.media) analyse(m, () => { timeline(); draw(); }).then(lazyPanel).catch(console.error);
}
// Añade al proyecto un archivo creado aquí (la versión HD).
A.adopt = async (f, extra) => { const m = await importFile(f); Object.assign(m, extra); S.P.media.push(m); A.keep(m.id, f, m.name); analyse(m, () => { timeline(); draw(); }).then(lazyPanel).catch(console.error); return m; };
A.keep = (key, f, name) => store.set('files', key, f).catch(e => { full ||= e?.name === 'QuotaExceededError'; saved(false); toast(full ? `No queda espacio para guardar «${name}». Exporta antes de cerrar.` : 'Aquí no se puede guardar. Exporta antes de cerrar.', 9000); });
function fresh(name) { const P = Mo.newProject(); P.name = name; swap(P, Pr.newId()); }
Object.assign(A, {
  projects: Pr.projectsDialog,
  async flush() { if (!sv) return; clearTimeout(sv); sv = null; await Pr.save(); },
  async open(id) { await A.flush().catch(() => {}); const r = await Pr.load(id); if (!r) throw Error('Ese proyecto ya no está.'); swap(r.P, id, r.files); store.set('kv', 'cur', id).catch(() => {}); saved(true); toast(r.lost ? `Faltan ${r.lost} archivos de este proyecto. Vuelve a añadirlos.` : `«${r.P.name}» abierto`, r.lost ? 7000 : 2500); },
  async create() { await A.flush().catch(() => {}); fresh(await Pr.freshName()); await Pr.save(); saved(true); A.tab('medios'); toast('Proyecto nuevo. Añade tus videos.'); },
  async rename(id, name) { if (id === S.pid) { S.P.name = name; commit(); return A.flush(); } const P = JSON.parse(await store.get('kv', 'p:' + id)); P.name = name; await store.set('kv', 'p:' + id, JSON.stringify(P)); await store.set('kv', 'm:' + id, { ...await store.get('kv', 'm:' + id), name }); },
  // Antes de borrar el que está abierto se cierra, para que no se vuelva a guardar.
  async leaving(id) { if (id !== S.pid || S.P.demo) return; await A.flush().catch(() => {}); fresh('Mi video'); },
  async after() { const l = await Pr.list(); if (l.length) await A.open(l[0].id); else await A.create(); },
});
async function addFiles(files, at) {
  files = [...files]; const bk = files.filter(isBackup); files = files.filter(f => !isBackup(f)); for (const f of bk) await Pr.restore(f); if (!files.length) return;
  if (S.P.demo) fresh(await Pr.freshName()); const born = !S.P.media.length;
  navigator.storage?.persist?.().catch(() => {});       // pide que el navegador no lo borre por su cuenta
  const pid = S.pid; let first = true;
  for (const f of files) {
    toast(`Abriendo ${f.name}…`, 20000);
    try {
      const m = await importFile(f); if (pid !== S.pid) { URL.revokeObjectURL(M.get(m.id)?.url); M.delete(m.id); return; } S.P.media.push(m);
      if (S.P.media.length === 1 && m.kind !== 'audio') { const r = m.w / m.h; S.P.ratio = r > 1.2 ? '16:9' : r > .9 ? '1:1' : r > .77 ? '4:5' : r > .65 ? '3:4' : '9:16'; size(); }
      A.addMedia(m, first ? at : undefined); first = false; toast(`${m.name} añadido`);
      store.set('files', m.id, f).catch(e => { full ||= e?.name === 'QuotaExceededError'; saved(false); if (full) toast(`No queda espacio para guardar «${m.name}». Borra algún proyecto o exporta antes de cerrar.`, 9000); });
      analyse(m, () => { timeline(); draw(); if (tab === 'medios' && M.get(m.id).prog !== 0) lazyPanel(); }).then(() => { lazyPanel(); }).catch(console.error);
    } catch (e) { console.error(e); toast(e.message, 6000); }
  }
  A.fit(); if (born && S.P.clips.length) auto().catch(console.warn);
}
let lp; const lazyPanel = () => { clearTimeout(lp); lp = setTimeout(() => { if (tab === 'medios' || tab === 'clip') Pa.panel('medios'); }, 200); };

function split() {
  const t = S.t, g = Mo.sels().filter(k => t > k.start && t < end(k)), hit = g.length ? g : S.P.clips.filter(k => (k.type === 'video' || k.type === 'image' || k.type === 'audio') && t > k.start && t < end(k));
  let n = 0; for (const k of hit) { const r = Mo.splitClip(k, t); if (r) { n++; if (S.many.includes(k.id)) S.many.push(r.id); else if (k.id === S.sel) S.sel = r.id; } }
  if (n) commit(); else toast('Pon el cursor sobre un clip para dividirlo');
}
function del(ripple) {
  if (Pa.dropWords(ripple)) return;
  if (S.cut) { const c = clip(S.cut); if (c) c.trans = null; S.cut = null; return commit(); }
  const g = Mo.sels(); if (!g.length) return toast('Selecciona un clip');
  S.P.clips = S.P.clips.filter(k => !g.includes(k)); S.sel = null; S.many = [];
  if (ripple) {
    // Los tramos se juntan y se quitan del último al primero, para que los anteriores no se muevan.
    const l = []; for (const c of g.filter(c => !c.marca).sort((a, b) => a.start - b.start)) { const q = l.at(-1); if (q && c.start <= q[1] + .02) q[1] = Math.max(q[1], end(c)); else l.push([c.start, end(c)]); }
    let t = S.t; for (const [a, b] of l.reverse()) { Mo.cutRange(a, b); if (t > a) t = Math.max(a, t - (b - a)); } if (l.length) A.seek(t);
  }
  commit();
}
function trimTo(side) {
  const l = Mo.sels().filter(c => S.t > c.start + .04 && S.t < end(c) - .04); if (!l.length) return toast('Selecciona un clip y pon el cursor encima');
  for (const c of l) trim(c, side, S.t); commit();
}
function trim(c, side, t) {
  const m = c.media && Mo.mediaOf(c), inf = !m || m.kind === 'image';
  const ne = Mo.onTrack(c.track).filter(k => k !== c), pe = Math.max(0, ...ne.filter(k => end(k) <= c.start + .02).map(end)), nx = Math.min(Infinity, ...ne.filter(k => k.start >= end(c) - .02).map(k => k.start));
  if (side === 'l') { t = Math.max(t, pe, inf ? 0 : c.start - c.in / c.speed); t = Math.min(t, end(c) - .1); const d = t - c.start; if (!inf) c.in = Math.max(0, c.in + d * c.speed); else if (c.kf) c.in += d * c.speed; if (c.words) c.words.forEach(w => { w.t -= d; }); c.start = t; c.dur -= d; }
  else { t = Math.min(t, nx, inf ? Infinity : c.start + (m.dur - c.in) / c.speed); c.dur = Math.max(.1, t - c.start); }
}

// ---- Vista previa ----
function size() {
  const [w, hh] = RATIOS[S.P.ratio], q = Math.min(1, 720 / Math.min(w, hh)); view.width = w * q; view.height = hh * q;
  const f = $('frame'), k = Math.min(f.clientWidth / w, f.clientHeight / hh); view.style.width = w * k + 'px'; view.style.height = hh * k + 'px'; $('ratio').value = S.P.ratio; draw();
}
function overlay() {
  const c = Mo.selClip(), b = c && boxes[c.id], e = $('box'); e.hidden = !b || S.playing; if (e.hidden) return;
  const W = view.clientWidth, H = view.clientHeight, X = view.offsetLeft, Y = view.offsetTop;
  Object.assign(e.style, { left: X + (b.cx - b.w / 2) * W + 'px', top: Y + (b.cy - b.h / 2) * H + 'px', width: b.w * W + 'px', height: b.h * H + 'px', transform: `rotate(${b.rot}deg)` });
}
player.onframe = draw; player.onbad = t => toast(t, 9000);
const pos = c => (c.type === 'cap' ? S.P.caps : Mo.posed(c, S.t)), into = c => (c.type === 'cap' ? S.P.caps : c.kf?.length ? Mo.keyAt(c, S.t) : c);
// Espera a que se toque un punto del video.
let picking = null; A.pick = fn => { A.pause(); picking = fn; document.body.classList.toggle('picking', !!fn); };
$('frame').onpointerdown = e => {
  const r = view.getBoundingClientRect(), W = r.width, H = r.height, corner = e.target.parentElement?.id === 'box';
  if (picking) { const f = picking; A.pick(null); return f(Math.max(0, Math.min(1, (e.clientX - r.left) / W)), Math.max(0, Math.min(1, (e.clientY - r.top) / H))); }
  let c = Mo.selClip();
  if (!corner) {
    const px = (e.clientX - r.left) / W, py = (e.clientY - r.top) / H;
    const inside = id => { const b = boxes[id]; if (!b) return false; const a = -b.rot * Math.PI / 180, dx = (px - b.cx) * W, dy = (py - b.cy) * H; return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < b.w * W / 2 + 4 && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < b.h * H / 2 + 4; };
    const hits = Object.keys(boxes).filter(inside).reverse(); c = clip(hits[0]); S.sel = c?.id || null; S.many = []; S.cut = null; ui();
  }
  if (!c) return; const o = pos(c), s = { x: o.x, y: o.y, k: c.type === 'cap' ? o.size : o.scale }, b = boxes[c.id], cx = r.left + b.cx * W, cy = r.top + b.cy * H, d0 = Math.hypot(e.clientX - cx, e.clientY - cy); let moved = false;
  // Un video que llena la pantalla se desplaza dentro de su recuadro, sin dejar bordes negros.
  let pan = null;
  if (!corner && framed(c) && !c.kf?.length && c.scale === 1 && !c.rot && !c.x && !c.y) {
    const m = Mo.mediaOf(c), lay = c.lay || newLay('fill'), P = panes(lay, W, H), px = (e.clientX - r.left) / W, py = (e.clientY - r.top) / H, i = Math.max(0, P.findIndex(([x, y, w, k]) => px >= x && px < x + w && py >= y && py < y + k)), [, , w, k] = P[i], ts = c.type === 'image' ? c.in : Mo.srcTime(c, S.t), q = cropAt(lay.crops[i], ts, m.w / m.h, w * W / (k * H));
    if (q.w < .995 || q.h < .995) pan = (dx, dy) => { c.lay = lay; const mv = (v, d, z) => (z >= 1 ? .5 : Math.max(z / 2, Math.min(1 - z / 2, v - d * z))); setCrop(lay.crops[i], ts, { x: mv(q.x, dx / w * (c.flip ? -1 : 1), q.w), y: mv(q.y, dy / k, q.h), z: q.z }); };
  }
  $('frame').setPointerCapture(e.pointerId);
  $('frame').onpointermove = m => {
    const dx = (m.clientX - e.clientX) / W, dy = (m.clientY - e.clientY) / H; if (!moved && Math.hypot(dx * W, dy * H) < 4) return; moved = true;
    if (corner) { const k = Math.max(.1, Math.min(6, s.k * Math.hypot(m.clientX - cx, m.clientY - cy) / d0)); if (c.type === 'cap') into(c).size = Math.min(3, k); else into(c).scale = k; }
    else if (pan) pan(dx, dy);
    else { const st = v => (Math.abs(v) < .015 ? 0 : v); const q = into(c); q.x = st(s.x + dx); q.y = st(s.y + dy); } draw();
  };
  $('frame').onpointerup = $('frame').onpointercancel = () => { $('frame').onpointermove = $('frame').onpointerup = $('frame').onpointercancel = null; if (moved) commit(); };
};

$('frame').ondblclick = lanes.ondblclick = () => { const c = Mo.selClip(); if (c?.type === 'cap') Pa.editCap(); else if (c?.type === 'video' || c?.type === 'image') A.crop(c); };

// ---- Línea de tiempo ----
const X = t => left + t * zoom, T = x => (x - left) / zoom;
const els = new Map();
function drawTimeline() {
  left = parseFloat(getComputedStyle(document.body).getPropertyValue('--left')) || 64;
  const w = Math.max(sc.clientWidth, X(total()) + sc.clientWidth * .5), sl = sc.scrollLeft, vw = sc.clientWidth;
  lanes.style.width = $('ruler').style.width = w + 'px';
  const sig = JSON.stringify(S.P.tracks);
  if (lanes.dataset.sig !== sig) {
    lanes.dataset.sig = sig; els.clear();
    lanes.replaceChildren(...S.P.tracks.map(t => h('div', { className: 'lane ' + t.kind, 'data-track': t.id }, h('div', { className: 'lh', title: A.trackName(t) },
      t.kind !== 'audio' ? h('button', { 'aria-pressed': !!t.hide, className: t.kind === 'video' ? 'm2' : '', title: t.hide ? 'Mostrar pista' : 'Ocultar pista', onclick: () => { t.hide = !t.hide; commit(); } }, icon(t.hide ? 'eyeoff' : t.kind === 'cap' ? 'subs' : t.kind === 'text' ? 'texto' : 'eye')) : null,
      t.kind === 'video' || t.kind === 'audio' ? h('button', { 'aria-pressed': !!t.mute, title: t.mute ? 'Activar sonido' : 'Silenciar pista', onclick: () => { t.mute = !t.mute; commit(); } }, icon(t.mute ? 'mute' : 'vol')) : null))));
  }
  const seen = new Set(), on = new Set(Mo.sels().map(c => c.id)), used = new Set(S.P.clips.map(c => c.track));
  for (const l of lanes.children) l.classList.toggle('none', (l.dataset.track !== Mo.mainTrack().id) && !used.has(l.dataset.track));
  for (const lane of lanes.children) for (const c of S.P.clips) {
    if (c.track !== lane.dataset.track) continue;
    const x0 = X(c.start), cw = Math.max(3, c.dur * zoom - 1); if (x0 + cw < sl - 200 || x0 > sl + vw + 200) continue;
    seen.add(c.id); let e = els.get(c.id);
    if (!e) { e = h('div', { 'data-id': c.id }, h('canvas'), h('span'), h('u', { 'data-s': 'l' }), h('u', { 'data-s': 'r' })); els.set(c.id, e); }
    if (e.parentElement !== lane) lane.append(e);
    e.className = 'k ' + c.type + (on.has(c.id) ? ' sel' : '') + (on.size > 1 ? ' var' : '') + (drag?.on && (drag.c === c || drag.g?.some(q => q.c === c)) ? ' move' : ''); e.style.left = x0 + 'px'; e.style.width = cw + 'px';
    const m = c.media && Mo.mediaOf(c), lab = c.type === 'cap' ? c.words.map(q => q.w).join(' ') : c.type === 'text' ? c.text : (c.speed !== 1 ? c.speed + '× ' : '') + (m?.hd ? 'Mejorado: ' : '') + (m?.name || '');
    const sp = e.children[1]; if (sp.textContent !== lab) sp.textContent = lab; sp.style.left = Math.max(8, sl + left - x0 + 8) + 'px'; sp.hidden = cw < 26;
    if (m) paint(e.firstChild, c, m, x0, cw, lane.clientHeight, sl, vw); else e.firstChild.width = 0;
  }
  for (const [id, e] of els) if (!seen.has(id)) { e.remove(); els.delete(id); }
  lanes.querySelectorAll('.cutb,.tw,.kfm').forEach(e => e.remove());
  for (const lane of lanes.children) for (const c of S.P.clips) if (c.kf && c.track === lane.dataset.track) for (const k of c.kf) { const t = c.start + (k.t - c.in) / c.speed; if (t > c.start - .01 && t < end(c) + .01) lane.append(h('button', { className: 'kfm', style: `left:${X(t)}px`, title: 'Posición guardada', onpointerdown: e => e.stopPropagation(), onclick: () => { S.sel = c.id; S.many = []; A.seek(Math.max(c.start, Math.min(end(c) - .001, t))); ui(); } })); }
  for (const lane of lanes.querySelectorAll('.lane.video')) for (const c of Mo.onTrack(lane.dataset.track)) {
    const p = Mo.prevOf(c), q = Mo.transWindow(c); if (q) lane.append(h('div', { className: 'tw', style: `left:${X(q.s)}px;width:${q.d * zoom}px` }));
    if ((p && Math.min(p.dur, c.dur) * zoom > 30) || c.trans) lane.append(h('button', { className: 'cutb' + (c.trans ? ' has' : '') + (S.cut === c.id ? ' sel' : ''), style: `left:${X(c.start) + (p ? 0 : 12)}px`, title: 'Transición en este corte', onpointerdown: e => e.stopPropagation(), onclick: () => { S.cut = c.id; S.sel = null; ui(); A.tab('trans'); } }, icon(c.trans ? 'trans' : 'plus')));
  }
  ruler(sl, vw); $('head').style.height = 26 + lanes.offsetHeight + 'px';
}
function paint(cv, c, m, x0, cw, H, sl, vw) {
  const r = M.get(m.id), a = Math.max(0, sl - x0), b = Math.min(cw, sl + vw - x0), w = Math.max(1, Math.ceil(b - a)), d = Math.min(2, devicePixelRatio || 1);
  cv.width = w * d; cv.height = H * d; cv.style.cssText = `left:${a}px;width:${w}px;height:${H}px`; if (!r) return;
  const x = cv.getContext('2d'); x.scale(d, d); const video = c.type !== 'audio', wave = c.type === 'audio' ? H : audible(c) ? 20 : 0, fh = H - (video ? wave : 0);
  if (video && r.thumbs.length) { const k = r.thumbs[0].c, tw = Math.max(20, fh * k.width / k.height); for (let i = Math.floor(a / tw); i * tw < b; i++) { const s = c.in + (i + .5) * tw / zoom * c.speed; let q = r.thumbs[0]; for (const u of r.thumbs) if (Math.abs(u.t - s) < Math.abs(q.t - s)) q = u; x.drawImage(q.c, i * tw - a, 0, tw, fh); } x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 0, w, fh); }
  if (wave && r.peaks) { if (video) { x.fillStyle = '#12494f'; x.fillRect(0, fh, w, wave); } x.fillStyle = video ? '#8fd8d6' : '#ffdf9e'; const base = video ? H : H / 2; for (let i = 0; i < w; i += 2) { const s = (c.in + (a + i) / zoom * c.speed) * PPS, e = Math.max(s + 1, s + 2 / zoom * c.speed * PPS), step = Math.max(1, (e - s) / 12 | 0); let p = 0; for (let j = s | 0; j < e; j += step) if (r.peaks[j] > p) p = r.peaks[j]; const v = Math.max(1, Math.min(1, p / 255 * c.vol) * wave * .92); x.fillRect(i, video ? base - v : base - v / 2, 1.4, v); } }
}
function ruler(sl, vw) {
  const cv = $('ruler').firstChild, d = Math.min(2, devicePixelRatio || 1); cv.width = vw * d; cv.height = 26 * d; cv.style.width = vw + 'px'; cv.style.height = '26px';
  const x = cv.getContext('2d'); x.scale(d, d); x.font = '13px "Instrument Sans",sans-serif'; const st = [.1, .2, .5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find(s => s * zoom > 62) || 1200;
  for (let t = Math.max(0, Math.floor(T(sl) / st) * st); X(t) < sl + vw; t += st) { const p = X(t) - sl; if (p < left - 2) continue; x.fillStyle = ink('dim'); x.fillText(st < 1 ? t.toFixed(1) : fmt(t), p + 4, 17); x.fillStyle = ink('tick'); x.fillRect(p, 8, 1, 18); for (let i = 1; i < 5; i++) x.fillRect(p + i * st * zoom / 5, 20, 1, 6); }
  const R = Mo.range(); if (R) { const a = X(R[0]) - sl, b = X(R[1]) - sl; x.fillStyle = ink('hot'); x.globalAlpha = .22; x.fillRect(a, 0, b - a, 26); x.globalAlpha = 1; x.fillRect(a, 0, b - a, 3); x.fillRect(a, 0, 4, 26); x.fillRect(b - 4, 0, 4, 26); }
  x.fillStyle = ink('p1'); x.fillRect(0, 0, left, 26);
}
function snapT(t, skip) { if (!snap) return t; let b = 8 / zoom, o = t; for (const q of [0, S.t, ...S.P.clips.filter(c => c !== skip && !skip?.includes?.(c)).flatMap(c => [c.start, end(c)])]) if (Math.abs(q - t) < b) { b = Math.abs(q - t); o = q; } line(o !== t ? o : null); return o; }
function line(t) { let e = sc.querySelector('.snap'); if (t == null) return e?.remove(); if (!e) sc.append(e = h('div', { className: 'snap' })); e.style.left = X(t) + 'px'; e.style.height = 26 + lanes.offsetHeight + 'px'; }
const tx = e => T(e.clientX - sc.getBoundingClientRect().left + sc.scrollLeft);
function scrub(e, el) { A.pause(); const go = m => A.seek(tx(m)); go(e); el.setPointerCapture(e.pointerId); el.onpointermove = go; el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; }; }
// Marca dónde empieza (0) o termina (1) el tramo para exportar.
function mark(i, t = S.t) { const r = Mo.range() || [0, total()]; r[i] = Math.max(0, Math.min(total(), t)); if (r[1] - r[0] < .2) { if (i) r[0] = 0; else r[1] = total(); } S.P.range = r[1] - r[0] > .1 ? r : null; }
const edge = e => { const r = Mo.range(); if (!r) return -1; const x = X(tx(e)), d = r.map(t => Math.abs(X(t) - x)), i = d[0] < d[1] ? 0 : 1; return d[i] < 7 ? i : -1; };
$('ruler').onpointerdown = e => {
  const i = edge(e), el = $('ruler'); if (i < 0) return scrub(e, el);
  A.pause(); el.setPointerCapture(e.pointerId); el.onpointermove = m => { const r = Mo.range(), t = snapT(tx(m)); r[i] = i ? Math.max(r[0] + .2, Math.min(total(), t)) : Math.max(0, Math.min(r[1] - .2, t)); S.P.range = r; A.seek(r[i]); timeline(); };
  el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null; line(null); commit(); };
};
$('ruler').addEventListener('pointermove', e => { if (!e.buttons) $('ruler').style.cursor = edge(e) < 0 ? '' : 'ew-resize'; });
// Elegir varios: arrastrando en una zona vacía, con Mayús o Ctrl, o con el botón Varios.
let multi = false; const setMulti = v => { multi = v; $('varios').setAttribute('aria-pressed', v); };
function lasso(e) {
  const r0 = sc.getBoundingClientRect(), at = m => [m.clientX - r0.left + sc.scrollLeft, m.clientY - r0.top + sc.scrollTop], [x0, y0] = at(e), keep = e.shiftKey || e.ctrlKey || e.metaKey || multi ? Mo.sels().map(c => c.id) : []; let box = null;
  A.pause(); lanes.setPointerCapture(e.pointerId);
  const mv = m => {
    const [x, y] = at(m); if (!box && Math.hypot(x - x0, y - y0) < 5) return; if (!box) sc.append(box = h('div', { className: 'lasso' }));
    if (m.clientX > r0.right - 30) sc.scrollLeft += 12; else if (m.clientX < r0.left + left + 10) sc.scrollLeft -= 12;
    const a = Math.min(x, x0), b = Math.max(x, x0), c = Math.min(y, y0), d = Math.max(y, y0); Object.assign(box.style, { left: a + 'px', top: c + 'px', width: b - a + 'px', height: d - c + 'px' });
    const rows = [...lanes.children].filter(l => { const q = l.getBoundingClientRect(), t = q.top - r0.top + sc.scrollTop; return t < d && t + q.height > c; }).map(l => l.dataset.track);
    Mo.pickAll([...keep, ...S.P.clips.filter(k => rows.includes(k.track) && X(k.start) < b && X(end(k)) > a).map(k => k.id)]); timeline();
  };
  const up = m => { lanes.removeEventListener('pointermove', mv); lanes.removeEventListener('pointerup', up); lanes.removeEventListener('pointercancel', up); box?.remove(); if (!box) { if (!keep.length) { S.sel = S.cut = null; S.many = []; } A.seek(tx(m)); } ui(); };
  lanes.addEventListener('pointermove', mv); lanes.addEventListener('pointerup', up); lanes.addEventListener('pointercancel', up);
}
lanes.addEventListener('pointerdown', e => {
  if (e.button || e.target.closest('.lh')) return; const k = e.target.closest('.k');
  if (!k) { if (e.pointerType === 'mouse') lasso(e); else { const u = up => { if (Math.hypot(up.clientX - e.clientX, up.clientY - e.clientY) < 8) { S.sel = S.cut = null; A.seek(tx(up)); ui(); } }; lanes.addEventListener('pointerup', u, { once: true }); lanes.addEventListener('pointercancel', () => lanes.removeEventListener('pointerup', u), { once: true }); } return; }
  const c = clip(k.dataset.id), many = Mo.sels(), was = many.includes(c), side = e.target.dataset.s;
  if (multi || e.shiftKey || e.ctrlKey || e.metaKey) { const u = up => { if (Math.hypot(up.clientX - e.clientX, up.clientY - e.clientY) < 8) { Mo.toggle(c.id); ui(); } }; k.addEventListener('pointerup', u, { once: true }); k.addEventListener('pointercancel', () => k.removeEventListener('pointerup', u), { once: true }); if (!was || many.length < 2 || side) return; }
  else if (e.pointerType !== 'mouse' && !was) { const u = up => { if (Math.hypot(up.clientX - e.clientX, up.clientY - e.clientY) < 8) { S.sel = c.id; S.cut = null; ui(); } }; k.addEventListener('pointerup', u, { once: true }); return; }
  const group = !side && was && many.length > 1 ? many.filter(q => !q.marca) : [c], tog = multi || e.shiftKey || e.ctrlKey || e.metaKey; if (group.length < 2) S.many = [];
  S.sel = c.id; S.cut = null; ui(); k.setPointerCapture(e.pointerId);
  drag = { c, s: c.start, x: e.clientX, y: e.clientY, sl: sc.scrollLeft, orig: structuredClone(c), on: false, g: group.length > 1 ? group.map(q => ({ c: q, s: q.start })) : null };
  const mv = m => {
    const g = drag, dx = m.clientX - g.x + sc.scrollLeft - g.sl; if (!g.on && Math.hypot(m.clientX - g.x, m.clientY - g.y) < 4) return; g.on = true; A.pause();
    const r = sc.getBoundingClientRect(); if (m.clientX > r.right - 30) sc.scrollLeft += 10; else if (m.clientX < r.left + left + 16) sc.scrollLeft -= 10;
    if (side) { Object.assign(c, structuredClone(g.orig)); const e0 = side === 'l' ? g.orig.start : end(g.orig); trim(c, side, snapT(e0 + dx / zoom, c)); }
    else if (g.g) { const lo = Math.min(...g.g.map(q => q.s)); let t = g.s + dx / zoom; const a = snapT(t, group); if (a !== t) t = a; else t = snapT(t + c.dur, group) - c.dur; const d = Math.max(-lo, t - g.s); for (const q of g.g) q.c.start = q.s + d; }
    else { let t = Math.max(0, g.s + dx / zoom); const a = snapT(t, c); if (a !== t) t = a; else { const b = snapT(t + c.dur, c); t = b - c.dur; } c.start = Math.max(0, t); const lane = document.elementsFromPoint(m.clientX, m.clientY).find(q => q.classList?.contains('lane')), kd = Mo.kindFor(c); g.new = false; if (lane?.classList.contains(kd)) c.track = lane.dataset.track; else if (Math.abs(m.clientY - g.y) > 40) g.new = true; }
    timeline(); draw();
  };
  const upp = () => { k.removeEventListener('pointermove', mv); k.removeEventListener('pointerup', upp); k.removeEventListener('pointercancel', upp); line(null); const g = drag; drag = null; if (g && !g.on && g.g && !tog) { S.many = []; ui(); } if (g?.on) { if (g.g) { for (const { c: q } of g.g) if (!Mo.free(q.track, q.start, q.dur, q.id)) Mo.place(q, null, q.start); } else if (!side) { if (g.new && S.P.clips.some(q => q !== c && q.track === g.orig.track)) c.track = Mo.addTrack(Mo.kindFor(c)); else if (!Mo.free(c.track, c.start, c.dur, c.id)) Mo.place(c, null, c.start); } tidy(); commit(); } };
  k.addEventListener('pointermove', mv); k.addEventListener('pointerup', upp); k.addEventListener('pointercancel', upp);
});
// Quita pistas añadidas que se quedaron vacías, sin tocar las cinco de base.
function tidy() { const base = new Set(['c1', 't1', 'v1', 'v2', 'a1']); S.P.tracks = S.P.tracks.filter(t => base.has(t.id) || S.P.clips.some(c => c.track === t.id)); }
sc.onscroll = timeline;
// Al inicio o al final: si estaba sonando sigue desde el inicio, y la línea de tiempo acompaña al cursor.
function goTo(t) { if (t) A.pause(); A.seek(t); sc.scrollLeft = t ? Math.max(0, X(t) - sc.clientWidth * .7) : 0; timeline(); }
function setZoom(z, cx = sc.clientWidth / 2) { const t = T(sc.scrollLeft + cx); zoom = Math.max(.5, Math.min(400, z)); $('zoom').value = Math.log2(zoom); drawTimeline(); sc.scrollLeft = X(t) - cx; timeline(); }
sc.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * .004), e.clientX - sc.getBoundingClientRect().left); } }, { passive: false });

// ---- Interfaz ----
function ui() { timeline(); draw(); $('undo').disabled = S.hi < 1; $('redo').disabled = S.hi >= S.hist.length - 1; $('play').replaceChildren(icon(S.playing ? 'pause' : 'play')); $('play').title = (S.playing ? 'Pausar' : 'Reproducir') + ' (espacio)'; if (!document.activeElement?.matches('#ttl, #words input')) Pa.props(); if (tab === 'trans') Pa.panel('trans'); }
let sv = null, full = false; const saved = ok => { $('saved').textContent = ok && !full ? 'Guardado en este dispositivo' : full ? 'Sin espacio para guardar' : 'No se guarda en este navegador'; };
const T1 = () => { clearTimeout(sv); sv = S.P.demo ? null : setTimeout(async () => { sv = null; try { await Pr.save(); saved(true); } catch { saved(false); } }, 250); };
addEventListener('visibilitychange', () => { if (document.hidden) A.flush().catch(() => {}); });
Mo.hooks.commit = () => { T1(); Pa.reset(); };
Mo.hooks.change = () => { if ($('name').value !== S.P.name) $('name').value = S.P.name; if (view.dataset.r !== S.P.ratio) { view.dataset.r = S.P.ratio; size(); } ui(); if (tab !== 'trans') Pa.panel(tab === 'clip' ? 'medios' : tab); };
let lastHead = -1;
function loop() {
  requestAnimationFrame(loop);
  let t = player.now(); const Tt = total();
  if (S.playing) { if (t >= Tt) { player.pause(); S.t = t = Tt; ui(); } else S.t = t; dirty = true; }
  if (tlDirty) { tlDirty = false; drawTimeline(); overlay(); lastHead = -1; }
  if (dirty) { dirty = false; const q = Math.min(t, Math.max(0, Tt - .001)), ops = plan(q); sync(q, ops); render(vx, view.width, view.height, q, liveSource, ops); overlay(); Pa.markCap(q); }
  if (lastHead !== t) { lastHead = t; $('head').style.transform = `translateX(${X(t) - 1}px)`; $('clock').textContent = `${fmt(t, 1)} / ${fmt(Tt, 1)}`; if (S.playing) { const p = X(t) - sc.scrollLeft; if (p > sc.clientWidth - 40 || p < left) sc.scrollLeft = X(t) - left - 60; } }
}
async function boot() {
  $('tabs').append(...Object.entries(Pa.TABS).map(([k, n]) => h('button', { 'data-t': k, className: k, 'aria-pressed': k === tab, onclick: () => A.tab(k) }, icon(k), n)));
  $('ratio').append(...Object.keys(RATIOS).map(r => h('option', { value: r }, r)));
  const B = (ic, n, title, fn, extra = {}) => h('button', { title, onclick: fn, ...extra }, icon(ic), h('span', { className: 't' }, n));
  const zi = h('input', { type: 'range', id: 'zoom', min: -1, max: 8.6, step: .05, 'aria-label': 'Acercar línea de tiempo', oninput: e => setZoom(2 ** e.target.value, Math.max(left, Math.min(sc.clientWidth, X(S.t) - sc.scrollLeft))) });
  $('tools').append(B('cut', 'Dividir', 'Dividir en el cursor (S)', split, { id: 'split' }), B('left', 'Cortar antes', 'Quitar lo que hay antes del cursor (Q)', () => trimTo('l')), B('right', 'Cortar después', 'Quitar lo que hay después del cursor (W)', () => trimTo('r')), B('audio', 'Separar audio', 'Separar el audio del video (A)', () => { const c = Mo.selClip(); c ? A.detach(c) : toast('Selecciona un video'); }, { id: 'detach' }), B('dup', 'Duplicar', 'Duplicar (Ctrl+D)', dup), B('varios', 'Varios', 'Seleccionar varios: toca los clips que quieras', () => { setMulti(!multi); toast(multi ? 'Toca los clips que quieras sumar' : 'Selección normal'); }, { id: 'varios', 'aria-pressed': false }), B('del', 'Borrar', 'Borrar (Supr)', () => del(false), { id: 'del' }), B('close', 'Borrar y cerrar', 'Borrar y cerrar el hueco en todas las pistas (Mayús+Supr)', () => del(true), { id: 'ripple' }), h('span', { className: 'sp' }),
    B('magnet', '', 'Imán: ajustar a los bordes', e => { snap = !snap; e.currentTarget.setAttribute('aria-pressed', snap); }, { 'aria-pressed': true }), B('fit', '', 'Ver todo', A.fit), zi);
  $('first').append(icon('first')); $('last').append(icon('last')); $('first').onclick = () => goTo(0); $('last').onclick = () => goTo(total());
  $('undo').append(icon('undo')); $('redo').append(icon('redo')); $('full').append(icon('full'));
  $('undo').onclick = () => Mo.travel(-1); $('redo').onclick = () => Mo.travel(1); $('export').onclick = exportDialog;
  $('play').onclick = () => (S.playing ? A.pause() : A.play()); $('ratio').onchange = e => {
    S.P.ratio = e.target.value; reratio(); commit(); const c = subject(), m = c && Mo.mediaOf(c), [w, k] = RATIOS[S.P.ratio];
    if (!S.P.demo && framed(c) && Math.abs(Math.log(m.w / m.h / (w / k))) > .15) A.crop(c);   // no cabe igual: que elija qué se ve
  };
  $('crop').append(icon('crop'), 'Recuadro'); $('crop').onclick = () => A.crop();
  $('name').onchange = e => { S.P.name = e.target.value.trim() || 'Mi video'; commit(); };
  $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $('stage').requestFullscreen?.().catch(() => toast('Aquí no se puede usar pantalla completa')));
  $('pick').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
  $('pickback').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) Pr.restore(f); };
  $('picksrt').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const w = Mo.fromSRT(await f.text()); if (!w.length) return toast('Ese archivo no tiene subtítulos SRT'); Mo.setCaptions(w); commit(); toast('Subtítulos cargados'); };
  $('grip').onpointerdown = e => { const y = e.clientY, h0 = $('time').offsetHeight, g = $('grip'); g.setPointerCapture(e.pointerId); g.onpointermove = m => { document.body.style.setProperty('--th', Math.max(150, Math.min(innerHeight - 260, h0 + y - m.clientY)) + 'px'); }; g.onpointerup = () => { g.onpointermove = null; }; };
  new ResizeObserver(() => { size(); timeline(); }).observe($('frame')); new ResizeObserver(timeline).observe(sc);
  addEventListener('dragover', e => { e.preventDefault(); if (e.dataTransfer?.types.includes('Files')) $('drop').hidden = false; }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').hidden = true; }); addEventListener('drop', e => { e.preventDefault(); $('drop').hidden = true; if (e.dataTransfer?.files.length) addFiles(e.dataTransfer.files); });
  addEventListener('keydown', e => {
    if ($('dlg').open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/range|checkbox|color/.test(e.target.type)) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
    const f = c ? { a: () => { Mo.pickAll(S.P.clips.filter(k => !k.marca).map(k => k.id)); ui(); }, c: getSelection()?.toString() ? null : copy, v: paste, z: () => Mo.travel(e.shiftKey ? 1 : -1), y: () => Mo.travel(1), d: dup }[k] : { ' ': () => $('play').click(), s: split, q: () => trimTo('l'), w: () => trimTo('r'), a: () => $('detach').click(), delete: () => del(e.shiftKey), backspace: () => del(e.shiftKey), arrowleft: () => { A.pause(); A.seek(S.t - (e.shiftKey ? 1 : 1 / 30)); }, arrowright: () => { A.pause(); A.seek(S.t + (e.shiftKey ? 1 : 1 / 30)); }, x: () => A.crop(), i: () => { mark(0); commit(); }, o: () => { mark(1); commit(); }, p: () => { S.P.range = null; commit(); }, '?': helpDialog, escape: () => { if (picking) return A.pick(null); setMulti(false); S.sel = S.cut = null; S.many = []; ui(); }, home: () => goTo(0), end: () => goTo(total()) }[k];
    if (f) { e.preventDefault(); if (e.target.blur && k === ' ') e.target.blur(); f(); }
  });
  helpIcon($('help')); $('theme').append(icon('theme')); $('theme').onclick = themeDialog; initTheme(() => { timeline(); Pa.panel(tab === 'clip' ? 'medios' : tab); });
  $('projects').append(icon('folder'), h('span', {}, 'Proyectos')); $('projects').onclick = () => A.projects();
  loadRecipes(); loadMarca().then(() => { if (tab === 'iglesia') Pa.panel('iglesia'); });
  let r = null, id = null;
  try { await Pr.migrate(); id = await store.get('kv', 'cur'); r = id && await Pr.load(id); if (!r) { id = (await Pr.list())[0]?.id; r = id && await Pr.load(id); } } catch (e) { console.warn(e); if (e?.name === 'SecurityError' || e?.name === 'InvalidStateError') saved(false); }
  if (r) { swap(r.P, id, r.files); if (r.lost) toast(`Faltan ${r.lost} archivos de este proyecto. Vuelve a añadirlos.`, 7000); }
  else { S.pid = Pr.newId(); await demo(); Mo.resetHistory(); A.fit(); welcome(); for (const m of S.P.media) analyse(m, () => { timeline(); draw(); }).then(lazyPanel).catch(console.error); }
  requestAnimationFrame(loop); Pr.sweep().catch(console.warn);
  fetch('models/index.json').then(r => r.json()).then(l => { A.models = l; if (tab === 'subs') Pa.panel('subs'); }).catch(() => {});
  if (!window.VideoEncoder || !window.VideoDecoder) toast('Este navegador es antiguo y no podrá exportar. Actualízalo, o usa Chrome, Edge, Firefox o Safari al día.', 12000);
  Promise.all(Object.entries(FONTS).map(([f, w]) => document.fonts.load(`${w} 40px "${f}"`, 'Añ').catch(() => {}))).then(() => { draw(); if (tab !== 'medios') Pa.panel(tab); });
}
// Copia para abrir sin internet. Dentro de otra página (claude.ai) no hace falta ni se puede.
if (self === top && !window.claude) try { navigator.serviceWorker?.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => r.active?.postMessage('resto'), 8000)).catch(e => console.warn('Sin copia para usar sin internet:', e.message)); } catch { }
window.tijera = { S, A, Mo, M, addFiles };
boot();
