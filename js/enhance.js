// Ventanas de mejora de voz y de imagen.
import * as Mo from './model.js';
import { $, h, toast, dialog, closeDlg, select, slider } from './util.js';
import { enhanceVoice, wav } from './voice.js';
import { NETS, upscaler, makeHD, swapMedia, used, grab, rate } from './hd.js';
import { attachVoz } from './media.js';
const { S, M, commit, clip } = Mo;
let A; export const setEnhanceActions = a => { A = a; };
const span = s => (s < 90 ? `${Math.max(1, Math.round(s))} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`);
function busy(title, extra = []) {
  const ctl = new AbortController(), i = h('i'), p = h('p', {}, 'Preparando…'), d = dialog(h('h2', {}, title), ...extra, h('div', { className: 'bar' }, i), p, h('button', { className: 'wide', id: 'jobstop', onclick: () => ctl.abort() }, 'Cancelar')); d.oncancel = e => { e.preventDefault(); ctl.abort(); };
  return { signal: ctl.signal, set(v, t) { i.style.width = v * 100 + '%'; p.textContent = t || `${Math.floor(v * 100)}%`; } };
}
const failed = e => { if (e.name !== 'AbortError') { console.error(e); toast('No se pudo. ' + e.message, 8000); } };

export async function voiceJob(list, on, mode) {
  A.pause();
  const mark = v => { for (const c of S.P.clips) if (list.some(m => m.id === c.media) && (c.type === 'video' || c.type === 'audio')) c.voz = v; commit(); };
  if (!on) { mark(false); return toast('Suena el sonido original'); }
  const todo = list.filter(m => !M.get(m.id)?.voz || m.voz !== mode || M.get(m.id).vozMode !== undefined && M.get(m.id).vozMode !== mode);
  if (todo.length) {
    const j = busy('Mejorando la voz'); let n = 0;
    try { for (const m of todo) { const b = await enhanceVoice(m, mode, p => j.set((n + p) / todo.length), j.signal); m.voz = mode; M.get(m.id).vozMode = mode; A.keep(m.id + ':voz', b, m.name); n++; } }
    catch (e) { closeDlg(); failed(e); commit(); return; }
    closeDlg();
  }
  mark(true); toast('Voz mejorada. Dale a reproducir para oírla.', 4500);
}

export async function hdDialog(m, c) {
  A.pause(); const o = { kind: 'maxima', force: .8 }, [a, b] = used(m), t = c && c.media === m.id ? Math.max(c.in, Math.min(c.in + c.dur * c.speed, Mo.srcTime(c, S.t))) : (a + b) / 2;
  let alive = true, run = 0, src = null, up = null, per = 0, cut = .5; const pv = h('canvas', { id: 'hdpv' }), msg = h('p', { id: 'hdmsg' }, 'Preparando la muestra…'), hi = document.createElement('canvas'), go = h('button', { className: 'go', id: 'hdgo', disabled: true, onclick: () => start(m, o, per) }, 'Empezar');
  const paint = () => { const x = pv.getContext('2d'); if (!src || !pv.width) return; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, pv.width, pv.height); const q = Math.round(pv.width * cut); if (hi.width === pv.width) { x.drawImage(hi, q, 0, pv.width - q, pv.height, q, 0, pv.width - q, pv.height); x.fillStyle = '#ff5a3c'; x.fillRect(q - 2, 0, 4, pv.height); } };
  // Muestra real de un fotograma, y de paso se mide cuánto tarda en este equipo.
  const sample = async fresh => {
    const me = ++run; go.disabled = true; msg.textContent = 'Preparando la muestra…';
    try {
      src ||= await grab(m, t); if (!alive || me !== run) return; if (fresh || !up) { const q = await upscaler(o.kind, m.w, m.h); if (!alive || me !== run) return q.close(); up?.close(); up = q; }
      const { W, H } = up, tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const x = tmp.getContext('2d'), draw = (g, X, Y, w, k) => g.drawImage(src, X, Y, w, k), u = up;
      if (pv.width !== W) { pv.width = W; pv.height = H; paint(); } await u.run(draw, x, o.force); if (!alive || me !== run) return;
      if (fresh) { const s = performance.now(); await u.run(draw, x, o.force); per = (performance.now() - s) / 1000 + .012; if (!alive || me !== run) return; }
      hi.width = W; hi.height = H; hi.getContext('2d').drawImage(tmp, 0, 0); paint(); const fps = await rate(m); if (!alive || me !== run) return;
      msg.textContent = `De ${m.w} × ${m.h} a ${W} × ${H}. En este equipo tardará unos ${span(per * fps * (b - a))} para ${span(b - a)} de video.`; go.disabled = false;
    } catch (e) { if (alive && me === run) { console.error(e); msg.textContent = e.message; } }
  };
  const d = dialog(h('h2', {}, 'Mejorar a Full HD'), pv, h('input', { type: 'range', id: 'hdcut', min: 0, max: 1, step: .005, value: .5, 'aria-label': 'Comparar antes y después', oninput: e => { cut = +e.target.value; paint(); } }), h('div', { className: 'ba' }, h('span', {}, 'Antes'), h('span', {}, 'Después')),
    select('Calidad', o.kind, Object.fromEntries(Object.entries(NETS).map(([k, v]) => [k, v.n])), v => { o.kind = v; sample(true); }), slider('Fuerza', () => o.force, v => { o.force = v; }, { min: .2, done: () => sample(false) }), msg, h('p', {}, 'Si las caras quedan artificiales, baja la fuerza. El original se conserva.'),
    h('div', { className: 'row' }, h('button', { onclick: closeDlg }, 'Cancelar'), go));
  d.classList.add('hd'); const end = () => { alive = false; up?.close(); up = null; d.classList.remove('hd'); d.onclose = null; }; d.onclose = end; hdDialog.end = end; sample(true);
}
async function start(m, o) {
  hdDialog.end(); const pv = h('canvas', { width: 320, height: Math.round(320 * m.h / m.w) }), j = busy('Mejorando la imagen', [pv, h('p', {}, 'Deja esta pestaña abierta y a la vista hasta que termine.')]), t0 = performance.now(); let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  try {
    const pid = S.pid, r = await makeHD(m, { ...o, signal: j.signal, onprog: (p, cv, n) => { if (n % 3 === 1) pv.getContext('2d').drawImage(cv, 0, 0, pv.width, pv.height); const s = (performance.now() - t0) / 1000; j.set(p, `${Math.floor(p * 100)}%` + (n > 4 ? `, quedan unos ${span(s / p * (1 - p))}` : '')); } }); if (pid !== S.pid) return;
    const nm = await A.adopt(r.file, { hd: { from: m.id, off: r.off } }), v = M.get(m.id).voz;
    if (v) { const q = wav(new Int16Array(await v.file.slice(44 + Math.round(r.off * 48000) * 2, 44 + Math.round((r.off + nm.dur) * 48000) * 2).arrayBuffer())); await attachVoz(nm.id, q); nm.voz = m.voz; M.get(nm.id).vozMode = m.voz; A.keep(nm.id + ':voz', q, nm.name); }
    swapMedia(m.id, nm.id, r.off); closeDlg(); commit(); toast(`Listo: ahora está en ${nm.w} × ${nm.h}`, 5000);
  } catch (e) { closeDlg(); failed(e); } finally { lock?.release().catch(() => {}); }
}
export function hdBack(m) { swapMedia(m.id, m.hd.from, -m.hd.off); commit(); toast('Volviste al video original'); }
