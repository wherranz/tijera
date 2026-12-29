// Exportación: recorre los fotogramas uno a uno, compone y codifica en el propio equipo.
import { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, VideoSampleSink, canEncodeVideo, canEncodeAudio } from 'mediabunny';
import { S, M, RATIOS, total, mediaOf, srcTime } from './model.js';
import { plan, visuals, render } from './engine.js';
import { settled, mix, audible } from './media.js';

export async function codecs(w, h, bitrate) {
  const o = { width: w, height: h, bitrate };
  const aac = async () => { if (await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 })) return true; try { const m = await import('@mediabunny/aac-encoder'); m.registerAacEncoder(); return await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 }); } catch { return false; } };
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
export async function exportVideo({ res, fps, quality, onprog, signal }) {
  await settled();
  const k = res / 1080, [W, H] = RATIOS[S.P.ratio].map(v => Math.round(v * k / 2) * 2), dur = total(), N = Math.max(1, Math.ceil(dur * fps - 1e-6));
  const bitrate = Math.round(W * H * fps * [.07, .11, .18][quality]), cd = await codecs(W, H, bitrate);
  const need = new Map();
  for (let i = 0; i < N; i++) { const t = i / fps; for (const c of visuals(plan(t))) if (c.type === 'video') { if (!need.has(c)) need.set(c, []); need.get(c).push(Math.max(0, Math.min(mediaOf(c).dur - .01, srcTime(c, t)))); } }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { alpha: false });
  const out = new Output({ format: cd.ext === 'mp4' ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(), target: new BufferTarget() });
  const vs = new CanvasSource(cv, { codec: cd.v, bitrate, keyFrameInterval: 2 }); out.addVideoTrack(vs, { frameRate: fps });
  const snd = S.P.clips.some(audible) ? new AudioBufferSource({ codec: cd.a, bitrate: 192000 }) : null; if (snd) out.addAudioTrack(snd);
  await out.start();
  const au = snd && mix(dur, 48000), src = new Map(), cur = new Map(); let at = 0;
  try {
    for (let i = 0; i < N; i++) {
      if (signal.aborted) throw new DOMException('cancelado', 'AbortError');
      const t = i / fps, ops = plan(t), vis = visuals(ops); cur.clear();
      for (const c of vis) {
        if (c.type === 'image') { const b = M.get(c.media).bmp; cur.set(c, b && { w: b.width, h: b.height, draw: (g, a, d, w, h) => g.drawImage(b, a, d, w, h) }); continue; }
        if (!src.has(c)) src.set(c, frames(c, need.get(c)));
        cur.set(c, await src.get(c).next());
      }
      for (const [c, f] of src) if (!vis.includes(c)) { f.close(); src.delete(c); }
      render(x, W, H, t, c => cur.get(c), ops);
      while (au && at <= t) { const { value: v, done } = await au.next(); if (done) break; const b = new AudioBuffer({ length: v.L.length, numberOfChannels: 2, sampleRate: 48000 }); b.copyToChannel(v.L, 0); b.copyToChannel(v.R, 1); await snd.add(b); at = v.t + 1; }
      await vs.add(t, 1 / fps);
      if (i % 5 === 0) { onprog((i + 1) / N, cv); await new Promise(r => setTimeout(r)); }
    }
    await out.finalize(); onprog(1, cv);
    return { blob: new Blob([out.target.buffer], { type: 'video/' + cd.ext }), ext: cd.ext, W, H };
  } catch (e) { await out.cancel().catch(() => {}); throw e; }
  finally { for (const f of src.values()) f.close(); }
}
