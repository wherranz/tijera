// Ventana «Elegir el recuadro»: qué parte del video original se ve en cada panel.
import * as Mo from './model.js';
import { $, h, icon, toast, dialog, closeDlg } from './util.js';
import { drawClip } from './engine.js';
import { LAYS, newLay, panes, cropAt, setCrop, raw, base, zmax } from './layout.js';
import { scan, follow, track, glide, autoLay } from './reframe.js';
const { S, M, commit, clip, end, fmt } = Mo;
const COL = ['#ff5a3c', '#3fc1c9', '#ffd84d', '#b388ff'];
let A; export const setCropActions = a => { A = a; };
export const framed = c => c && (c.type === 'video' || c.type === 'image') && c.fit === 'cover';
// Clip de imagen sobre el que trabajar: el seleccionado, o el que se ve ahora en la pista principal.
export function subject() {
  const s = Mo.selClip(); if (s && (s.type === 'video' || s.type === 'image')) return s;
  const l = Mo.onTrack(Mo.mainTrack().id); return l.find(c => S.t >= c.start && S.t < end(c)) || l[0] || null;
}
const mini = type => { const [W, H] = Mo.RATIOS[S.P.ratio], k = 30 / Math.max(W, H), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${W * k} ${H * k}`); s.style.cssText = `width:${W * k}px;height:${H * k}px`; s.innerHTML = type === 'fit' ? `<rect width="${W * k}" height="${H * k}" rx="2" opacity=".35"/><rect y="${H * k * .3}" width="${W * k}" height="${H * k * .4}"/>` : panes(newLay(type), W, H).map(([x, y, w, hh]) => `<rect x="${x * W * k + .7}" y="${y * H * k + .7}" width="${w * W * k - 1.4}" height="${hh * H * k - 1.4}" rx="1.5"/>`).join(''); return s; };

export function cropDialog(c0 = subject()) {
  if (!c0) return toast('Añade primero un video');
  A.pause(); const c = structuredClone(c0), m = Mo.mediaOf(c), sr = m.w / m.h, [W, H] = Mo.RATIOS[S.P.ratio], video = c.type === 'video';
  c.trans = null; Object.assign(c, { fadeIn: 0, fadeOut: 0, motion: 'none', scale: 1, x: 0, y: 0, rot: 0, rad: 0 });
  if (!c.lay) c.lay = newLay('fill'); let on = c.fit === 'cover' ? c.lay.type : 'fit', act = 0, pick = false, ctl = null, raf = 0, alive = true, t = Math.max(c.start, Math.min(end(c) - .05, S.t));
  if (t !== S.t) t = c.start;
  const el = video ? h('video', { src: M.get(c.media).url, playsInline: true, preload: 'auto' }) : null, bmp = M.get(c.media).bmp;
  if (el) { el.muted = !!c0.silent; el.volume = Math.min(1, c.vol); }
  const src = h('canvas', { id: 'csrc' }), out = h('canvas', { id: 'cout' }), rects = h('div', { id: 'rects' }), stage = h('div', { id: 'cstage' }, src, rects);
  const k0 = Math.min(1, 900 / Math.max(m.w, m.h)); src.width = m.w * k0; src.height = m.h * k0; const k1 = 480 / Math.max(W, H); out.width = W * k1; out.height = H * k1; stage.style.aspectRatio = `${m.w}/${m.h}`; stage.style.setProperty('--ar', sr);
  const st = () => (video ? Mo.srcTime(c, t) : c.in);
  const got = () => (video ? (el.readyState >= 2 ? { w: el.videoWidth, h: el.videoHeight, draw: (x, a, b, w, hh) => x.drawImage(el, a, b, w, hh) } : null) : bmp && { w: bmp.width, h: bmp.height, draw: (x, a, b, w, hh) => x.drawImage(bmp, a, b, w, hh) });
  const pr = i => { const p = panes(c.lay, W, H)[i]; return p[2] * W / (p[3] * H); };
  const paint = () => {
    const s = got(); if (s) { s.draw(src.getContext('2d'), 0, 0, src.width, src.height); const x = out.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = S.P.bg; x.fillRect(0, 0, out.width, out.height); c.fit = on === 'fit' ? 'blur' : 'cover'; drawClip(x, out.width, out.height, c, t, () => s); }
    const n = on === 'fit' ? 0 : c.lay.crops.length; while (rects.children.length > n) rects.lastChild.remove();
    while (rects.children.length < n) { const i = rects.children.length; rects.append(h('div', { className: 'cr', 'data-i': i, style: `--c:${COL[i]}` }, n > 1 ? h('b', {}, i + 1) : '', ...['nw', 'ne', 'sw', 'se'].map(q => h('i', { className: q, 'data-q': q })))); }
    for (let i = 0; i < n; i++) { const q = cropAt(c.lay.crops[i], st(), sr, pr(i)), l = Math.max(0, q.x - q.w / 2), u = Math.max(0, q.y - q.h / 2), e = rects.children[i]; e.style.left = l * 100 + '%'; e.style.top = u * 100 + '%'; e.style.width = Math.min(1, q.w) * 100 + '%'; e.style.height = Math.min(1, q.h) * 100 + '%'; e.classList.toggle('act', i === act); }
    stage.classList.toggle('one', n === 1); bar.value = t; clk.textContent = `${fmt(t - c.start, 1)} / ${fmt(c.dur, 1)}`;
  };
  const go = v => { t = Math.max(c.start, Math.min(end(c) - .03, v)); if (el) el.currentTime = Math.max(0, Math.min(m.dur - .03, st())); paint(); };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; el?.pause(); play.replaceChildren(icon('play')); };
  const tick = () => { t = c.start + (el.currentTime - c.in) / c.speed; if (t >= end(c) - .04) { halt(); return go(c.start); } paint(); raf = requestAnimationFrame(tick); };
  const play = h('button', { className: 'ic', id: 'cplay', title: 'Reproducir', onclick: () => { if (raf) { halt(); if (!ctl) tools(); return; } if (ctl) return; el.playbackRate = c.speed; el.play().then(() => { if (!alive) return el.pause(); play.replaceChildren(icon('pause')); raf = requestAnimationFrame(tick); }).catch(() => {}); } }, icon('play'));
  const bar = h('input', { type: 'range', id: 'cbar', min: c.start, max: end(c), step: .01, 'aria-label': 'Momento del clip', oninput: e => { halt(); go(+e.target.value); }, onchange: () => { if (!ctl) tools(); } }), clk = h('output'), side = h('div', { id: 'cside' }), marks = h('div', { id: 'marks' });
  if (el) { el.onseeked = el.onloadeddata = () => { if (alive && !raf) paint(); }; el.currentTime = Math.max(0, Math.min(m.dur - .03, st())); }
  const cr = () => c.lay.crops[act];
  // Mover y cambiar el tamaño con el ratón o el dedo.
  rects.onpointerdown = e => {
    if (on === 'fit' || ctl) return; e.preventDefault(); const R = rects.getBoundingClientRect(), at = m => [(m.clientX - R.left) / R.width, (m.clientY - R.top) / R.height], [sx, sy] = at(e);
    if (pick) return seek(sx, sy);
    halt(); const hit = e.target.closest('.cr'), qd = e.target.dataset.q; if (hit) act = +hit.dataset.i; const p = pr(act), b = base(sr, p); let q = cropAt(cr(), st(), sr, p);
    if (!hit) { setCrop(cr(), st(), { x: sx, y: sy, z: q.z }); q = cropAt(cr(), st(), sr, p); }
    const ax = qd ? q.x + (qd[1] === 'e' ? -1 : 1) * q.w / 2 : 0, ay = qd ? q.y + (qd[0] === 's' ? -1 : 1) * q.h / 2 : 0; rects.setPointerCapture(e.pointerId); paint();
    const mv = m => {
      const [x, y] = at(m); if (!qd) setCrop(cr(), st(), { x: Math.max(q.w / 2, Math.min(1 - q.w / 2, q.x + x - sx)), y: Math.max(q.h / 2, Math.min(1 - q.h / 2, q.y + y - sy)), z: q.z });
      else { const z = Math.max(.1, Math.min(zmax(sr, p), Math.max(Math.abs(x - ax) / b.w, Math.abs(y - ay) / b.h))); setCrop(cr(), st(), { x: ax + (qd[1] === 'e' ? 1 : -1) * b.w * z / 2, y: ay + (qd[0] === 's' ? 1 : -1) * b.h * z / 2, z }); }
      paint();
    };
    const up = () => { rects.removeEventListener('pointermove', mv); rects.removeEventListener('pointerup', up); rects.removeEventListener('pointercancel', up); tools(); }; rects.addEventListener('pointermove', mv); rects.addEventListener('pointerup', up); rects.addEventListener('pointercancel', up);
  };
  async function work(label, fn) {
    halt(); ctl = new AbortController(); const me = ctl, i = h('i'), p = h('p', {}, label + '…'); side.replaceChildren(p, h('div', { className: 'bar' }, i), h('button', { id: 'cstop', onclick: () => me.abort() }, 'Cancelar'));
    try { await fn(v => { i.style.width = v * 100 + '%'; p.textContent = `${label}… ${Math.floor(v * 100)}%`; }, me.signal); } catch (e) { if (e.name !== 'AbortError') { console.error(e); toast('No se pudo. ' + e.message, 6000); } }
    ctl = null; if (alive) { tools(); paint(); }
  }
  const faces = () => work('Buscando caras', async (p, s) => { const r = await scan(c, p, s); if (!alive) return; if (on === 'fit') choose('fill'); toast(follow(c, c.lay, r) ? 'Listo. Dale a reproducir para ver el recorrido.' : 'No encontré caras claras. Prueba «Seguir un objeto» o muévelo a mano.', 4500); });
  const seek = (x, y) => { pick = false; stage.classList.remove('pick'); const t0 = st(); work('Siguiendo el objeto', async (p, s) => { const r = await track(c, t0, x, y, p, s); if (!alive) return; const q = cr(), z = raw(q, t0).z; q.k = glide(r.pts, z); toast(r.ok > .6 ? 'Listo. Dale a reproducir para ver el recorrido.' : 'Lo perdí en parte del video. Corrige moviendo el recuadro donde falle.', 5000); }); };
  function choose(type) { on = type; if (type !== 'fit') { if (c.lay.type !== type) { c.lay = newLay(type); act = 0; } } rects.replaceChildren(); tools(); paint(); }
  function tools() {
    const wide = on !== 'fit' && on !== 'fill', moves = on !== 'fit' && !!cr()?.k;
    lays.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === on));
    marks.replaceChildren(...(moves && cr().k.length < 60 ? cr().k.map(k => (k.t - c.in) / c.speed / c.dur).filter(p => p >= 0 && p <= 1).map(p => h('i', { style: `left:${p * 100}%` })) : []));
    side.replaceChildren(...(on === 'fit' ? [h('p', {}, 'Se ve el video entero, con el fondo desenfocado.')] : [
      pick ? h('p', { className: 'hot' }, 'Toca en el video lo que quieres seguir.') : h('p', {}, moves ? 'El recuadro se mueve con el tiempo. Para corregirlo, ve al momento que falle y arrástralo.' : 'Arrastra el recuadro para elegir qué se ve. Estira una esquina para acercar o alejar.'),
      video ? h('div', { className: 'row' }, h('button', { id: 'cface', onclick: faces }, 'Seguir a quien habla'), h('button', { id: 'cobj', 'aria-pressed': pick, onclick: () => { pick = !pick; halt(); stage.classList.toggle('pick', pick); tools(); } }, 'Seguir un objeto')) : null,
      video ? h('label', { className: 'chk' }, 'Mover con el tiempo', h('input', { type: 'checkbox', id: 'cmove', checked: moves, onchange: e => { const q = cr(), v = raw(q, st()); if (e.target.checked) q.k = [{ t: st(), x: v.x, y: v.y, z: v.z }]; else { Object.assign(q, { x: v.x, y: v.y, z: v.z }); delete q.k; } tools(); paint(); } })) : null,
      wide ? h('label', { className: 'fld' }, 'Reparto', h('output', {}, Math.round(c.lay.r * 100) + '%'), h('input', { type: 'range', id: 'cr', min: .2, max: .8, step: .01, value: c.lay.r, oninput: e => { c.lay.r = +e.target.value; e.target.previousSibling.textContent = Math.round(c.lay.r * 100) + '%'; paint(); } })) : null,
      video && t > c.start + .1 && t < end(c) - .1 ? h('button', { className: 'wide', id: 'csplit', onclick: () => { const x = clip(c0.id); if (!x) return; save(x); const r = Mo.splitClip(x, t); if (r) S.sel = r.id; commit(); const u = t; closeDlg(); A.seek(u + .02); cropDialog(r); } }, 'Dividir aquí para usar otro encuadre') : null,
    ]).filter(Boolean));
  }
  const save = x => { x.fit = on === 'fit' ? (x.fit === 'contain' ? 'contain' : 'blur') : 'cover'; x.lay = on === 'fit' ? x.lay || null : structuredClone(c.lay); if (on !== 'fit') Object.assign(x, { scale: 1, x: 0, y: 0, rot: 0 }); };
  const lays = h('div', { id: 'lays' }, [...Object.entries(LAYS).map(([k, v]) => [k, v.n]), ['fit', 'Completo']].map(([k, n]) => h('button', { 'data-l': k, onclick: () => { if (!ctl) choose(k); } }, h('span', {}, mini(k)), n)));
  const mates = () => S.P.clips.filter(x => x.media === c0.media && x.track === c0.track && x.type === c0.type);
  const d = dialog(h('h2', {}, 'Elegir el recuadro'), lays, h('div', { id: 'cmain' }, h('div', { id: 'cleft' }, stage, video ? h('div', { id: 'cbarrow' }, play, h('div', { id: 'cbars' }, bar, marks), clk) : ''), h('div', { id: 'cright' }, out, side)),
    h('div', { className: 'row', id: 'cfoot' }, h('button', { onclick: closeDlg }, 'Cancelar'), mates().length > 1 ? h('button', { id: 'call', onclick: () => { const l = mates(); l.forEach(save); commit(); closeDlg(); toast(`Aplicado a ${l.length} clips`); } }, 'Aplicar a todos los cortes') : null, h('button', { className: 'go', id: 'cok', onclick: () => { const x = clip(c0.id); if (x) { save(x); S.sel = x.id; commit(); } closeDlg(); } }, 'Listo')));
  d.classList.add('crop'); d.onclose = () => { alive = false; ctl?.abort(); halt(); el?.removeAttribute('src'); el?.load(); d.classList.remove('crop'); d.onclose = null; A.draw(); };
  tools(); paint();
}
// Todo el video de una vez.
export async function autoAll(prog, signal) {
  const list = Mo.onTrack(Mo.mainTrack().id).filter(c => c.type === 'video'), T = list.reduce((s, c) => s + c.dur, 0); let done = 0, n = 0;
  const plan = []; for (const c of list) { const r = await scan(c, p => prog((done + p * c.dur) / T), signal); done += c.dur; plan.push([c.id, autoLay(c, r)]); }
  for (const [id, lay] of plan) { const c = clip(id); if (!c || !lay) continue; c.lay = lay; c.fit = 'cover'; Object.assign(c, { scale: 1, x: 0, y: 0, rot: 0 }); n++; }
  commit(); return { n, all: list.length };
}
