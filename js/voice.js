// Mejora de voz de un archivo: crea una pista limpia que sustituye al sonido original donde se active.
import { S, M } from './model.js';
import { Reader, attachVoz, audible } from './media.js';
const wav = (pcm, rate = 48000) => { const h = new DataView(new ArrayBuffer(44)), t = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0))), n = pcm.byteLength; t(0, 'RIFF'); h.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); t(36, 'data'); h.setUint32(40, n, true); return new Blob([h, pcm], { type: 'audio/wav' }); };
// Tramos del archivo que suenan en la línea de tiempo, con 2 segundos de margen, más los que ya estaban mejorados.
function segments(m) {
  const own = S.P.clips.filter(c => c.media === m.id && audible(c)).map(c => [Math.max(0, c.in - 2), Math.min(m.dur, c.in + c.dur * c.speed + 2)]), old = (M.get(m.id).voz?.segs || []).map(([a, b]) => [Math.max(0, a), Math.min(m.dur, b)]);
  const join = l => { const o = []; for (const [a, b] of l.sort((x, y) => x[0] - y[0])) { const k = o.at(-1); if (k && a <= k[1] + 1) k[1] = Math.max(k[1], b); else o.push([a, b]); } return o; }, len = l => l.reduce((s, [a, b]) => s + b - a, 0);
  let l = join([...own, ...old].map(x => [...x])); if (len(l) > 5400) l = join(own); if (len(l) > 5400) throw Error('Hay más de hora y media de voz en la línea de tiempo. Recorta antes el fragmento que quieres.');
  let p = 0; return l.map(([a, b]) => { const n = Math.ceil((b - a) * 48000), s = { a, b, n, p }; p += n; return s; });
}
export const pack = (blob, mode, segs) => new File([blob], JSON.stringify({ mode, segs }), { type: 'audio/wav' });
export async function enhanceVoice(m, mode, prog, signal) {
  if (!M.get(m.id)?.a) throw Error('No pude leer el sonido de este archivo.');
  const L = segments(m), N = L.reduce((s, k) => s + k.n, 0); if (!N) throw Error('Este archivo no suena en la línea de tiempo.');
  const r = await fetch(new URL('../vendor/voice-worker.js', import.meta.url)); if (!r.ok) throw Error('Revisa tu conexión a internet');
  const w = new Worker(URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }))); let rd = null;
  const ask = (msg, tr) => new Promise((ok, no) => { w.onmessage = ({ data }) => (data.error ? no(Error(data.error)) : ok(data)); w.onerror = e => no(Error(e.message || 'No se pudo iniciar la mejora')); w.postMessage(msg, tr || []); });
  try {
    await ask({ type: 'init', mode });
    for (const k of L) {
      rd = new Reader({ media: m.id, speed: 1 }, k.a, 48000);
      for (let p = 0; p < k.n; p += 96000) {
        if (signal.aborted) throw new DOMException('cancelado', 'AbortError');
        const n = Math.min(96000, k.n - p), d = await rd.read(n), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = (d.l(i) + d.r(i)) / 2; d.end(); await ask({ type: 'chunk', pcm: x }, [x.buffer]); prog(Math.min(.95, (k.p + p) / N * .95));
      }
      rd.close(); rd = null;
    }
    await ask({ type: 'chunk', pcm: new Float32Array(2400) });
    const { pcm } = await ask({ type: 'end', n: N }), b = pack(wav(pcm), mode, L.map(k => [k.a, k.b, k.p / 48000])); if (signal.aborted) throw new DOMException('cancelado', 'AbortError'); await attachVoz(m.id, b); return b;
  } finally { w.terminate(); rd?.close(); }
}
