// Modelo del proyecto: pistas, clips, edición e historial.
export const RATIOS = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350], '3:4': [1080, 1440] };
export const EPS = 0.04;
let seq = Date.now() % 1e9;
export const uid = p => p + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

export const defCaps = () => ({ preset: 'mensaje', x: 0, y: 0.337, size: 1, group: 4, color: null, active: null, upper: null, font: null });
export const newProject = () => ({
  v: 1, name: 'Mi video', ratio: '9:16', bg: '#000000', media: [], clips: [], caps: defCaps(),
  tracks: [
    { id: 'c1', kind: 'cap' }, { id: 't1', kind: 'text' }, { id: 'v2', kind: 'video' }, { id: 'v1', kind: 'video' }, { id: 'a1', kind: 'audio' },
  ],
});

// S.P es el proyecto vivo; M guarda lo que no se serializa (archivos, ondas, miniaturas).
export const S = { pid: null, P: newProject(), t: 0, playing: false, sel: null, many: [], cut: null, hist: [], hi: -1 };
export const M = new Map();
export const hooks = { change() {}, commit() {} };

export const clip = id => S.P.clips.find(c => c.id === id);
export const selClip = () => clip(S.sel);
// Selección de varios: vale mientras el elemento principal (S.sel) siga dentro del grupo.
export const sels = () => { const c = selClip(); if (!c) return []; return S.many.length > 1 && S.many.includes(S.sel) ? S.many.map(clip).filter(Boolean) : [c]; };
export function pickAll(ids) { S.many = [...new Set(ids)]; S.cut = null; if (!S.many.includes(S.sel)) S.sel = S.many[0] || null; }
export function toggle(id) { const l = sels().map(c => c.id); if (l.includes(id)) { const r = l.filter(k => k !== id); S.many = r; if (S.sel === id) S.sel = r[0] || null; } else { S.many = [...l, id]; S.sel = id; } S.cut = null; }
// Tramo marcado para exportar.
export const range = () => { const r = S.P.range; if (!r) return null; const a = Math.max(0, r[0]), b = Math.min(total(), r[1]); return b - a > .1 ? [a, b] : null; };
export const mediaOf = c => S.P.media.find(m => m.id === c.media);
export const trackOf = c => S.P.tracks.find(t => t.id === c.track);
export const end = c => c.start + c.dur;
export const total = () => S.P.clips.reduce((m, c) => Math.max(m, end(c)), 0);
export const onTrack = id => S.P.clips.filter(c => c.track === id).sort((a, b) => a.start - b.start);
export const kindFor = c => (c.type === 'image' ? 'video' : c.type);
export const srcTime = (c, t) => c.in + (t - c.start) * c.speed;

// Movimiento animado: c.kf guarda posiciones en el tiempo del archivo, así sirven igual tras cortar, recortar o cambiar la velocidad.
const POSE = ['x', 'y', 'scale', 'rot', 'op'];
export function posed(c, t) {
  const l = c.kf; if (!l?.length) return c; const q = srcTime(c, t); let i = l.findIndex(k => k.t > q); if (i < 0) i = l.length;
  const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i)], p = b.t > a.t ? Math.max(0, Math.min(1, (q - a.t) / (b.t - a.t))) : 0, e = p * p * (3 - 2 * p), o = { ...c };
  for (const k of POSE) { const u = a[k] ?? 1, v = b[k] ?? 1; o[k] = u + (v - u) * e; } return o;
}
const pick = c => Object.fromEntries(POSE.map(k => [k, c[k] ?? 1]));
export function keyAt(c, t) {
  t = Math.max(c.start, Math.min(end(c), t)); c.kf ||= []; const q = srcTime(c, t), old = c.kf.find(k => Math.abs(k.t - q) < .06 * c.speed); if (old) return old;
  const k = { t: q, ...pick(posed(c, t)) }; c.kf.push(k); c.kf.sort((a, b) => a.t - b.t); return k;
}
// Acerca hacia un punto de la pantalla, se queda ahí y vuelve.
export function zoomTo(c, t, px, py, by, hold) {
  t = Math.max(c.start, Math.min(end(c) - .3, t)); const p = pick(posed(c, t)), k = p.scale * by, T = Math.min(end(c), t + hold), d = Math.min(.5, (T - t) / 3), lim = Math.max(0, (k - 1) / 2), cl = v => Math.max(-lim, Math.min(lim, v));
  const z = { ...p, scale: k, x: cl(-(px - .5 - p.x) / p.scale * k), y: cl(-(py - .5 - p.y) / p.scale * k) }, back = pick(posed(c, T)), s = u => srcTime(c, u);
  c.kf = (c.kf || []).filter(q => q.t < s(t) - .01 || q.t > s(T) + .01); c.kf.push({ t: s(t), ...p }, { t: s(t + d), ...z }, { t: s(T - d), ...z }); if (T < end(c) - .05) c.kf.push({ t: s(T), ...back }); c.kf.sort((a, b) => a.t - b.t);
}

// La marca de la iglesia (entrada, logo y cierre) sigue al contenido: se llama antes de guardar cada cambio.
// P.mshift es lo que la entrada desplaza al resto; si se borra o cambia de duración, todo se recoloca.
const LAP = .4;
export function content() { const l = S.P.clips.filter(c => !c.marca); return l.length ? [Math.min(...l.map(c => c.start)), Math.max(...l.map(end))] : [0, 0]; }
export function syncMarca() {
  const P = S.P, by = k => { const l = P.clips.filter(c => c.marca === k).sort((a, b) => a.start - b.start); if (l.length > 1) P.clips = P.clips.filter(c => c.marca !== k || c === l[0]); return l[0]; };
  if (!P.mshift && !P.clips.some(c => c.marca)) return;
  const lg = by('logo'), a = by('entrada'), z = by('cierre'), rest = P.clips.filter(c => !['logo', 'entrada', 'cierre'].includes(c.marca));
  if (!P.clips.some(c => !c.marca)) { P.clips = P.clips.filter(c => !c.marca); P.mshift = 0; return; }
  const want = a ? Math.max(0, a.dur - LAP) : 0; let d = want - (P.mshift || 0); if (d < 0) d = -Math.min(-d, Math.min(...rest.map(c => c.start)));
  if (d) for (const c of rest) c.start += d; P.mshift = want; if (a) a.start = 0;
  const e = content()[1]; if (lg) { lg.start = want; lg.dur = Math.max(.1, e - want); lg.fadeIn = a ? 0 : .3; } if (z) z.start = Math.max(0, e - LAP);
}
export function commit() {
  syncMarca(); if (S.lock) return;                        // S.lock: se trabaja sobre una copia (clips)
  const j = JSON.stringify(S.P);
  if (S.hist[S.hi] !== j) {
    S.hist.splice(S.hi + 1);
    S.hist.push(j);
    if (S.hist.length > 80) S.hist.shift();
    S.hi = S.hist.length - 1;
    hooks.commit();
  }
  hooks.change();
}
export function resetHistory() { S.hist = [JSON.stringify(S.P)]; S.hi = 0; hooks.commit(); hooks.change(); }
export function travel(d) {
  const n = S.hi + d;
  if (n < 0 || n >= S.hist.length) return;
  S.hi = n; S.P = JSON.parse(S.hist[n]);
  if (!clip(S.sel)) S.sel = null;
  if (!clip(S.cut)) S.cut = null;
  hooks.commit(); hooks.change();
}

const FX0 = { b: 0, c: 0, s: 0, t: 0, v: 0, f: 0 };
export function makeClip(type, o) {
  const base = { id: uid('k'), type, start: 0, dur: 3, in: 0, speed: 1, vol: 1, fadeIn: 0, fadeOut: 0 };
  if (type === 'video' || type === 'image') Object.assign(base, { fit: 'cover', scale: 1, x: 0, y: 0, rot: 0, op: 1, rad: 0, flip: false, motion: 'none', fx: { ...FX0 }, trans: null, silent: false });
  if (type === 'text') Object.assign(base, { text: 'Tu título', preset: 'limpio', x: 0, y: -0.28, scale: 1, rot: 0, anim: 'pop', color: null, font: null });
  return Object.assign(base, o);
}

export function free(track, start, dur, skip) {
  return !S.P.clips.some(c => c.track === track && c.id !== skip && c.start < start + dur - EPS / 2 && end(c) > start + EPS / 2);
}
// Coloca un clip en la pista pedida; si choca, busca otra pista libre del mismo tipo o crea una.
export function place(c, track, start) {
  const kind = kindFor(c);
  c.start = Math.max(0, start);
  if (track && S.P.tracks.find(t => t.id === track)?.kind === kind && free(track, c.start, c.dur, c.id)) { c.track = track; return; }
  const same = S.P.tracks.filter(t => t.kind === kind);
  const hit = (kind === 'video' ? [...same].reverse() : same).find(t => free(t.id, c.start, c.dur, c.id));
  c.track = hit ? hit.id : addTrack(kind);
}
export function addTrack(kind) {
  const id = uid(kind[0]), T = S.P.tracks;
  const first = T.findIndex(t => t.kind === kind);
  if (kind === 'audio' || first < 0) T.push({ id, kind }); else T.splice(first, 0, { id, kind });
  return id;
}
export const mainTrack = () => S.P.tracks.filter(t => t.kind === 'video').at(-1);

export function splitClip(c, t) {
  const left = t - c.start;
  if (left < EPS || c.dur - left < EPS) return null;
  const r = structuredClone(c);
  r.id = uid('k'); r.start = t; r.dur = c.dur - left; r.fadeIn = 0; r.trans = null;
  if (c.media || c.kf) r.in = c.in + left * c.speed;
  if (c.type === 'cap') {
    r.words = c.words.filter(w => w.t + w.d / 2 >= left).map(w => ({ ...w, t: w.t - left }));
    c.words = c.words.filter(w => w.t + w.d / 2 < left);
  }
  c.dur = left; c.fadeOut = 0;
  S.P.clips.push(r);
  if (c.type === 'cap') S.P.clips = S.P.clips.filter(k => k.type !== 'cap' || k.words.length);
  return r;
}
// Lo que se dice en un trozo cortado se guarda aparte, en el tiempo del archivo, hasta 90 s a cada lado del corte. Así se recupera al alargar el clip.
const NEAR = 90;
function stash(a, b) {
  const v = S.P.clips.filter(c => !c.marca && (c.type === 'video' || c.type === 'audio') && c.start < b && end(c) > a), main = mainTrack()?.id, X = S.P.extra ||= [], had = new Set(X.map(w => w.m + w.t.toFixed(2)));
  for (const k of S.P.clips) if (k.type === 'cap' && k.start < b && end(k) > a) for (const w of k.words) {
    const t = k.start + w.t, m = t + w.d / 2; if (m < a || m > b || (m - a > NEAR && b - m > NEAR)) continue;
    const o = v.filter(c => m >= c.start && m < end(c)), c = o.find(c => c.track === main) || o.find(c => mediaOf(c)?.kind === 'video') || o[0]; if (!c) continue;
    const q = { ...w, m: c.media, t: +srcTime(c, t).toFixed(3), d: +(w.d * c.speed).toFixed(3) }, id = q.m + q.t.toFixed(2); if (!had.has(id)) { had.add(id); X.push(q); }
  }
  if (!X.length) delete S.P.extra;
}
const edgeClip = side => { const l = onTrack(mainTrack()?.id).filter(c => c.type === 'video' && !c.marca); return side === 'a' ? l[0] : l.at(-1); };
// Segundos de video que quedan sin usar antes del primer clip ('a') o después del último ('b').
export function room(side) { const c = edgeClip(side), m = c && mediaOf(c); return m ? Math.max(0, side === 'a' ? c.in / c.speed : (m.dur - c.in) / c.speed - c.dur) : 0; }
// Palabras guardadas de esa parte; far es cuánto hay que alargar para incluirlas.
export function beyond(side) {
  const c = edgeClip(side); if (!c) return []; const z = c.in + c.dur * c.speed;
  return (S.P.extra || []).filter(w => w.m === c.media && (side === 'a' ? w.t + w.d / 2 < c.in : w.t + w.d / 2 >= z)).map(w => ({ w: w.w, t: w.t, far: side === 'a' ? (c.in - w.t) / c.speed : (w.t + w.d - z) / c.speed })).filter(w => w.far < NEAR).sort((a, b) => a.t - b.t);
}
export function extend(side, d) {
  const c = edgeClip(side); d = Math.min(d, room(side)); if (!c || d < .02) return 0;
  const a = side === 'a', at = a ? c.start : end(c), lo = c.in, hi = c.in + c.dur * c.speed, near = q => Math.abs((a ? q.start : end(q)) - at) < .06;
  const same = q => q === c || (q.media === c.media && near(q) && Math.abs(srcTime(q, at) - srcTime(c, at)) < .1), pair = S.P.clips.filter(same), left = q => { const m = mediaOf(q); return Math.max(0, (m.dur - q.in) / q.speed - q.dur); };
  for (const q of S.P.clips) {
    if (['entrada', 'logo', 'cierre'].includes(q.marca)) continue;
    const music = q.type === 'audio' && !pair.includes(q);
    if (pair.includes(q)) { if (a) q.in = Math.max(0, q.in - d * q.speed); q.dur += d; }
    // Al principio, la música y los títulos que abrían el clip lo siguen abriendo.
    else if (a && q.start < at + .06 && (music || q.type === 'text' || q.type === 'image')) { if (music) q.dur += Math.min(d, left(q)); }
    else if (a) q.start += d; else if (music && near(q)) q.dur += Math.min(d, left(q)); else if (q.start >= at - .02) q.start += d;
  }
  if (S.P.range && a) S.P.range = S.P.range.map(t => t + d);
  const back = (S.P.extra || []).filter(w => { const m = w.t + w.d / 2; return w.m === c.media && (a ? m >= c.in && m < lo : m >= hi && m < c.in + c.dur * c.speed); });
  if (back.length) { S.P.extra = S.P.extra.filter(w => !back.includes(w)); addCaptions(back.sort((p, q) => p.t - q.t).map(({ m, ...w }) => ({ ...w, t: Math.max(c.start, c.start + (w.t - c.in) / c.speed), d: w.d / c.speed })), a ? at + d : end(c)); }
  return d;
}
// Quita el intervalo [a,b] de todas las pistas y cierra el hueco: todo sigue sincronizado.
export function cutRange(a, b) {
  // Entrada, logo y cierre no se cortan: syncMarca los recoloca después.
  const fixed = S.P.clips.filter(c => ['entrada', 'logo', 'cierre'].includes(c.marca)); if (fixed.length) { a = Math.max(a, S.P.mshift || 0); S.P.clips = S.P.clips.filter(c => !fixed.includes(c)); }
  const L = b - a;
  if (L <= 0) { S.P.clips.push(...fixed); return; }
  if (S.P.range) { const f = t => (t <= a ? t : t < b ? a : t - L), r = S.P.range.map(f); S.P.range = r[1] - r[0] > .1 ? r : null; }
  stash(a, b);
  for (const c of [...S.P.clips]) if (c.start < a - 1e-6 && end(c) > a + 1e-6) splitClip(c, a);
  for (const c of [...S.P.clips]) if (c.start < b - 1e-6 && end(c) > b + 1e-6) splitClip(c, b);
  S.P.clips = S.P.clips.filter(c => !(c.start >= a - EPS && end(c) <= b + EPS));
  for (const c of S.P.clips) if (c.start >= b - EPS) c.start = Math.max(0, c.start - L);
  S.P.clips.push(...fixed);
}
export function prevOf(c) {
  return S.P.clips.find(k => k.track === c.track && k.id !== c.id && Math.abs(end(k) - c.start) < 0.06) || null;
}
export function transWindow(b) {
  if (!b.trans) return null;
  const a = prevOf(b);
  const d = Math.min(b.trans.dur, b.dur, a ? a.dur : 9);
  return a ? { a, b, s: b.start - d / 2, e: b.start + d / 2, d } : { a: null, b, s: b.start, e: b.start + d, d };
}

// ---- Subtítulos ----
export const capClips = () => S.P.clips.filter(c => c.type === 'cap').sort((a, b) => a.start - b.start);
export const allWords = () => capClips().flatMap(c => c.words.map(w => ({ ...w, t: w.t + c.start })));
export function setCaptions(words) {
  S.P.clips = S.P.clips.filter(c => c.type !== 'cap'); addCaptions(words, total());   // sin alargar el video con el último subtítulo
}
function addCaptions(words, lim) {
  const n = S.P.caps.group, groups = [];
  let g = null;
  for (const w of words) {
    const last = g?.at(-1);
    const chars = g ? g.reduce((s, x) => s + x.w.length + 1, 0) : 0;
    if (!g || g.length >= n || w.t - (last.t + last.d) > 0.6 || /[.?!…]$/.test(last.w) || chars + w.w.length > Math.max(16, n * 8)) groups.push(g = []);
    g.push(w);
  }
  let tr = S.P.tracks.find(t => t.kind === 'cap')?.id || addTrack('cap');
  groups.forEach((g, i) => {
    const s = g[0].t, l = g.at(-1), next = groups[i + 1]?.[0].t ?? Infinity;
    let e = l.t + l.d + 0.25;
    if (next - e < 0.4) e = next;
    if (lim > s + 0.1) e = Math.min(e, lim);
    e = Math.max(s + 0.1, Math.min(e, next));
    S.P.clips.push({ id: uid('k'), type: 'cap', track: tr, start: s, dur: e - s, words: g.map(w => ({ ...w, t: w.t - s })) });
  });
}
export const capText = c => c.words.map(w => (w.k ? `*${w.w}*` : w.w)).join(' ');
export function setCapText(c, text) {
  const list = text.trim().split(/\s+/).filter(Boolean).map(w => {
    const m = w.match(/^\*(.+)\*([.,;:!?…]*)$/);
    return m ? { w: m[1] + m[2], k: 1 } : { w };
  });
  if (!list.length) { S.P.clips = S.P.clips.filter(k => k !== c); return; }
  const emo = new Map(c.words.filter(w => w.e).map(w => [plain(w.w) + w.t.toFixed(2), w.e]));
  c.words = retime(c.words, list, c.dur); for (const w of c.words) { const e = emo.get(plain(w.w) + w.t.toFixed(2)); if (e) w.e = e; }
}
// Las palabras que no cambian conservan su tiempo; las nuevas ocupan el hueco de las que sustituyen.
const plain = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function retime(old, list, dur) {
  if (old.length === list.length) return list.map((x, i) => ({ t: old[i].t, d: old[i].d, ...x }));
  const n = old.length, m = list.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = plain(old[i].w) === plain(list[j].w) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, a = 0, b = 0;
  const flush = next => {
    const add = list.slice(b, j), gone = old.slice(a, i); if (!add.length) return;
    let s, e;
    if (gone.length) { s = gone[0].t; e = gone.at(-1).t + gone.at(-1).d; }
    else {
      const pv = out.at(-1); s = pv ? pv.t + pv.d : 0; e = next ? next.t : dur;
      if (e - s < .12 * add.length) { if (pv) { pv.d /= 2; s = pv.t + pv.d; } else if (next) { s = next.t; e = s + next.d / 2; next.d /= 2; next.t = e; } }
    }
    out.push(...spread(add, s, Math.max(.05, e - s)));
  };
  while (i < n || j < m) {
    if (i < n && j < m && plain(old[i].w) === plain(list[j].w)) { const q = { ...old[i] }; flush(q); out.push({ t: q.t, d: q.d, ...list[j] }); a = ++i; b = ++j; }
    else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) i++; else j++;
  }
  flush(null); return out;
}
// Cambia una palabra o expresión en todos los subtítulos. Con «to» vacío la borra.
export function replaceAll(from, to) {
  const rx = new RegExp('(?<![\\p{L}\\p{N}])' + from.trim().split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+') + '(?![\\p{L}\\p{N}])', 'giu');
  let n = 0;
  for (const c of capClips()) { const q = capText(c), r = q.replace(rx, () => { n++; return to.trim(); }); if (r !== q) setCapText(c, r.replace(/\*\*/g, '').replace(/\s+([.,;:!?…]+)(?=\s|$)/g, '$1').replace(/^[.,;:!?…\s]+/, '')); }
  return n;
}
export function spread(list, start, dur) {
  const sum = list.reduce((s, x) => s + x.w.length + 2, 0);
  let t = start;
  return list.map(x => { const d = dur * (x.w.length + 2) / sum, r = { ...x, t, d }; t += d; return r; });
}
const srtT = (t, sep) => { const m = Math.round(t * 1000), p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(m / 36e5 | 0)}:${p((m / 6e4 | 0) % 60)}:${p((m / 1000 | 0) % 60)}${sep}${p(m % 1000, 3)}`; };
const within = (a, b) => capClips().map(c => ({ s: Math.max(a, c.start) - a, e: Math.min(b, end(c)) - a, w: c.words.filter(w => c.start + w.t + w.d / 2 >= a && c.start + w.t + w.d / 2 < b).map(w => w.w) })).filter(c => c.w.length && c.e > c.s);
export const toSRT = (a = 0, b = Infinity) => within(a, b).map((c, i) => `${i + 1}\n${srtT(c.s, ',')} --> ${srtT(c.e, ',')}\n${c.w.join(' ')}\n`).join('\n');
// Texto corrido: párrafo nuevo tras una pausa larga, o al acabar una frase cuando el párrafo ya es largo.
export function toText(a = 0, b = Infinity) {
  const W = allWords().filter(w => w.t + w.d / 2 >= a && w.t + w.d / 2 < b); let o = '', n = 0;
  W.forEach((w, i) => { o += w.w; n++; const nx = W[i + 1]; if (!nx) return; const stop = /[.!?…]["»”]?$/.test(w.w), gap = nx.t - w.t - w.d; if ((stop && (n > 70 || gap > 1.5)) || gap > 4) { o += '\n\n'; n = 0; } else o += ' '; });
  return o && o + '\n';
}
export function fromSRT(txt) {
  const T = s => { const p = s.trim().replace(',', '.').split(':').map(Number); return p.reduce((a, b) => a * 60 + b, 0); };
  const out = [];
  for (const blk of txt.replace(/\r/g, '').split(/\n\s*\n/)) {
    const m = blk.match(/([\d:.,]+)\s*-->\s*([\d:.,]+)[^\n]*\n([\s\S]+)/);
    if (!m) continue;
    const s = T(m[1]), e = T(m[2]);
    const list = m[3].replace(/<[^>]+>/g, '').trim().split(/\s+/).filter(Boolean).map(w => ({ w }));
    if (list.length && e > s) out.push(...spread(list, s, e - s));
  }
  return out;
}
export const fmt = (t, dec = 0) => { t = Math.max(0, t); const m = t / 60 | 0, s = t - m * 60; return `${m}:${dec ? s.toFixed(dec).padStart(3 + dec, '0') : String(s | 0).padStart(2, '0')}`; };
