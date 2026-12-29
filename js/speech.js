// Voz: silencios, transcripción por tramos y ayuda de Claude con el texto.
import { total } from './model.js';
import { mono16k } from './media.js';

export function silences(pcm, min = .5, pad = .12) {
  const F = 320, n = Math.floor(pcm.length / F), db = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < F; j++) { const v = pcm[i * F + j]; s += v * v; } db[i] = 10 * Math.log10(s / F + 1e-10); }
  const so = Float32Array.from(db).sort(), lo = so[n * .1 | 0], hi = so[n * .92 | 0];
  const th = hi - lo < 9 ? Math.min(-50, lo) : Math.max(-55, lo + (hi - lo) * .32), out = []; let s = -1;
  for (let i = 0; i <= n; i++) {
    const q = i < n && db[i] < th;
    if (q && s < 0) s = i;
    if (!q && s >= 0) { const a = s ? s * .02 + pad : 0, b = i === n ? pcm.length / 16000 : i * .02 - pad; if ((i - s) * .02 >= min && b - a > .1) out.push([a, b]); s = -1; }
  }
  return { list: out, db, th };
}
// Cada transcripción tiene su propio trabajador: cancelar una nunca afecta a la siguiente.
let job = null;
export function stop() { const j = job; job = null; if (j) { j.off = true; j.w?.terminate(); j.quit?.(); } }
function ask(j, msg, tr, want, onload) {
  return new Promise((ok, no) => {
    if (j.off) return no(Error('cancelado')); j.quit = () => no(Error('cancelado'));
    j.w.onmessage = ({ data }) => { if (data.type === 'load') onload?.(data); else if (data.type === 'error') no(Error(data.message)); else if (data.type === want) ok(data); };
    j.w.onerror = e => no(Error(e.message || 'No se pudo iniciar el reconocimiento de voz')); j.w.postMessage(msg, tr || []);
  });
}
export async function transcribe({ model, lang, only, stage, partial }) {
  const keep = job?.model === model && job.ready ? job : null; if (!keep) stop();
  const me = job = keep || { model, w: null, off: false, ready: false }, alive = () => { if (me.off) throw Error('cancelado'); };
  stage('Preparando el audio', 0);
  const pcm = await mono16k(total(), only, p => { alive(); stage('Preparando el audio', p); });
  alive();
  const { db, th } = silences(pcm), secs = pcm.length / 16000;
  if (db.every(v => v < -58)) throw Error('No encontré voz: el audio está en silencio');
  const base = new URL('../', import.meta.url).href;
  // Se arranca desde un blob: así funciona también en marcos aislados, sin origen propio.
  if (!me.w) {
    const code = await fetch(base + 'vendor/asr-worker.js').then(r => { if (!r.ok) throw Error('Revisa tu conexión a internet'); return r.text(); }); alive();
    me.w = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
  }
  if (!me.ready) {
    stage('Descargando el modelo de voz', 0);
    await ask(me, { type: 'init', model, base }, null, 'ready', d => (d.p < 1 ? stage(`Descargando el modelo de voz, ${Math.round(d.got / 1e6)} de ${Math.round(d.all / 1e6)} MB`, d.p) : stage('Preparando el modelo de voz', 1)));
    me.ready = true;
  }
  const words = []; let a = 0, n = 0;
  while (a < secs - .1) {
    alive();
    while (a < secs && db[a * 50 | 0] < th) a += .02;       // salta el silencio inicial
    if (a >= secs - .1) break; a = Math.max(0, a - .15);
    let b = Math.min(secs, a + 27);
    if (b < secs) { let best = b, v = 1e9; for (let i = (a + 14) * 50 | 0; i < b * 50; i++) { let m = 0; for (let j = -8; j <= 8; j++) m += db[i + j] ?? 0; if (m < v) { v = m; best = i / 50; } } b = best; }
    stage('Escuchando y escribiendo', a / secs);
    const cut = pcm.slice(a * 16000 | 0, b * 16000 | 0), r = await ask(me, { type: 'run', audio: cut, lang, n: n++ }, [cut.buffer], 'words');
    for (const x of r.words) {
      const t = x.w.trim(); if (!t || /^[\[(♪]/.test(t)) continue;
      const pv = words.at(-1);
      if (!/^\s/.test(x.w) && pv && r.words[0] !== x || /^[.,;:!?%…]+$/.test(t)) { if (pv) { pv.w += t; if (x.e) pv.d = Math.max(pv.d, a + x.e - pv.t); } continue; }
      const s = Math.max(a + (x.s ?? 0), pv ? pv.t + .02 : 0), e = Math.min(b, a + (x.e ?? (x.s ?? 0) + .3));
      if (pv && pv.t + pv.d > s) pv.d = Math.max(.02, s - pv.t);
      words.push({ w: t, t: s, d: Math.max(.08, Math.min(2, e - s)) });
    }
    partial(words); a = b;
  }
  return words;
}
export const claude = async n => { try { return await window.claude?.use(n) || null; } catch { return null; } };
