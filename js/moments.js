// Mejores momentos sin servicios externos: puntúa frases completas de la transcripción por su gancho, ritmo y tema.
const plain = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const set = s => new Set(s.split(' '));
const STOP = set('a al algo ante antes aqui asi aun bien cada como con contra cual cuando cuanto de del desde donde dos el ella ellas ellos en entonces entre era eran es esa esas ese eso esos esta estaba estamos estan estar estas este esto estos estoy fue ha habia hace hacer hacia han hasta hay he hemos la las le les lo los mas me mi mis mucho muy nada ni no nos nosotros o otra otro para pero poco por porque pues que quien se sea ser si sido siempre sin sobre solo somos son soy su sus tambien tan tanto te tener tengo ti tiene tienen todo todos tu tus un una uno unos usted va vamos ver y ya yo the and or of to in is it that this was for on with as are be have you i we they he she at by an but not so what do can will just like');
const HOOK = set('secreto error errores nunca nadie jamas verdad mentira increible problema clave importante cuidado imagina descubri aprendi cambio cambiar peor mejor primero truco consejo razon sorprende impresionante dinero gratis miedo amor vida muerte dios sueno exito fracaso historia fe esperanza gracia perdon perdona milagro oracion orar jesus cristo cruz salvacion proposito promesa bendicion pecado secret mistake mistakes never nobody truth lie incredible problem important imagine best worst reason why how money free fear love story change changed');
const WEAK = set('y e o pero entonces porque pues ademas tambien eso esa ese esto ella ellos el asi aunque sino and but so because then also it that they');
const YOU = set('tu tus te ti usted ustedes contigo you your');
// Título: la frase corta con más fuerza del fragmento; si no hay ninguna, su comienzo.
function title(part) {
  const l = part.map((s, i) => ({ s, n: s.w.length, v: s.pull - i * .15 - (s.gap > .9 || s.full ? 0 : .5) })).filter(o => o.n >= 3 && o.n <= 11).sort((a, b) => b.v - a.v)[0], w = (l && l.v > .3 ? l.s : part[0]).w.map(x => x.w);
  while (w.length > 4 && WEAK.has(plain(w[0]))) w.shift();
  const cut = w.length > 11, t = w.slice(0, cut ? 8 : 11).join(' ').replace(/^[\s,.;:…-]+|[.,;:\s]+$/g, ''); return t.charAt(0).toUpperCase() + t.slice(1) + (cut ? '…' : '');
}
export function best(words, T, { n: max = 6, lo: L0 = 15, hi: H0 = 75 } = {}) {
  if (!words.length) return [];
  // Frases: por puntuación o por una pausa clara.
  const S = []; let cur = [];
  words.forEach((w, i) => { cur.push(w); const nx = words[i + 1], gap = nx ? nx.t - w.t - w.d : 9; if (/[.?!…]["»”)]*$/.test(w.w) || gap > .9 || (cur.length > 40 && gap > .3)) { S.push({ w: cur, a: cur[0].t, b: w.t + w.d, full: /[.?!…]["»”)]*$/.test(w.w) || gap > .9, gap }); cur = []; } });
  if (cur.length) S.push({ w: cur, a: cur[0].t, b: cur.at(-1).t + cur.at(-1).d, full: true, gap: 9 });
  const all = new Map(); for (const w of words) { const k = plain(w.w); if (k.length > 3 && !STOP.has(k)) all.set(k, (all.get(k) || 0) + 1); }
  const pace = words.length / Math.max(1, S.reduce((s, q) => s + q.b - q.a, 0)), lo = T < 40 ? Math.min(6, T * .4) : Math.min(L0, T * .4), hi = T < 40 ? T * .8 : H0, mid = Math.max(20, Math.sqrt(lo * hi)), out = [];
  for (const s of S) {
    const k = s.w.map(w => plain(w.w)), txt = s.w.map(w => w.w).join(' '); s.q = /[?¿]/.test(txt); s.hook = k.filter(x => HOOK.has(x)).length; s.num = /\d/.test(txt); s.you = k.some(x => YOU.has(x)); s.weak = WEAK.has(k[0]); s.k = k;
    s.pull = (s.q ? 1.3 : 0) + Math.min(2, s.hook) * .8 + (s.num ? .5 : 0) + (s.you ? .5 : 0) + (/!/.test(txt) ? .4 : 0) - (s.weak ? 1.2 : 0) - (s.w.length < 3 ? .6 : 0);
  }
  for (let i = 0; i < S.length; i++) for (let j = i; j < S.length; j++) {
    const d = S[j].b - S[i].a; if (d > hi) break; if (d < lo || !S[j].full) continue;
    const part = S.slice(i, j + 1), n = new Map(); let cnt = 0, talk = 0, hook = 0; for (const s of part) { cnt += s.w.length; talk += s.b - s.a; hook += s.hook; for (const x of s.k) if (all.has(x)) n.set(x, (n.get(x) || 0) + 1); }
    let topic = 0; for (const [x, c] of n) if (c > 1) topic += c / all.get(x) * Math.log(1 + c); topic = Math.min(2, topic / Math.sqrt(part.length));
    const rate = cnt / d / pace, dense = talk / d, len = T < 40 ? 0 : -Math.abs(Math.log(d / mid)) * .7;
    out.push({ i, j, d, topic, rate, sc: S[i].pull * 1.5 + topic + Math.min(1.5, hook / d * 12) + (rate - 1) * 1.5 + (dense - .8) * 2 + len + Math.min(.6, S[j].gap * .5) + (/[?¿]/.test(S[j].w.map(w => w.w).join(' ')) ? -.8 : 0) });
  }
  const pick = []; for (const c of out.sort((a, b) => b.sc - a.sc)) { if (pick.length === max) break; if (pick.every(p => c.j < p.i || c.i > p.j)) pick.push(c); }
  return pick.map(c => {
    const s = S[c.i], why = [s.q && 'empieza con una pregunta', s.hook && 'abre con una palabra que llama la atención', s.num && 'da un dato', s.you && 'le habla a quien mira', c.rate > 1.08 && 'tiene buen ritmo', c.topic > .8 && 'se centra en un solo tema'].filter(Boolean).slice(0, 2);
    const t = title(S.slice(c.i, c.j + 1)), m = why.length ? why.join(' y ') : 'es una idea completa';
    return { inicio: Math.max(0, s.a - .1), fin: Math.min(T, S[c.j].b + Math.min(.25, S[c.j].gap / 2)), titulo: t, puntos: Math.round(100 / (1 + Math.exp(-(c.sc - 1.2) / 2))), motivo: m[0].toUpperCase() + m.slice(1) + '.' };
  });
}
