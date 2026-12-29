// Fondo de las personas: PP-HumanSeg recorta a quien aparece y detrás se pone un desenfoque, un color, una imagen o nada.
import { M } from './model.js';
const N = 192, st = new Map(); let wk = null, ready = null, q = Promise.resolve(), redraw = () => {}, warn = () => {};
export const setFondo = (r, w) => { redraw = r; warn = w; };
const ask = (msg, tr) => (q = q.catch(() => {}).then(() => new Promise((ok, no) => { wk.onmessage = ({ data }) => (data.error ? no(Error(data.error)) : ok(data)); wk.onerror = e => no(Error(e.message || 'No se pudo iniciar')); wk.postMessage(msg, tr || []); })));
const start = () => ready ||= (async () => {
  const b = new URL('../', import.meta.url).href, r = await fetch(b + 'vendor/face-worker.js'); if (!r.ok) throw Error('Revisa tu conexión a internet');
  wk = new Worker(URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }))); await ask({ type: 'initseg', base: b });
})().catch(e => { ready = null; wk?.terminate(); throw e; });
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const small = cv(N, N), sx = small.getContext('2d', { willReadFrequently: true });
async function mask(src, key, t) {
  await start(); sx.drawImage(src, 0, 0, N, N); const px = sx.getImageData(0, 0, N, N).data, r = await ask({ type: 'seg', px, key, t }, [px.buffer]);
  const m = cv(N, N); m.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.a), N, N), 0, 0); return m;
}
const tiny = cv(1, 1);
function compose(out, f, m, o) {
  const w = f.width, h = f.height; if (out.width !== w || out.height !== h) { out.width = w; out.height = h; }
  const x = out.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(f, 0, 0);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0, w, h); x.globalCompositeOperation = 'destination-over';
  const im = o.t === 'imagen' && M.get(o.media)?.bmp;
  if (im) { const k = Math.max(w / im.width, h / im.height); x.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); }
  else if (o.t === 'color') { x.fillStyle = o.color || '#16233f'; x.fillRect(0, 0, w, h); }
  else if (o.t !== 'nada') { tiny.width = 36; tiny.height = Math.max(2, Math.round(36 * h / w)); const y = tiny.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(f, 0, 0, tiny.width, tiny.height); x.drawImage(tiny, 0, 0, w, h); }
  x.globalCompositeOperation = 'source-over'; return out;
}
const snap = (s, max, old) => { const k = Math.min(1, max / Math.max(s.w, s.h)), w = Math.max(2, Math.round(s.w * k)), h = Math.max(2, Math.round(s.h * k)), c = old || cv(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } s.draw(c.getContext('2d'), 0, 0, w, h); return c; };
const give = c => ({ w: c.width, h: c.height, draw: (x, a, b, w, h) => x.drawImage(c, a, b, w, h) });
// Al exportar cada fotograma espera su recorte exacto.
export async function cutFrame(c, s, t) {
  const o = st.get('x' + c.id) || { f: null, out: cv(2, 2) }; st.set('x' + c.id, o);
  o.f = snap(s, 4096, o.f); return give(compose(o.out, o.f, c.type === 'image' && o.m || (o.m = await mask(o.f, 'x' + c.id, t)), c.fondo));
}
export const cutDone = () => { for (const k of [...st.keys()]) if (k[0] === 'x') st.delete(k); };
// En la vista previa se enseña el último fotograma ya recortado mientras se prepara el siguiente.
export function cutLive(c, s, stamp, t) {
  let o = st.get(c.id); if (!o) { if (st.size > 8) st.delete(st.keys().next().value); st.set(c.id, o = { out: cv(2, 2), busy: false, stamp: null, ok: false }); }
  const look = JSON.stringify(c.fondo) + !!M.get(c.fondo.media)?.bmp;
  if (!o.busy && !o.bad && o.stamp !== stamp) {
    o.busy = true; const mine = stamp, l = look; o.f = snap(s, 960, o.f);
    mask(o.f, c.id, t).then(m => { o.m = m; compose(o.out, o.f, m, c.fondo); o.ok = true; o.stamp = mine; o.look = l; }).catch(e => { console.error(e); o.bad = true; warn('No pude recortar el fondo. ' + e.message); }).finally(() => { o.busy = false; redraw(); });
  } else if (o.ok && !o.busy && o.look !== look) { compose(o.out, o.f, o.m, c.fondo); o.look = look; }
  return o.ok ? give(o.out) : s;
}
export const retry = id => { const o = st.get(id); if (o?.bad) st.delete(id); };
