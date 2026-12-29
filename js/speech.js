// Voz: silencios y transcripción por tramos.
import { total } from './model.js';
import { listen } from './media.js';

export function silences({ db, secs }, min = .5, pad = .12) {
  const n = db.length;
  const so = Float32Array.from(db).sort(), lo = so[n * .1 | 0], hi = so[n * .92 | 0];
  const th = hi - lo < 9 ? Math.min(-50, lo) : Math.max(-55, lo + (hi - lo) * .32), out = []; let s = -1;
  for (let i = 0; i <= n; i++) {
    const q = i < n && db[i] < th;
    if (q && s < 0) s = i;
    if (!q && s >= 0) { const a = s ? s * .02 + pad : 0, b = i === n ? secs : i * .02 - pad; if ((i - s) * .02 >= min && b - a > .1) out.push([a, b]); s = -1; }
  }
  return { list: out, db, th };
}
// Cada transcripción tiene sus propios trabajadores: cancelar una nunca afecta a la siguiente.
let job = null;
export function stop() { const j = job; job = null; if (j) { j.off = true; for (const w of j.ws) { w.terminate(); w.quit?.(); } } }
function ask(j, w, msg, tr, want, onload) {
  return new Promise((ok, no) => {
    if (j.off) return no(Error('cancelado')); w.quit = () => no(Error('cancelado'));
    w.onmessage = ({ data }) => { if (data.type === 'load') onload?.(data); else if (data.type === 'error') no(Error(data.message)); else if (data.type === want) ok(data); };
    w.onerror = e => no(Error(e.message || 'No se pudo iniciar el reconocimiento de voz')); w.postMessage(msg, tr || []);
  });
}
// Cuántos trozos se escuchan a la vez. Cada uno necesita su copia del modelo en memoria.
export function crew(model, chunks, cores = navigator.hardwareConcurrency || 2, mem = navigator.deviceMemory || 8, phone = matchMedia('(pointer:coarse)').matches) {
  const top = phone || mem < 4 ? 1 : mem < 8 ? 2 : model === 'small' ? 3 : 4;
  return Math.max(1, Math.min(top, Math.ceil(cores / 2), Math.ceil(chunks / 2)));
}
// Corta por la pausa más clara entre los segundos 14 y 27 de cada trozo.
export function pieces(db, th, secs) {
  const out = []; let a = 0;
  while (a < secs - .1) {
    while (a < secs && db[a * 50 | 0] < th) a += .02;       // salta el silencio inicial
    if (a >= secs - .1) break; a = Math.max(0, a - .15);
    let b = Math.min(secs, a + 27);
    if (b < secs) { let best = b, v = 1e9; for (let i = (a + 14) * 50 | 0; i < b * 50; i++) { let m = 0; for (let j = -8; j <= 8; j++) m += db[i + j] ?? 0; if (m < v) { v = m; best = i / 50; } } b = best; }
    out.push([a, b]); a = b;
  }
  return out;
}
function add(words, got, a, b) {
  for (const x of got) {
    const t = x.w.trim(); if (!t || /^[\[(♪]/.test(t)) continue;
    const pv = words.at(-1);
    if (!/^\s/.test(x.w) && pv && got[0] !== x || /^[.,;:!?%…]+$/.test(t)) { if (pv) { pv.w += t; if (x.e) pv.d = Math.max(pv.d, a + x.e - pv.t); } continue; }
    const s = Math.max(a + (x.s ?? 0), pv ? pv.t + .02 : 0), e = Math.min(b, a + (x.e ?? (x.s ?? 0) + .3));
    if (pv && pv.t + pv.d > s) pv.d = Math.max(.02, s - pv.t);
    words.push({ w: t, t: s, d: Math.max(.08, Math.min(2, e - s)) });
  }
}
export async function transcribe({ model, lang, english, only, stage, partial, team }) {
  const keep = job?.model === model && job.ws.length ? job : null; if (!keep) stop();
  const me = job = keep || { model, ws: [], off: false }, alive = () => { if (me.off) throw Error('cancelado'); };
  stage('Preparando el audio', 0);
  const au = await listen(total(), only, p => { alive(); stage('Preparando el audio', p); });
  alive();
  const { th } = silences(au), secs = au.secs;
  if (au.db.every(v => v < -58)) throw Error('No encontré voz: el audio está en silencio');
  const base = new URL('../', import.meta.url).href;
  // Se arranca desde un blob: así funciona también en marcos aislados, sin origen propio.
  const hire = async onload => {
    me.code ||= URL.createObjectURL(new Blob([await fetch(base + 'vendor/asr-worker.js').then(r => { if (!r.ok) throw Error('Revisa tu conexión a internet'); return r.text(); })], { type: 'text/javascript' })); alive();
    const w = new Worker(me.code); me.ws.push(w);
    try { me.kept = (await ask(me, w, { type: 'init', model, base }, null, 'ready', onload)).kept; return w; } catch (e) { w.terminate(); me.ws = me.ws.filter(k => k !== w); throw e; }
  };
  if (!me.ws.length) {
    stage('Descargando el modelo de voz', 0);
    await hire(d => (d.p < 1 ? stage(`Descargando el modelo de voz, ${Math.round(d.got / 1e6)} de ${Math.round(d.all / 1e6)} MB`, d.p) : stage('Preparando el modelo de voz', 1)));
  }
  const L = pieces(au.db, th, secs), got = [], words = []; let next = 0, done = 0, shown = 0, heard = 0, bad = null;
  const sum = L.reduce((s, [a, b]) => s + b - a, 0), redo = [];
  stage('Escuchando y escribiendo', 0);
  const work = async w => {
    while (!bad && (redo.length || next < L.length)) {
      const i = redo.length ? redo.shift() : next++, [a, b] = L[i], cut = await au.cut(a, b); let r;
      try { r = await ask(me, w, { type: 'run', audio: cut, lang, english, n: i }, [cut.buffer], 'words'); } catch (e) { redo.push(i); throw e; }
      got[i] = r.words; heard += b - a; done++;
      while (got[shown]) { add(words, got[shown], ...L[shown]); shown++; }   // en orden, aunque acaben desordenados
      stage('Escuchando y escribiendo', heard / sum); partial(words);
    }
  };
  // Los ayudantes se suman si el modelo quedó guardado (si no, habría que bajarlo otra vez). Si uno falla, los demás siguen con su trozo.
  const help = async w => { try { await work(w || await hire()); } catch (e) { if (me.off) return; console.warn('Un ayudante de voz paró:', e.message); if (w) { w.terminate(); me.ws = me.ws.filter(k => k !== w); } } };
  const n = team || (me.kept ? crew(model, L.length) : 1), [boss, ...rest] = me.ws, aid = [];
  for (let i = 0; i < n - 1; i++) aid.push(help(rest[i]));
  try { await work(boss); await Promise.all(aid); if (redo.length) await work(boss); } catch (e) { bad = e; stop(); throw e; }
  alive(); for (const w of me.ws.splice(1)) w.terminate();        // solo queda uno en espera
  return words;
}
export const claude = async n => { try { return await window.claude?.use(n) || null; } catch { return null; } };
