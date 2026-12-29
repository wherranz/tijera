// Transiciones: cada una dibuja en ctx la mezcla de A (sale) y B (entra) con p de 0 a 1.
const io = p => (p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const out = p => 1 - (1 - p) ** 3;
const al = (x, a, f) => { const o = x.globalAlpha; x.globalAlpha = Math.max(0, Math.min(1, a)) * o; f(); x.globalAlpha = o; };
const at = (x, W, H, img, s, r = 0, dx = 0, dy = 0) => { x.save(); x.translate(W / 2 + dx, H / 2 + dy); x.rotate(r); x.scale(s, s); x.drawImage(img, -W / 2, -H / 2, W, H); x.restore(); };
const push = (dx, dy, blur) => (x, A, B, p, W, H) => {
  const e = io(p), n = blur ? 7 : 1, sp = blur ? Math.sin(p * Math.PI) * .16 : 0;
  for (let i = 0; i < n; i++) al(x, 1 / (i + 1), () => {
    const k = e + (n > 1 ? (i / (n - 1) - .5) * sp : 0);
    x.drawImage(A, -dx * k * W, -dy * k * H, W, H);
    x.drawImage(B, dx * (1 - k) * W, dy * (1 - k) * H, W, H);
    if (blur && k < 0) x.drawImage(A, -dx * (k + 1) * W, -dy * (k + 1) * H, W, H);
    if (blur && k > 1) x.drawImage(B, dx * (2 - k) * W, dy * (2 - k) * H, W, H);
  });
};
const reveal = path => (x, A, B, p, W, H) => { x.drawImage(A, 0, 0, W, H); x.save(); x.beginPath(); path(x, io(p), W, H); x.clip(); x.drawImage(B, 0, 0, W, H); x.restore(); };
const through = col => (x, A, B, p, W, H) => { x.drawImage(p < .5 ? A : B, 0, 0, W, H); al(x, 1 - Math.abs(p * 2 - 1), () => { x.fillStyle = col; x.fillRect(0, 0, W, H); }); };
let tiny;
function small(img, w, h) { tiny ||= document.createElement('canvas'); tiny.width = Math.max(2, w | 0); tiny.height = Math.max(2, h | 0); const c = tiny.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, tiny.width, tiny.height); return tiny; }
const shrink = smooth => (x, A, B, p, W, H) => {
  const k = Math.sin(p * Math.PI), q = Math.max(smooth ? 14 : 10, W * (1 - k) ** 3);
  const draw = img => { x.imageSmoothingEnabled = smooth; x.drawImage(q >= W * .98 ? img : small(img, q, q * H / W), 0, 0, W, H); x.imageSmoothingEnabled = true; };
  if (smooth) { draw(A); al(x, io(p), () => draw(B)); } else draw(p < .5 ? A : B);
};

export const TRANS = {
  fundido: ['Fundido', (x, A, B, p, W, H) => { x.drawImage(A, 0, 0, W, H); al(x, p, () => x.drawImage(B, 0, 0, W, H)); }],
  negro: ['A negro', through('#000')],
  blanco: ['Destello', through('#fff')],
  latigo: ['Latigazo', push(1, 0, 1)],
  latigoV: ['Latigazo vertical', push(0, 1, 1)],
  empujeI: ['Empuje izquierda', push(1, 0)],
  empujeD: ['Empuje derecha', push(-1, 0)],
  empujeA: ['Empuje arriba', push(0, 1)],
  cubrir: ['Cubrir', (x, A, B, p, W, H) => { x.drawImage(A, 0, 0, W, H); al(x, p * .5, () => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }); x.drawImage(B, 0, (1 - out(p)) * H, W, H); }],
  zoom: ['Zoom', (x, A, B, p, W, H) => { const e = io(p); at(x, W, H, B, .7 + .3 * out(p)); al(x, 1 - e, () => at(x, W, H, A, 1 + e * 2.4)); }],
  zoomRapido: ['Zoom con estela', (x, A, B, p, W, H) => { const f = p < .5, k = Math.sin(p * Math.PI), img = f ? A : B, s = f ? 1 + io(p) * 2.5 : 2.2 - 1.2 * out(p * 2 - 1); for (let i = 0; i < 7; i++) al(x, 1 / (i + 1), () => at(x, W, H, img, s * (1 + i * .05 * k))); }],
  giro: ['Giro', (x, A, B, p, W, H) => { const f = p < .5, k = Math.sin(p * Math.PI), e = io(p), r = f ? e * 2.2 : (e - 1) * 2.2; for (let i = 0; i < 7; i++) al(x, 1 / (i + 1), () => at(x, W, H, f ? A : B, 1 + k * 1.1, r + i * .05 * k)); }],
  desenfoque: ['Desenfoque', shrink(true)],
  pixel: ['Pixelado', shrink(false)],
  barrido: ['Barrido', reveal((x, e, W, H) => x.rect(0, 0, W * e, H))],
  diagonal: ['Diagonal', reveal((x, e, W, H) => { const k = e * (W + H); x.moveTo(0, 0); x.lineTo(k, 0); x.lineTo(k - H, H); x.lineTo(0, H); })],
  iris: ['Círculo', reveal((x, e, W, H) => x.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * e, 0, 7))],
  reloj: ['Reloj', reveal((x, e, W, H) => { x.moveTo(W / 2, H / 2); x.arc(W / 2, H / 2, W + H, -Math.PI / 2, -Math.PI / 2 + e * 6.2832); })],
  persianas: ['Persianas', reveal((x, e, W, H) => { for (let i = 0; i < 9; i++) x.rect(0, i * H / 9, W, H / 9 * e + .5); })],
  puertas: ['Puertas', (x, A, B, p, W, H) => {
    const e = io(p); at(x, W, H, B, .85 + .15 * e);
    for (const s of [0, 1]) { x.save(); x.beginPath(); const dx = (s ? 1 : -1) * e * W / 2; x.rect(s * W / 2 + dx, 0, W / 2, H); x.clip(); x.drawImage(A, dx, 0, W, H); x.restore(); }
  }],
  glitch: ['Glitch', (x, A, B, p, W, H) => {
    const step = p * 14 | 0, rnd = n => { const v = Math.sin(n * 91.7 + step * 47.3) * 43758.5; return v - Math.floor(v); }, k = Math.sin(p * Math.PI);
    x.drawImage(rnd(1) < p ? B : A, 0, 0, W, H);
    for (let i = 0; i < 12; i++) { const y = rnd(i + 5) * H, h = rnd(i + 30) * H * .09 + 2; const img = rnd(i + 60) < p ? B : A; x.drawImage(img, 0, y / H * img.height, img.width, Math.min(h / H * img.height, img.height * (1 - y / H)), (rnd(i + 90) - .5) * W * .35 * k, y, W, Math.min(h, H - y)); }
    x.save(); x.globalCompositeOperation = 'screen'; al(x, .35 * k, () => { x.fillStyle = step % 2 ? '#0ff' : '#f04'; x.fillRect(0, rnd(3) * H, W, H * .12); }); x.restore();
  }],
  luz: ['Fuga de luz', (x, A, B, p, W, H) => {
    x.drawImage(A, 0, 0, W, H); al(x, io(p), () => x.drawImage(B, 0, 0, W, H));
    const k = Math.sin(p * Math.PI), g = x.createRadialGradient(W * p * 1.2, H * .4, 0, W * p * 1.2, H * .4, Math.max(W, H) * .8);
    g.addColorStop(0, `rgba(255,214,130,${k})`); g.addColorStop(.35, `rgba(255,96,40,${k * .75})`); g.addColorStop(1, 'rgba(120,0,20,0)');
    x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
  }],
};
