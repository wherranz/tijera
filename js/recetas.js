// Recetas: el estilo y los pasos de siempre, guardados con un nombre, para aplicarlos a otro video de una vez.
import * as Mo from './model.js';
import { $, h, icon, toast, dialog, closeDlg, check, select, store } from './util.js';
import { listen, audible, vozOk } from './media.js';
import { silences, transcribe, stop } from './speech.js';
import { autoAll } from './crop.js';
import { addEmojis } from './emojis.js';
import { enhanceVoice } from './voice.js';
import { apply, strip, ready as marcaReady } from './iglesia.js';
const { S, M, commit, total, fmt } = Mo; let A, list = [];
export const setRecipes = a => { A = a; };
export async function loadRecipes() { try { const l = await store.get('kv', 'recetas'); if (Array.isArray(l)) list = l; } catch { } }
const keep = () => store.set('kv', 'recetas', list).catch(e => { console.warn(e); toast('Este navegador no pudo guardar la receta. Sirve hasta que cierres la página.', 6000); });
const RAT = { '9:16': 'Vertical, 9:16', '4:5': 'Publicación, 4:5', '3:4': 'Retrato, 3:4', '1:1': 'Cuadrado, 1:1', '16:9': 'Horizontal, 16:9' };
const STEPS = { subs: 'Subtítulos', luz: 'Luz y color automáticos', sil: 'Quitar silencios', mul: 'Quitar muletillas', caras: 'Seguir las caras', voz: 'Mejorar la voz', emo: 'Emojis en los subtítulos', marca: 'Marca de la iglesia, con entrada y cierre' };
const says = r => [RAT[r.ratio], ...Object.keys(STEPS).filter(k => r.on[k]).map(k => STEPS[k].replace(', con entrada y cierre', '').toLowerCase())].join(', ');

export function recipesDialog() {
  const can = !S.P.demo && S.P.clips.some(c => !c.marca && c.type === 'video');
  dialog(h('h2', {}, 'Recetas'), h('p', {}, list.length ? (can ? 'Elige una y preparo este video con todo lo que lleva.' : 'Añade un video para aplicar una receta.') : 'Guarda una vez cómo te gustan tus videos: formato, subtítulos, silencios, caras y marca. Después lo aplicas a cualquier video con un botón.'),
    h('div', { id: 'recs' }, list.map(r => h('div', { className: 'moment rec' }, h('b', {}, r.name), h('p', {}, says(r)), h('div', { className: 'row' }, h('button', { className: 'go rgo', disabled: !can, onclick: () => ask(r) }, 'Aplicar'), h('button', { onclick: () => editor(r) }, 'Cambiar'), h('button', { className: 'rdel', title: `Borrar «${r.name}»`, onclick: () => gone(r) }, icon('del')))))),
    h('div', { className: 'row' }, h('button', { onclick: closeDlg }, 'Cerrar'), h('button', { id: 'rnew', className: list.length ? '' : 'go', onclick: () => editor(null) }, 'Crear una receta')));
}
function gone(r) { dialog(h('h2', {}, `¿Borrar «${r.name}»?`), h('p', {}, 'Tus videos no cambian.'), h('div', { className: 'row' }, h('button', { onclick: recipesDialog }, 'Cancelar'), h('button', { className: 'go', onclick: () => { list = list.filter(q => q !== r); keep(); recipesDialog(); } }, 'Borrar'))); }
function editor(old) {
  const r = old ? structuredClone(old) : { id: Mo.uid('r'), name: '', ratio: '9:16', caps: structuredClone(S.P.caps), on: { subs: true, luz: false, sil: true, mul: false, caras: true, voz: false, emo: false, marca: marcaReady() } }; let sty = !old;
  const name = h('input', { id: 'rname', value: r.name, placeholder: 'Por ejemplo, Clips de la iglesia', maxLength: 40, 'aria-label': 'Nombre de la receta' });
  dialog(h('h2', {}, old ? 'Cambiar la receta' : 'Receta nueva'), h('div', { style: 'margin-bottom:12px' }, name), select('Formato', r.ratio, RAT, v => { r.ratio = v; }), Object.entries(STEPS).map(([k, n]) => check(n, r.on[k], v => { r.on[k] = v; })),
    old ? check('Usar el estilo de subtítulos de este proyecto', false, v => { sty = v; }) : h('p', { style: 'margin-top:10px' }, 'Los subtítulos saldrán con el estilo, el tamaño y el lugar que tienen ahora en este proyecto. La marca se toma de «Iglesia».'),
    h('div', { className: 'row', style: 'margin-top:14px' }, h('button', { onclick: recipesDialog }, 'Cancelar'), h('button', { className: 'go', id: 'rsave', onclick: () => { r.name = name.value.trim(); if (!r.name) { name.focus(); return toast('Ponle un nombre'); } if (sty) r.caps = structuredClone(S.P.caps); if (old) list[list.indexOf(old)] = r; else list.push(r); keep(); recipesDialog(); } }, 'Guardar'))); if (!old) name.focus();
}
function ask(r) {
  if (total() < 900) return run(r);
  dialog(h('h2', {}, `Aplicar «${r.name}»`), h('p', {}, `Este video dura ${fmt(total())}. Puede tardar bastante, sobre todo los subtítulos y las caras. Si solo quieres unos fragmentos, sácalos primero con «Clips para redes», en Auto, y aplica la receta a cada uno.`), h('div', { className: 'row' }, h('button', { onclick: recipesDialog }, 'Volver'), h('button', { className: 'go', onclick: () => run(r) }, 'Aplicar a todo')));
}
// Todo se hace sobre una copia: si se cancela, el video queda como estaba; al terminar, un solo Deshacer lo quita.
async function run(r) {
  A.pause(); await A.flush().catch(() => { });
  const ctl = new AbortController(), base = JSON.stringify(S.P), names = Object.keys(STEPS).filter(k => r.on[k]), li = Object.fromEntries(names.map(k => [k, h('li', {}, h('span', {}, STEPS[k]), h('em', {}))])), bar = h('i');
  dialog(h('h2', {}, `Aplicando «${r.name}»`), h('ul', { id: 'rsteps' }, Object.values(li)), h('div', { className: 'bar' }, bar), h('p', {}, 'Deja esta pestaña abierta y a la vista.'), h('button', { className: 'wide', id: 'rstop', onclick: () => { ctl.abort(); stop(); } }, 'Cancelar')).oncancel = e => e.preventDefault();
  const bad = [], halt = () => { if (ctl.signal.aborted) throw new DOMException('cancelado', 'AbortError'); }, vids = () => Mo.onTrack(Mo.mainTrack().id).filter(c => c.type === 'video' && !c.marca), own = c => !c.marca; let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  const say = (k, t, p) => { li[k].lastChild.textContent = t; if (p != null) bar.style.width = p * 100 + '%'; };
  const DO = {
    async subs(p) {
      if (Mo.capClips().length) return 'Ya los tenía'; const o = A.voiceOpts(); if (!S.P.clips.some(c => own(c) && audible(c))) return 'No hay voz';
      const w = await transcribe({ ...o, english: false, only: own, stage: (t, q) => { halt(); p(q, t); }, partial() { } }); halt(); if (!w?.length) return 'No encontré palabras'; Mo.setCaptions(w); return `${w.length} palabras`;
    },
    async luz(p) { const l = vids(); for (let i = 0; i < l.length; i++) { halt(); p(i / l.length); await A.autoLight(l[i], true); } },
    async sil(p) { if (!S.P.clips.some(c => own(c) && audible(c))) return 'No hay sonido'; const [a0, z0] = Mo.content(), au = await listen(total(), own, q => { halt(); p(q); }, false), l = silences(au, .5).list.map(([a, b]) => [Math.max(a, a0), Math.min(b, z0)]).filter(([a, b]) => b - a > .1); if (l.reduce((s, [a, b]) => s + b - a, 0) > (z0 - a0) * .9) return 'No hay voz'; for (const [a, b] of [...l].reverse()) Mo.cutRange(a, b); return l.length ? `${l.length} pausas` : 'No había'; },
    async mul() { if (!Mo.capClips().length) return 'Necesita subtítulos'; const n = A.cutFillers(); return n ? `${n} fuera` : 'No había'; },
    async caras(p) { const q = await autoAll(p, ctl.signal); return q.n ? '' : 'No vi caras claras'; },
    async voz(p) {
      const use = c => own(c) && audible(c) && Mo.mediaOf(c)?.kind === 'video', ms = S.P.media.filter(m => S.P.clips.some(c => c.media === m.id && use(c))); if (!ms.length) return 'No hay voz'; let n = 0;
      for (const m of ms) { const mode = m.voz || 'natural'; if (M.get(m.id)?.voz?.mode !== mode || S.P.clips.some(c => c.media === m.id && use(c) && !vozOk(c))) { const b = await enhanceVoice(m, mode, q => p((n + q) / ms.length), ctl.signal); A.keep(m.id + ':voz', b, m.name); } m.voz = mode; for (const c of S.P.clips) if (c.media === m.id && use(c)) c.voz = true; n++; }
    },
    async emo() { const n = addEmojis(); return n ? `${n} puestos` : 'No encontré dónde'; },
    async marca() { if (!marcaReady()) return 'Rellénala en «Iglesia»'; return await apply(true) ? '' : 'No se pudo'; },
  };
  S.lock = true; let done = false;
  try {
    S.P.ratio = r.ratio; S.P.caps = structuredClone(r.caps); if (Mo.capClips().length) Mo.setCaptions(Mo.allWords()); if (r.on.marca) strip();
    for (const [i, k] of names.entries()) {
      halt(); li[k].className = 'on'; say(k, '', i / names.length);
      try { const t = await DO[k]((q, w) => say(k, `${w ? w + ', ' : ''}${Math.floor(q * 100)}%`, (i + q) / names.length)); li[k].className = 'ok'; say(k, t || 'Listo', (i + 1) / names.length); }
      catch (e) { if (ctl.signal.aborted || e.name === 'AbortError') throw e; console.error(e); li[k].className = 'mal'; say(k, 'No se pudo'); bad.push(`${STEPS[k]}: ${e.message}`); }
      await new Promise(q => setTimeout(q));
    }
    halt(); done = true;
  } catch (e) { if (e.name !== 'AbortError' && !ctl.signal.aborted) { console.error(e); bad.push(e.message); } }
  lock?.release().catch(() => { }); S.lock = false; S.sel = S.cut = null; S.many = [];
  if (!done) { S.P = JSON.parse(base); Mo.hooks.change(); closeDlg(); A.fit(); return toast(ctl.signal.aborted ? 'Cancelado. No cambié nada.' : 'No se pudo. ' + bad.at(-1), 5000); }
  A.tidy(); commit(); A.fit(); A.seek(0); const u = $('rsteps');
  dialog(h('h2', {}, bad.length ? 'Listo, menos algún paso' : 'Tu video está listo'), u, bad.map(t => h('p', { role: 'alert' }, t)), h('p', {}, `Ahora dura ${fmt(total(), 1)}. Con Deshacer vuelve a como estaba.`), h('div', { className: 'row' }, h('button', { onclick: closeDlg }, 'Seguir editando'), h('button', { className: 'go', onclick: () => { closeDlg(); A.play(); } }, 'Ver el resultado')));
}
