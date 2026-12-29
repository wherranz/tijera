// Mejora de voz de un archivo: crea una pista limpia que sustituye al sonido original donde se active.
import { M } from './model.js';
import { Reader, attachVoz } from './media.js';
export const wav = (pcm, rate = 48000) => { const h = new DataView(new ArrayBuffer(44)), t = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0))), n = pcm.byteLength; t(0, 'RIFF'); h.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); t(36, 'data'); h.setUint32(40, n, true); return new Blob([h, pcm], { type: 'audio/wav' }); };
export async function enhanceVoice(m, mode, prog, signal) {
  if (!M.get(m.id)?.a) throw Error('No pude leer el sonido de este archivo.');
  if (m.dur > 5400) throw Error('Este archivo dura más de hora y media. Recórtalo antes.');
  const r = await fetch(new URL('../vendor/voice-worker.js', import.meta.url)); if (!r.ok) throw Error('Revisa tu conexión a internet');
  const w = new Worker(URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }))), rd = new Reader({ media: m.id, speed: 1 }, 0, 48000);
  const ask = (msg, tr) => new Promise((ok, no) => { w.onmessage = ({ data }) => (data.error ? no(Error(data.error)) : ok(data)); w.onerror = e => no(Error(e.message || 'No se pudo iniciar la mejora')); w.postMessage(msg, tr || []); });
  try {
    await ask({ type: 'init', mode }); const N = Math.ceil(m.dur * 48000), step = 96000;
    for (let p = 0; p < N + 2400; p += step) {
      if (signal.aborted) throw new DOMException('cancelado', 'AbortError');
      const d = await rd.read(step), x = new Float32Array(step); for (let i = 0; i < step; i++) x[i] = (d.l(i) + d.r(i)) / 2; d.end(); await ask({ type: 'chunk', pcm: x }, [x.buffer]); prog(Math.min(.95, p / N * .95));
    }
    const { pcm } = await ask({ type: 'end', n: N }), b = wav(pcm); if (signal.aborted) throw new DOMException('cancelado', 'AbortError'); await attachVoz(m.id, b); return b;
  } finally { w.terminate(); rd.close(); }
}
