// Clips para redes: saca varios fragmentos de un video largo, cada uno con su título, y los exporta juntos.
import * as Mo from './model.js';
import { $, h, toast, dialog, closeDlg, check, select, store } from './util.js';
import { best } from './moments.js';
import { exportVideo, outInfo, startOpts } from './export.js';
import { strip, apply, hasMarca } from './iglesia.js';
import { autoAll } from './crop.js';
import { grab } from './hd.js';
import { newId, list as projects } from './projects.js';
import { zip } from './zip.js';
const { S, M, commit, total, fmt, end } = Mo;
let A, redraw; export const setClips = (a, r) => { A = a; redraw = r; };
const LEN = { corto: ['De 15 a 30 segundos', 15, 30], medio: ['De 30 a 60 segundos', 30, 60], largo: ['De 60 a 90 segundos', 60, 90], auto: ['La que mejor quede', 15, 90] };
const st = { len: 'auto', n: 6, list: null, sig: '', ratio: '9:16', title: true, frame: null };
export const forget = () => { st.list = null; };
// Los tiempos se guardan sin contar la entrada de la iglesia, que puede ponerse o quitarse después.
const off = () => S.P.mshift || 0, stop = () => Math.max(0, Mo.content()[1] - off());
const sig = () => JSON.stringify(S.P.clips.filter(c => !c.marca && (c.type === 'video' || c.type === 'audio')).map(c => [(c.start - off()).toFixed(2), c.dur.toFixed(2)]).sort());
const wide = () => { const m = Mo.mediaOf(S.P.clips.find(c => c.type === 'video' && !c.marca) || {}), [w, hh] = Mo.RATIOS[st.ratio]; return m ? m.w / m.h > w / hh * 1.05 : false; };

function search() {
  const [, lo, hi] = LEN[st.len], o = off(); st.sig = sig();
  st.list = best(Mo.allWords().map(w => ({ ...w, t: w.t - o })), stop(), { n: st.n, lo, hi }).map(m => ({ ...m, on: true }));
  if (!st.list.length) toast('No encontré fragmentos que se entiendan solos. Prueba con otra duración.', 5000); redraw();
}
// Deja en el proyecto abierto solo ese fragmento, con su título y la marca de la iglesia si la tenía.
async function carve(m, { ratio, title }) {
  const mk = hasMarca(); if (mk) strip(); const T = total(); if (m.fin < T) Mo.cutRange(m.fin, T + 1); if (m.inicio > 0) Mo.cutRange(0, m.inicio);
  S.P.ratio = ratio; S.P.range = null;
  if (title && m.titulo.trim()) { const c = Mo.makeClip('text', { preset: 'gancho', text: m.titulo.trim(), y: -.32, scale: .7, dur: Math.min(5, total()) }); Mo.place(c, null, 0); S.P.clips.push(c); }
  if (mk) await apply(true); else commit(); A.tidy();
}
// Con dos personas en paneles, el título va en la unión para no tapar a ninguna.
function seam() { const v = S.P.clips.find(c => c.type === 'video' && c.lay && !c.marca), c = S.P.clips.find(c => c.type === 'text' && c.preset === 'gancho' && c.scale === .7); if (v && c && (v.lay.crops || []).length === 2 && S.P.ratio === '9:16') c.y = 0; }
async function use(m) { A.pause(); S.sel = S.cut = null; await carve(m, { ratio: st.ratio, title: st.title }); st.list = null; A.seek(0); commit(); A.fit(); toast('Fragmento listo. Con Deshacer vuelves al video completo.', 5000); }

// Recorre los elegidos sobre una copia del proyecto. Mientras tanto no se guarda nada: al terminar todo queda como estaba.
async function each(list, frame, signal, prog, fn) {
  await A.flush().catch(() => {}); const base = JSON.stringify(S.P), t = S.t; S.lock = true;
  try { let i = 0; for (const m of list) { if (signal.aborted) throw new DOMException('cancelado', 'AbortError'); S.P = JSON.parse(base); await carve(m, { ratio: st.ratio, title: st.title }); if (frame) await autoAll(p => prog(i, p * .25, 'Buscando caras'), signal); seam(); await fn(m, i++); } }
  finally { S.P = JSON.parse(base); S.lock = false; S.sel = S.cut = null; Mo.hooks.change(); A.fit(); A.seek(t); }
}
const clean = s => s.replace(/[\\/:*?"<>|\n]+/g, ' ').replace(/[….\s]+$/, '').trim().slice(0, 70) || 'Clip';
const chosen = () => st.list.filter(m => m.on);
function job(title, extra = []) {
  const ctl = new AbortController(), bar = h('i'), msg = h('p', {}, 'Preparando…'); dialog(h('h2', {}, title), ...extra, h('div', { className: 'bar' }, bar), msg, h('button', { className: 'wide', onclick: () => ctl.abort() }, 'Cancelar')).oncancel = e => e.preventDefault();
  return { signal: ctl.signal, set(p, t) { bar.style.width = p * 100 + '%'; msg.textContent = t; } };
}
async function asProjects(frame) {
  const L = chosen(), j = job('Creando los proyectos'); let n = 0;
  try {
    const names = new Set((await projects()).map(p => p.name));
    await each(L, frame, j.signal, (i, p, t) => j.set((i + p) / L.length, `Clip ${i + 1} de ${L.length}. ${t}…`), async (m, i) => {
      const P = S.P, use = new Set(P.clips.flatMap(c => [c.media, c.logo, c.fondo?.media])); P.media = P.media.filter(q => use.has(q.id)); let s = clean(m.titulo), b = s, k = 1; while (names.has(s)) s = `${b} (${++k})`; names.add(s); P.name = s;
      const c = P.clips.find(c => c.type === 'video' && !c.marca) || P.clips.find(c => c.type === 'video'); let img = null; try { const g = await grab(Mo.mediaOf(c), c.in + .5), v = h('canvas', { width: 240, height: 180 }), x = v.getContext('2d'), r = Math.min(240 / g.width, 180 / g.height); x.fillStyle = '#111'; x.fillRect(0, 0, 240, 180); x.drawImage(g, (240 - g.width * r) / 2, (180 - g.height * r) / 2, g.width * r, g.height * r); img = v.toDataURL('image/jpeg', .7); } catch { }
      const id = newId(); await store.set('kv', 'm:' + id, { name: s, at: Date.now() - i, dur: total(), ratio: P.ratio, img }); await store.set('kv', 'p:' + id, JSON.stringify(P)); n++; j.set((i + 1) / L.length, `${i + 1} de ${L.length}`);
    });
    await A.projects(); toast(`${n} ${n === 1 ? 'proyecto creado' : 'proyectos creados'}. El video completo sigue en el suyo.`, 5000);
  } catch (e) { closeDlg(); if (e.name !== 'AbortError') { console.error(e); toast('No se pudo. ' + e.message, 7000); } else toast(n ? `Cancelado. Ya había creado ${n}: están en «Proyectos».` : 'Cancelado. No cambié nada.', 5000); }
}
async function exportAll(frame, o) {
  const L = chosen(), pv = h('canvas', { width: 200, height: 200 }), j = job('Creando tus clips', [pv, h('p', {}, 'Deja esta pestaña abierta y a la vista hasta que termine.')]), out = [], t0 = performance.now(); let lock = null, err = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  try {
    await each(L, frame, j.signal, (i, p, t) => j.set((i + p) / L.length, `Clip ${i + 1} de ${L.length}. ${t}…`), async (m, i) => {
      const r = await exportVideo({ ...o, signal: j.signal, onprog: (p, cv) => { const q = (i + (frame ? .25 + p * .75 : p)) / L.length, left = (performance.now() - t0) / 1000 / q * (1 - q); pv.height = 200 * cv.height / cv.width; pv.getContext('2d').drawImage(cv, 0, 0, pv.width, pv.height); j.set(q, `Clip ${i + 1} de ${L.length}` + (q > .03 ? `, quedan unos ${left > 90 ? Math.round(left / 60) + ' min' : Math.ceil(left) + ' s'}` : '')); } });
      out.push({ ...r, name: `${i + 1} ${clean(m.titulo)}` });
    });
  } catch (e) { err = e; if (e.name !== 'AbortError') console.error(e); }
  lock?.release().catch(() => {}); window.lastClips = out;
  if (!out.length) { closeDlg(); return toast(err?.name === 'AbortError' ? 'Cancelado. No cambié nada.' : 'No pude crear los clips. ' + (err?.message || ''), 7000); }
  const url = out.map(r => URL.createObjectURL(r.blob)), mb = b => (b / 1e6).toFixed(1) + ' MB', d = dialog(h('h2', {}, out.length === 1 ? 'Tu clip está listo' : `Tus ${out.length} clips están listos`),
    err ? h('p', { role: 'alert' }, err.name === 'AbortError' ? 'Cancelaste antes de terminar. Estos sí quedaron completos.' : 'Me detuve antes de terminar: ' + err.message) : null,
    h('div', { id: 'clist' }, out.map((r, i) => h('div', { className: 'clip1' }, h('video', { src: url[i] + '#t=0.1', controls: true, playsInline: true, preload: 'metadata' }), h('b', {}, r.name), h('p', {}, `${fmt(r.dur)}, ${r.W} × ${r.H}, ${mb(r.blob.size)}`), h('button', { onclick: () => A.save(r.blob, r.ext, r.name) }, 'Guardar')))),
    out.length > 1 ? h('button', { className: 'go wide', id: 'czip', onclick: async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Juntando…'; try { await A.save(await zip(out.map(r => ({ name: `${r.name}.${r.ext}`, blob: r.blob }))), 'zip', S.P.name + ' clips'); } catch (x) { console.error(x); toast('No pude juntarlos. Guárdalos uno a uno.', 6000); } b.disabled = false; b.textContent = 'Guardar todos en un ZIP'; } }, 'Guardar todos en un ZIP') : null,
    h('button', { className: 'wide', onclick: () => closeDlg() }, 'Cerrar'));
  d.classList.add('projs'); let sure = false; d.oncancel = e => { if (!sure) { sure = true; e.preventDefault(); toast('Al cerrar se pierden los que no hayas guardado. Pulsa Esc otra vez para cerrar.', 5000); } };
  d.onclose = () => { d.classList.remove('projs'); d.onclose = null; url.forEach(u => URL.revokeObjectURL(u)); };
}
async function askExport(frame) {
  A.pause(); await A.voiceReady(); const o = await startOpts(), L = chosen(), secs = L.reduce((s, m) => s + m.fin - m.inicio, 0) + L.length * S.P.clips.reduce((s, c) => s + (['entrada', 'cierre'].includes(c.marca) ? c.dur : 0), 0);
  dialog(h('h2', {}, L.length === 1 ? 'Exportar 1 clip' : `Exportar ${L.length} clips`), h('p', {}, `Formato ${st.ratio}, ${fmt(secs)} en total.`), ...outFields(o, secs, st.ratio), h('div', { className: 'row', style: 'margin-top:16px' }, h('button', { onclick: closeDlg }, 'Cancelar'), h('button', { className: 'go', id: 'doclips', onclick: () => exportAll(frame, o) }, L.length === 1 ? 'Crear clip' : 'Crear clips')));
}
// Resolución, fotogramas y calidad, con lo que pesará el resultado. Lo usan las dos ventanas de exportar.
export function outFields(o, dur = total(), ratio = S.P.ratio, from = null) {
  const p = h('p', { id: 'peso' }), num = n => (n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB');
  const show = () => { const i = outInfo(o, dur, ratio, from); p.textContent = `Pesará hasta ${num(i.size)}.` + (i.same ? ` Ese tramo ocupa ${num(i.same)} en tu video original.` : '') + (i.tight ? ' Es muy largo: bajo un poco la calidad para que quepa en un solo archivo.' : i.less ? ' Lo exportas más pequeño que tu video: para no perder detalle, sube la resolución.' : ''); }; show();
  return [select('Resolución', o.res, { 720: '720p', 1080: '1080p', 2160: '4K' }, v => { o.res = +v; show(); }), select('Fotogramas', o.fps, { 24: '24 por segundo', 25: '25 por segundo', 30: '30 por segundo', 50: '50 por segundo', 60: '60 por segundo' }, v => { o.fps = +v; show(); }), select('Calidad', o.quality, { 0: 'Ligera, pesa poco', 1: 'Buena, como tu video', 2: 'Máxima, pesa más' }, v => { o.quality = +v; show(); }), p];
}

export function clipsPanel() {
  const caps = Mo.capClips().length; if (st.list && st.sig !== sig()) st.list = null;
  const out = [h('h3', {}, 'Clips para redes'), h('p', {}, caps ? 'Busca en lo que se dice los fragmentos con más gancho que se entienden solos. Cada uno sale con su título.' : 'Primero genera los subtítulos. Con ellos busco los fragmentos con más gancho y te preparo varios clips.')];
  if (!caps) return [...out, h('button', { className: 'wide', onclick: () => A.tab('subs') }, 'Ir a Subtítulos')];
  out.push(select('Duración', st.len, Object.fromEntries(Object.entries(LEN).map(([k, v]) => [k, v[0]])), v => { st.len = v; }), select('Cuántos', st.n, { 3: 'Hasta 3', 6: 'Hasta 6', 10: 'Hasta 10', 15: 'Hasta 15' }, v => { st.n = +v; }), h('button', { className: 'wide', id: 'best', onclick: search }, st.list ? 'Buscar otra vez' : 'Buscar clips'));
  if (!st.list?.length) return out;
  const go = h('button', { className: 'go wide', id: 'cexp' }), pj = h('button', { className: 'wide', id: 'cproj', style: 'margin-top:8px' }), count = () => { const n = chosen().length; go.disabled = pj.disabled = !n; go.textContent = n === 1 ? 'Exportar 1 clip' : `Exportar ${n} clips`; pj.textContent = n === 1 ? 'Abrir como proyecto aparte' : 'Crear un proyecto por clip'; };
  st.list.forEach((m, i) => {
    const time = h('span', {}), put = () => { time.textContent = `${fmt(m.inicio)} a ${fmt(m.fin)}, ${Math.round(m.fin - m.inicio)} s`; }; put();
    const mv = (k, d) => { m[k] = Math.max(k === 'fin' ? m.inicio + 3 : 0, Math.min(k === 'fin' ? stop() : m.fin - 3, m[k] + d)); put(); A.pause(); A.seek(off() + (k === 'fin' ? Math.max(m.inicio, m.fin - .1) : m.inicio + .02)); };
    out.push(h('div', { className: 'moment cl' }, h('label', { className: 'clh' }, h('input', { type: 'checkbox', checked: m.on, 'aria-label': `Incluir el clip ${i + 1}`, onchange: e => { m.on = e.target.checked; count(); } }), h('b', {}, `Clip ${i + 1}`), h('em', { title: 'Puntaje de gancho: preguntas, palabras fuertes, ritmo y un solo tema' }, `${m.puntos} de 100`)),
      h('textarea', { rows: 2, value: m.titulo, maxLength: 90, 'aria-label': `Título del clip ${i + 1}`, oninput: e => { m.titulo = e.target.value; } }), h('p', {}, time, `. ${m.motivo}`),
      h('div', { className: 'nudge' }, 'Inicio', h('button', { title: 'Empezar 1 segundo antes', onclick: () => mv('inicio', -1) }, '−1 s'), h('button', { title: 'Empezar 1 segundo después', onclick: () => mv('inicio', 1) }, '+1 s'), 'Final', h('button', { title: 'Terminar 1 segundo antes', onclick: () => mv('fin', -1) }, '−1 s'), h('button', { title: 'Terminar 1 segundo después', onclick: () => mv('fin', 1) }, '+1 s')),
      h('div', { className: 'row' }, h('button', { onclick: () => { A.seek(off() + m.inicio); A.play(); } }, 'Ver'), h('button', { onclick: () => use(m).catch(e => { console.error(e); toast('No se pudo. ' + e.message, 6000); }) }, 'Usar este'))));
  });
  const fr = st.frame ?? wide();
  out.push(select('Formato', st.ratio, { '9:16': 'Vertical, 9:16', '4:5': 'Publicación, 4:5', '1:1': 'Cuadrado, 1:1', '16:9': 'Horizontal, 16:9' }, v => { st.ratio = v; redraw(); }), check('Título en pantalla al empezar', st.title, v => { st.title = v; }), check('Seguir las caras', fr, v => { st.frame = v; }), hasMarca() ? h('p', {}, 'Cada clip lleva también la marca de tu iglesia.') : null, go, pj, h('p', { style: 'margin-top:8px' }, 'Como proyecto puedes seguir editando cada clip. El video completo no se toca.'));
  count(); const f = () => st.frame ?? wide(); go.onclick = () => askExport(f()).catch(e => { console.error(e); toast('No se pudo. ' + e.message, 6000); }); pj.onclick = () => { A.pause(); if (S.P.demo) return toast('Añade primero tu video'); asProjects(f()); };
  return out.filter(Boolean);
}
