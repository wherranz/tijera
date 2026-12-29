// Varios clips a la vez: ajustes comunes, copiar, pegar y mover en bloque.
import * as Mo from './model.js';
import { h, toast, slider } from './util.js';
import { FILTERS } from './engine.js';
import { audible } from './media.js';
const { S, end, commit, fmt } = Mo; let A, clip = null;
export const setGroup = a => { A = a; };
// Pega copias conservando la distancia entre ellas. Si no caben en su pista, van a otra.
function put(list, at) {
  const s = Math.min(...list.map(c => c.start)), ids = [];
  for (const c of [...list].sort((a, b) => a.start - b.start)) { const n = structuredClone(c); n.id = Mo.uid('k'); n.trans = n.trans === undefined ? undefined : null; Mo.place(n, S.P.tracks.some(t => t.id === c.track) ? c.track : null, at + c.start - s); S.P.clips.push(n); ids.push(n.id); }
  Mo.pickAll(ids); commit(); return ids.length;
}
const own = () => Mo.sels().filter(c => !c.marca);
export function dup() { const l = own(); if (!l.length) return toast('Selecciona un clip'); put(l, Math.max(...l.map(end))); }
export function copy() { const l = own(); if (!l.length) return false; clip = structuredClone(l); toast(l.length === 1 ? 'Copiado. Pega con el cursor donde lo quieras.' : `Copié ${l.length} elementos`); return true; }
export function paste() {
  const l = (clip || []).filter(c => !c.media || Mo.mediaOf(c)); if (!l.length) return toast(clip ? 'Lo que copiaste es de otro proyecto. Añade aquí el archivo.' : 'Primero copia algo'); put(l, S.t);
}
export function selectFrom(t) { Mo.pickAll(S.P.clips.filter(c => !c.marca && c.start >= t - .02).map(c => c.id)); A.refresh(); if (!S.sel) toast('No hay nada después del cursor'); }
export function groupPanel(l) {
  const live = () => { A.draw(); A.timeline(); }, all = (q, k) => v => { for (const c of q) c[k] = v; }, snd = l.filter(audible), vis = l.filter(c => c.type === 'video' || c.type === 'image'), med = l.filter(c => c.media), txt = l.filter(c => c.type === 'text');
  const s = (n, q, k, o = {}) => (q.length ? slider(n, () => q[0][k], all(q, k), { live, done: commit, ...o }) : ''), sec = { max: 5, step: .1, f: v => v.toFixed(1) + ' s' }, size = [...vis, ...txt].filter(c => !c.kf?.length);
  return [h('h2', {}, `${l.length} elementos seleccionados`), h('p', {}, `De ${fmt(Math.min(...l.map(c => c.start)), 1)} a ${fmt(Math.max(...l.map(end)), 1)}. Arrastra uno y se mueven todos.`),
    h('div', { className: 'row' }, h('button', { id: 'gdup', onclick: dup }, 'Duplicar'), h('button', { id: 'gdel', onclick: () => A.del(false) }, 'Borrar')), h('button', { className: 'wide', id: 'gone', onclick: () => { Mo.pickAll([]); A.refresh(); } }, 'Quitar la selección'),
    snd.length || size.length || med.length ? h('h3', {}, 'Cambiar en todos') : '', s('Volumen', snd, 'vol', { max: 2 }), s('Tamaño', size, 'scale', { min: .1, max: 4 }), s('Opacidad', vis.filter(c => !c.kf?.length), 'op'), s('Entrada suave', med, 'fadeIn', sec), s('Salida suave', med, 'fadeOut', sec),
    ...(vis.length ? [h('h3', {}, 'Filtro'), h('div', { className: 'grid' }, Object.entries(FILTERS).map(([n, f]) => h('button', { 'aria-pressed': vis.every(c => JSON.stringify(c.fx) === JSON.stringify(f)), className: 'fil', onclick: () => { for (const c of vis) c.fx = { ...f }; commit(); } }, n)))] : [])];
}
