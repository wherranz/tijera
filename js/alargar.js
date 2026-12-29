// Alargar un clip por delante o por detrás, recuperando el texto de lo que se cortó.
import * as Mo from './model.js';
import { $, h, dialog, closeDlg } from './util.js';
const { S, commit, total, fmt } = Mo; let A; export const setLonger = a => { A = a; };
export const canGrow = () => Mo.room('a') > .2 || Mo.room('b') > .2;
export function growDialog() {
  A.pause(); let note = ''; const box = h('div', {});
  const grow = (side, s) => { const d = Mo.extend(side, s); commit(); note = d > .05 ? `Añadí ${d.toFixed(1)} s ${side === 'a' ? 'al principio' : 'al final'}.` : ''; draw(); };
  const part = side => {
    const r = Mo.room(side), w = Mo.beyond(side), a = side === 'a', sp = w.map(o => h('button', { className: 'gw', title: a ? 'Empezar aquí' : 'Terminar aquí', onclick: () => grow(side, a ? o.far + .08 : o.far + .15) }, o.w));
    const b = s => h('button', { className: 'g' + side, disabled: r < .1, onclick: () => grow(side, s) }, `+${s} s`), text = h('div', { className: 'gtext' }, sp.length ? sp : h('p', {}, r > .2 ? 'De esta parte no tengo el texto. Puedes añadir segundos.' : S.P.clips.some(c => c.type === 'video' && !c.marca && Mo.mediaOf(c)?.hd) ? 'La versión mejorada llega solo hasta aquí. Para alargar, elige «Volver al video original» en Ajustes.' : 'No hay más video de este lado.')); if (a) setTimeout(() => { text.scrollTop = 1e6; });
    return [h('h3', {}, a ? 'Lo que iba antes' : 'Lo que iba después'), text, h('div', { className: 'row' }, b(1), b(5), h('button', { onclick: () => { closeDlg(); const [x, y] = Mo.content(); A.seek(a ? x : Math.max(x, y - 5)); A.play(); } }, a ? 'Oír inicio' : 'Oír final'))];
  };
  function draw() { const c = Mo.capClips(), mid = c.length ? `${c[0].words.map(w => w.w).join(' ')} … ${c.at(-1).words.map(w => w.w).join(' ')}` : ''; box.replaceChildren(...part('a'), h('p', { id: 'gnow' }, `Tu clip, ${fmt(total(), 1)}`, mid ? h('b', {}, mid) : ''), ...part('b'), h('p', { role: 'status', id: 'gnote' }, note)); }
  dialog(h('h2', {}, 'Alargar el clip'), h('p', {}, 'Toca la palabra donde quieres que empiece o termine, o suma segundos.'), box, h('button', { className: 'go wide', onclick: closeDlg }, 'Listo')); draw();
}
