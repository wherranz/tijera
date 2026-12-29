// Detección de caras (YuNet) dentro del navegador. Se empaqueta en vendor/face-worker.js con build.sh
import * as ort from 'onnxruntime-web/webgpu';
const N = 640; let ses = null, seg = null; const last = new Map();
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
ort.env.logLevel = 'error';
const bin = async u => { const r = await fetch(u); if (!r.ok) throw Error('Revisa tu conexión a internet'); return r.arrayBuffer(); };
onmessage = async ({ data: d }) => {
  try {
    if (d.type === 'init') {
      const [w, m] = await Promise.all([bin(d.base + 'vendor/ort.wasm'), bin(d.base + 'models/caras.bin')]);
      ort.env.wasm.wasmBinary = w; ses = await ort.InferenceSession.create(new Uint8Array(m), { executionProviders: ['wasm'] }); return postMessage({ ok: 1 });
    }
    // Recorte de personas (PP-HumanSeg): devuelve una imagen de 192 × 192 con la opacidad.
    if (d.type === 'initseg') {
      const r = await fetch(d.base + 'models/persona.bin'); if (!r.ok) throw Error('Revisa tu conexión a internet');
      const [w, m] = await Promise.all([bin(d.base + 'vendor/ort.wasm'), new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()]);
      ort.env.wasm.wasmBinary = w; seg = await ort.InferenceSession.create(new Uint8Array(m), { executionProviders: ['wasm'] }); return postMessage({ ok: 1 });
    }
    if (d.type === 'seg') {
      const n = 192 * 192, f = new Float32Array(3 * n), px = d.px; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) f[c * n + i] = px[i * 4 + c] / 127.5 - 1;
      const o = (await seg.run({ [seg.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, 192, 192]) }))[seg.outputNames[0]].data, p = last.get(d.key), near = p && Math.abs(d.t - p.t) < .15 && d.t !== p.t, a = new Float32Array(n), out = new Uint8ClampedArray(n * 4);
      // Se mezcla un poco con el fotograma anterior para que el borde no tiemble.
      for (let i = 0; i < n; i++) { let v = o[n + i]; if (near) v = v * .72 + p.a[i] * .28; a[i] = v; v = Math.max(0, Math.min(1, (v - .3) / .5)); out[i * 4 + 3] = v * v * (3 - 2 * v) * 255; }
      if (last.size > 8) last.clear(); last.set(d.key, { t: d.t, a }); return postMessage({ ok: 1, a: out.buffer }, [out.buffer]);
    }
    const { px, w, h } = d, f = new Float32Array(3 * N * N), A = N * N;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = y * N + x; f[o] = px[i + 2]; f[A + o] = px[i + 1]; f[2 * A + o] = px[i]; }
    const r = await ses.run({ [ses.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, N, N]) }), out = [];
    for (const s of [8, 16, 32]) {
      const c = r['cls_' + s].data, o = r['obj_' + s].data, b = r['bbox_' + s].data, k = r['kps_' + s].data, n = N / s;
      for (let i = 0; i < n * n; i++) {
        const p = Math.sqrt(Math.max(0, Math.min(1, c[i])) * Math.max(0, Math.min(1, o[i]))); if (p < .7) continue;
        const X = i % n, Y = i / n | 0, bw = Math.exp(b[i * 4 + 2]) * s, bh = Math.exp(b[i * 4 + 3]) * s;
        out.push({ p, x: (X + b[i * 4]) * s, y: (Y + b[i * 4 + 1]) * s, w: bw, h: bh, k: Array.from({ length: 10 }, (_, j) => (k[i * 10 + j] + (j % 2 ? Y : X)) * s) });
      }
    }
    out.sort((a, b) => b.p - a.p); const keep = [];
    for (const a of out) if (!keep.some(b => { const iw = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2), ih = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2); return iw > 0 && ih > 0 && iw * ih / (a.w * a.h + b.w * b.h - iw * ih) > .3; })) keep.push(a);
    postMessage({ ok: 1, faces: keep.slice(0, 12).map(a => ({ p: a.p, x: a.x / w, y: a.y / h, w: a.w / w, h: a.h / h, k: a.k.map((v, j) => v / (j % 2 ? h : w)) })) });
  } catch (e) { postMessage({ error: String(e?.message || e) }); }
};
