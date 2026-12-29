// Encuadres: qué parte del video original va en cada panel de la pantalla.
// Un recorte es {x,y,z,k?}: centro (0..1 del original), tamaño (1 = lo máximo sin bordes) y puntos en el tiempo del archivo.
export const LAYS = {
  fill:   { n: 'Llenar', c: [[.5, .5, 1]] },
  split:  { n: 'Dos', r: .5, c: [[.27, .5, .9], [.73, .5, .9]] },
  three:  { n: 'Tres', r: .5, c: [[.5, .5, .7], [.2, .5, .7], [.8, .5, .7]] },
  four:   { n: 'Cuatro', r: .5, c: [[.25, .27, .5], [.75, .27, .5], [.25, .73, .5], [.75, .73, .5]] },
  screen: { n: 'Pantalla', r: .4, c: [[.5, .5, 99], [.85, .78, .4]] },
  game:   { n: 'Juego', r: .3, c: [[.14, .2, .32], [.5, .5, 1]] },
};
export const newLay = type => ({ type, r: LAYS[type].r || .5, crops: LAYS[type].c.map(([x, y, z]) => ({ x, y, z })) });
export function panes(lay, W, H) {
  const r = lay.r, q = 1 - r, wide = W > H * 1.05;
  if (lay.type === 'fill') return [[0, 0, 1, 1]];
  if (lay.type === 'four') return [[0, 0, .5, r], [.5, 0, .5, r], [0, r, .5, q], [.5, r, .5, q]];
  if (lay.type === 'three') return wide ? [[0, 0, r, 1], [r, 0, q, .5], [r, .5, q, .5]] : [[0, 0, 1, r], [0, r, .5, q], [.5, r, .5, q]];
  return wide ? [[0, 0, r, 1], [r, 0, q, 1]] : [[0, 0, 1, r], [0, r, 1, q]];
}
const mid = (v, a, b) => Math.max(a, Math.min(b, v));
export function base(sr, pr) { return sr > pr ? { w: pr / sr, h: 1 } : { w: 1, h: sr / pr }; }
export const zmax = (sr, pr) => { const b = base(sr, pr); return 1 / Math.min(b.w, b.h); };
export function raw(cr, t) {
  const k = cr.k; if (!k?.length) return { x: cr.x, y: cr.y, z: cr.z };
  if (t <= k[0].t) return k[0];
  let lo = 0, hi = k.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (k[m].t <= t) lo = m; else hi = m - 1; }
  const a = k[lo], b = k[lo + 1]; if (!b || b.j) return a;
  // Curva suave: sin frenar entre puntos cuando sigue en la misma dirección, y sin pasarse.
  const p = (t - a.t) / (b.t - a.t), D = b.t - a.t, sl = (u, v, n) => (v[n] - u[n]) / (v.t - u.t), tan = (u, v, w, n) => { if (!u || !w || v.j || w.j) return 0; const c = sl(u, v, n), d = sl(v, w, n); return c * d <= 0 ? 0 : 2 * c * d / (c + d); };
  const f = n => { const m0 = tan(k[lo - 1], a, b, n) * D, m1 = tan(a, b, k[lo + 2], n) * D, q = p * p, c = q * p; return (2 * c - 3 * q + 1) * a[n] + (c - 2 * q + p) * m0 + (3 * q - 2 * c) * b[n] + (c - q) * m1; }; return { x: f('x'), y: f('y'), z: f('z') };
}
// Recorte ya encajado dentro del original. sr y pr: proporción del original y del panel.
export function cropAt(cr, t, sr, pr) {
  const q = raw(cr, t), b = base(sr, pr), z = mid(q.z, .08, zmax(sr, pr)), w = b.w * z, h = b.h * z;
  return { w, h, z, x: w >= 1 ? .5 : mid(q.x, w / 2, 1 - w / 2), y: h >= 1 ? .5 : mid(q.y, h / 2, 1 - h / 2) };
}
// Cambia un recorte: fijo para todo el clip, o solo desde el instante t si se mueve con el tiempo.
export function setCrop(cr, t, v) {
  if (!cr.k) return Object.assign(cr, v);
  const now = { ...raw(cr, t), ...v }; cr.k = cr.k.filter(k => Math.abs(k.t - t) > .12);
  cr.k.push({ t, x: now.x, y: now.y, z: now.z }); cr.k.sort((a, b) => a.t - b.t);
}
