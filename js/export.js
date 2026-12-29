// Exportación: recorre los fotogramas uno a uno, compone y codifica en el propio equipo.
import { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, VideoSampleSink, WavOutputFormat, canEncodeVideo, canEncodeAudio } from 'mediabunny';
import { S, M, RATIOS, total, end, mediaOf, srcTime } from './model.js';
import { plan, visuals, render } from './engine.js';
import { cutFrame, cutDone } from './fondo.js';
import { settled, mix, audible } from './media.js';

const aac = async () => { if (await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 })) return true; try { const m = await import('@mediabunny/aac-encoder'); m.registerAacEncoder(); return await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 }); } catch { return false; } };
export async function codecs(w, h, bitrate) {
  const o = { width: w, height: h, bitrate };
  if (await canEncodeVideo('avc', o)) return { ext: 'mp4', v: 'avc', a: (await aac()) ? 'aac' : 'opus' };
  for (const v of ['vp9', 'vp8']) if (await canEncodeVideo(v, o)) return { ext: 'webm', v, a: 'opus' };
  throw Error('Este navegador no puede crear video. Actualízalo, o usa Chrome, Edge, Firefox o Safari al día');
}
// Fuente de fotogramas de un clip: WebCodecs, o el reproductor del navegador si no puede.
export function frames(c, times) {
  const r = M.get(c.media), m = mediaOf(c);
  if (r.v) { const it = new VideoSampleSink(r.v).samplesAtTimestamps(times); let cur = null; return { async next() { const { value } = await it.next(); if (value) { cur?.close(); cur = value; } return cur && { w: cur.displayWidth, h: cur.displayHeight, draw: (x, a, b, w, h) => cur.draw(x, a, b, w, h) }; }, close() { cur?.close(); it.return?.(); } }; }
  const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.src = r.url; let i = 0;
  const seek = t => new Promise(ok => { const d = () => { clearTimeout(z); el.onseeked = null; ok(); }, z = setTimeout(d, 3000); el.onseeked = d; el.currentTime = t; });
  return { async next() { if (el.readyState < 1) await new Promise((ok, no) => { el.onloadeddata = ok; el.onerror = () => no(Error(`No pude leer «${m.name}»`)); el.load(); }); const t = times[i++]; if (Math.abs(el.currentTime - t) > .004 || i === 1) await seek(t); return { w: el.videoWidth, h: el.videoHeight, draw: (x, a, b, w, h) => x.drawImage(el, a, b, w, h) }; }, close() { el.removeAttribute('src'); el.load(); } };
}
// Qué calidad trae cada video, para no exportar por debajo del original.
const facts = new WeakMap();
async function fact(m) {
  const r = M.get(m.id); if (!r) return null; if (facts.has(r)) return facts.get(r);
  const s = await r.v?.computePacketStats?.(300).catch(() => null), all = r.file?.size * 8 / Math.max(.1, m.dur);
  const f = { fps: s?.averagePacketRate || 30, br: s?.averageBitrate || all || 0, all: all || 0, px: m.w * m.h, side: Math.min(m.w, m.h), k: /hevc|av1|vp9/.test(r.v?.codec || '') ? 1.5 : 1 }; facts.set(r, f); return f;
}
const known = c => { const m = mediaOf(c), o = m?.hd && S.P.media.find(q => q.id === m.hd.from), f = q => q && facts.get(M.get(q.id)); return { now: f(m), old: f(o) || f(m) }; };
// Opciones de salida según los videos usados: su resolución y sus fotogramas.
export async function startOpts() {
  const l = S.P.clips.filter(c => c.type === 'video'); for (const c of l) { const m = mediaOf(c); await fact(m); const o = m.hd && S.P.media.find(q => q.id === m.hd.from); if (o) await fact(o); }
  const F = l.map(c => known(c).now).filter(Boolean), side = Math.max(0, ...F.map(f => f.side)), r = Math.max(24, ...F.map(f => f.fps)), fps = !F.length ? 30 : [24, 25, 30, 50, 60].reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a));
  return { res: side >= 2000 ? 2160 : 1080, fps, quality: 1 };
}
const MAXB = 1.7e9;                                       // el archivo se arma en memoria
export function outInfo({ res, fps, quality }, dur = total(), ratio = S.P.ratio, from = null) {
  const [W, H] = RATIOS[ratio].map(v => Math.round(v * res / 1080 / 2) * 2), px = W * H; let b = px * fps * [.07, .15, .26][quality], same = 0, side = 0, len = 0;
  for (const c of S.P.clips) if (c.type === 'video') { const { now, old } = known(c); if (!now) continue; const d = from == null ? c.dur : Math.min(end(c), from + dur) - Math.max(c.start, from); if (d <= 0) continue; side = Math.max(side, now.side); len += d; same += old.all * d * c.speed / 8; if (quality) b = Math.max(b, ...[now, old].map(f => Math.min(f.br * f.k * Math.min(1, px / f.px), px * fps * .5) * (quality === 2 ? 1.3 : 1))); }
  const top = MAXB * 8 / Math.max(1, dur) - 192e3, tight = b > top; b = Math.round(tight ? Math.max(3e5, top) : b);
  return { W, H, bitrate: b, size: (b + 192e3) * dur / 8, same: len ? same * dur / Math.max(len, dur) : 0, tight, less: side >= 1080 && res < side * .9 };
}
export async function exportVideo({ res, fps, quality, onprog, signal, from = 0, to = total() }) {
  await settled();
  await startOpts(); to = Math.min(to, total()); const dur = to - from, { W, H, bitrate } = outInfo({ res, fps, quality }, dur, S.P.ratio, from), N = Math.max(1, Math.ceil(dur * fps - 1e-6));
  const cd = await codecs(W, H, bitrate);
  const need = new Map();
  for (let i = 0; i < N; i++) { const t = from + i / fps; for (const c of visuals(plan(t))) if (c.type === 'video') { if (!need.has(c)) need.set(c, []); need.get(c).push(Math.max(0, Math.min(mediaOf(c).dur - .01, srcTime(c, t)))); } }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { alpha: false });
  const out = new Output({ format: cd.ext === 'mp4' ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(), target: new BufferTarget() });
  const vs = new CanvasSource(cv, { codec: cd.v, bitrate, keyFrameInterval: 2 }); out.addVideoTrack(vs, { frameRate: fps });
  const snd = S.P.clips.some(audible) ? new AudioBufferSource({ codec: cd.a, bitrate: 192000 }) : null; if (snd) out.addAudioTrack(snd);
  await out.start();
  const au = snd && mix(to, 48000, null, from), src = new Map(), cur = new Map(); let at = 0;
  try {
    for (let i = 0; i < N; i++) {
      if (signal.aborted) throw new DOMException('cancelado', 'AbortError');
      const u = i / fps, t = from + u, ops = plan(t), vis = visuals(ops); cur.clear();
      for (const c of vis) {
        if (c.type === 'image') { const b = M.get(c.media).bmp; cur.set(c, b && { w: b.width, h: b.height, draw: (g, a, d, w, h) => g.drawImage(b, a, d, w, h) }); continue; }
        if (!src.has(c)) src.set(c, frames(c, need.get(c)));
        cur.set(c, await src.get(c).next());
      }
      for (const c of vis) if (c.fondo && cur.get(c)) cur.set(c, await cutFrame(c, cur.get(c), t));
      for (const [c, f] of src) if (!vis.includes(c)) { f.close(); src.delete(c); }
      render(x, W, H, t, c => cur.get(c), ops);
      while (au && at <= u) { const { value: v, done } = await au.next(); if (done) break; const b = new AudioBuffer({ length: v.L.length, numberOfChannels: 2, sampleRate: 48000 }); b.copyToChannel(v.L, 0); b.copyToChannel(v.R, 1); await snd.add(b); at = v.t + 1; }
      await vs.add(u, 1 / fps);
      if (i % 5 === 0) { onprog((i + 1) / N, cv); await new Promise(r => setTimeout(r)); }
    }
    await out.finalize(); onprog(1, cv);
    return { blob: new Blob([out.target.buffer], { type: 'video/' + cd.ext }), ext: cd.ext, W, H, dur };
  } catch (e) { await out.cancel().catch(() => {}); throw e; }
  finally { for (const f of src.values()) f.close(); cutDone(); }
}
// Solo el sonido, con la misma mezcla que el video.
export async function exportAudio({ fmt = 'm4a', from = 0, to = total(), onprog, signal }) {
  to = Math.min(to, total()); const wav = fmt === 'wav', dur = to - from; if (!wav && !await aac()) throw Error('Este navegador no puede crear M4A. Prueba con WAV.');
  const out = new Output({ format: wav ? new WavOutputFormat() : new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), snd = new AudioBufferSource(wav ? { codec: 'pcm-s16' } : { codec: 'aac', bitrate: 192000 });
  out.addAudioTrack(snd); await out.start();
  try {
    for await (const v of mix(to, 48000, null, from)) { if (signal?.aborted) throw new DOMException('cancelado', 'AbortError'); const b = new AudioBuffer({ length: v.L.length, numberOfChannels: 2, sampleRate: 48000 }); b.copyToChannel(v.L, 0); b.copyToChannel(v.R, 1); await snd.add(b); onprog?.(Math.min(1, (v.t + 1) / dur)); await new Promise(r => setTimeout(r)); }
    await out.finalize(); return { blob: new Blob([out.target.buffer], { type: wav ? 'audio/wav' : 'audio/mp4' }), ext: wav ? 'wav' : 'm4a', dur };
  } catch (e) { await out.cancel().catch(() => {}); throw e; }
}
