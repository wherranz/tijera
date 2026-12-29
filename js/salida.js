// Ventana de exportar: el video, solo el audio, los subtítulos o el texto, de todo el proyecto o de un tramo.
import * as Mo from './model.js';
import { $, h, toast, dialog, closeDlg, select } from './util.js';
import { audible } from './media.js';
import { outFields } from './clips.js';
import { exportVideo, exportAudio, startOpts } from './export.js';
const { S, total, end, fmt } = Mo; let A, ready;
export const setOut = (a, r) => { A = a; ready = r; };
const parse = v => { const p = v.trim().replace(',', '.').split(':').map(Number); return p.length && p.length < 4 && p.every(n => n >= 0) && v.trim() ? p.reduce((a, b) => a * 60 + b, 0) : NaN; };
const left = (t0, p) => { const s = (performance.now() - t0) / 1000 / p * (1 - p); return p > .04 && p < 1 ? `, quedan unos ${s > 90 ? Math.round(s / 60) + ' min' : Math.ceil(s) + ' s'}` : ''; };
const size = n => (n < 1e5 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1) + ' MB');

export async function exportDialog() {
  await ready(); if (!S.P.clips.length) return toast('Añade algo a la línea de tiempo primero');
  A.pause(); const T = total(), o = await startOpts(), mk = Mo.range(), g = Mo.sels(), caps = Mo.capClips().length, snd = S.P.clips.some(audible);
  const w = { what: 'video', fmt: 'm4a', part: mk ? 'tramo' : 'todo', a: mk ? mk[0] : g.length ? Math.min(...g.map(c => c.start)) : 0, b: mk ? mk[1] : g.length ? Math.max(...g.map(end)) : T };
  const span = () => (w.part === 'todo' ? [0, T] : [w.a, w.b]), body = h('div', {}), msg = h('p', { id: 'dura' }), go = h('button', { className: 'go', id: 'doexport' });
  const time = (k, n) => { const i = h('input', { id: 'x' + k, value: fmt(w[k], 1), inputMode: 'text', 'aria-label': n }), put = v => { w[k] = Math.max(0, Math.min(T, v)); i.value = fmt(w[k], 1); fields(); }; i.onchange = () => { const v = parse(i.value); put(Number.isNaN(v) ? w[k] : v); }; return h('div', { className: 'tr' }, h('label', { htmlFor: 'x' + k }, n), i, h('button', { title: 'Poner el momento del cursor', onclick: () => put(S.t) }, 'Usar el cursor')); };
  const ins = h('div', { id: 'tramo' }, time('a', 'Desde'), time('b', 'Hasta')), opts = h('div', {});
  function fields() {
    const [a, b] = span(), d = b - a, bad = d < .1; ins.hidden = w.part === 'todo';
    msg.textContent = bad ? 'El final tiene que ir después del inicio.' : `${w.what === 'video' ? `Formato ${S.P.ratio}, ` : ''}${fmt(d, 1)} de duración.`; go.disabled = bad;
    go.textContent = { video: 'Crear video', audio: 'Crear audio', srt: 'Guardar subtítulos', txt: 'Guardar texto' }[w.what];
    opts.replaceChildren(...(w.what === 'video' && !bad ? outFields(o, d, S.P.ratio, a) : w.what === 'audio' && !window.claude ? [select('Tipo de archivo', w.fmt, { m4a: 'M4A, pesa poco', wav: 'WAV, sin comprimir' }, v => { w.fmt = v; fields(); }), h('p', {}, `Pesará unos ${size(d * (w.fmt === 'wav' ? 192e3 : 24e3))}.`)] : w.what === 'srt' ? [h('p', {}, 'Para subirlos aparte a YouTube, Facebook u otro editor.')] : w.what === 'txt' ? [h('p', {}, 'Todo lo que se dice, en párrafos. Sirve para notas o para publicar la prédica escrita.')] : []));
  }
  const kinds = { video: 'Video', ...(snd ? { audio: 'Solo el audio' } : {}), ...(caps ? { srt: 'Subtítulos (SRT)', txt: 'Texto de lo que se dice' } : {}) };
  body.append(Object.keys(kinds).length > 1 ? select('Qué guardar', w.what, kinds, v => { w.what = v; fields(); }) : '', select('Cuánto', w.part, { todo: 'Todo', tramo: 'Solo un tramo' }, v => { w.part = v; fields(); }), ins, opts, msg);
  go.onclick = () => { const [from, to] = span(); if (w.part === 'tramo') { S.P.range = [from, to]; Mo.commit(); }
    if (w.what === 'video') return video({ ...o, from, to }); if (w.what === 'audio') return audio({ fmt: w.fmt, from, to });
    const t = w.what === 'srt' ? Mo.toSRT(from, to) : Mo.toText(from, to); if (!t) return toast('No hay subtítulos en ese tramo'); closeDlg(); A.save(new Blob([t], { type: 'text/plain' }), w.what); };
  dialog(h('h2', {}, 'Exportar'), body, h('div', { className: 'row', style: 'margin-top:16px' }, h('button', { onclick: closeDlg }, 'Cancelar'), go)); fields();
}
function working(title, extra) {
  const ctl = new AbortController(), bar = h('i'), msg = h('p', {}, 'Preparando…'), t0 = performance.now();
  dialog(h('h2', {}, title), extra, h('div', { className: 'bar' }, bar), msg, h('button', { className: 'wide', onclick: () => ctl.abort() }, 'Cancelar')).oncancel = e => e.preventDefault();
  return { signal: ctl.signal, set(p) { bar.style.width = p * 100 + '%'; msg.textContent = `${Math.round(p * 100)}%${left(t0, p)}`; } };
}
async function run(kind, j, make, show) {
  try { const r = await make(); window.lastExport = r; const u = URL.createObjectURL(r.blob), d = dialog(...show(r, u), h('div', { className: 'row' }, h('button', { onclick: closeDlg }, 'Seguir editando'), h('button', { className: 'go', onclick: () => A.save(r.blob, r.ext) }, `Guardar ${kind}`))); d.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(u), 60000), { once: true }); }
  catch (e) { closeDlg(); if (e.name !== 'AbortError') { console.error(e); toast(`No pude crear el ${kind}. ` + e.message, 8000); } }
}
function video(o) {
  const [w, k] = Mo.RATIOS[S.P.ratio], pv = h('canvas', { width: 270, height: 270 * k / w | 0 }), j = working('Creando tu video', pv);
  return run('video', j, () => exportVideo({ ...o, signal: j.signal, onprog: (p, cv) => { j.set(p); pv.getContext('2d').drawImage(cv, 0, 0, pv.width, pv.height); } }), (r, src) => [h('h2', {}, 'Tu video está listo'), h('video', { src, controls: true, playsInline: true, style: 'display:block;margin:0 auto 12px;max-width:100%;max-height:48vh' }), h('p', {}, `${fmt(r.dur, 1)}, ${r.W} × ${r.H}, ${size(r.blob.size)}, ${r.ext.toUpperCase()}` + (r.ext === 'webm' ? '. Para obtener MP4 usa Chrome o Edge.' : ''))]);
}
function audio(o) {
  const j = working('Creando tu audio');
  return run('audio', j, () => exportAudio({ ...o, signal: j.signal, onprog: j.set }), (r, src) => [h('h2', {}, 'Tu audio está listo'), h('audio', { src, controls: true, style: 'display:block;width:100%;margin-bottom:12px' }), h('p', {}, `${fmt(r.dur, 1)}, ${size(r.blob.size)}, ${r.ext.toUpperCase()}`)]);
}
