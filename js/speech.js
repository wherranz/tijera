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
let w = null;
const ask = (msg, tr, want, onload) => new Promise((ok, no) => {
  w.onmessage = ({ data }) => { if (data.type === 'load') onload?.(data.p); else if (data.type === 'error') no(Error(data.message)); else if (data.type === want) ok(data); };
  w.onerror = e => no(Error(e.message || 'No se pudo iniciar el reconocimiento de voz')); w.postMessage(msg, tr || []);
});
export function stop() { w?.terminate(); w = null; }
export async function transcribe({ model, lang, only, stage, partial, dead }) {
  stage('Preparando el audio', 0);
  const pcm = await mono16k(total(), only, p => stage('Preparando el audio', p));
  const { db, th } = silences(pcm), secs = pcm.length / 16000;
  if (db.every(v => v < -58)) throw Error('No encontré voz: el audio está en silencio');
  const base = new URL('../', import.meta.url).href;
  // Se arranca desde un blob: así funciona también en marcos aislados, sin origen propio.
  if (!w) w = new Worker(URL.createObjectURL(new Blob([await (await fetch(base + 'vendor/asr-worker.js')).text()], { type: 'text/javascript' })));
  stage('Cargando el reconocimiento de voz', 0);
  await ask({ type: 'init', model, base }, null, 'ready', p => stage('Cargando el reconocimiento de voz', p));
  const words = []; let a = 0, n = 0;
  while (a < secs - .1) {
    if (dead()) return null;
    while (a < secs && db[a * 50 | 0] < th) a += .02;       // salta el silencio inicial
    if (a >= secs - .1) break; a = Math.max(0, a - .15);
    let b = Math.min(secs, a + 27);
    if (b < secs) { let best = b, v = 1e9; for (let i = (a + 14) * 50 | 0; i < b * 50; i++) { let m = 0; for (let j = -8; j <= 8; j++) m += db[i + j] ?? 0; if (m < v) { v = m; best = i / 50; } } b = best; }
    stage('Escuchando y escribiendo', a / secs);
    const cut = pcm.slice(a * 16000 | 0, b * 16000 | 0), r = await ask({ type: 'run', audio: cut, lang, n: n++ }, [cut.buffer], 'words');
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
