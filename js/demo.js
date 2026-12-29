// Proyecto de ejemplo: tres paisajes dibujados aquí mismo, música sintetizada y subtítulos.
import { S, newProject, makeClip, setCaptions, uid } from './model.js';
import { attach } from './media.js';
const W = 1080, H = 1920;
function scene(n) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const grad = (a, y0 = 0, y1 = H) => { const g = x.createLinearGradient(0, y0, 0, y1); a.forEach((k, i) => g.addColorStop(i / (a.length - 1), k)); return g; };
  const ridge = (y, amp, seed, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 12) x.lineTo(i, y + Math.sin(i / 170 + seed) * amp + Math.sin(i / 61 + seed * 3) * amp * .4 + Math.sin(i / 23 + seed * 7) * amp * .12); x.lineTo(W, H); x.fill(); };
  let r = 7 + n * 13; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  if (n === 0) {
    x.fillStyle = grad(['#24476b', '#d9776a', '#ffc27a'], 0, 1150); x.fillRect(0, 0, W, 1150);
    x.fillStyle = '#fff1c9'; x.beginPath(); x.arc(560, 960, 150, 0, 7); x.fill();
    x.fillStyle = grad(['#e58a63', '#2c5a78', '#0f2a45'], 1150, H); x.fillRect(0, 1150, W, H);
    for (let i = 0; i < 70; i++) { const y = 1155 + i * i * .16, w = 60 + rnd() * 260 + i; x.fillStyle = `rgba(255,232,180,${.65 - i * .008})`; x.fillRect(560 - w / 2 + (rnd() - .5) * i * 5, y, w, 3 + i * .12); }
    x.fillStyle = '#16293b'; x.beginPath(); x.moveTo(180, 1290); x.quadraticCurveTo(300, 1350, 430, 1290); x.lineTo(400, 1350); x.lineTo(215, 1350); x.fill(); x.beginPath(); x.moveTo(300, 1275); x.lineTo(300, 1010); x.quadraticCurveTo(410, 1150, 420, 1275); x.fill(); x.fillStyle = '#f7e3c4'; x.beginPath(); x.moveTo(288, 1275); x.lineTo(288, 1050); x.quadraticCurveTo(215, 1180, 200, 1275); x.fill();
  } else if (n === 1) {
    x.fillStyle = grad(['#7fc4dd', '#e9f3e6']); x.fillRect(0, 0, W, H);
    ridge(860, 130, 1, '#a9c9cf'); ridge(1040, 110, 2.4, '#6d9fa6'); ridge(1230, 90, 4, '#3d7672'); ridge(1420, 60, 5.2, '#24534a');
    for (let i = 0; i < 46; i++) { const X = rnd() * W, y = 1480 + rnd() * 380, s = .5 + (y - 1440) / 420; x.fillStyle = i % 2 ? '#123a32' : '#1a4a3d'; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(X, y - 210 * s + k * 42 * s); x.lineTo(X + (34 + k * 13) * s, y - 95 * s + k * 38 * s); x.lineTo(X - (34 + k * 13) * s, y - 95 * s + k * 38 * s); x.fill(); } }
  } else {
    x.fillStyle = grad(['#0f1a33', '#3b3560', '#c9606a'], 0, 1500); x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) x.fillRect(rnd() * W, rnd() * 700, 3, 3);
    x.fillStyle = '#f6ead0'; x.beginPath(); x.arc(810, 380, 85, 0, 7); x.fill();
    for (const [col, lit, y0, k] of [['#3a3557', '#8d6a78', 900, 7], ['#1f2340', '#ffd27a', 1080, 5]]) for (let i = 0; i <= k; i++) {
      const w = W / k, X = i * w - 40, y = y0 + rnd() * 380; x.fillStyle = col; x.fillRect(X, y, w * .92, H);
      x.fillStyle = lit; for (let a = y + 40; a < H; a += 58) for (let b = X + 20; b < X + w * .92 - 30; b += 44) if (rnd() > .55) x.fillRect(b, a, 20, 28);
    }
  }
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .9));
}
function music(sec) {
  const sr = 22050, n = sr * sec, d = new Float32Array(n), ch = [[220, 277.2, 329.6], [185, 220, 277.2], [146.8, 185, 220], [164.8, 207.7, 246.9]];
  for (let i = 0; i < n; i++) { const t = i / sr, bar = t / 2.4 | 0, u = t % 2.4; let v = 0; for (const f of ch[bar % 4]) v += Math.sin(6.2832 * f * t) * .05 * Math.min(1, u * 4) * Math.min(1, (2.4 - u) * 4); const b = t % .6, a = t % .3; v += Math.sin(6.2832 * (50 + 70 * Math.exp(-b * 30)) * b) * .5 * Math.exp(-b * 9); v += Math.sin(6.2832 * ch[bar % 4][(t / .3 | 0) % 3] * 2 * t) * .1 * Math.exp(-a * 9); d[i] = v; }
  const b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, q) => [...q].forEach((c, i) => b.setUint8(o + i, c.charCodeAt()));
  s(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32000, true);
  return new Blob([b.buffer], { type: 'audio/wav' });
}
export async function demo() {
  const P = S.P = newProject(); P.demo = true; P.name = 'Proyecto de ejemplo';
  const names = ['Mar al atardecer', 'Montañas', 'Ciudad de noche'], mot = ['acercar', 'derecha', 'alejar'], tr = [null, 'zoomRapido', 'latigo'];
  for (let i = 0; i < 3; i++) {
    const m = attach({ id: uid('m'), name: names[i], kind: 'image', w: W, h: H, dur: 0, hasAudio: false }, await scene(i)); P.media.push(m);
    P.clips.push(makeClip('image', { media: m.id, track: 'v1', start: i * 3.2, dur: 3.2, motion: mot[i], trans: tr[i] && { type: tr[i], dur: .7 } }));
  }
  const a = attach({ id: uid('m'), name: 'Música de ejemplo', kind: 'audio', w: 0, h: 0, dur: 9.6, hasAudio: true }, music(9.6)); P.media.push(a);
  P.clips.push(makeClip('audio', { media: a.id, track: 'a1', start: 0, dur: 9.6, vol: .7, fadeOut: 1.2 }));
  P.clips.push(makeClip('text', { track: 't1', start: .2, dur: 2.7, text: 'Edita aquí mismo', preset: 'gancho' }));
  let t = .5; setCaptions('Así se ven tus subtítulos, palabra por palabra. Corta, mueve y une tus videos. Cuando termines, expórtalo en alta calidad.'.split(' ').map(w => { const d = .22 + w.length * .035, o = { w, t, d }; t += d + (/[.,]$/.test(w) ? .22 : .03); return o; }));
  S.t = 1.75;
}
