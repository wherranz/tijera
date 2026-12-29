// Compositor: dibuja un instante del proyecto. Lo usan igual la vista previa y la exportación.
import { S, end, srcTime, posed, transWindow, onTrack } from './model.js';
import { TRANS } from './transitions.js';
import { CARDS, drawCard } from './cards.js';
import { panes, cropAt } from './layout.js';

export const FONTS = { 'Oswald': 700, 'Montserrat': 900, 'Anton': 400, 'Poppins': 800, 'Bebas Neue': 400, 'Archivo Black': 400, 'Luckiest Guy': 400, 'Bangers': 400, 'Permanent Marker': 400, 'Lora': 700, 'Rubik': 800 };
export const CAPS = {
  // La palabra que suena crece y empuja a las demás; todas comparten la línea base.
  mensaje:  { n: 'Iglesia', font: 'Oswald', upper: 1, color: '#ffffff', active: '#2a5dc3', stroke: '#000000', sw: .15, soft: 1, mode: 'color', grow: 1.32, size: .667, gap: .24, lh: 1.51, base: .405, max: .8 },
  impacto:  { n: 'Impacto', font: 'Montserrat', upper: 1, color: '#ffffff', active: '#ffe14d', stroke: '#000000', sw: .16, mode: 'color', pop: 1 },
  caja:     { n: 'Caja', font: 'Poppins', upper: 0, color: '#ffffff', active: '#e8362b', stroke: '#000000', sw: .08, mode: 'box' },
  karaoke:  { n: 'Karaoke', font: 'Montserrat', upper: 1, color: '#ffffff', active: '#39e08a', stroke: '#000000', sw: .14, mode: 'karaoke' },
  revela:   { n: 'Palabra a palabra', font: 'Anton', upper: 1, color: '#ffffff', active: '#ffffff', stroke: '#000000', sw: .1, mode: 'reveal', pop: 1 },
  comic:    { n: 'Cómic', font: 'Luckiest Guy', upper: 1, color: '#ffffff', active: '#ff7a1a', stroke: '#1b1030', sw: .2, mode: 'color', pop: 1 },
  cartel:   { n: 'Cartel', font: 'Archivo Black', upper: 0, color: '#111111', active: '#d3122a', stroke: null, sw: 0, bg: '#ffffff', mode: 'color' },
  neon:     { n: 'Brillo', font: 'Rubik', upper: 0, color: '#ffffff', active: '#5df2ff', stroke: null, sw: 0, glow: 1, mode: 'color' },
  cine:     { n: 'Documental', font: 'Lora', upper: 0, color: '#fff6e0', active: '#fff6e0', stroke: null, sw: 0, shadow: 1, mode: 'plain', size: .8 },
  plano:    { n: 'Franja', font: 'Poppins', upper: 0, color: '#ffffff', active: '#ffe14d', stroke: null, sw: 0, bg: '#000000b8', mode: 'color', size: .8 },
};
export const TITLES = {
  limpio:   { n: 'Limpio', font: 'Montserrat', color: '#ffffff', shadow: 1 },
  gancho:   { n: 'Gancho', font: 'Archivo Black', color: '#111111', bg: '#ffffff' },
  alerta:   { n: 'Alerta', font: 'Anton', upper: 1, color: '#ffffff', bg: '#d3122a' },
  contorno: { n: 'Contorno', font: 'Montserrat', upper: 1, color: '#ffe14d', stroke: '#000000', sw: .18 },
  marcador: { n: 'Marcador', font: 'Permanent Marker', color: '#ffffff', stroke: '#000000', sw: .1 },
  cita:     { n: 'Cita', font: 'Lora', color: '#fff6e0', shadow: 1 },
  comic:    { n: 'Cómic', font: 'Bangers', upper: 1, color: '#ffffff', stroke: '#c2185b', sw: .2 },
  brillo:   { n: 'Brillo', font: 'Bebas Neue', upper: 1, color: '#ffffff', glow: 1 },
};
export const FILTERS = {
  Ninguno: { b: 0, c: 0, s: 0, t: 0, v: 0, f: 0 }, Vivo: { b: .03, c: .14, s: .35, t: 0, v: 0, f: 0 }, Cálido: { b: .03, c: .05, s: .12, t: .45, v: .1, f: 0 },
  Frío: { b: 0, c: .08, s: -.08, t: -.45, v: .1, f: 0 }, Cine: { b: -.04, c: .2, s: -.12, t: .15, v: .45, f: .1 }, 'Blanco y negro': { b: 0, c: .2, s: -1, t: 0, v: .25, f: 0 },
  Vintage: { b: .04, c: -.08, s: -.3, t: .4, v: .35, f: .4 }, Dramático: { b: -.08, c: .4, s: -.25, t: -.1, v: .6, f: 0 },
};
export const boxes = {};
const mk = () => document.createElement('canvas');
const cache = {};
function layer(k, W, H) { const c = cache[k] ||= mk(); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); return x; }

// ---- Color por WebGL (funciona también donde ctx.filter no existe) ----
let GL;
function gl() {
  if (GL !== undefined) return GL;
  const c = mk(), g = c.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!g) return (GL = null);
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; };
  const p = g.createProgram();
  g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0,1);}'));
  g.attachShader(p, sh(g.FRAGMENT_SHADER, `precision mediump float;varying vec2 u;uniform sampler2D i;uniform float b,c,s,t,v,f,n,x,y,g;
    void main(){vec4 q=texture2D(i,u);vec3 k=q.rgb;
    if(n>0.){vec3 m=(texture2D(i,u+vec2(x,0.)).rgb+texture2D(i,u-vec2(x,0.)).rgb+texture2D(i,u+vec2(0.,y)).rgb+texture2D(i,u-vec2(0.,y)).rgb)*.25;vec3 d=k-m;k+=clamp(d*n*2.2,-.18,.18)*smoothstep(.004,.03,length(d));}
    if(g>0.)k=pow(max(k,0.),vec3(1./(1.+g)));k+=b;k=(k-.5)*(1.+c)+.5;k*=vec3(1.+t*.22,1.+t*.03,1.-t*.25);
    float l=dot(k,vec3(.299,.587,.114));k=mix(vec3(l),k,1.+s);k=mix(k,k*.78+.14,f);
    vec2 d=u-.5;k*=1.-v*smoothstep(.15,.6,dot(d,d)*1.4);gl_FragColor=vec4(clamp(k,0.,1.)*q.a,q.a);}`));
  g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
  const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
  const U = Object.fromEntries([...'bcstvfnxyg'].map(k => [k, g.getUniformLocation(p, k)]));
  return (GL = { c, g, U });
}
function graded(src, w, h, fx) {
  const G = gl(); w = Math.max(2, Math.min(4096, w | 0)); h = Math.max(2, Math.min(4096, h | 0));
  const x = layer('fx', w, h); src.draw(x, 0, 0, w, h);
  if (!G) return cache.fx;
  if (G.c.width !== w || G.c.height !== h) { G.c.width = w; G.c.height = h; }
  G.g.viewport(0, 0, w, h);
  G.g.texImage2D(G.g.TEXTURE_2D, 0, G.g.RGBA, G.g.RGBA, G.g.UNSIGNED_BYTE, cache.fx);
  const kpx = Math.max(1, Math.min(4, fx.z || 1)), all = { ...fx, x: kpx / w, y: kpx / h };
  for (const k in G.U) G.g.uniform1f(G.U[k], all[k] || 0);
  G.g.drawArrays(G.g.TRIANGLE_STRIP, 0, 4);
  return G.c;
}

// ---- Qué hay en pantalla en t ----
export function plan(t) {
  const ops = [];
  for (const tr of [...S.P.tracks].reverse()) {
    if (tr.hide || tr.kind === 'audio') continue;
    const list = onTrack(tr.id);
    if (tr.kind === 'video') {
      let w = null;
      for (const c of list) { const q = transWindow(c); if (q && t >= q.s && t < q.e) { w = q; break; } }
      if (w) { ops.push({ op: 'trans', a: w.a, b: w.b, p: (t - w.s) / w.d, type: w.b.trans.type }); continue; }
    }
    const c = list.find(c => t >= c.start && t < end(c));
    if (c) ops.push({ op: c.type, c });
  }
  return ops;
}
export const visuals = ops => ops.flatMap(o => (o.op === 'trans' ? [o.a, o.b] : [o.c])).filter(c => c && c.media);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function envelope(c, t) {
  let g = 1;
  if (c.fadeIn > 0) g *= clamp((t - c.start) / c.fadeIn, 0, 1);
  if (c.fadeOut > 0) g *= clamp((end(c) - t) / c.fadeOut, 0, 1);
  return g;
}
function rrect(x, X, Y, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, Math.min(r, w / 2, h / 2)) : x.rect(X, Y, w, h); }

// Un panel del encuadre: el trozo q del original dentro de la caja X,Y,w,h.
function pane(x, s, X, Y, w, h, q, fx) {
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip();
  if (q.w > 1.001 || q.h > 1.001) {
    const k = Math.max(w / s.w, h / s.h) * 1.1, b = layer('b1', 28, Math.max(2, Math.round(28 * h / w))), g = 28 / w; s.draw(b, (w - s.w * k) / 2 * g, (h - s.h * k) / 2 * g, s.w * k * g, s.h * k * g);
    x.imageSmoothingQuality = 'high'; x.drawImage(b.canvas, X, Y, w, h); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(X, Y, w, h);
    const vh = Math.min(h, h / q.h), vw = Math.min(w, w / q.w); X += (w - vw) / 2; Y += (h - vh) / 2; w = vw; h = vh; q = { ...q, w: Math.min(1, q.w), h: Math.min(1, q.h) };
  }
  const iw = w / q.w, ih = h / q.h, dx = -(q.x - q.w / 2) * iw, dy = -(q.y - q.h / 2) * ih;
  if (fx) x.drawImage(graded({ draw: (g, _, __, a, b) => s.draw(g, dx * a / w, dy * b / h, iw * a / w, ih * b / h) }, w, h, { ...fx, z: iw / s.w }), X, Y, w, h);
  else { x.beginPath(); x.rect(X, Y, w, h); x.clip(); s.draw(x, X + dx, Y + dy, iw, ih); }
  x.restore();
}
export function drawClip(x, W, H, c, t, get) {
  const s = get(c); if (!s || !s.w) return; c = posed(c, t);
  const p = clamp((t - c.start) / c.dur, 0, 1), sm = p * p * (3 - 2 * p);
  let k = c.scale, mx = 0, my = 0;
  if (c.motion === 'acercar') k *= 1 + .22 * sm;
  if (c.motion === 'alejar') k *= 1.22 - .22 * sm;
  if (c.motion === 'izquierda') { k *= 1.2; mx = (.5 - sm) * .19 * W; }
  if (c.motion === 'derecha') { k *= 1.2; mx = (sm - .5) * .19 * W; }
  if (c.motion === 'pulso') k *= 1 + .05 * Math.max(0, Math.sin((t - c.start) * Math.PI * 4)) ** 4;
  const cover = c.fit === 'cover', r = (cover ? Math.max : Math.min)(W / s.w, H / s.h);
  const iw = s.w * r, ih = s.h * r;                       // imagen completa
  const w = cover ? W : iw, h = cover ? H : ih;             // marco visible
  x.save();
  x.globalAlpha *= c.op * envelope(c, t);
  if (c.fit === 'blur') {
    const q = Math.max(W / s.w, H / s.h) * 1.1, b = layer('b1', 28, Math.round(28 * H / W));
    s.draw(b, (28 - s.w * q * 28 / W) / 2, (b.canvas.height - s.h * q * 28 / W) / 2, s.w * q * 28 / W, s.h * q * 28 / W);
    const b2 = layer('b2', 112, Math.round(112 * H / W)); b2.imageSmoothingQuality = 'high'; b2.drawImage(b.canvas, 0, 0, b2.canvas.width, b2.canvas.height);
    x.imageSmoothingQuality = 'high'; x.drawImage(b2.canvas, 0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 0, W, H);
  }
  x.translate(W / 2 + c.x * W, H / 2 + c.y * H); x.rotate(c.rot * Math.PI / 180);
  if (c.rad > 0 || (cover && (c.scale !== 1 || c.x || c.y || c.rot))) { rrect(x, -w / 2 * c.scale, -h / 2 * c.scale, w * c.scale, h * c.scale, c.rad * Math.min(w, h) * c.scale / 2); x.clip(); }
  x.translate(mx, my); x.scale(c.flip ? -k : k, k);
  const fx = { ...c.fx, n: c.nit || 0 }, on = fx.b || fx.c || fx.s || fx.t || fx.v || fx.f || fx.g || fx.n;
  if (cover && c.lay) panes(c.lay, W, H).forEach(([a, b, pw, ph], i) => { const X = Math.round(a * W), Y = Math.round(b * H), w2 = Math.round((a + pw) * W) - X, h2 = Math.round((b + ph) * H) - Y; pane(x, s, X - W / 2, Y - H / 2, w2, h2, cropAt(c.lay.crops[i], c.type === 'image' ? c.in : srcTime(c, t), s.w / s.h, w2 / h2), on ? fx : null); });
  else if (on) x.drawImage(graded({ draw: (g, X, Y, a, b) => s.draw(g, X - (iw - w) / 2 * a / w, Y - (ih - h) / 2 * b / h, iw * a / w, ih * b / h) }, w, h, { ...fx, z: iw / s.w }), -w / 2, -h / 2, w, h);
  else s.draw(x, -iw / 2, -ih / 2, iw, ih);
  x.restore();
  boxes[c.id] = { cx: .5 + c.x, cy: .5 + c.y, w: w * c.scale / W, h: h * c.scale / H, rot: c.rot };
}

const font = (st, px) => `${FONTS[st.font] || 700} ${px}px "${st.font}", "Arial Black", sans-serif`;
function wrap(x, words, max, gap) {
  const lines = [[]]; let w = 0;
  for (const o of words) { o.m = x.measureText(o.s).width; if (w && w + gap + o.m > max) { lines.push([]); w = 0; } lines.at(-1).push(o); w += (w ? gap : 0) + o.m; }
  return lines.filter(l => l.length).map(l => ({ l, w: l.reduce((a, o) => a + o.m, 0) + gap * (l.length - 1) }));
}
function glyphs(x, st, s, X, Y, px, color) {
  if (st.soft) { x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = px * .26; x.shadowOffsetX = px * .045; x.shadowOffsetY = px * .06; }
  if (st.stroke && st.sw) { x.lineJoin = 'round'; x.lineWidth = px * st.sw; x.strokeStyle = st.stroke; x.strokeText(s, X, Y); }
  if (st.soft) { x.shadowColor = 'transparent'; x.shadowBlur = x.shadowOffsetX = x.shadowOffsetY = 0; }
  if (st.glow) { x.shadowColor = color === '#ffffff' ? '#ffffffb0' : color; x.shadowBlur = px * .45; }
  else if (st.soft) { /* la sombra va detrás del contorno */ }
  else if (st.shadow || st.stroke) { x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = px * .14; x.shadowOffsetY = px * .05; }
  x.fillStyle = color; x.fillText(s, X, Y);
  x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
}
export function capStyle(cp) { const st = { ...CAPS[cp.preset] || CAPS.impacto }; for (const k of ['color', 'active', 'font', 'upper']) if (cp[k] != null) st[k] = cp[k]; return st; }

export function drawCap(x, W, H, c, t, cp) {
  const st = capStyle(cp), px = Math.min(W, H * .75) * .088 * cp.size * (st.size || 1), now = t - c.start;
  x.save(); x.font = font(st, px); x.textBaseline = 'alphabetic';
  let ai = -1; c.words.forEach((w, i) => { if (now >= w.t - .02) ai = i; });
  const words = c.words.map((w, i) => ({ s: st.upper ? w.w.toLocaleUpperCase('es') : w.w, i, k: w.k, t: w.t }));
  const gap = px * (st.gap || .36), lh = px * (st.lh || 1.22), base = st.base || .35, wide = Math.max(0, ...words.map(o => x.measureText(o.s).width)) * ((st.grow || 1) - 1), lines = wrap(x, words, W * (st.max || .86) - wide, gap);
  if (st.grow) for (const l of lines) for (const o of l.l) { const nx = words[o.i + 1], up = clamp((now - o.t) / .1, 0, 1), dn = nx ? clamp((now - nx.t) / .1, 0, 1) : 0; o.z = 1 + (st.grow - 1) * (o.i <= ai ? Math.max(0, up - dn) : 0); l.w += o.m * (o.z - 1); o.m *= o.z; }
  const bw = Math.max(...lines.map(l => l.w)), bh = lines.length * lh, cx = W / 2 + cp.x * W, cy = H / 2 + cp.y * H;
  const inP = clamp(now / .14, 0, 1);
  x.translate(cx, cy);
  if (st.pop) { const s = .86 + .14 * (1 - (1 - inP) ** 3); x.scale(s, s); }
  if (st.bg) { x.fillStyle = st.bg; const pd = px * .32; for (const [i, l] of lines.entries()) { rrect(x, -l.w / 2 - pd, -bh / 2 + i * lh - px * .04, l.w + pd * 2, lh + px * .08, px * .22); x.fill(); } }
  lines.forEach((ln, li) => {
    let X = -ln.w / 2; const Y = -bh / 2 + li * lh + lh * .5 + px * base;
    for (const o of ln.l) {
      const act = o.i === ai, past = o.i <= ai;
      if (st.mode === 'reveal' && !past) { X += o.m + gap; continue; }
      let col = o.k ? st.active : st.color, s = 1;
      if ((st.mode === 'color' && act) || (st.mode === 'karaoke' && past)) col = st.active;
      if (st.mode === 'reveal' || (st.pop && act)) { const q = clamp((now - o.t) / .13, 0, 1); s = st.mode === 'reveal' ? 1.35 - .35 * q : 1 + .1 * q; }
      if (st.mode === 'box' && act) { x.fillStyle = st.active; rrect(x, X - px * .16, Y - px * .88, o.m + px * .32, px * 1.16, px * .2); x.fill(); col = st.color; }
      if (o.z) { x.save(); x.translate(X, Y); x.scale(o.z, o.z); glyphs(x, st, o.s, 0, 0, px, col); x.restore(); X += o.m + gap; continue; }
      x.save(); x.translate(X + o.m / 2, Y - px * .35); x.scale(s, s); glyphs(x, st, o.s, -o.m / 2, px * .35, px, col); x.restore();
      X += o.m + gap;
    }
  });
  // El emoji de la frase aparece con su palabra, encima del texto (o debajo si no cabe).
  let em = null; for (const w of c.words) if (w.e && now >= w.t - .02) em = w;
  if (em) { const z = px * 1.75, u = clamp((now - em.t) / .22, 0, 1), s = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, up = cy - bh / 2 - z * 1.1 > 0; x.font = `${z}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.translate(0, up ? -bh / 2 - z * .55 : bh / 2 + z * .6); x.scale(Math.max(.01, s), Math.max(.01, s)); x.fillText(em.e, 0, 0); }
  x.restore();
  boxes[c.id] = { cx: .5 + cp.x, cy: .5 + cp.y, w: (bw + px * .6) / W, h: (bh + px * .3) / H, rot: 0 };
}
export function drawTitle(x, W, H, c, t) {
  if (CARDS[c.preset]) { boxes[c.id] = drawCard(x, W, H, c, t); return; }
  const st = { ...TITLES[c.preset] || TITLES.limpio }; if (c.color) st.color = c.color; if (c.font) st.font = c.font;
  const px = Math.min(W, H * .75) * .1 * c.scale; x.save(); x.font = font(st, px); x.textBaseline = 'alphabetic';
  const now = t - c.start, left = end(c) - t, A = c.anim, q = clamp(now / .35, 0, 1), e = 1 - (1 - q) ** 3, o = clamp(left / .2, 0, 1);
  let txt = st.upper ? c.text.toLocaleUpperCase('es') : c.text;
  const lines = txt.split('\n').flatMap(l => wrap(x, l.split(/\s+/).filter(Boolean).map(s => ({ s })), W * .88, px * .26)).map(l => ({ w: l.w, s: l.l.map(o => o.s).join(' ') }));
  if (!lines.length) { x.restore(); return; }
  const lh = px * 1.2, bh = lines.length * lh, bw = Math.max(...lines.map(l => l.w));
  let show = Infinity; if (A === 'escribir') show = Math.floor(now * 22);
  if (A !== 'ninguna') x.globalAlpha *= o;
  x.translate(W / 2 + c.x * W, H / 2 + c.y * H + (A === 'subir' ? (1 - e) * px * 1.4 : 0)); x.rotate(c.rot * Math.PI / 180);
  if (A === 'fundido' || A === 'subir') x.globalAlpha *= q;
  if (A === 'pop') { const s = q < 1 ? 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2 : 1; x.scale(Math.max(.01, s), Math.max(.01, s)); }
  lines.forEach((l, i) => {
    const Y = -bh / 2 + i * lh; if (show <= 0) return;
    const s = l.s.slice(0, show); show -= l.s.length;
    if (st.bg) { x.fillStyle = st.bg; rrect(x, -l.w / 2 - px * .3, Y - px * .03, l.w + px * .6, lh + px * .06, px * .16); x.fill(); }
    x.textAlign = 'left'; glyphs(x, st, s, -x.measureText(l.s).width / 2, Y + lh * .5 + px * .35, px, st.color);
  });
  x.restore();
  boxes[c.id] = { cx: .5 + c.x, cy: .5 + c.y, w: (bw + px * .6) / W, h: (bh + px * .2) / H, rot: c.rot };
}

export function render(x, W, H, t, get, ops = plan(t)) {
  for (const k in boxes) delete boxes[k];
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = S.P.bg; x.fillRect(0, 0, W, H);
  for (const o of ops) {
    if (o.op === 'trans') {
      const a = layer('A', W, H), b = layer('B', W, H);
      if (o.a) drawClip(a, W, H, o.a, t, get);
      drawClip(b, W, H, o.b, t, get);
      x.save(); (TRANS[o.type] || TRANS.fundido)[1](x, a.canvas, b.canvas, clamp(o.p, 0, 1), W, H); x.restore();
    } else if (o.op === 'cap') drawCap(x, W, H, o.c, t, S.P.caps);
    else if (o.op === 'text') drawTitle(x, W, H, posed(o.c, t), t);
    else drawClip(x, W, H, o.c, t, get);
  }
}
