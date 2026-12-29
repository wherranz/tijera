// Mejora de voz: quita ruido (RNNoise), limpia graves, da presencia, iguala el volumen y evita saturación.
import { Rnnoise } from '@shiguredo/rnnoise-wasm';
const SR = 48000, LAG = 960;                              // RNNoise entrega el sonido 960 muestras tarde
const bq = (type, f, q, g = 0) => {
  const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (g / 40); let b, a;
  if (type === 'hp') { b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; a = [1 + al, -2 * c, 1 - al]; }
  else if (type === 'pk') { b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]; }
  else { const r = 2 * Math.sqrt(A) * al; b = [A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r)]; a = [A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r]; }
  const [B0, B1, B2, A1, A2] = [b[0], b[1], b[2], a[1], a[2]].map(v => v / a[0]); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = B0 * x + B1 * x1 + B2 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y + 1e-20; return y; };
};
// Volumen percibido en LUFS (BS.1770 simplificado: ponderación K y puertas de silencio).
function loud(parts) {
  const f1 = bq('hs', 1681, .707, 4), f2 = bq('hp', 38, .5), e = []; let s = 0, n = 0;
  for (const p of parts) for (let i = 0; i < p.length; i++) { const v = f2(f1(p[i])); s += v * v; if (++n === 19200) { e.push(s / n); s = n = 0; } }
  const L = v => -.691 + 10 * Math.log10(v + 1e-12), avg = l => l.reduce((a, b) => a + b, 0) / l.length, a = e.filter(v => L(v) > -70); if (!a.length) return null;
  const g = L(avg(a)) - 10; return L(avg(a.filter(v => L(v) > g)));
}
let st = null, rn = null, K, parts, dry, left, hp, eq;
const FR = 480;
onmessage = async ({ data: d }) => {
  try {
    if (d.type === 'init') {
      rn ||= await Rnnoise.load(); st?.destroy(); st = rn.createDenoiseState(); parts = []; left = new Float32Array(0); dry = new Float32Array(LAG);
      K = d.mode === 'fuerte' ? { wet: 1, ratio: 4, mud: -3, air: 4 } : { wet: .88, ratio: 2.2, mud: -2, air: 2.5 };
      const a = bq('hp', 80, .707), b = bq('hp', 80, .707), c = bq('pk', 280, 1, K.mud), e = bq('pk', 3600, .8, K.air), g = bq('hs', 9000, .707, K.air * .6); hp = x => b(a(x)); eq = x => g(e(c(x)));
      return postMessage({ ok: 1 });
    }
    if (d.type === 'chunk') {
      const x = new Float32Array(left.length + d.pcm.length); x.set(left); x.set(d.pcm, left.length); const n = x.length - x.length % FR, out = new Float32Array(n), f = new Float32Array(FR);
      for (let i = 0; i < n; i++) x[i] = i < left.length ? x[i] : hp(x[i]); for (let i = Math.max(n, left.length); i < x.length; i++) x[i] = hp(x[i]);
      const dl = new Float32Array(LAG + n); dl.set(dry); dl.set(x.subarray(0, n), LAG);
      for (let i = 0; i < n; i += FR) { for (let j = 0; j < FR; j++) f[j] = x[i + j] * 32768; st.processFrame(f); for (let j = 0; j < FR; j++) out[i + j] = eq(f[j] / 32768 * K.wet + dl[i + j] * (1 - K.wet)); }
      dry = dl.slice(n); left = x.slice(n); parts.push(out); return postMessage({ ok: 1 });
    }
    // Final: volumen, compresor y límite.
    const L0 = loud(parts); let gain = 1;
    if (L0 != null) {
      const g0 = 10 ** (Math.min(36, -20 - L0) / 20), at = Math.exp(-1 / (SR * .006)), re = Math.exp(-1 / (SR * .14)); let env = 0;
      for (const p of parts) for (let i = 0; i < p.length; i++) { const v = p[i] * g0, a = Math.abs(v); env = a > env ? a + (env - a) * at : a + (env - a) * re; const over = 20 * Math.log10(env + 1e-9) + 20; p[i] = v * (over > 0 ? 10 ** (-over * (1 - 1 / K.ratio) / 20) : 1); }
      gain = 10 ** (Math.min(18, -16 - (loud(parts) ?? -16)) / 20);
    }
    const N = d.n, o = new Int16Array(N); let i = -LAG;
    for (const p of parts) for (let j = 0; j < p.length; j++, i++) if (i >= 0 && i < N) { let v = p[j] * gain; const a = Math.abs(v); if (a > .7) v = Math.sign(v) * (.7 + .19 * Math.tanh((a - .7) / .19)); o[i] = v * 32767; }
    parts = []; st.destroy(); st = null; postMessage({ ok: 1, pcm: o, from: L0 }, [o.buffer]);
  } catch (e) { postMessage({ error: String(e?.message || e) }); }
};
