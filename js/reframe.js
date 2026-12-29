// Reencuadre automático: busca caras y cambios de plano, decide a quién seguir y mueve el recuadro.
import { S, M, RATIOS, mediaOf, srcTime } from './model.js';
import { frames } from './export.js';
import { panes, base, newLay } from './layout.js';

let wk = null, q = Promise.resolve();
const ask = (msg, tr) => (q = q.catch(() => {}).then(() => new Promise((ok, no) => { wk.onmessage = ({ data }) => (data.error ? no(Error(data.error)) : ok(data)); wk.onerror = e => no(Error(e.message || 'No se pudo iniciar el detector')); wk.postMessage(msg, tr || []); })));
let ready = null;
const detector = () => ready ||= (async () => {
  const b = new URL('../', import.meta.url).href, r = await fetch(b + 'vendor/face-worker.js'); if (!r.ok) throw Error('Revisa tu conexión a internet');
  wk = new Worker(URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }))); await ask({ type: 'init', base: b });
})().catch(e => { ready = null; wk?.terminate(); throw e; });
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
const gray = (x, w, h) => { const d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; return o; };
const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length / 255; };
const med = l => { const a = [...l].sort((x, y) => x - y); return a[a.length >> 1]; };
export const range = c => { const m = mediaOf(c); return [Math.max(0, c.in), c.type === 'image' ? c.in + .01 : Math.min(m.dur - .02, c.in + c.dur * c.speed)]; };
const source = (c, ts) => { if (c.type !== 'image') return frames(c, ts); const b = M.get(c.media).bmp; return { async next() { return { w: b.width, h: b.height, draw: (x, X, Y, w, h) => x.drawImage(b, X, Y, w, h) }; }, close() {} }; };
const alive = s => { if (s?.aborted) throw new DOMException('cancelado', 'AbortError'); };

// ---- Caras a lo largo del clip ----
const scans = new Map();
const PAIR = .1;                                          // segundo fotograma de cada muestra, para ver si la boca se mueve
export async function scan(c, prog = () => {}, signal) {
  const [a, b] = range(c), old = scans.get(c.media); if (old && old.a <= a + .05 && old.b >= b - .05) return old;
  await detector(); alive(signal);
  const step = Math.max(.4, (b - a) / 1500), ts = []; for (let t = a; t < Math.max(b, a + .001); t += step) ts.push(t, Math.min(b, t + PAIR));
  const src = source(c, ts), out = []; let big = null, big2, tiny = cv(32, 18), mouth = cv(16, 12), prev = null, W, H;
  const patch = (g, x, y, w, h) => { mouth.drawImage(g.canvas, (x - w / 2) * W, (y - h / 2) * H, w * W, h * H, 0, 0, 16, 12); return gray(mouth, 16, 12); };
  try {
    for (let i = 0; i < ts.length; i += 2) {
      alive(signal); const f = await src.next(); if (!f) { await src.next(); continue; }
      if (!big) { const k = 640 / Math.max(f.w, f.h); W = Math.round(f.w * k); H = Math.round(f.h * k); big = cv(W, H); big2 = cv(W, H); }
      f.draw(big, 0, 0, W, H); tiny.drawImage(big.canvas, 0, 0, 32, 18); const g = gray(tiny, 32, 18), cut = !!prev && diff(prev, g) > .13; prev = g;
      const px = big.getImageData(0, 0, W, H).data, { faces } = await ask({ type: 'run', px, w: W, h: H }, [px.buffer]);
      const f2 = await src.next(); if (f2) f2.draw(big2, 0, 0, W, H);
      const top = Math.max(0, ...faces.map(z => z.w));
      out.push({ t: ts[i], cut, faces: faces.filter(z => z.w > top * .35).map(z => {
        const mw = Math.max(.6 * z.w, 1.3 * Math.abs(z.k[8] - z.k[6])), at = (x, y) => diff(patch(big, x, y, mw, z.h * .3), patch(big2, x, y, mw, z.h * .3));
        return { x: z.x, y: z.y, w: z.w, h: z.h, m: Math.max(0, at((z.k[6] + z.k[8]) / 2, (z.k[7] + z.k[9]) / 2 + z.h * .05) - .7 * at((z.k[0] + z.k[2]) / 2, (z.k[1] + z.k[3]) / 2)) };
      }) });
      prog((i + 2) / ts.length);
    }
  } finally { src.close(); }
  // El corte exacto: se busca el salto más grande entre las dos muestras.
  for (let i = 1; i < out.length; i++) if (out[i].cut) {
    alive(signal); const t0 = out[i - 1].t, n = Math.min(24, Math.ceil((out[i].t - t0) * 30)), l = Array.from({ length: n + 1 }, (_, j) => t0 + (out[i].t - t0) * j / n), s = source(c, l); let p = null, top = 0;
    try { for (const t of l) { const f = await s.next(); if (!f) continue; f.draw(tiny, 0, 0, 32, 18); const g = gray(tiny, 32, 18), d = p ? diff(p, g) : 0; if (d > top) { top = d; out[i].at = t - .004; } p = g; } } finally { s.close(); }
  }
  const r = { a, b, list: out }; people(r); scans.set(c.media, r); return r;
}
// Une las caras de cada plano en personas y les da un número estable de izquierda a derecha.
function people(r) {
  let sc = -1, live = []; r.scenes = [];
  for (const s of r.list) {
    if (s.cut || sc < 0) { sc++; live = []; r.scenes.push({ t: s.at ?? s.t, n: 0, who: live }); }
    s.sc = sc; r.scenes[sc].n++; const used = new Set();
    for (const f of s.faces) {
      let best = null, bd = Infinity; for (const p of live) { if (used.has(p)) continue; const d = Math.hypot(p.x - f.x, (p.y - f.y) * .6) / Math.max(p.w, f.w); if (d < 1.3 && d < bd) { bd = d; best = p; } }
      if (!best) live.push(best = { xs: [], n: 0 }); used.add(best); Object.assign(best, { x: f.x, y: f.y, w: f.w }); best.xs.push(f.x); best.n++; f.p = best;
    }
  }
  for (const s of r.scenes) { s.who = s.who.filter(p => p.n >= Math.max(1, s.n * .2)); s.who.sort((a, b) => med(a.xs) - med(b.xs)); s.who.forEach((p, i) => { p.i = i; }); }
}
// ¿Quién habla? La boca que más se mueve, sin saltar de una cara a otra por un instante.
function speakers(r) {
  const L = r.list, out = []; let cur = null, since = 0;
  L.forEach((s, i) => {
    const who = s.faces.filter(f => f.p.i != null).map(f => f.p); if (s.cut || !i) { cur = null; since = 0; }
    const sc = new Map(); for (let j = Math.max(0, i - 3); j <= Math.min(L.length - 1, i + 3); j++) if (L[j].sc === s.sc) for (const f of L[j].faces) if (f.p.i != null) sc.set(f.p, (sc.get(f.p) || 0) + f.m * Math.sqrt(f.w));
    const top = who.reduce((a, p) => (!a || (sc.get(p) || 0) > (sc.get(a) || 0) ? p : a), null);
    if (!cur) cur = top; else if (top && top !== cur && (sc.get(top) || 0) > (sc.get(cur) || 0) * 1.35 + 1e-4) { if (++since >= 3) { const was = cur, m = (q, p) => q.faces.find(f => f.p === p)?.m || 0; cur = top; since = 0; for (let j = i - 1; j > i - 9 && j >= 0 && L[j].sc === s.sc && out[j] === was && m(L[j], was) <= m(L[j], top); j--) out[j] = top; } } else since = 0;
    out.push(cur);
  });
  return out;
}
// Recorrido del recuadro: quieto mientras el sujeto no se aleja, luego un paneo corto; salto seco al cambiar de plano.
function path(pts, cw, ch, z) {
  const k = []; let cur = null, off = 0, who;
  pts.forEach((p, i) => {
    if (!p.x && p.x !== 0) { if (p.cut && !cur) k.push({ t: p.t, x: .5, y: .5, z, j: 1 }), cur = { x: .5, y: .5 }; return; }
    const same = pts.slice(Math.max(0, i - 1), i + 3).filter(v => v.sc === p.sc && v.who === p.who && v.x != null), g = { x: med(same.map(v => v.x)), y: med(same.map(v => v.y)) };
    if (!cur || p.cut || p.who !== who) { k.push({ t: k.length ? p.t : p.t - .5, ...g, z, j: 1 }); cur = g; off = 0; }
    else if (Math.abs(g.x - cur.x) > cw * .16 || Math.abs(g.y - cur.y) > ch * .2) { if (++off >= 2 || Math.abs(g.x - cur.x) > cw * .4) { const s = Math.max(p.t - .35, k.at(-1).t + .01); if (s - k.at(-1).t > .5 || k.at(-1).j) k.push({ t: s, ...cur, z }); k.push({ t: Math.max(p.t, s + .5), ...g, z }); cur = g; off = 0; } }
    else off = 0;
    who = p.who;
  });
  return k;
}
const size = () => RATIOS[S.P.ratio];
// Coloca los recuadros de un encuadre sobre las caras encontradas.
export function follow(c, lay, r) {
  const m = mediaOf(c), sr = m.w / m.h, [W, H] = size(), P = panes(lay, W, H), talk = speakers(r); let any = false;
  P.forEach(([, , w, h], i) => {
    if ((lay.type === 'screen' && i === 0) || (lay.type === 'game' && i === 1)) return;
    const solo = lay.type === 'fill' || lay.type === 'screen' || lay.type === 'game', cr = lay.crops[i], b = base(sr, w * W / (h * H));
    const ws = r.list.flatMap(s => s.faces.filter(f => f.p.i != null && (solo || f.p.i === i)).map(f => f.w)); if (!ws.length) return;
    const z = lay.type === 'fill' ? cr.z : Math.max(.15, Math.min(1, med(ws) / .36 / b.w)), cw = b.w * z, ch = b.h * z; let miss = null;
    const pts = r.list.map((s, j) => {
      const inn = s.faces.filter(f => f.p.i != null), f = solo ? inn.find(f => f.p === talk[j]) : inn.find(f => f.p.i === i), o = { t: s.cut ? s.at ?? s.t : s.t, cut: s.cut, sc: s.sc };
      if (miss) { o.cut ||= miss.sc === s.sc; if (o.cut) o.t = Math.max(miss.t, s.t - .4); if (f) miss = null; }
      if (!f) { if (s.cut) miss = { t: o.t, sc: s.sc }; return o; }
      if (solo && inn.length > 1) { const l = Math.min(...inn.map(f => f.x - f.w * .6)), e = Math.max(...inn.map(f => f.x + f.w * .6)); if (e - l < cw) return { ...o, x: (l + e) / 2, y: f.y + ch * .08, who: 'todos' }; }
      return { ...o, x: f.x, y: f.y + ch * .08, who: f.p };
    });
    const k = path(pts, cw, ch, z); if (!k.length) return; any = true;
    Object.assign(cr, { x: k[0].x, y: k[0].y, z }); if (k.length > 1) cr.k = k; else delete cr.k;
  });
  return any;
}
// Elige encuadre solo: dos personas a la vez que no caben juntas van en dos paneles; si no, se sigue a quien habla.
export function autoLay(c, r) {
  const m = mediaOf(c), [W, H] = size(), b = base(m.w / m.h, W / H), n = r.list.length;
  const apart = r.list.filter(s => { const f = s.faces.filter(f => f.p.i != null); return f.length === 2 && Math.max(...f.map(z => z.x + z.w * .6)) - Math.min(...f.map(z => z.x - z.w * .6)) > b.w; }).length;
  const lay = newLay(W < H * 1.05 && apart > n * .6 ? 'split' : 'fill'); return follow(c, lay, r) ? lay : null;
}

// ---- Seguir cualquier cosa ----
const film = new Map(), GW = 192;
async function grays(c, prog, signal) {
  const [a, b] = range(c), old = film.get(c.media); if (old && old.a <= a + .05 && old.b >= b - .05) return old;
  const m = mediaOf(c), h = Math.round(GW * m.h / m.w), n = Math.max(2, Math.min(3000, Math.ceil((b - a) * 8))), ts = Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), s = source(c, ts), x = cv(GW, h), f = [];
  try { for (let i = 0; i < n; i++) { alive(signal); const q = await s.next(); if (q) q.draw(x, 0, 0, GW, h); f.push(gray(x, GW, h)); if (i % 8 === 0) { prog(i / n); await new Promise(z => setTimeout(z)); } } } finally { s.close(); }
  const r = { a, b, ts, f, w: GW, h }; film.clear(); film.set(c.media, r); return r;
}
export async function track(c, t0, px, py, prog = () => {}, signal) {
  const g = await grays(c, p => prog(p * .8), signal), { w, h, f, ts } = g, R = Math.round(w * .055), n = (2 * R + 1) ** 2;
  let i0 = 0; ts.forEach((t, i) => { if (Math.abs(t - t0) < Math.abs(ts[i0] - t0)) i0 = i; });
  const cx = Math.max(R, Math.min(w - R - 1, Math.round(px * w))), cy = Math.max(R, Math.min(h - R - 1, Math.round(py * h)));
  const grab = (im, X, Y) => { const o = new Float32Array(n); let i = 0, s = 0; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) s += o[i++] = im[(Y + y) * w + X + x]; s /= n; let e = 0; for (i = 0; i < n; i++) { o[i] -= s; e += o[i] * o[i]; } e = Math.sqrt(e) || 1; for (i = 0; i < n; i++) o[i] /= e; return o; };
  const first = grab(f[i0], cx, cy), pos = Array(f.length); pos[i0] = [cx, cy, 1]; let seen = 0;
  for (const d of [1, -1]) {
    let T = first.slice(), X = cx, Y = cy, vx = 0, vy = 0, lost = 0;
    for (let i = i0 + d; i >= 0 && i < f.length; i += d) {
      const G = Math.min(60, 13 + lost * 5), ox = Math.round(X + vx), oy = Math.round(Y + vy); let best = -1, bx = X, by = Y;
      const test = (x, y) => { if (x < R || y < R || x > w - R - 1 || y > h - R - 1) return; let s = 0, e = 0, k = 0; const im = f[i]; let sm = 0; for (let v = -R; v <= R; v += 1) for (let u = -R; u <= R; u += 1) { const q = im[(y + v) * w + x + u]; s += q * T[k++]; sm += q; e += q * q; } const c = s / Math.sqrt(Math.max(1, e - sm * sm / n)); if (c > best) { best = c; bx = x; by = y; } };
      for (let y = oy - G; y <= oy + G; y += 2) for (let x = ox - G; x <= ox + G; x += 2) test(x, y); const mx = bx, my = by; for (let y = my - 1; y <= my + 1; y++) for (let x = mx - 1; x <= mx + 1; x++) test(x, y);
      if (best > .6) { vx = lost ? 0 : (bx - X) * .6; vy = lost ? 0 : (by - Y) * .6; X = bx; Y = by; lost = 0; seen++; if (best > .75) { const N = grab(f[i], X, Y); for (let k = 0; k < n; k++) T[k] = T[k] * .82 + N[k] * .1 + first[k] * .08; } } else { lost++; vx = vy = 0; }
      pos[i] = [X, Y, lost ? 0 : 1]; if (i % 12 === 0) { alive(signal); prog(.8 + .2 * seen / f.length); await new Promise(z => setTimeout(z)); }
    }
  }
  return { ok: seen / Math.max(1, f.length - 1), pts: pos.map(([x, y], i) => ({ t: ts[i], x: x / w, y: y / h })) };
}
// Suaviza el recorrido del sujeto y lo deja en pocos puntos.
export function glide(pts, z) {
  const s = pts.map((p, i) => { let x = 0, y = 0, w = 0; for (let j = Math.max(0, i - 5); j <= Math.min(pts.length - 1, i + 5); j++) { const g = Math.exp(-((j - i) ** 2) / 10); x += pts[j].x * g; y += pts[j].y * g; w += g; } return { t: p.t, x: x / w, y: y / w, z }; });
  const out = [s[0]]; for (let i = 1; i < s.length; i++) { const a = out.at(-1), p = s[i]; if (i === s.length - 1 || Math.hypot(p.x - a.x, p.y - a.y) > .012 || (p.t - a.t > .8 && Math.hypot(p.x - a.x, p.y - a.y) > .004)) { if (s[i - 1].t - a.t > .5 && Math.hypot(s[i - 1].x - a.x, s[i - 1].y - a.y) < .012) out.push({ ...a, t: s[i - 1].t }); out.push(p); } }
  return out;
}
