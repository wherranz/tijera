// Ventanas de mejora de voz y de imagen.
import * as Mo from './model.js';
import { $, h, toast, dialog, closeDlg, select, slider } from './util.js';
import { enhanceVoice, pack } from './voice.js';
import { backend, noGpu, goals, kinds, upscaler, makeHD, swapMedia, used, grab, rate } from './hd.js';
import { attachVoz, audible, vozOk } from './media.js';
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
  // Solo se procesa si falta algún tramo de los que suenan o cambió la limpieza.
  const todo = list.filter(m => (M.get(m.id)?.voz?.mode || m.voz) !== mode || S.P.clips.some(c => c.media === m.id && audible(c) && !vozOk(c)));
  if (todo.length) {
    const j = busy('Mejorando la voz'); let n = 0;
    try { for (const m of todo) { const b = await enhanceVoice(m, mode, p => j.set((n + p) / todo.length), j.signal); m.voz = mode; A.keep(m.id + ':voz', b, m.name); n++; } }
    catch (e) { closeDlg(); failed(e); commit(); return; }
    closeDlg();
  }
  for (const m of list) m.voz = mode; mark(true); toast('Voz mejorada. Dale a reproducir para oírla.', 4500);
}

export async function hdDialog(m, c) {
  A.pause(); let be = await backend(); const top = Math.min(m.w, m.h) >= 1080, G = goals(m), o = { kind: be === 'gpu' ? (top ? 'media' : 'maxima') : be === 'gl' && !top ? 'rapida' : 'basica', force: top ? .6 : .8, goal: +Object.keys(G)[0] }, [a, b] = used(m), t = c && c.media === m.id ? Math.max(c.in, Math.min(c.in + c.dur * c.speed, Mo.srcTime(c, S.t))) : (a + b) / 2;
  let alive = true, run = 0, src = null, up = null, per = 0, cut = .5; const pv = h('canvas', { id: 'hdpv' }), msg = h('p', { id: 'hdmsg' }, 'Preparando la muestra…'), hi = document.createElement('canvas'), go = h('button', { className: 'go', id: 'hdgo', disabled: true, onclick: () => start(m, o, per) }, 'Mejorar el video');
  const paint = () => { const x = pv.getContext('2d'); if (!src || !pv.width) return; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, pv.width, pv.height); const q = Math.round(pv.width * cut); if (hi.width === pv.width) { x.drawImage(hi, q, 0, pv.width - q, pv.height, q, 0, pv.width - q, pv.height); x.fillStyle = '#ff5a3c'; x.fillRect(q - 2, 0, 4, pv.height); } };
  // Muestra real de un fotograma, y de paso se mide cuánto tarda en este equipo.
  const sample = async fresh => {
    const me = ++run; go.disabled = true; msg.textContent = 'Preparando la muestra…';
    try {
      src ||= await grab(m, t); if (!alive || me !== run) return; if (fresh || !up) { const q = await upscaler(o.kind, m.w, m.h, o.goal); if (!alive || me !== run) return q.close(); up?.close(); up = q; }
      const { W, H } = up, tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const x = tmp.getContext('2d'), draw = (g, X, Y, w, k) => g.drawImage(src, X, Y, w, k), u = up;
      if (pv.width !== W) { pv.width = W; pv.height = H; paint(); } await u.run(draw, x, o.force); if (!alive || me !== run) return;
      if (fresh) { const s = performance.now(); await u.run(draw, x, o.force); per = (performance.now() - s) / 1000 + .012; if (!alive || me !== run) return; }
      hi.width = W; hi.height = H; hi.getContext('2d').drawImage(tmp, 0, 0); paint(); const fps = await rate(m); if (!alive || me !== run) return;
      msg.textContent = `${W === m.w ? `${W} × ${H}, mismo tamaño.` : `De ${m.w} × ${m.h} a ${W} × ${H}.`} En este equipo tardará unos ${span(per * fps * (b - a))} para ${span(b - a)} de video.${per > 1.5 && o.kind !== 'basica' ? ' Si es mucho, elige una calidad más ligera.' : ''}`; go.disabled = false;
    } catch (e) { if (alive && me === run && o.kind !== 'basica') { console.warn(e); if (be === 'gpu') { be = await noGpu(); const K = kinds(m, o.goal); if (!K[o.kind]) o.kind = K.rapida ? 'rapida' : 'basica'; } else o.kind = 'basica'; if (alive && me === run) { swap(); sample(true); } } else if (alive && me === run) { console.error(e); msg.textContent = e.message; } }
  };
  const pick = () => select('Calidad', o.kind, kinds(m, o.goal), v => { o.kind = v; sample(true); }); let ks = pick(); const swap = () => { const q = pick(); ks.replaceWith(q); ks = q; };
  const d = dialog(h('h2', {}, 'Mejorar la imagen'), pv, h('input', { type: 'range', id: 'hdcut', min: 0, max: 1, step: .005, value: .5, 'aria-label': 'Comparar antes y después', oninput: e => { cut = +e.target.value; paint(); } }), h('div', { className: 'ba' }, h('span', {}, 'Antes'), h('span', {}, 'Después')),
    select('Resultado', o.goal, G, v => { o.goal = +v; const K = kinds(m, o.goal); if (!K[o.kind]) o.kind = K.media ? 'media' : 'basica'; swap(); sample(true); }), ks, slider('Fuerza', () => o.force, v => { o.force = v; }, { min: .2, done: () => sample(false) }), msg, h('p', {}, top ? 'Úsalo si el video tiene bloques, ruido o se ve borroso. Si ya se ve nítido, puede alisar la piel: compara y baja la fuerza. El original se conserva.' : 'Si las caras quedan artificiales, baja la fuerza. El original se conserva.'),
    h('p', {}, 'Esto es solo una muestra. Tu video cambia cuando pulses «Mejorar el video».'),
    h('div', { className: 'row' }, h('button', { onclick: () => { closeDlg(); toast('No cambié nada. Tu video sigue como estaba.', 4000); } }, 'Cancelar'), go));
  d.classList.add('hd'); const end = () => { alive = false; up?.close(); up = null; d.classList.remove('hd'); d.onclose = null; }; d.onclose = end; hdDialog.end = end; sample(true);
}
async function start(m, o) {
  hdDialog.end(); const pv = h('canvas', { width: 320, height: Math.round(320 * m.h / m.w) }), j = busy('Mejorando la imagen', [pv, h('p', {}, 'Deja esta pestaña abierta y a la vista hasta que termine.')]), t0 = performance.now(); let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  try {
    const pid = S.pid, r = await makeHD(m, { ...o, signal: j.signal, onprog: (p, cv, n) => { if (n % 3 === 1) pv.getContext('2d').drawImage(cv, 0, 0, pv.width, pv.height); const s = (performance.now() - t0) / 1000; j.set(p, `${Math.floor(p * 100)}%` + (n > 4 ? `, quedan unos ${span(s / p * (1 - p))}` : '')); } }); if (pid !== S.pid) { closeDlg(); return toast('Cambiaste de proyecto y no pude poner la versión mejorada.', 7000); }
    const nm = await A.adopt(r.file, { hd: { from: m.id, off: r.off } }), v = M.get(m.id).voz;
    if (v) { const q = pack(v.file, v.mode || m.voz, v.segs.map(([a, b, p]) => [a - r.off, Math.min(b, m.dur) - r.off, p])); await attachVoz(nm.id, q); nm.voz = m.voz; A.keep(nm.id + ':voz', q, nm.name); }
    const n = S.P.clips.filter(c => c.media === m.id && c.type === 'video').length; swapMedia(m.id, nm.id, r.off); commit(); await done(m, nm, r.off, n);
  } catch (e) { closeDlg(); failed(e); if (e.name === 'AbortError') toast('Cancelado. Tu video sigue como estaba.', 5000); } finally { lock?.release().catch(() => {}); }
}
// Al terminar se dice claro que ya está puesta, con el antes y el después para comprobarlo.
async function done(m, nm, off, n) {
  const pv = h('canvas', { id: 'hdpv' }); let cut = .5, a = null, b = null; const c = S.P.clips.find(c => c.media === nm.id), t = c.in + Math.min(c.dur * c.speed / 2, 5);
  const paint = () => { const x = pv.getContext('2d'), q = Math.round(pv.width * cut); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, pv.width, pv.height); x.drawImage(b, q, 0, pv.width - q, pv.height, q, 0, pv.width - q, pv.height); x.fillStyle = '#ff5a3c'; x.fillRect(q - 2, 0, 4, pv.height); };
  try { a = await grab(m, t + off); b = await grab(nm, t); pv.width = nm.w; pv.height = nm.h; paint(); } catch (e) { console.warn(e); a = null; }
  const d = dialog(h('h2', {}, 'Imagen mejorada'), ...(a ? [pv, h('input', { type: 'range', min: 0, max: 1, step: .005, value: .5, 'aria-label': 'Comparar antes y después', oninput: e => { cut = +e.target.value; paint(); } }), h('div', { className: 'ba' }, h('span', {}, 'Antes'), h('span', {}, 'Después'))] : []),
    h('p', { id: 'hdok' }, `La versión mejorada ya está puesta en tu video${n > 1 ? `, en sus ${n} clips` : ''}. ${nm.w === m.w ? `Mantiene ${nm.w} × ${nm.h}.` : `Pasó de ${m.w} × ${m.h} a ${nm.w} × ${nm.h}.`} En la línea de tiempo dice «Mejorado».`),
    h('div', { className: 'row' }, h('button', { onclick: () => { closeDlg(); hdBack(nm); } }, 'Volver al original'), h('button', { className: 'go', id: 'hdkeep', onclick: closeDlg }, 'Seguir editando')));
  d.classList.add('hd'); d.onclose = () => { d.classList.remove('hd'); d.onclose = null; };
}
export function hdBack(m) { swapMedia(m.id, m.hd.from, -m.hd.off); commit(); toast('Volviste al video original'); }

// Luz y color automáticos: mira varios momentos del clip y ajusta sombras, contraste y tono sin quemar las luces.
export async function autoLight(c, quiet) {
  const m = Mo.mediaOf(c), g = new OffscreenCanvas(96, 96).getContext('2d', { willReadFrequently: true }), Y = [], X = [], sum = [0, 0, 0]; let sat = 0;
  try {
    for (const p of c.type === 'image' ? [0] : [.1, .35, .6, .85]) {
      g.drawImage(c.type === 'image' ? M.get(c.media).bmp : await grab(m, c.in + c.dur * c.speed * p), 0, 0, 96, 96); const d = g.getImageData(0, 0, 96, 96).data;
      for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, v = d[i + 1] / 255, b = d[i + 2] / 255, l = r * .299 + v * .587 + b * .114; Y.push(l); X.push(Math.max(r, v, b)); sat += Math.max(r, v, b) - Math.min(r, v, b); if (l > .15 && l < .92) { sum[0] += r; sum[1] += v; sum[2] += b; } }
    }
  } catch (e) { if (quiet) throw e; return failed(e); }
  const cl = (v, a, b) => +Math.max(a, Math.min(b, v)).toFixed(3), avg = l => l.reduce((a, b) => a + b, 0) / l.length; let mean = avg(Y); sat /= Y.length;
  const sh = mean < .4 ? cl((Math.log(Math.max(.03, mean)) / Math.log(.42) - 1) * .65, 0, .8) : 0, up = v => v ** (1 / (1 + sh)), L = Y.map(up).sort((a, b) => a - b), lo = L[Math.floor(L.length * .01)], hi = X.map(up).sort((a, b) => a - b)[Math.floor(L.length * .98)]; mean = avg(L);
  const con = cl(.94 / Math.max(.2, hi - lo) - 1, 0, .18), k = 1 + con, bMax = .48 / k + .5 - hi, bMin = -.48 / k + .5 - lo, b = cl(Math.min(bMax, Math.max(bMin, mean > .56 ? (.56 - mean) * .6 : 0)), -.15, .06), [r, , z] = sum;
  c.fx = { ...c.fx, b, c: con, s: cl((.3 - sat) * .5, 0, .12), t: r + z ? cl((z - r) / (z + r) * .8, -.18, .18) : 0, g: sh }; c.nit = Math.max(c.nit || 0, .2); commit(); if (!quiet) toast('Luz y color ajustados');
}
