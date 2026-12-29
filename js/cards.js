// Rótulos de iglesia: versículo con su cita, nombre del predicador y portada (entrada y cierre).
import { M, end } from './model.js';
export const CARDS = {
  verso:   { n: 'Versículo, oscuro', kind: 'verso', bg: 'rgba(10,14,24,.78)', ink: '#ffffff', hot: '#ffd98a' },
  versoc:  { n: 'Versículo, claro', kind: 'verso', bg: 'rgba(255,255,255,.93)', ink: '#17191c', hot: '#8a3f0a' },
  versos:  { n: 'Versículo, sin fondo', kind: 'verso', bg: null, ink: '#ffffff', hot: '#ffd98a' },
  nombre:  { n: 'Nombre', kind: 'nombre', bg: '#ffffff', ink: '#17191c', hot: '#2a5dc3' },
  portada: { n: 'Portada', kind: 'portada', bg: '#16233f', ink: '#ffffff', hot: '#2a5dc3' },
};
const mid = (v, a, b) => Math.max(a, Math.min(b, v)), ease = q => 1 - (1 - q) ** 3;
const F = { v: px => `700 ${px}px "Lora", Georgia, serif`, b: px => `800 ${px}px "Poppins", sans-serif` };
function lines(x, text, max) {
  return String(text || '').split('\n').flatMap(p => { const out = []; let l = ''; for (const w of p.split(/\s+/).filter(Boolean)) { const n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > max) { out.push(l); l = w; } else l = n; } if (l) out.push(l); return out; });
}
// Texto oscuro o claro según el fondo elegido.
export const over = c => { const n = parseInt(c.slice(1), 16), f = v => (v /= 255) <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255) > .4 ? '#17191c' : '#ffffff'; };
function box(x, X, Y, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); }

// Devuelve el recuadro que ocupa, para poder moverlo con el ratón.
export function drawCard(x, W, H, c, t) {
  const st = CARDS[c.preset], now = t - c.start, left = end(c) - t, q = ease(mid(now / .45, 0, 1)), o = mid(left / .35, 0, 1), U = Math.min(W, H * .75);
  x.save(); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const R = st.kind === 'verso' ? verse(x, W, H, c, st, q, o, U) : st.kind === 'nombre' ? name(x, W, H, c, st, q, o, U) : cover(x, W, H, c, st, now, left, U);
  x.restore(); return R;
}
function verse(x, W, H, c, st, q, o, U) {
  const tall = H > W, bw = W * (tall ? .86 : .7), pad = U * .06, maxH = H * .5; let px = U * .068 * c.scale, L, rows;
  // La letra se achica lo justo para que un pasaje largo quepa entero.
  for (let i = 0; i < 30; i++) { x.font = F.v(px); L = lines(x, c.text, bw - pad * 2); rows = L.length * px * 1.36; if (rows + pad * 2 + (c.sub ? px * 1.5 : 0) <= maxH && L.every(s => x.measureText(s).width <= bw - pad * 2)) break; px *= .94; }
  const cp = Math.max(px * .72, U * .034), bh = rows + pad * 2 + (c.sub ? cp * 1.9 : 0);
  x.globalAlpha *= q * o; x.translate(W / 2 + c.x * W, H / 2 + c.y * H + (1 - q) * U * .05); x.rotate(c.rot * Math.PI / 180);
  if (st.bg) { x.fillStyle = st.bg; box(x, -bw / 2, -bh / 2, bw, bh, U * .035); x.fill(); } else { x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = px * .35; x.shadowOffsetY = px * .05; }
  x.textAlign = 'center'; x.font = F.v(px); x.fillStyle = st.ink; L.forEach((s, i) => x.fillText(s, 0, -bh / 2 + pad + (i + .5) * px * 1.36 + px * .33));
  if (c.sub) { x.font = F.b(cp); x.fillStyle = c.color || st.hot; x.fillText(c.sub, 0, bh / 2 - pad - cp * .1); }
  return { cx: .5 + c.x, cy: .5 + c.y, w: bw / W, h: bh / H, rot: c.rot };
}
function name(x, W, H, c, st, q, o, U) {
  let a = U * .058 * c.scale; const b = () => a * .66, hot = c.color || st.hot, max = W * .8;
  const wide = () => { x.font = F.b(a); const p = x.measureText(c.text).width; x.font = F.b(b()); return Math.max(p, c.sub ? x.measureText(c.sub).width : 0); }; let w = wide(); if (w > max) { a *= max / w; w = wide(); }
  const pad = a * .5, h1 = a * 1.62, h2 = c.sub ? b() * 1.75 : 0, bw = w + pad * 2.4, bh = h1 + h2, X = W * .06 + c.x * W, Y = H / 2 + c.y * H - bh / 2, k = q * ease(o);
  x.beginPath(); x.rect(X, Y, bw * k, bh); x.clip();
  x.font = F.b(a); const w1 = x.measureText(c.text).width + pad * 2, w2 = c.sub ? (x.font = F.b(b()), x.measureText(c.sub).width + pad * 2) : 0;
  x.fillStyle = st.bg; box(x, X, Y, w1, h1, [a * .16, a * .16, w2 >= w1 ? 0 : a * .16, 0]); x.fill(); x.fillStyle = st.ink; x.font = F.b(a); x.fillText(c.text, X + pad, Y + h1 / 2 + a * .35);
  if (c.sub) { x.fillStyle = hot; box(x, X, Y + h1, w2, h2, [0, w2 > w1 ? a * .16 : 0, a * .16, a * .16]); x.fill(); x.fillStyle = over(hot); x.font = F.b(b()); x.fillText(c.sub, X + pad, Y + h1 + h2 / 2 + b() * .35); }
  return { cx: (X + bw / 2) / W, cy: .5 + c.y, w: bw / W, h: bh / H, rot: 0 };
}
function cover(x, W, H, c, st, now, left, U) {
  const bg = c.color || st.bg, ink = over(bg), im = c.logo && M.get(c.logo)?.bmp;
  // Tapa la pantalla entera; la entrada se abre hacia el video y el cierre llega desde él.
  x.globalAlpha *= (c.marca === 'cierre' ? mid(now / .4, 0, 1) : 1) * (c.marca === 'cierre' ? 1 : mid(left / .4, 0, 1));
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const e = ease(mid((now - (c.marca === 'cierre' ? .25 : 0)) / .7, 0, 1)); x.globalAlpha *= e;
  let a = U * .1 * c.scale, L; for (let i = 0; i < 20; i++) { x.font = F.b(a); L = lines(x, c.text, W * .84); if (L.length <= 3 && L.every(s => x.measureText(s).width <= W * .84)) break; a *= .92; }
  let b = a * .5; x.font = F.b(b); let S = lines(x, c.sub, W * .84); for (let i = 0; i < 20 && (S.length > 3 || S.some(s => x.measureText(s).width > W * .84)); i++) { b *= .92; x.font = F.b(b); S = lines(x, c.sub, W * .84); }
  const k = im ? Math.min(U * .5 / im.width, U * .36 / im.height) : 0, ih = im ? im.height * k : 0, g1 = im && L.length ? a * .7 : 0, g2 = S.length ? a * .5 : 0, th = ih + g1 + L.length * a * 1.2 + g2 + S.length * b * 1.35;
  let Y = H / 2 - th / 2 + (1 - e) * U * .06; const z = .92 + .08 * e; x.translate(W / 2, H / 2); x.scale(z, z); x.translate(-W / 2, -H / 2);
  if (im) { x.imageSmoothingQuality = 'high'; x.drawImage(im, W / 2 - im.width * k / 2, Y, im.width * k, ih); Y += ih + g1; }
  x.textAlign = 'center'; x.fillStyle = ink; x.font = F.b(a); for (const s of L) { x.fillText(s, W / 2, Y + a * .95); Y += a * 1.2; }
  Y += g2; x.font = F.b(b); x.globalAlpha *= .85; for (const s of S) { x.fillText(s, W / 2, Y + b); Y += b * 1.35; }
  return { cx: .5, cy: .5, w: 1, h: 1, rot: 0 };
}
