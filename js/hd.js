// Mejora de imagen con IA (WebSR en la tarjeta gráfica, con WebGPU o WebGL; si no hay ninguna, un método sin IA): crea una versión HD del trozo de video que se usa.
import { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, VideoSampleSink } from 'mediabunny';
import * as Mo from './model.js';
import { codecs, frames } from './export.js';
import { Reader } from './media.js';
const { S, M } = Mo, root = new URL('../', import.meta.url).href;
export const NETS = { rapida: { n: 'Rápida', net: 'websr/cnn-l' }, media: { n: 'Equilibrada (IA)', net: 'websr/gan-s' }, maxima: { n: 'Máxima (IA)', net: 'realesrgan/x4v3' }, basica: { n: 'Básica (sin IA, muy ligera)' } };
let lib = null, glib = null, mode = null; const weights = {};
// Qué puede usar este equipo: 'gpu' (WebGPU), 'gl' (WebGL) o 'js' (sin aceleración).
export async function backend() {
  if (mode) return mode;
  try { if (navigator.gpu) { lib = (await import('../vendor/websr.js')).default; const g = await lib.initWebGPU(); if (g) { g.destroy(); return mode = 'gpu'; } } } catch (e) { console.warn(e); }
  return noGpu();
}
// Si WebGPU falla en marcha se pasa a WebGL, y si no, al método sin IA.
export async function noGpu() {
  if (mode !== 'gl') try { glib = (await import('../vendor/websr-gl.js')).default; if (glib.initWebGL()) return mode = 'gl'; } catch (e) { console.warn(e); }
  return mode = 'js';
}
// Tamaños posibles: lo pequeño sube a 1080p; lo que ya es HD se limpia en su tamaño; todo puede ir a 4K.
export const goals = m => { const s = Math.min(m.w, m.h); return s < 1080 ? { 1080: 'Full HD (1080p)', 2160: '4K (2160p)' } : s < 2160 ? { [s]: `Mismo tamaño, más limpio (${s}p)`, 2160: '4K (2160p)' } : { 2160: 'Mismo tamaño, más limpio (4K)' }; };
export const kinds = (m, goal) => Object.fromEntries(Object.entries(NETS).filter(([k]) => k === 'basica' || (mode !== 'js' && (k !== 'rapida' || goal > Math.min(m.w, m.h)) && (k !== 'media' || mode === 'gpu'))).map(([k, v]) => [k, v.n]));
export const outSize = (w, h, goal) => { const k = goal / Math.min(w, h), e = v => Math.round(v * k / 2) * 2; return [e(w), e(h)]; };
// Devuelve una función que mejora un fotograma: dibujo → lienzo al tamaño elegido.
// Si el original ya es grande se reduce antes de la red: así la IA quita ruido y bloques en vez de conservarlos.
async function load(f) { if (!weights[f]) { const r = await fetch(root + 'models/hd/' + f + '.bin'); if (!r.ok) throw Error('Revisa tu conexión a internet'); weights[f] = await r.arrayBuffer(); } return weights[f]; }
export const upscaler = (kind, w, h, goal) => (kind === 'basica' || mode === 'js' ? plain(w, h, goal) : mode === 'gl' ? glNet(kind, w, h, goal) : gpuNet(kind, w, h, goal));
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const blend = (x, src, big, W, H, force) => { x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; if (force < 1) { x.drawImage(src, 0, 0, W, H); x.globalAlpha = force; } x.drawImage(big, 0, 0); x.globalAlpha = 1; };
async function glNet(kind, w, h, goal) {
  const [W, H] = outSize(w, h, goal), big = canvas(W, H), gl = big.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw Error('La tarjeta gráfica no responde.');
  let lost = false; big.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  const f = kind === 'maxima' ? 'maxima' : glib.supportsNetwork('websr/cnn-m', gl) ? 'cnn-m' : 'cnn-s';
  const sr = new glib({ network_name: kind === 'maxima' ? NETS.maxima.net : 'websr/' + f, weights: glib.parseBinaryWeights(await load(f)), canvas: big, gl, outputResolution: { width: W, height: H }, tier: { tier: 1, isMobile: matchMedia('(pointer:coarse)').matches }, ...(w * 2 / W > 1.05 ? { inputScale: w * 2 / W } : {}) });
  const src = canvas(w, h), sx = src.getContext('2d'), px = new Uint8Array(4);
  return {
    W, H,
    async run(draw, x, force) {
      draw(sx, 0, 0, w, h); const bm = await createImageBitmap(src); await sr.render(bm); bm.close(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (lost || gl.isContextLost()) throw Error('La tarjeta gráfica dejó de responder. Prueba con una calidad más ligera.'); blend(x, src, big, W, H, force);
    },
    close() { try { sr.destroy(); } catch { } gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
// Sin IA: amplía con suavizado y realza los bordes en el brillo, dejando quieto el ruido fino.
async function plain(w, h, goal) {
  const [W, H] = outSize(w, h, goal), src = canvas(w, h), sx = src.getContext('2d'), big = canvas(W, H), bx = big.getContext('2d', { willReadFrequently: true }), Y = new Float32Array(W * H), r = Math.max(1, Math.min(4, Math.round(W / w)));
  return {
    W, H,
    async run(draw, x, force) {
      draw(sx, 0, 0, w, h); bx.imageSmoothingQuality = 'high'; bx.drawImage(src, 0, 0, W, H); const im = bx.getImageData(0, 0, W, H), d = im.data;
      for (let i = 0, j = 0; i < Y.length; i++, j += 4) Y[i] = d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114;
      for (let y = r; y < H - r; y++) for (let q = r, i = y * W + r; q < W - r; q++, i++) { let e = Y[i] - (Y[i - r] + Y[i + r] + Y[i - r * W] + Y[i + r * W]) * .25; const a = e < 0 ? -e : e; if (a < 1.5) continue; e *= 1.6 * Math.min(1, (a - 1.5) / 4); e = e > 28 ? 28 : e < -28 ? -28 : e; const j = i * 4; d[j] += e; d[j + 1] += e; d[j + 2] += e; }
      bx.putImageData(im, 0, 0); blend(x, src, big, W, H, force); await new Promise(ok => setTimeout(ok));
    },
    close() { big.width = src.width = 1; },
  };
}
async function gpuNet(kind, w, h, goal) {
  // Cada mejora usa su propio dispositivo, así al cerrarla se libera toda su memoria.
  const g = await lib.initWebGPU(), [W, H] = outSize(w, h, goal); let lost = false; g.lost.then(() => { lost = true; });
  if (!g) throw Error('La tarjeta gráfica no responde.');
  const sr = new lib({ network_name: NETS[kind].net, weights: lib.parseBinaryWeights(await load(kind)), gpu: g, outputFormat: 'rgba8unorm', outputResolution: { width: W, height: H }, ...(w * 2 / W > 1.05 ? { inputScale: w * 2 / W } : {}), tier: { tier: 2, isMobile: matchMedia('(pointer:coarse)').matches } });
  const tex = g.createTexture({ size: [W, H], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING });
  const row = Math.ceil(W * 4 / 256) * 256, buf = g.createBuffer({ size: row * H, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  const src = new OffscreenCanvas(w, h), sx = src.getContext('2d'), big = new OffscreenCanvas(W, H), bx = big.getContext('2d'), img = new ImageData(W, H);
  return {
    W, H,
    async run(draw, x, force) {
      if (lost) throw Error('La tarjeta gráfica dejó de responder. Prueba con una calidad más ligera.');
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
// Fotogramas leídos con el reproductor, cuando el navegador no los da uno a uno.
async function* steps(m, a, b) { const n = Math.ceil((b - a) * 30), f = frames({ media: m.id }, Array.from({ length: n }, (_, i) => a + i / 30)); try { for (let i = 0; i < n; i++) { const s = await f.next(); if (s) yield { timestamp: a + i / 30, duration: 1 / 30, draw: s.draw, close() { } }; } } finally { f.close(); } }
export async function makeHD(m, { kind, force, goal, onprog, signal }) {
  const r = M.get(m.id);
  const [a, b] = used(m), dur = b - a, up = await upscaler(kind, m.w, m.h, goal), { W, H } = up, bitrate = goal > 1440 ? 40e6 : 16e6; if (bitrate / 8 * dur > 1.6e9) { up.close(); throw Error(`El trozo es demasiado largo. Recórtalo a menos de ${goal > 1440 ? 5 : 13} minutos.`); }
  const cd = await codecs(W, H, bitrate), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { alpha: false });
  const out = new Output({ format: cd.ext === 'mp4' ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(), target: new BufferTarget() }), vs = new CanvasSource(cv, { codec: cd.v, bitrate, keyFrameInterval: 1 }); out.addVideoTrack(vs);
  const snd = r.a ? new AudioBufferSource({ codec: cd.a, bitrate: 192000 }) : null; if (snd) out.addAudioTrack(snd); await out.start();
  const rd = snd && new Reader({ media: m.id, speed: 1 }, a, 48000), N = Math.round(dur * 48000); let p = 0;
  const audio = async to => { while (rd && p < N && p / 48000 <= to) { const n = Math.min(48000, N - p), d = await rd.read(n), q = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: 48000 }), L = q.getChannelData(0), R = q.getChannelData(1); for (let i = 0; i < n; i++) { L[i] = d.l(i); R[i] = d.r(i); } d.end(); await snd.add(q); p += n; } };
  try {
    let last = -1, n = 0;
    for await (const s of r.v ? new VideoSampleSink(r.v).samples(a, b) : steps(m, a, b)) {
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
  for (const c of S.P.clips) if (c.media === from && c.type === 'video') { c.media = to; for (const k of c.kf || []) k.t -= off; c.in = Math.max(0, c.in - off); for (const q of c.lay?.crops || []) for (const k of q.k || []) k.t -= off; }
  for (const w of S.P.extra || []) if (w.m === from) { w.m = to; w.t -= off; }
}
