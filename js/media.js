// Importar archivos, reproducir en vivo y mezclar el audio para exportar o transcribir.
import { cutLive } from './fondo.js';
import { Input, ALL_FORMATS, BlobSource, AudioBufferSink, CanvasSink } from 'mediabunny';
import { S, M, uid, end, mediaOf, trackOf, srcTime, transWindow } from './model.js';
import { envelope, plan, visuals } from './engine.js';

export const PPS = 50;                                    // picos de onda por segundo
const elt = (tag, src) => { const e = document.createElement(tag); e.preload = 'auto'; e.playsInline = true; e.src = src; return e; };

export async function importFile(file) {
  const type = file.type || '', name = file.name || 'archivo';
  if (type.startsWith('image/')) {
    const img = await createImageBitmap(file).catch(() => { throw Error('No pude abrir esa imagen'); });
    const m = { id: uid('m'), name, kind: 'image', w: img.width, h: img.height, dur: 0, hasAudio: false };
    attach(m, file); return m;
  }
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const v = await input.getPrimaryVideoTrack().catch(() => null), a = await input.getPrimaryAudioTrack().catch(() => null);
    if (!v && !a) throw 0;
    const dur = await input.computeDuration();
    return attach({ id: uid('m'), name, kind: v ? 'video' : 'audio', w: v ? await v.getDisplayWidth() : 0, h: v ? await v.getDisplayHeight() : 0, dur, hasAudio: !!a }, file);
  } catch (e) { throw Error('El navegador no reconoce este formato. Prueba con MP4, MOV, WebM, MP3 o WAV'); }
  finally { input.dispose?.(); }
}
export function attach(m, file) { M.set(m.id, { file, url: URL.createObjectURL(file), peaks: null, thumbs: [], prog: 0 }); return m; }

// Pista de voz mejorada de un archivo (ver voice.js). Solo lleva los tramos usados: el nombre guarda
// el modo y los tramos [desde, hasta, posición en la pista]. Sin esos datos, cubre el archivo entero.
export async function attachVoz(id, file) {
  const r = M.get(id); if (!r) return; const a = await new Input({ formats: ALL_FORMATS, source: new BlobSource(file) }).getPrimaryAudioTrack();
  let i = {}; try { i = JSON.parse(file.name); } catch { }
  if (r.voz) URL.revokeObjectURL(r.voz.url); r.voz = { file, a, url: URL.createObjectURL(file), mode: i.mode, segs: i.segs || [[0, Infinity, 0]] };
}
const seg = c => M.get(c.media)?.voz?.segs.find(([a, b]) => a <= c.in + .05 && b >= Math.min(mediaOf(c).dur, c.in + c.dur * c.speed) - .05);
export const vozOk = c => !!seg(c);
// Pista mejorada del clip y cuánto hay que correr el tiempo dentro de ella. Si el clip se sale de lo mejorado, nada.
const clean = c => { const s = c.voz && seg(c); return s ? { ...M.get(c.media).voz, d: s[2] - s[0] } : null; };

// Trozos de sonido desde un instante. Donde el navegador no descodifica audio por partes se usa el archivo ya descodificado entero.
async function* slices(b, from) {
  const sr = b.sampleRate; for (let p = Math.max(0, Math.floor(from * sr)); p < b.length; p += sr) { const n = Math.min(sr, b.length - p); yield { timestamp: p / sr, buffer: { sampleRate: sr, length: n, numberOfChannels: b.numberOfChannels, getChannelData: c => b.getChannelData(c).subarray(p, p + n) } }; }
}
const buffers = (a, from = 0) => (a.whole ? slices(a.whole, from) : new AudioBufferSink(a).buffers(from));
async function whole(file) { if (file.size > 1.5e9) throw Error('archivo demasiado grande'); return { whole: await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await file.arrayBuffer()) }; }
// ¿Puede el reproductor del navegador mostrar este video?
const plays = url => new Promise(ok => { const v = document.createElement('video'), z = setTimeout(() => ok(true), 8000), f = r => { clearTimeout(z); v.removeAttribute('src'); ok(r); }; v.muted = true; v.preload = 'auto'; v.onloadeddata = () => f(v.videoWidth > 0); v.onerror = () => f(false); v.src = url; });

// Ondas y miniaturas, en segundo plano.
// Espera a que se sepa qué imagen y qué sonido tiene cada archivo: recién abierto un proyecto, aún no se sabe.
export const settled = () => Promise.all([...M.values()].map(r => r.busy));
export async function analyse(m, tick) {
  const r = M.get(m.id); let free; r.busy = new Promise(ok => { free = ok; });
  try { return await study(m, r, tick, free); } finally { free(); }
}
async function study(m, r, tick, free) {
  if (m.kind === 'image') { r.bmp = await createImageBitmap(r.file); r.thumbs = [{ t: 0, c: r.bmp }]; tick(); return; }
  const input = r.input = new Input({ formats: ALL_FORMATS, source: new BlobSource(r.file) });
  const v = m.kind === 'video' && await input.getPrimaryVideoTrack(), a = m.hasAudio && await input.getPrimaryAudioTrack();
  r.v = v && await v.canDecode().catch(() => false) ? v : null;
  r.a = a && await a.canDecode().catch(() => false) ? a : a && await whole(r.file).catch(e => { console.warn(e); return null; });
  free();
  if (v && !r.v && !await plays(r.url)) player.onbad(`Este navegador no puede leer la imagen de «${m.name}». Prueba con otro navegador o convierte el video a MP4 (H.264).`);
  if (a && !r.a) player.onbad(`Este navegador no puede leer el sonido de «${m.name}».`);
  const film = async () => {
    if (!r.v) return;
    const n = Math.min(60, Math.max(2, Math.ceil(m.dur / 1.5))), ts = Array.from({ length: n }, (_, i) => (i + .5) * m.dur / n);
    let i = 0;
    for await (const w of new CanvasSink(r.v, { height: 96, width: Math.max(2, Math.round(96 * m.w / m.h)), fit: 'fill' }).canvasesAtTimestamps(ts)) { if (w) r.thumbs.push({ t: ts[i], c: w.canvas }); i++; if (i % 4 === 0 || i === n) tick(); }
  };
  const wave = async () => {
    if (!r.a) return;
    const pk = new Uint8Array(Math.ceil(m.dur * PPS) + 2); r.peaks = pk; let last = 0;
    for await (const { buffer, timestamp } of buffers(r.a)) {
      const d = buffer.getChannelData(0), sr = buffer.sampleRate;
      for (let i = 0; i < d.length; i += 4) { const k = (timestamp + i / sr) * PPS | 0, q = Math.min(255, Math.abs(d[i]) * 255); if (k >= 0 && k < pk.length && q > pk[k]) pk[k] = q; }
      r.prog = Math.min(1, timestamp / m.dur);
      if (performance.now() - last > 250) { last = performance.now(); tick(); }
    }
    r.prog = 1; tick();
  };
  await Promise.all([film().catch(console.warn), wave().catch(console.warn)]);
}

// ---- Audio: qué suena y con qué ganancia ----
export function audible(c) {
  const m = c.media && mediaOf(c); if (!m || !m.hasAudio || trackOf(c)?.mute) return false;
  return c.type === 'audio' || (c.type === 'video' && !c.silent);
}
// Tramo sonoro del clip, estirado en las transiciones para que las voces se crucen.
export function span(c) {
  let s = c.start, e = end(c), fi = 0, fo = 0;
  if (c.type === 'video') {
    const w = transWindow(c); if (w) { s = w.s; fi = w.d; }
    for (const k of S.P.clips) if (k.trans && k.track === c.track && k !== c) { const q = transWindow(k); if (q.a === c) { e = q.e; fo = q.d; } }
  }
  const m = mediaOf(c);
  return { s: Math.max(s, c.start - c.in / c.speed), e: Math.min(e, c.start + (m.dur - c.in) / c.speed), s0: s, e0: e, fi, fo };
}
// ---- La música baja cuando alguien habla ----
// c.duck es cuánto baja (0 a 1). Se considera voz todo lo demás que suena, según el volumen de su onda.
const talk = new WeakMap();
function talking(r) {
  const p = r.peaks; if (!p) return null; const old = talk.get(p); if (old && old.prog === r.prog) return old.a;
  const H = new Uint32Array(256); let n = 0; for (const v of p) if (v > 1) { H[v]++; n++; } const at = f => { let s = 0; for (let i = 0; i < 256; i++) if ((s += H[i]) >= n * f) return i; return 255; };
  const hi = at(.95), thr = Math.max(5, Math.min(hi * .4, Math.max(at(.15) * 1.8, hi * .14))), a = Uint8Array.from(p, v => (v > thr ? 1 : 0)); talk.set(p, { a, prog: r.prog }); return a;
}
// El trozo callado más largo dentro de una pausa del texto, según la onda. Null si ahí no hay un silencio claro.
export function quiet(a, b) {
  const v = S.P.clips.filter(c => !c.marca && audible(c) && c.start < b && end(c) > a), sp = v.filter(c => mediaOf(c)?.kind === 'video'), use = (sp.length ? sp : v).map(c => [c, M.get(c.media) && talking(M.get(c.media))]);
  if (!use.length || use.some(([, p]) => !p)) return null; let best = null, s = null;
  for (let t = a; t <= b + .001; t += .02) { const on = t >= b || use.some(([c, p]) => t >= c.start && t < end(c) && p[srcTime(c, t) * PPS | 0]); if (!on) s ??= t; else if (s != null) { if (!best || t - s > best[1] - best[0]) best = [s, t]; s = null; } }
  return best && best[1] - best[0] > .22 ? [best[0] + .07, best[1] - .07] : null;
}
const DR = 20; let curve = null, made = 0;
export function duckBuild() {
  made = performance.now(); if (!S.P.clips.some(c => c.duck)) { curve = null; return; }
  const v = S.P.clips.filter(c => !c.duck && c.vol > .02 && audible(c)), n = Math.ceil(Math.max(0, ...v.map(end)) * DR) + 20, on = new Uint8Array(n);
  for (const c of v) { const a = M.get(c.media) && talking(M.get(c.media)); if (!a) continue; for (let i = Math.ceil(c.start * DR), z = Math.min(n, end(c) * DR); i < z; i++) { const k = srcTime(c, i / DR) * PPS | 0; if (a[k] || a[k + 1] || a[k + 2]) on[i] = 1; } }
  // Baja un instante antes de la voz y espera a que la pausa sea de verdad para volver.
  const w = new Float32Array(n); let gap = -1; for (let i = 0; i < n; i++) if (on[i]) { for (let j = Math.max(0, i - 5, gap >= 0 && i - gap < 20 ? gap : 0); j <= i; j++) w[j] = 1; for (let j = i; j < Math.min(n, i + 9); j++) w[j] = 1; gap = i; }
  const R = 4; curve = new Float32Array(n); let s = 0; for (let i = -R; i < n; i++) { if (i + R < n) s += w[i + R]; if (i - R - 1 >= 0) s -= w[i - R - 1]; if (i >= 0) curve[i] = s / (R * 2 + 1); }
}
export function duckAt(t) { if (!curve) return 0; const p = t * DR, i = Math.floor(p), a = curve[i] || 0, b = curve[i + 1] || 0; return a + (b - a) * (p - i); }
export function gainAt(c, t, sp) {
  if (t < sp.s || t >= sp.e) return 0;
  let g = c.vol * envelope(c, Math.max(c.start, Math.min(end(c), t)));
  if (sp.fi && t < sp.s0 + sp.fi) g *= Math.sin((t - sp.s0) / sp.fi * Math.PI / 2);
  if (sp.fo && t > sp.e0 - sp.fo) g *= Math.sin(Math.max(0, sp.e0 - t) / sp.fo * Math.PI / 2);
  if (c.duck) g *= 1 - c.duck * duckAt(t);
  return Math.max(0, g);
}

// ---- Reproductor ----
let ac = null, t0 = 0, c0 = 0;
const pool = new Map();
export const player = {
  onframe() {}, onbad() {},
  now() { return S.playing ? t0 + (ac && ac.state === 'running' ? ac.currentTime - c0 : (performance.now() - this.p0) / 1000) : S.t; },
  async play(limit) {
    if (S.playing) return;
    if (!ac) { try { ac = new AudioContext(); } catch { ac = null; } }
    if (ac?.state !== 'running') await Promise.race([ac?.resume().catch(() => {}), new Promise(r => setTimeout(r, 300))]);
    if (S.t >= limit - .05) S.t = 0;
    t0 = S.t; c0 = ac?.currentTime || 0; this.p0 = performance.now(); S.playing = true;
  },
  pause() { if (!S.playing) return; S.t = this.now(); S.playing = false; for (const p of pool.values()) p.el.pause(); },
  seek(t) { S.t = Math.max(0, t); if (S.playing) { t0 = S.t; c0 = ac?.currentTime || 0; this.p0 = performance.now(); } },
  clear() { for (const [id] of pool) drop(id); },
};
function drop(id) { const p = pool.get(id); if (!p) return; p.el.pause(); p.src?.disconnect(); p.g?.disconnect(); p.el.removeAttribute('src'); p.el.load(); pool.delete(id); }
function need(c, key, voz) {
  let p = pool.get(key); const url = (voz || M.get(c.media)).url;
  if (p && p.url !== url) { drop(key); p = null; }
  if (!p) {
    const el = elt(voz || c.type === 'audio' ? 'audio' : 'video', url);
    p = { el, url }; pool.set(key, p);
    el.onseeked = el.onloadeddata = () => player.onframe();
  }
  // Desde aquí manda la ganancia: el elemento pudo quedar silenciado mientras no había salida de audio.
  if (ac && !p.src) { try { p.src = ac.createMediaElementSource(p.el); p.g = ac.createGain(); p.g.gain.value = 0; p.src.connect(p.g).connect(ac.destination); p.el.volume = 1; p.el.muted = false; } catch { p.src = null; } }
  return p;
}
export function sync(t, ops) {
  const vis = new Set(visuals(ops)), keep = new Set(); if (performance.now() - made > 400) duckBuild();
  for (const c of S.P.clips) {
    if (!c.media || c.type === 'image' || !M.has(c.media)) continue;
    const m = mediaOf(c), au = audible(c), sp = span(c), near = t > sp.s0 - 2.5 && t < sp.e0 + .3;
    if (!vis.has(c) && !(near && (au || c.type === 'video'))) continue;
    // Con la voz mejorada, el video va mudo y suena la pista limpia.
    const vz = clean(c), parts = !vz ? [[c.id, null, au]] : c.type === 'audio' ? [[c.id, vz, au]] : [[c.id, null, false], [c.id + '~', vz, au]];
    for (const [key, src, au] of parts) {
    if (src && !au) continue; keep.add(key);
    const p = need(c, key, src), el = p.el, on = (vis.has(c) && !(src && c.type === 'video')) || (au && t >= sp.s && t < sp.e);
    const raw = srcTime(c, on ? t : Math.max(t, sp.s0)), want = Math.max(0, Math.min(m.dur - .03, raw) + (src ? src.d : 0)), hold = raw < 0 || raw > m.dur - .03;
    const g = on && S.playing && au ? gainAt(c, t, sp) : 0;
    if (p.g) p.g.gain.setTargetAtTime(g, ac.currentTime, .012); else { el.volume = Math.min(1, g); el.muted = !g; }
    const off = el.currentTime - want;
    if (S.playing && on && !hold) {
      if (el.paused) { if (Math.abs(off) > .08) el.currentTime = want; el.play().catch(() => {}); }
      else if (Math.abs(off) > .22 && !el.seeking) el.currentTime = want + .04;
      const r = Math.max(.0625, Math.min(16, c.speed * (Math.abs(off) > .05 ? 1 - Math.sign(off) * .06 : 1)));
      if (Math.abs(el.playbackRate - r) > .001) el.playbackRate = r;
    } else { if (!el.paused) el.pause(); if (Math.abs(off) > .012 && !el.seeking) el.currentTime = want; }
    }
  }
  for (const id of [...pool.keys()]) if (!keep.has(id)) drop(id);
}
export function liveSource(c) {
  const s = rawSource(c); if (!s || !c.fondo) return s; const el = pool.get(c.id)?.el;
  return cutLive(c, s, c.type === 'image' ? 'im' + c.media : el?.readyState >= 2 ? c.media + el.currentTime : 'th' + c.media + c.in, S.t);
}
function rawSource(c) {
  const r = M.get(c.media); if (!r) return null;
  if (c.type === 'image') return r.bmp && { w: r.bmp.width, h: r.bmp.height, draw: (x, a, b, w, h) => x.drawImage(r.bmp, a, b, w, h) };
  const el = pool.get(c.id)?.el;
  if (!el || el.readyState < 2) { const k = r.thumbs.reduce((b, q) => (!b || Math.abs(q.t - c.in) < Math.abs(b.t - c.in) ? q : b), null); return k && { w: k.c.width, h: k.c.height, draw: (x, a, b, w, h) => x.drawImage(k.c, a, b, w, h) }; }
  return { w: el.videoWidth, h: el.videoHeight, draw: (x, a, b, w, h) => x.drawImage(el, a, b, w, h) };
}

// ---- Mezcla sin conexión ----
class Fifo {                                              // cola de muestras estéreo con posición absoluta
  constructor(pull) { this.pull = pull; this.ch = [new Float32Array(1 << 16), new Float32Array(1 << 16)]; this.base = 0; this.len = 0; this.done = false; }
  push(L, R) { const n = L.length; if (this.len + n > this.ch[0].length) this.ch = this.ch.map(o => { const b = new Float32Array((this.len + n) * 2); b.set(o.subarray(0, this.len)); return b; }); this.ch[0].set(L, this.len); this.ch[1].set(R, this.len); this.len += n; }
  async until(i) { while (!this.done && this.base + this.len < i) if (!(await this.pull(this))) this.done = true; }
  at(c, i) { i -= this.base; return i >= 0 && i < this.len ? this.ch[c][i] : 0; }
  forget(i) { const k = Math.min(this.len, i - this.base); if (k > 1 << 15) { for (const c of this.ch) c.copyWithin(0, k, this.len); this.base += k; this.len -= k; } }
}
export class Reader {                                            // lee un clip a la frecuencia de salida, con velocidad sin cambiar el tono
  constructor(c, from, rate) {
    const r = M.get(c.media), vz = clean(c); if (vz) from = Math.max(0, from + vz.d); const it = buffers(vz ? vz.a : r.a, from); let pos = null;
    this.rate = rate; this.speed = c.speed; this.p = 0; this.out = 0;
    this.f = new Fifo(async f => {
      const { value, done } = await it.next(); if (done) return false;
      const b = value.buffer, k = b.sampleRate / rate, L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L;
      const off = (value.timestamp - from) * rate; if (pos === null) { pos = Math.max(0, Math.ceil(off)); if (pos) f.push(new Float32Array(pos), new Float32Array(pos)); }
      const last = Math.floor(off + (b.length - 1) / k), n = last - pos + 1; if (n <= 0) return true;
      const a = new Float32Array(n), z = new Float32Array(n), avg = Math.max(1, Math.round(k));
      for (let i = 0; i < n; i++) {
        const q = (pos + i - off) * k, j = Math.floor(q), fr = q - j;
        if (avg > 1) { let s = 0, w = 0; for (let u = 0; u < avg; u++) { const v = Math.min(b.length - 1, Math.max(0, j + u)); s += L[v]; w += R[v]; } a[i] = s / avg; z[i] = w / avg; }
        else { const v = Math.max(0, j), n1 = Math.min(b.length - 1, v + 1); a[i] = L[v] + (L[n1] - L[v]) * fr; z[i] = R[v] + (R[n1] - R[v]) * fr; }
      }
      pos = last + 1; f.push(a, z); return true;
    });
    this.close = () => it.return?.();
    if (Math.abs(c.speed - 1) > .001) { this.H = Math.round(rate * .025); this.W = Math.round(rate * .012); this.prev = 0; this.pos = 0; this.q = new Fifo(() => this.stretch()); }
  }
  async stretch() {                                       // WSOLA
    const { f, H, W } = this; await f.until(Math.max(Math.ceil(this.pos) + W, this.prev + H) + 2 * H);
    if (f.done && this.pos > f.base + f.len) return false;
    let best = Math.round(this.pos), top = -Infinity; const tail = this.prev + H;
    if (this.pos > 0) for (let k = -W; k <= W; k += 3) { const s = Math.round(this.pos) + k; if (s < 0) continue; let v = 0; for (let j = 0; j < H; j += 6) v += f.at(0, s + j) * f.at(0, tail + j); if (v > top) { top = v; best = s; } }
    const o = [new Float32Array(H), new Float32Array(H)];
    for (let c = 0; c < 2; c++) for (let j = 0; j < H; j++) { const w = this.pos > 0 ? j / H : 1; o[c][j] = f.at(c, best + j) * w + f.at(c, tail + j) * (1 - w); }
    this.prev = best; this.pos += H * this.speed; this.q.push(...o); f.forget(Math.min(best, Math.floor(this.pos)) - W - H); return true;
  }
  async read(n) { const q = this.q || this.f; await q.until(this.p + n); const s = this.p; this.p += n; return { l: i => q.at(0, s + i), r: i => q.at(1, s + i), end: () => q.forget(this.p) }; }
}
export async function* mix(dur, rate, only, from = 0) {
  await settled(); duckBuild();
  const cl = S.P.clips.filter(c => audible(c) && M.get(c.media)?.a && (!only || only(c))).map(c => ({ c, sp: span(c), rd: null }));
  const N = rate, tot = Math.ceil(dur * rate);
  const p0 = Math.round(from * rate);                    // dur es el final; el tiempo que devuelve cuenta desde from
  for (let p = p0; p < tot; p += N) {
    const n = Math.min(N, tot - p), L = new Float32Array(n), R = new Float32Array(n);
    for (const k of cl) {
      const a = Math.max(p, Math.round(k.sp.s * rate)), b = Math.min(p + n, Math.round(k.sp.e * rate));
      if (b <= a) { if (k.rd && p > k.sp.e * rate) { k.rd.close(); k.rd = null; } continue; }
      k.rd ||= new Reader(k.c, Math.max(0, srcTime(k.c, Math.max(k.sp.s, from))), rate);
      const d = await k.rd.read(b - a); let g = 0;
      for (let i = 0; i < b - a; i++) { if (i % 64 === 0) g = gainAt(k.c, (a + i) / rate, k.sp); L[a - p + i] += d.l(i) * g; R[a - p + i] += d.r(i) * g; }
      d.end();
    }
    for (const c of [L, R]) for (let i = 0; i < n; i++) { const v = c[i]; if (v > .9 || v < -.9) c[i] = Math.sign(v) * (.9 + .1 * Math.tanh((Math.abs(v) - .9) * 10)); }
    yield { t: (p - p0) / rate, L, R };
  }
  for (const k of cl) k.rd?.close();
}
// Oye la línea de tiempo a 16 kHz sin tenerla entera en memoria: guarda el volumen cada 20 ms y, si hacen falta, las muestras en trozos de un minuto.
export async function listen(dur, only, prog, keep = true) {
  const F = 320, B = 60 * 16000, len = Math.ceil(dur * 16000), db = new Float32Array(Math.floor(len / F)), parts = []; let buf = keep && new Int16Array(Math.min(B, len)), n = 0;
  for await (const { t, L, R } of mix(dur, 16000, only)) {
    const p = Math.round(t * 16000);
    for (let i = 0; i < L.length; i++) {
      const v = (L[i] + R[i]) / 2, k = (p + i) / F | 0; if (k < db.length) db[k] += v * v;
      if (keep) { buf[n++] = Math.max(-1, Math.min(1, v)) * 32767; if (n === buf.length) { parts.push(new Blob([buf])); n = 0; buf = new Int16Array(Math.min(B, Math.max(0, len - p - i - 1))); } }
    }
    prog?.(t / dur);
  }
  for (let i = 0; i < db.length; i++) db[i] = 10 * Math.log10(db[i] / F + 1e-10);
  const all = new Blob(parts);
  return { db, secs: len / 16000, async cut(a, b) { const q = new Int16Array(await all.slice((a * 16000 | 0) * 2, (b * 16000 | 0) * 2).arrayBuffer()); return Float32Array.from(q, v => v / 32767); } };
}
