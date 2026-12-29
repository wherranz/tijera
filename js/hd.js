// Mejora de imagen con IA (WebSR en la tarjeta gráfica): crea una versión HD del trozo de video que se usa.
import { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, VideoSampleSink } from 'mediabunny';
import * as Mo from './model.js';
import { codecs, frames } from './export.js';
import { Reader } from './media.js';
const { S, M } = Mo, root = new URL('../', import.meta.url).href;
export const NETS = { rapida: { n: 'Rápida', net: 'websr/cnn-l' }, media: { n: 'Equilibrada (IA)', net: 'websr/gan-s' }, maxima: { n: 'Máxima (IA)', net: 'realesrgan/x4v3' } };
let lib = null; const weights = {};
async function engine() {
  if (!navigator.gpu) throw Error('Este navegador no puede usar la tarjeta gráfica. Abre Tijera en Chrome o Edge actualizado.');
  lib ||= (await import('../vendor/websr.js')).default;
  const g = await lib.initWebGPU(); if (!g) throw Error('No encontré una tarjeta gráfica compatible en este equipo.'); return g;
}
// Tamaños posibles: lo pequeño sube a 1080p; lo que ya es HD se limpia en su tamaño; todo puede ir a 4K.
export const goals = m => { const s = Math.min(m.w, m.h); return s < 1080 ? { 1080: 'Full HD (1080p)', 2160: '4K (2160p)' } : s < 2160 ? { [s]: `Mismo tamaño, más limpio (${s}p)`, 2160: '4K (2160p)' } : { 2160: 'Mismo tamaño, más limpio (4K)' }; };
export const kinds = (m, goal) => Object.fromEntries(Object.entries(NETS).filter(([k]) => k !== 'rapida' || goal > Math.min(m.w, m.h)).map(([k, v]) => [k, v.n]));
export const outSize = (w, h, goal) => { const k = goal / Math.min(w, h), e = v => Math.round(v * k / 2) * 2; return [e(w), e(h)]; };
// Devuelve una función que mejora un fotograma: dibujo → lienzo al tamaño elegido.
// Si el original ya es grande se reduce antes de la red: así la IA quita ruido y bloques en vez de conservarlos.
export async function upscaler(kind, w, h, goal) {
  // Cada mejora usa su propio dispositivo, así al cerrarla se libera toda su memoria.
  const g = await engine(), [W, H] = outSize(w, h, goal); let lost = false; g.lost.then(() => { lost = true; });
  if (!weights[kind]) { const r = await fetch(root + 'models/hd/' + kind + '.bin'); if (!r.ok) throw Error('Revisa tu conexión a internet'); weights[kind] = await r.arrayBuffer(); }
  const sr = new lib({ network_name: NETS[kind].net, weights: lib.parseBinaryWeights(weights[kind]), gpu: g, outputFormat: 'rgba8unorm', outputResolution: { width: W, height: H }, ...(w * 2 / W > 1.05 ? { inputScale: w * 2 / W } : {}), tier: { tier: 2, isMobile: matchMedia('(pointer:coarse)').matches } });
  const tex = g.createTexture({ size: [W, H], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING });
  const row = Math.ceil(W * 4 / 256) * 256, buf = g.createBuffer({ size: row * H, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  const src = new OffscreenCanvas(w, h), sx = src.getContext('2d'), big = new OffscreenCanvas(W, H), bx = big.getContext('2d'), img = new ImageData(W, H);
  return {
    W, H,
    async run(draw, x, force) {
      if (lost) throw Error('La tarjeta gráfica dejó de responder. Prueba con la calidad Rápida.');
      draw(sx, 0, 0, w, h); const bm = await createImageBitmap(src); await sr.render(bm, { output: tex }); bm.close();
      const e = g.createCommandEncoder(); e.copyTextureToBuffer({ texture: tex }, { buffer: buf, bytesPerRow: row }, [W, H]); g.queue.submit([e.finish()]); await buf.mapAsync(GPUMapMode.READ);
      const a = new Uint8Array(buf.getMappedRange()); if (row === W * 4) img.data.set(a); else for (let y = 0; y < H; y++) img.data.set(a.subarray(y * row, y * row + W * 4), y * W * 4); buf.unmap();
      x.globalAlpha = 1; if (force < 1) { x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, W, H); x.globalAlpha = force; bx.putImageData(img, 0, 0); x.drawImage(big, 0, 0); x.globalAlpha = 1; } else x.putImageData(img, 0, 0);
    },
    close() { lost = true; sr.destroy(); },
  };
}
// Trozo del archivo que usan los clips, con un segundo de margen por si se alargan.
export function used(m) {
  const l = S.P.clips.filter(c => c.media === m.id && c.type === 'video'); if (!l.length) return [0, m.dur];
  let a = Math.max(0, Math.min(...l.map(c => c.in)) - 1), b = Math.min(m.dur, Math.max(...l.map(c => c.in + c.dur * c.speed)) + 1); if (b - a > m.dur * .9) { a = 0; b = m.dur; } return [a, b];
}
export async function grab(m, t) { const f = frames({ media: m.id }, [Math.max(0, Math.min(m.dur - .05, t))]), s = await f.next(); if (!s) { f.close(); throw Error('No pude leer ese momento del video.'); } const c = new OffscreenCanvas(m.w, m.h); s.draw(c.getContext('2d'), 0, 0, m.w, m.h); f.close(); return c; }
export async function rate(m) { const s = await M.get(m.id).v?.computePacketStats?.(100).catch(() => null); return s?.averagePacketRate || 30; }
export async function makeHD(m, { kind, force, goal, onprog, signal }) {
  const r = M.get(m.id); if (!r.v) throw Error('El navegador no puede leer este video fotograma a fotograma.');
  const [a, b] = used(m), dur = b - a, up = await upscaler(kind, m.w, m.h, goal), { W, H } = up, bitrate = goal > 1440 ? 40e6 : 16e6; if (bitrate / 8 * dur > 1.6e9) { up.close(); throw Error(`El trozo es demasiado largo. Recórtalo a menos de ${goal > 1440 ? 5 : 13} minutos.`); }
  const cd = await codecs(W, H, bitrate), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { alpha: false });
  const out = new Output({ format: cd.ext === 'mp4' ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(), target: new BufferTarget() }), vs = new CanvasSource(cv, { codec: cd.v, bitrate, keyFrameInterval: 1 }); out.addVideoTrack(vs);
  const snd = r.a ? new AudioBufferSource({ codec: cd.a, bitrate: 192000 }) : null; if (snd) out.addAudioTrack(snd); await out.start();
  const rd = snd && new Reader({ media: m.id, speed: 1 }, a, 48000), N = Math.round(dur * 48000); let p = 0;
  const audio = async to => { while (rd && p < N && p / 48000 <= to) { const n = Math.min(48000, N - p), d = await rd.read(n), q = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: 48000 }), L = q.getChannelData(0), R = q.getChannelData(1); for (let i = 0; i < n; i++) { L[i] = d.l(i); R[i] = d.r(i); } d.end(); await snd.add(q); p += n; } };
  try {
    let last = -1, n = 0;
    for await (const s of new VideoSampleSink(r.v).samples(a, b)) {
      try {
        if (signal.aborted) throw new DOMException('cancelado', 'AbortError');
        const t = Math.max(0, s.timestamp - a); if (t <= last) continue; await audio(t); await up.run((g, X, Y, w, h) => s.draw(g, X, Y, w, h), x, force); await vs.add(t, Math.max(.001, Math.min(s.duration || 1 / 30, dur - t))); last = t; onprog(Math.min(1, (t + s.duration) / dur), cv, ++n);
      } finally { s.close(); }
    }
    if (last < 0) throw Error('No pude leer los fotogramas.'); await audio(Infinity); await out.finalize();
    return { file: new File([out.target.buffer], m.name.replace(/\.[^.]+$/, '') + (goal > 1440 ? ' 4K.' : ' HD.') + cd.ext, { type: 'video/' + cd.ext }), off: a };
  } catch (e) { await out.cancel().catch(() => {}); throw e; } finally { up.close(); rd?.close(); }
}
// Pasa los clips de un archivo a otro; off es dónde empieza el nuevo dentro del viejo.
export function swapMedia(from, to, off) {
  for (const c of S.P.clips) if (c.media === from && c.type === 'video') { c.media = to; c.in = Math.max(0, c.in - off); for (const q of c.lay?.crops || []) for (const k of q.k || []) k.t -= off; }
}
