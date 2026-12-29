// Paneles: medios, subtítulos, texto, transiciones, automático, ajustes del clip.
import { ink } from './theme.js';
import * as Mo from './model.js';
import { $, h, icon, toast, dialog, closeDlg, slider, check, select } from './util.js';
import { CAPS, TITLES, FILTERS, FONTS, drawCap, drawTitle, capStyle } from './engine.js';
import { TRANS } from './transitions.js';
import { listen, audible, vozOk, quiet as hush } from './media.js';
import { addEmojis, hasEmojis, clearEmojis, PICKS } from './emojis.js';
import { retry } from './fondo.js';
import { CARDS } from './cards.js';
import { churchPanel, cardOptions } from './iglesia.js';
import { silences, transcribe, stop } from './speech.js';
import { clipsPanel, forget } from './clips.js';
import { recipesDialog } from './recetas.js';
import { canGrow, growDialog } from './alargar.js';
import { groupPanel, selectFrom } from './grupo.js';
import { helpButtons } from './guia.js';
import { autoAll } from './crop.js';
const { S, M, commit, clip, end, total, fmt } = Mo;
let A;                                                    // acciones que presta ui.js
export const setActions = a => { A = a; };
const st = { model: matchMedia('(pointer:coarse)').matches ? 'base' : 'small', lang: 'es', voice: '', busy: null, min: .5, sil: null, view: 'texto', a: -1, b: -1, more: false, rf: null, q: '', mul: 'eh, ehh, em, ehm, mmm, mm, um, uh' };
const fonts = { '': 'La del estilo', ...Object.fromEntries(Object.keys(FONTS).map(k => [k, k])) };
const live = () => A.draw(), done = () => commit();

export const TABS = { medios: 'Medios', subs: 'Subtítulos', texto: 'Texto', trans: 'Transición', iglesia: 'Iglesia', magia: 'Auto', clip: 'Ajustes' };
const hold = {};                                          // no redibujar el panel donde se está escribiendo
function quiet(where, fn) { hold[where] = true; try { fn(); commit(); } finally { hold[where] = false; } }
export function panel(tab) {
  if (hold.panel && $('panel').dataset.t === tab) return;
  const p = $('panel'), y = p.scrollTop, same = p.dataset.t === tab; p.dataset.t = tab;
  p.replaceChildren(...(PAN[tab] || PAN.medios)()); if (same) p.scrollTop = y;
}
const thumb = (fn, w = 220, hh = 165) => { const c = h('canvas', { width: w, height: hh }); fn(c.getContext('2d'), w, hh); return c; };
const swatch = (() => { const mk = (a, b, s) => { const c = h('canvas', { width: 220, height: 165 }), x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 220, 165); x.fillStyle = b; x.beginPath(); if (s) x.arc(110, 82, 48, 0, 7); else { x.moveTo(0, 165); x.lineTo(80, 50); x.lineTo(130, 110); x.lineTo(165, 75); x.lineTo(220, 165); } x.fill(); return c; }; let q; return () => q ||= [mk('#1c7780', '#f3f1ee', 1), mk('#ffb35c', '#8c2f39', 0)]; })();

const PAN = {
  medios: () => [
    h('h2', {}, 'Medios'),
    h('button', { className: 'go wide', id: 'add', onclick: () => $('pick').click() }, S.P.demo ? 'Empezar con mis videos' : 'Añadir archivos'),
    h('p', { style: 'margin-top:10px' }, 'Videos, música, voces o fotos. Todo se queda en este dispositivo.'),
    h('div', { className: 'grid' }, S.P.media.map(m => {
      const r = M.get(m.id), q = r?.thumbs[0]?.c;
      return h('div', { className: 'med' },
        h('button', { className: 'x', title: 'Quitar del proyecto', onclick: () => { S.P.media = S.P.media.filter(k => k !== m); S.P.clips = S.P.clips.filter(c => c.media !== m.id); commit(); } }, icon('x')),
        h('button', { className: 'card', title: `Añadir «${m.name}» a la línea de tiempo`, onclick: () => A.addMedia(m) },
          thumb((x, w, hh) => { x.fillStyle = m.kind === 'audio' ? ink('audio') : '#111'; x.fillRect(0, 0, w, hh); if (q) { const k = Math.max(w / q.width, hh / q.height); x.drawImage(q, (w - q.width * k) / 2, (hh - q.height * k) / 2, q.width * k, q.height * k); } else if (r?.peaks) { x.fillStyle = '#ffdf9e'; for (let i = 0; i < 44; i++) { const v = Math.max(...r.peaks.subarray(i * r.peaks.length / 44 | 0, 1 + (i + 1) * r.peaks.length / 44 | 0)) / 255 * hh * .7 + 3; x.fillRect(i * 5 + 1, (hh - v) / 2, 3, v); } } }),
          h('span', {}, m.name), m.dur ? h('em', {}, fmt(m.dur)) : null));
    })),
    S.P.demo ? '' : h('button', { className: 'wide', id: 'recm', style: 'margin-top:14px', onclick: recipesDialog }, 'Aplicar una receta'),
    h('h3', {}, 'Proyecto'),
    h('div', { className: 'row' }, h('button', { onclick: () => A.projects() }, 'Mis proyectos'), h('button', { id: 'mnew', onclick: () => A.create().catch(() => A.blank()) }, 'Proyecto nuevo')), helpButtons(),
  ],
  subs: () => {
    const cp = S.P.caps, list = Mo.capClips(), sty = capStyle(cp);
    const out = [h('h2', {}, 'Subtítulos')];
    if (list.length && !st.busy) {
      out.push(h('div', { className: 'seg2' }, [['texto', 'Transcripción'], ['estilo', 'Estilo y voz']].map(([k, n]) => h('button', { id: 'v-' + k, 'aria-pressed': st.view === k, onclick: () => { st.view = k; $('panel').scrollTop = 0; panel('subs'); } }, n))));
      if (st.view === 'texto') return [...out, ...transcript(list)];
    }
    if (st.busy) { out.push(h('p', { id: 'stg' }, st.busy.label), h('div', { className: 'bar' }, h('i', { id: 'stp', style: `width:${st.busy.p * 100}%` })), h('button', { className: 'wide', onclick: () => { st.busy = null; stop(); st.view = 'estilo'; commit(); panel('subs'); toast('Cancelado. Lo que ya se descargó queda guardado.'); } }, 'Cancelar')); }
    else {
      const voices = S.P.tracks.filter(t => S.P.clips.some(c => c.track === t.id && audible(c)));
      out.push(
        select('Idioma de la voz', st.lang, { es: 'Español', en: 'Inglés', pt: 'Portugués', fr: 'Francés', it: 'Italiano', de: 'Alemán', '': 'Detectar' }, v => { st.lang = v; panel('subs'); }),
        st.lang !== 'en' ? select('Escribir en', st.eng ? 'en' : '', { '': 'El mismo idioma', en: 'Inglés (traducir)' }, v => { st.eng = v === 'en'; }) : null,
        A.models.length > 1 ? select('Precisión', st.model, { small: 'Alta', base: 'Rápida' }, v => { st.model = v; panel('subs'); }) : null,
        h('p', {}, (st.model === 'small' && A.models.includes('small') ? 'Se equivoca menos, pero tarda más que el propio video. La primera vez descarga unos 180 MB.' : 'Termina antes, con más errores. La primera vez descarga unos 70 MB.') + ' Tu video no sale de aquí.'),
        voices.length > 1 ? select('Escuchar', st.voice, { '': 'Todas las pistas', ...Object.fromEntries(voices.map(t => [t.id, A.trackName(t)])) }, v => { st.voice = v; }) : null,
        h('button', { className: 'go wide', id: 'gen', onclick: generate, disabled: !voices.length }, list.length ? 'Volver a generar desde la voz' : 'Generar desde la voz'),
        h('div', { className: 'row', style: 'margin-top:8px' }, h('button', { onclick: script }, 'Pegar guion'), h('button', { onclick: () => $('picksrt').click() }, 'Abrir SRT')));
    }
    out.push(h('h3', {}, 'Estilo'), h('div', { className: 'grid caps3' }, Object.entries(CAPS).map(([k, s]) => h('button', { className: 'card', 'aria-pressed': cp.preset === k, title: s.n, onclick: () => { Object.assign(cp, { preset: k, color: null, active: null, font: null, upper: null , ...(k === 'mensaje' && cp.y === .24 ? { y: .337 } : {}) }); commit(); } },
      thumb((x, w, hh) => { x.fillStyle = s.bg === '#ffffff' ? '#7a8f8a' : '#3f5a5c'; x.fillRect(0, 0, w, hh); const o = { start: 0, dur: 2, words: [{ w: 'Así', t: 0, d: .3 }, { w: 'se ve', t: .3, d: .9 }] }; drawCap(x, w, hh, o, .8, { preset: k, x: 0, y: 0, size: 3.1 / (s.size || 1) }); }, 280, 140), h('span', {}, s.n)))));
    out.push(h('h3', {}, 'Ajustes'),
      slider('Tamaño', () => cp.size, v => { cp.size = v; }, { min: .5, max: 2, live, done }),
      slider('Altura', () => .5 - cp.y, v => { cp.y = .5 - v; }, { min: .05, max: .95, live, done }),
      slider('Palabras por frase', () => cp.group, v => { cp.group = v; }, { min: 1, max: 9, step: 1, f: v => v, done: () => { const w = Mo.allWords(); if (w.length) Mo.setCaptions(w); commit(); } }),
      select('Letra', cp.font || '', fonts, v => { cp.font = v || null; commit(); }),
      h('div', { className: 'row' }, h('label', { className: 'chk' }, 'Texto', h('input', { type: 'color', value: sty.color, oninput: e => { cp.color = e.target.value; live(); }, onchange: done })), h('label', { className: 'chk' }, 'Resalte', h('input', { type: 'color', value: sty.active, oninput: e => { cp.active = e.target.value; live(); }, onchange: done }))),
      check('Mayúsculas', sty.upper, v => { cp.upper = v ? 1 : 0; commit(); }));
    if (list.length) out.push(h('h3', {}, 'Emojis'), h('p', {}, 'Pone un emoji sobre las palabras que lo piden, como «amor» o «oración». En Transcripción puedes cambiarlos palabra por palabra.'),
      h('div', { className: 'row' }, h('button', { id: 'emogo', onclick: () => { const n = addEmojis(); commit(); toast(n ? `Puse ${n} ${n === 1 ? 'emoji' : 'emojis'}` : 'No encontré más palabras con emoji'); } }, 'Poner emojis'), hasEmojis() ? h('button', { id: 'emono', onclick: () => { clearEmojis(); commit(); } }, 'Quitarlos') : null));
    if (list.length) {
      out.push(h('h3', {}, 'Archivo'), h('div', { className: 'row', style: 'margin-top:12px' }, h('button', { onclick: () => A.save(new Blob([Mo.toSRT()], { type: 'text/plain' }), 'srt') }, 'Guardar SRT'), h('button', { onclick: () => { S.P.clips = S.P.clips.filter(c => c.type !== 'cap'); commit(); } }, 'Borrar todos')));
    }
    return out.filter(Boolean);
  },
  texto: () => [h('h2', {}, 'Texto'), h('p', {}, 'Toca un estilo para añadirlo donde está el cursor.'),
    h('div', { className: 'grid caps3' }, Object.entries(TITLES).map(([k, s]) => h('button', { className: 'card', onclick: () => A.addText(k) }, thumb((x, w, hh) => { x.fillStyle = s.bg === '#ffffff' ? '#7a8f8a' : '#3f5a5c'; x.fillRect(0, 0, w, hh); drawTitle(x, w, hh, { id: '_', start: 0, dur: 9, text: 'Título', preset: k, x: 0, y: 0, scale: 3, rot: 0, anim: 'ninguna' }, 1); }, 280, 140), h('span', {}, s.n))))],
  trans: () => {
    const c = A.target(), cur = c?.trans;
    const card = (k, name, fn) => {
      const cv = fn ? thumb((x, w, hh) => fn(x, ...swatch(), .46, w, hh)) : thumb((x, w, hh) => { x.fillStyle = ink('p2'); x.fillRect(0, 0, w, hh); x.strokeStyle = ink('dim'); x.lineWidth = 5; x.beginPath(); x.arc(110, 82, 34, 0, 7); x.moveTo(86, 106); x.lineTo(134, 58); x.stroke(); });
      let raf = 0; const x = cv.getContext('2d'), paint = p => { x.clearRect(0, 0, 220, 165); fn(x, ...swatch(), p, 220, 165); };
      const go = () => { const s = performance.now(); cancelAnimationFrame(raf); const f = () => { paint(Math.min(1, (performance.now() - s) % 1300 / 900)); raf = requestAnimationFrame(f); }; f(); };
      return h('button', { className: 'card', 'aria-pressed': (cur?.type || '') === k, title: name, onpointerenter: fn && go, onpointerleave: fn && (() => { cancelAnimationFrame(raf); paint(.46); }), onclick: () => {
        if (!c) return toast('Primero coloca un video en la línea de tiempo');
        c.trans = k ? { type: k, dur: cur?.dur || .6 } : null; S.cut = c.id; commit(); if (k) A.preview(c);
      } }, cv, h('span', {}, name));
    };
    const cuts = S.P.clips.filter(k => 'trans' in k && Mo.prevOf(k));
    return [h('h2', {}, 'Transiciones'),
      h('p', {}, !c ? 'Coloca dos clips seguidos para unirlos con una transición.' : Mo.prevOf(c) ? `Se aplica en el corte del segundo ${c.start.toFixed(1)}. Toca otro corte para cambiarlo.` : 'Se aplica como entrada de este clip.'),
      cur ? slider('Duración', () => cur.dur, v => { cur.dur = v; }, { min: .1, max: 2, step: .05, f: v => v.toFixed(2) + ' s', live, done }) : null,
      cur && cuts.length > 1 ? h('button', { className: 'wide', style: 'margin-bottom:12px', onclick: () => { for (const k of cuts) k.trans = { ...cur }; commit(); toast(`Aplicada en ${cuts.length} cortes`); } }, `Aplicar a los ${cuts.length} cortes`) : null,
      h('div', { className: 'grid' }, card('', 'Ninguna'), Object.entries(TRANS).map(([k, [n, f]]) => card(k, n, f)))].filter(Boolean);
  },
  magia: () => {
    const caps = Mo.capClips().length, vid = Mo.onTrack(Mo.mainTrack().id).some(c => c.type === 'video'), out = [h('h2', {}, 'Edición automática'), h('h3', { style: 'margin-top:0' }, 'Recetas'), h('p', {}, 'Tu formato, tu estilo y tus pasos de siempre, con un botón.'), h('button', { className: 'wide', id: 'recs2', onclick: recipesDialog }, 'Ver mis recetas'), ...clipsPanel(),
      h('h3', {}, 'Reencuadre'), ...(st.rf ? [h('p', { id: 'rft' }, 'Buscando caras…'), h('div', { className: 'bar' }, h('i', { id: 'rfb', style: `width:${st.rf.p * 100}%` })), h('button', { className: 'wide', onclick: () => st.rf.ctl.abort() }, 'Cancelar')]
        : [h('p', {}, `Busca las caras y coloca el recuadro solo para el formato ${S.P.ratio}. Si hay dos personas separadas, las pone en dos paneles.`), h('button', { className: 'wide', id: 'autorf', disabled: !vid, onclick: reframeAll }, 'Encuadrar todo el video'), h('button', { className: 'wide', style: 'margin-top:8px', disabled: !vid, onclick: () => A.crop() }, 'Elegir el recuadro a mano')]),
      ...better(),
      h('h3', {}, 'Música de fondo'), ...(() => { const mu = S.P.clips.filter(c => c.type === 'audio' && Mo.mediaOf(c)?.kind === 'audio'), voz = S.P.clips.some(c => !mu.includes(c) && audible(c)), on = mu.length && mu.every(c => c.duck); return [h('p', {}, !mu.length ? 'Añade un archivo de música y podré bajarla sola cuando alguien habla.' : on ? 'La música baja cuando alguien habla y vuelve en las pausas.' : 'Baja la música cuando alguien habla y la sube en las pausas.'), h('button', { className: 'wide', id: 'duck', disabled: !mu.length || !voz, onclick: () => { for (const c of mu) c.duck = on ? 0 : .75; commit(); toast(on ? 'La música vuelve a sonar igual todo el tiempo' : 'Listo. Dale a reproducir para oírlo.'); } }, on ? 'Dejar la música pareja' : 'Bajar la música con la voz')]; })(),
      h('h3', {}, 'Quitar silencios'),
      slider('Pausa mínima', () => st.min, v => { st.min = v; }, { min: .25, max: 2, step: .05, f: v => v.toFixed(2) + ' s', done: () => { st.sil = null; panel('magia'); } })];
    if (st.sil) { const s = st.sil.reduce((a, [x, y]) => a + y - x, 0); out.push(h('p', {}, st.sil.length ? `Encontré ${st.sil.length} pausas. El video quedará ${s.toFixed(1)} segundos más corto.` : 'No hay pausas de esa duración.'), st.sil.length ? h('button', { className: 'go wide', onclick: () => { for (const [a, b] of [...st.sil].reverse()) Mo.cutRange(a, b); toast(`Quité ${st.sil.length} pausas`); st.sil = null; commit(); } }, 'Quitar pausas') : null); }
    else out.push(h('button', { className: 'wide', id: 'findsil', disabled: !S.P.clips.some(audible), onclick: async e => { e.target.disabled = true; e.target.textContent = 'Escuchando…'; try { const [a0, z0] = Mo.content(); st.sil = silences(await listen(total(), c => !c.marca, null, false), st.min).list.map(([a, b]) => [Math.max(a, a0), Math.min(b, z0)]).filter(([a, b]) => b - a > .1); } catch (x) { toast('No pude leer el audio'); console.error(x); } panel('magia'); } }, 'Buscar pausas'));
    const mu = caps ? fillers() : [];
    out.push(h('h3', {}, 'Quitar muletillas'), h('p', {}, caps ? 'Corta del video estas palabras. Escríbelas separadas por comas.' : 'Primero genera los subtítulos para encontrar las muletillas.'),
      ...(caps ? [h('input', { id: 'mul', value: st.mul, 'aria-label': 'Muletillas', style: 'margin-bottom:8px', onchange: e => { st.mul = e.target.value; panel('magia'); } }),
        h('button', { className: 'wide', id: 'mulgo', disabled: !mu.length, onclick: () => { const n = cutFillers(); commit(); toast(`Quité ${n} muletillas`); } }, mu.length ? `Cortar ${mu.length} muletillas` : 'No hay ninguna')] : []));
    return out.filter(Boolean);
  },
  iglesia: churchPanel,
  clip: () => [],
};

// ---- Texto de los subtítulos ----
const drop = c => { S.many = []; S.P.clips = S.P.clips.filter(k => k !== c); if (S.sel === c.id) S.sel = null; commit(); };
const jump = (e, prefix, i) => { if (e.key !== 'Enter' && e.key !== 'Tab') return; const to = i + (e.shiftKey ? -1 : 1); e.preventDefault(); e.target.blur(); const n = $(prefix + to); n?.focus(); n?.select(); };
function textList(list) {
  const from = h('input', { id: 'rfrom', placeholder: 'Palabra mal oída', 'aria-label': 'Palabra que quieres cambiar' }), to = h('input', { id: 'rto', placeholder: 'Palabra correcta', 'aria-label': 'Palabra correcta' });
  return [h('h3', {}, 'Cambiar una palabra en todo el video'), h('div', { className: 'row' }, from, to),
    h('button', { className: 'wide', id: 'rall', onclick: () => { if (!from.value.trim()) return toast('Escribe la palabra que quieres cambiar'); const n = Mo.replaceAll(from.value, to.value), gone = !to.value.trim(); if (n) commit(); toast(n ? `${gone ? 'Borrada' : 'Cambiada'} ${n} ${n === 1 ? 'vez' : 'veces'}` : 'No encontré esa palabra'); } }, 'Cambiar en todo'),
    h('details', { open: st.open, ontoggle: e => { st.open = e.target.open; } }, h('summary', {}, 'Editar frase por frase'), h('p', {}, 'Borra la palabra que sobre; las demás siguen sincronizadas. Con *asteriscos* la resaltas.'), h('div', { id: 'segs' }, list.map((c, i) => h('div', { className: 'seg', 'data-id': c.id },
      h('button', { title: 'Ir a este momento', onclick: () => A.seek(c.start + .01) }, fmt(c.start, 1)),
      h('input', { id: 'seg-' + i, value: Mo.capText(c), 'aria-label': 'Subtítulo ' + (i + 1), onfocus: () => { A.pause(); A.seek(c.start + .01); }, onkeydown: e => jump(e, 'seg-', i),
        onchange: e => { const k = clip(c.id); if (!k) return; if (!e.target.value.trim()) return drop(k); quiet('panel', () => Mo.setCapText(k, e.target.value)); e.target.value = Mo.capText(k); } }),
      h('button', { title: 'Unir con el siguiente', disabled: i === list.length - 1, onclick: () => { const n = list[i + 1]; c.words.push(...n.words.map(w => ({ ...w, t: w.t + n.start - c.start }))); c.dur = end(n) - c.start; S.P.clips = S.P.clips.filter(k => k !== n); commit(); } }, icon('merge')),
      h('button', { title: 'Borrar esta frase', onclick: () => drop(clip(c.id)) }, icon('x'))))))];
}
// ---- Transcripción completa ----
let flat = [], spans = [], lit = -1;
const span2 = () => [Math.min(st.a, st.b), Math.max(st.a, st.b)];
function pickWord(i, extend) {
  if (extend && st.a >= 0) st.b = i; else st.a = st.b = i;
  st.more = false; S.sel = S.cut = null; paintSel(); A.refresh();
}
function paintSel() {
  const [a, b] = span2(); spans.forEach((e, i) => e.classList.toggle('pick', i >= a && i <= b && a >= 0));
  $('wbar')?.replaceChildren(...wordBar());
}
const seekWord = i => A.seek(flat[i].t + .01);
function edit(i, text) {
  const { c, w } = flat[i], k = c.words.indexOf(w), v = text.trim().split(/\s+/).filter(Boolean); if (k < 0 || text.trim() === w.w) return;
  if (!v.length) c.words.splice(k, 1); else if (v.length === 1) w.w = v[0]; else c.words.splice(k, 1, ...Mo.spread(v.map(x => ({ w: x })), w.t, w.d));
  if (!c.words.length) S.P.clips = S.P.clips.filter(q => q !== c); commit();
}
export function dropWords(cutVideo) {
  if (S.sel || S.cut || st.a < 0 || !$('trans') || !flat[span2()[1]]) return false;
  const [a, b] = span2(), first = flat[a], last = flat[b];
  if (cutVideo) {
    const pv = flat[a - 1], nx = flat[b + 1], s = Math.max(pv ? pv.t + pv.w.d : 0, first.t - .04), e = Math.min(nx ? nx.t : total(), last.t + last.w.d + .06);
    A.pause(); Mo.cutRange(Math.min(s, first.t), Math.max(e, first.t + .05)); A.seek(s); toast('Cortado del video. Con Deshacer lo recuperas.');
  } else { const gone = new Set(flat.slice(a, b + 1).map(o => o.w)); for (const c of S.P.clips) if (c.type === 'cap') c.words = c.words.filter(w => !gone.has(w)); S.P.clips = S.P.clips.filter(c => c.type !== 'cap' || c.words.length); }
  st.a = st.b = -1; commit(); return true;
}
function wordBar() {
  const [a, b] = span2(), n = b - a + 1; if (a < 0 || !flat[b]) return [h('p', {}, matchMedia('(pointer:coarse)').matches ? 'Toca una palabra para ir a ese momento, cambiarla o borrarla. Toca una pausa para quitarla.' : 'Toca una palabra para ir a ese momento. Arrastra para seleccionar varias. Toca una pausa para quitarla.')];
  const all = flat.slice(a, b + 1), hot = all.every(o => o.w.k);
  return [n === 1
    ? h('input', { id: 'wedit', value: flat[a].w.w, 'aria-label': 'Cambiar esta palabra', onchange: e => edit(a, e.target.value), onkeydown: e => { if (e.key !== 'Enter') return; e.preventDefault(); e.target.blur(); if (flat[a + 1]) { pickWord(a + 1); seekWord(a + 1); $('wedit').focus(); $('wedit').select(); } } })
    : h('p', {}, `${n} palabras, ${(all.at(-1).t + all.at(-1).w.d - all[0].t).toFixed(1)} segundos`),
  h('div', { className: 'row' }, h('button', { id: 'wcut', title: 'Quita este trozo del video y del audio', onclick: () => dropWords(true) }, 'Cortar del video'), h('button', { id: 'wdel', title: 'Solo quita el texto', onclick: () => dropWords(false) }, 'Borrar texto'),
    h('button', { 'aria-pressed': hot, title: 'Resaltar', className: 'star', onclick: () => { for (const o of all) o.w.k = hot ? 0 : 1; commit(); } }, icon('star')),
    n === 1 ? h('button', { id: 'wemo', title: flat[a].w.e ? 'Cambiar el emoji' : 'Poner un emoji', onclick: () => emojiPick(flat[a].w) }, flat[a].w.e || 'Emoji') : null,
    h('button', { id: 'wmore', 'aria-pressed': st.more, title: 'Toca después otra palabra para seleccionar hasta ella', onclick: () => { st.more = !st.more; $('wmore').setAttribute('aria-pressed', st.more); } }, 'Hasta…'))];
}
function emojiPick(w) {
  const put = v => { if (v) w.e = v; else delete w.e; closeDlg(); commit(); }, i = h('input', { id: 'emoin', value: w.e || '', placeholder: 'Otro emoji', 'aria-label': 'Otro emoji', maxLength: 12, onkeydown: e => { if (e.key === 'Enter') put(i.value.trim()); } });
  dialog(h('h2', {}, `Emoji para «${w.w}»`), h('div', { id: 'emos' }, PICKS.map(e => h('button', { 'aria-pressed': w.e === e, onclick: () => put(e) }, e))), h('div', { className: 'row' }, i, h('button', { onclick: () => put(i.value.trim()) }, 'Usar')), h('div', { className: 'row', style: 'margin-top:10px' }, h('button', { onclick: closeDlg }, 'Cancelar'), w.e ? h('button', { onclick: () => put('') }, 'Quitar emoji') : null));
}
// Quita la pausa que hay entre dos palabras. La onda dice dónde está el silencio de verdad, para no comerse el final de la palabra.
function dropPause(a, b) {
  A.pause(); const [x, y] = Mo.content(), r = hush(Math.max(x, a - .15), Math.min(y, b + .15)) || [a <= x + .01 ? a : a + .08, b >= y - .01 ? b : b - .06]; if (r[1] - r[0] < .08) return toast('Esa pausa ya es muy corta');
  Mo.cutRange(r[0], r[1]); commit(); A.seek(Math.max(0, r[0] - .6)); toast(`Quité ${(r[1] - r[0]).toFixed(1)} s. Con Deshacer vuelve.`);
}
// Buscar en lo que se dice, sin importar tildes ni mayúsculas.
const bare = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}\s]/gu, '');
let hits = [], hit = -1;
function findText(q, go) {
  const w = bare(q).split(/\s+/).filter(Boolean), W = flat.map(o => bare(o.w.w).trim()), old = hits[hit]; hits = [];
  if (w.length) for (let i = 0; i + w.length <= W.length; i++) if (w.every((x, j) => (j === w.length - 1 ? W[i + j].startsWith(x) : W[i + j] === x))) hits.push(i);
  const on = new Set(hits.flatMap(i => w.map((_, j) => i + j))); spans.forEach((e, i) => e.classList.toggle('hit', on.has(i)));
  hit = hits.indexOf(old); if (hit < 0) hit = go ? Math.max(0, hits.findIndex(i => flat[i].t >= S.t - .05)) : -1; if (!hits.length) hit = -1; if (go && hit >= 0) showHit(); else count(q);
}
const count = q => { const e = $('fn'); if (e) e.textContent = !q?.trim() ? '' : !hits.length ? 'No sale' : hit < 0 ? `${hits.length}` : `${hit + 1} de ${hits.length}`; for (const k of ['fprev', 'fnext']) if ($(k)) $(k).disabled = !hits.length; };
function showHit() { const i = hits[hit]; pickWord(i); seekWord(i); const P = $('panel'), r = P.getBoundingClientRect(), q = spans[i].getBoundingClientRect(); P.scrollTop += q.top - r.top - r.height * .35; count(st.q); }
const step = d => { if (!hits.length) return; hit = hit < 0 ? 0 : (hit + d + hits.length) % hits.length; showHit(); };
function finder() {
  const i = h('input', { id: 'fq', type: 'search', value: st.q, placeholder: 'Buscar palabra', 'aria-label': 'Buscar en la transcripción', oninput: () => { st.q = i.value; findText(st.q); }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); if (hit < 0) findText(st.q, true); else step(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') { i.value = st.q = ''; findText(''); } } });
  return h('div', { id: 'find' }, i, h('span', { id: 'fn', role: 'status' }), h('button', { id: 'fprev', title: 'Anterior', disabled: true, onclick: () => step(-1) }, icon('up')), h('button', { id: 'fnext', title: 'Siguiente', disabled: true, onclick: () => (hit < 0 ? findText(st.q, true) : step(1)) }, icon('down')));
}
function transcript(list) {
  flat = list.flatMap(c => c.words.map(w => ({ c, w, t: c.start + w.t }))); lit = -1; if (Math.max(st.a, st.b) >= flat.length) st.a = st.b = -1;
  const box = h('div', { id: 'trans' }), [a, b] = span2(); let p = null, n = 0; spans = [];
  const [z0, z1] = Mo.content(), hole = (a, b) => { if (p && b - a >= .35) p.append(h('button', { className: 'pz', title: 'Quitar esta pausa', onclick: () => dropPause(a, b) }, (b - a).toFixed(1) + ' s'), ' '); };
  flat.forEach((o, i) => {
    const pv = flat[i - 1]; if (pv) hole(pv.t + pv.w.d, o.t);
    if (!p || o.t - pv.t - pv.w.d > 1.2 || (n > 28 && /[.?!…]$/.test(pv.w.w)) || n > 70) { p = h('div', { className: 'para' }, h('time', {}, fmt(o.t))); box.append(p); n = 0; }
    const e = h('span', { className: (o.w.k ? 'hot' : '') + (a >= 0 && i >= a && i <= b ? ' pick' : '') }, o.w.w + (o.w.e ? ' ' + o.w.e : '')); e.dataset.i = i; spans.push(e); if (!i) hole(z0, o.t); p.append(e, ' '); n++;
  });
  if (flat.length) hole(flat.at(-1).t + flat.at(-1).w.d, z1);
  const at = e => { const q = document.elementFromPoint(e.clientX, e.clientY)?.closest('#trans span'); return q ? +q.dataset.i : -1; };
  box.onclick = e => { const i = at(e); if (i < 0 || box.drag) { box.drag = false; return; } pickWord(i, e.shiftKey || st.more); if (st.a === st.b) seekWord(i); };
  box.ondblclick = () => { $('wedit')?.focus(); $('wedit')?.select(); };
  box.onpointerdown = e => { box.drag = false; const i = at(e); if (e.pointerType !== 'mouse' || e.button || e.shiftKey || i < 0) return; const mv = m => { const j = at(m); if (j >= 0 && (j !== i || box.drag)) { box.drag = true; st.a = i; if (st.b !== j) { st.b = j; S.sel = S.cut = null; paintSel(); } } }; addEventListener('pointermove', mv); addEventListener('pointerup', () => { removeEventListener('pointermove', mv); if (box.drag) { A.refresh(); setTimeout(() => { box.drag = false; }); } }, { once: true }); };
  if (st.q) setTimeout(() => findText(st.q));
  return [finder(), canGrow() ? h('button', { className: 'wide', id: 'grow', onclick: growDialog }, 'Alargar el clip') : '', box, h('div', { id: 'wbar' }, wordBar()), ...textList(list), h('button', { className: 'wide', id: 'regen', onclick: () => { st.view = 'estilo'; $('panel').scrollTop = 0; panel('subs'); } }, 'Volver a generar desde la voz')];
}
function follow(t) {
  if (!spans.length || !spans[0].isConnected) return;
  let lo = 0, hi = flat.length - 1, i = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (flat[m].t <= t + .02) { i = m; lo = m + 1; } else hi = m - 1; }
  if (i >= 0 && t > flat[i].t + flat[i].w.d + .6) i = -1;
  if (i === lit) return; spans[lit]?.classList.remove('now'); lit = i; if (i < 0) return; spans[i].classList.add('now');
  if (S.playing) { const P = $('panel'), r = P.getBoundingClientRect(), q = spans[i].getBoundingClientRect(), foot = $('wbar').offsetHeight + 20; if (q.bottom > r.bottom - foot || q.top < r.top) P.scrollTop += q.top - r.top - r.height * .25; }
}
function wordList(c) {
  return h('div', { id: 'words' }, c.words.map((w, i) => h('div', { className: 'word' },
    h('input', { id: 'w-' + i, value: w.w, 'aria-label': 'Palabra ' + (i + 1), onfocus: () => { A.pause(); A.seek(c.start + w.t + .02); }, onkeydown: e => jump(e, 'w-', i), onchange: e => {
      const v = e.target.value.trim().split(/\s+/).filter(Boolean); if (!v.length) return cut(c, i);
      if (v.length === 1) quiet('props', () => { c.words[i].w = v[0]; }); else { c.words.splice(i, 1, ...Mo.spread(v.map(x => ({ w: x })), w.t, w.d)); commit(); }
    } }),
    h('button', { title: 'Resaltar esta palabra', 'aria-pressed': !!w.k, onclick: () => { w.k = w.k ? 0 : 1; commit(); } }, icon('star')),
    h('button', { title: 'Borrar esta palabra', onclick: () => cut(c, i) }, icon('x')))));
}
function cut(c, i) { c.words.splice(i, 1); if (c.words.length) commit(); else drop(c); }
export function editCap() { if (Mo.selClip()?.type !== 'cap') return; if (innerWidth <= 1080) A.tab('clip'); setTimeout(() => { $('w-0')?.focus(); }); }

// ---- Movimiento animado y fondo ----
const inside = c => (S.t >= c.start && S.t < end(c));
function motion(c) {
  const l = c.kf || [], at = k => c.start + (k.t - c.in) / c.speed, go = t => A.seek(Math.max(c.start, Math.min(end(c) - .001, t)));
  const zoom = by => { if (!inside(c)) go(c.start); toast('Toca en el video el punto que quieres acercar', 5000); A.pick((x, y) => { Mo.zoomTo(c, S.t, x, y, by, 3.5); S.sel = c.id; commit(); const t = S.t; A.play(); setTimeout(() => { if (S.playing && S.t >= t) A.pause(); }, 4200); toast('Zoom puesto. En la línea de tiempo lo ves como puntos.', 4000); }); };
  return [h('h3', {}, 'Movimiento animado'), h('p', {}, l.length ? 'Mueve el cursor y cambia tamaño o posición: se guarda en ese momento y Tijera hace el recorrido.' : 'Acerca un punto del video, o guarda varias posiciones y Tijera hace el recorrido entre ellas.'),
    c.type !== 'text' ? h('div', { className: 'row' }, h('button', { id: 'kz1', onclick: () => zoom(1.3) }, 'Zoom suave'), h('button', { id: 'kz2', onclick: () => zoom(1.8) }, 'Zoom fuerte')) : '',
    h('button', { className: 'wide', id: 'kfadd', onclick: () => { if (!inside(c)) go(c.start); Mo.keyAt(c, S.t); commit(); toast(c.kf.length > 1 ? 'Posición guardada' : 'Guardada. Mueve el cursor y cambia el tamaño o la posición.', 4000); } }, 'Guardar posición aquí'),
    l.length ? h('div', { id: 'kfs' }, l.filter(k => at(k) > c.start - .02 && at(k) < end(c) + .02).map((k, i) => h('div', { className: 'kfr' }, h('button', { onclick: () => { go(at(k)); props(); } }, `${i + 1}. ${fmt(at(k), 1)}`), h('span', {}, `${Math.round((k.scale ?? 1) * 100)}%`), h('button', { title: 'Borrar esta posición', onclick: () => { c.kf = c.kf.filter(q => q !== k); if (!c.kf.length) c.kf = null; commit(); } }, icon('x'))))) : '',
    l.length ? h('button', { className: 'wide', id: 'kfoff', onclick: () => { c.kf = null; commit(); } }, 'Quitar el movimiento') : ''];
}
function backdrop(c) {
  const o = c.fondo, imgs = S.P.media.filter(m => m.kind === 'image' && !m.marca), put = v => { c.fondo = v; retry(c.id); commit(); };
  const file = h('input', { type: 'file', accept: 'image/*', id: 'fbgf', hidden: true, onchange: async e => { const f = e.target.files[0]; if (!f) return; try { const m = await A.adopt(f); put({ t: 'imagen', media: m.id }); } catch (x) { toast(x.message, 5000); } } });
  return [h('h3', {}, 'Fondo'), select('Detrás de la persona', o?.t || '', { '': 'El original', borroso: 'Borroso', color: 'Un color', imagen: 'Una imagen', nada: 'Quitar el fondo' }, v => { if (v === 'imagen' && !imgs.length) { file.click(); return props(); } put(v ? { t: v, color: o?.color || '#16233f', media: o?.media || imgs[0]?.id } : null); }),
    o?.t === 'color' ? h('label', { className: 'chk' }, 'Color', h('input', { type: 'color', value: o.color, oninput: e => { o.color = e.target.value; live(); }, onchange: done })) : '',
    o?.t === 'imagen' && imgs.length ? select('Imagen', o.media, Object.fromEntries(imgs.map(m => [m.id, m.name])), v => put({ ...o, media: v })) : '', o?.t === 'imagen' ? h('button', { className: 'wide', onclick: () => file.click() }, 'Elegir otra imagen') : '', file,
    o ? h('p', {}, (o.t === 'nada' ? 'Se ve lo que haya en las pistas de abajo. ' : '') + 'Funciona con personas. El pelo y los bordes finos pueden quedar menos limpios. Exportar tarda más.') : ''];
}
// ---- Ajustes del elemento seleccionado ----
export function props() {
  if (hold.props) return;
  const p = $('props'), c = Mo.selClip(), o = { live, done }, y = p.scrollTop, was = p.dataset.c, same = p.dataset.c === (c?.id || ''); p.dataset.c = c?.id || '';
  const g = Mo.sels(); if (g.length > 1) { p.dataset.c = 'varios'; p.replaceChildren(...groupPanel(g)); if (was === 'varios') p.scrollTop = y; return; }
  if (!c) { p.replaceChildren(h('h2', {}, 'Ajustes'), h('p', {}, 'Selecciona un clip para cambiar su tamaño, velocidad, volumen o color.'), h('button', { className: 'wide', id: 'sigue', onclick: () => selectFrom(S.t) }, 'Seleccionar todo lo que sigue al cursor'), h('label', { className: 'chk' }, 'Color de fondo', h('input', { type: 'color', value: S.P.bg, oninput: e => { S.P.bg = e.target.value; live(); }, onchange: done }))); return; }
  const m = c.media && Mo.mediaOf(c), k = [], set = (key, r = 1) => v => { c[key] = v; }, P = () => Mo.posed(c, S.t), pset = key => v => { (c.kf?.length ? Mo.keyAt(c, S.t) : c)[key] = v; };
  k.push(h('h2', {}, c.type === 'cap' ? 'Subtítulo' : c.type === 'text' ? 'Texto' : m?.name || 'Clip'));
  if (c.type === 'cap') k.push(h('p', {}, 'Escribe encima para cambiar una palabra o bórrala con la equis.'), wordList(c), h('button', { className: 'wide', style: 'margin-top:12px', onclick: () => { st.view = 'texto'; A.tab('subs'); } }, 'Ver la transcripción'), h('button', { className: 'wide', onclick: () => drop(c) }, 'Borrar esta frase'));
  if (c.type === 'text' && CARDS[c.preset]) k.push(h('textarea', { id: 'ttl', value: c.text, rows: CARDS[c.preset].kind === 'verso' ? 6 : 2, 'aria-label': 'Texto', oninput: e => { c.text = e.target.value; live(); A.timeline(); }, onchange: done }),
    h('label', { className: 'sel', style: 'margin-top:10px' }, CARDS[c.preset].kind === 'verso' ? 'Cita' : 'Segunda línea', h('input', { id: 'sub', value: c.sub || '', oninput: e => { c.sub = e.target.value; live(); }, onchange: done })),
    CARDS[c.preset].kind === 'verso' ? select('Estilo', c.preset, cardOptions(c), v => { c.preset = v; c.color = null; commit(); }) : '',
    h('label', { className: 'chk' }, CARDS[c.preset].kind === 'verso' ? 'Color de la cita' : 'Color', h('input', { type: 'color', value: c.color || (CARDS[c.preset].kind === 'portada' ? CARDS[c.preset].bg : CARDS[c.preset].hot), oninput: e => { c.color = e.target.value; live(); }, onchange: done })),
    slider('Tamaño', () => c.scale, set('scale'), { min: .4, max: 2, ...o }), c.marca === 'entrada' || c.marca === 'cierre' ? slider('Duración', () => c.dur, set('dur'), { min: 1.5, max: 10, step: .1, f: v => v.toFixed(1) + ' s', live: () => { live(); A.timeline(); }, done }) : '');
  else if (c.type === 'text') k.push(h('textarea', { id: 'ttl', value: c.text, rows: 3, 'aria-label': 'Texto', oninput: e => { c.text = e.target.value; live(); A.timeline(); }, onchange: done }),
    h('div', { style: 'height:10px' }), select('Estilo', c.preset, Object.fromEntries(Object.entries(TITLES).map(([a, b]) => [a, b.n])), v => { c.preset = v; c.color = c.font = null; commit(); }), select('Letra', c.font || '', fonts, v => { c.font = v || null; commit(); }),
    select('Animación', c.anim, { pop: 'Rebote', subir: 'Subir', fundido: 'Fundido', escribir: 'Máquina de escribir', ninguna: 'Ninguna' }, v => { c.anim = v; commit(); A.seek(c.start); A.play(); }),
    h('label', { className: 'chk' }, 'Color', h('input', { type: 'color', value: c.color || TITLES[c.preset].color, oninput: e => { c.color = e.target.value; live(); }, onchange: done })),
    slider('Tamaño', () => P().scale, pset('scale'), { min: .3, max: 4, ...o }), slider('Rotación', () => P().rot, pset('rot'), { min: -180, max: 180, step: 1, f: v => Math.round(v) + '°', ...o }), ...motion(c));
  if (m && m.kind !== 'image') {
    k.push(h('h3', {}, 'Tiempo y sonido'), ((e0) => slider('Velocidad', () => Math.log2(c.speed), v => { const s = Math.round(2 ** v * 20) / 20; c.dur = c.dur * c.speed / s; c.speed = s; }, { min: -2, max: 2, step: .05, f: v => (Math.round(2 ** v * 20) / 20).toFixed(2) + '×', live: () => { live(); A.timeline(); }, done: () => A.speed(c, e0) }))(end(c)));
    if (m.hasAudio && !c.silent) k.push(slider('Volumen', () => c.vol, set('vol'), { max: 2, live, done }));
    if (c.type === 'audio') k.push(check('Bajar cuando alguien habla', c.duck, v => { c.duck = v ? .75 : 0; commit(); }), c.duck ? slider('Cuánto baja', () => c.duck, set('duck'), { min: .2, max: 1, live, done }) : '');
    if (m.hasAudio && !c.silent) k.push(check('Mejorar la voz', c.voz, v => A.voiceJob([m], v, m.voz || 'natural')), c.voz ? select('Limpieza', m.voz || 'natural', { natural: 'Natural', fuerte: 'Fuerte' }, v => A.voiceJob([m], true, v)) : '', c.voz && !vozOk(c) ? h('div', {}, h('p', {}, 'Alargaste el clip: suena el original hasta que mejores la parte nueva.'), h('button', { className: 'wide', id: 'vozmas', style: 'margin-bottom:10px', onclick: () => A.voiceJob([m], true, m.voz || 'natural') }, 'Mejorar lo que falta')) : '');
    if (c.type === 'video' && m.hasAudio) k.push(c.silent ? h('button', { className: 'wide', onclick: () => { c.silent = false; commit(); } }, 'Recuperar el audio del video') : h('button', { className: 'wide', onclick: () => A.detach(c) }, icon('audio'), ' Separar el audio'));
  }
  if (c.media) k.push(slider('Entrada suave', () => c.fadeIn, set('fadeIn'), { max: 5, step: .1, f: v => v.toFixed(1) + ' s', ...o }), slider('Salida suave', () => c.fadeOut, set('fadeOut'), { max: 5, step: .1, f: v => v.toFixed(1) + ' s', ...o }));
  if (c.type === 'video') k.push(h('h3', {}, 'Calidad de imagen'), h('p', {}, m.hd ? `Versión mejorada, ${m.w} × ${m.h}. Es la que se ve y se exporta.` : `${m.w} × ${m.h}. ${Math.min(m.w, m.h) >= 1080 ? 'Si se ve borroso, con bloques o ruido, se puede limpiar.' : 'Por debajo de Full HD.'}`),
    m.hd && S.P.media.some(q => q.id === m.hd.from) ? h('button', { className: 'wide', id: 'hdback', style: 'margin-bottom:10px', onclick: () => A.hdBack(m) }, 'Volver al video original') : h('button', { className: 'wide', id: 'hd', style: 'margin-bottom:10px', onclick: () => A.hdDialog(m, c) }, Math.min(m.w, m.h) < 1080 ? 'Mejorar a Full HD o 4K' : 'Limpiar o subir a 4K'));
  if (c.type === 'video' || c.type === 'image') k.push(h('button', { className: 'wide', id: 'autolight', style: 'margin-bottom:10px', onclick: () => A.autoLight(c) }, 'Luz y color automáticos'), slider('Nitidez', () => c.nit || 0, set('nit'), o));
  if (c.type === 'video' || c.type === 'image') k.push(h('h3', {}, 'Encuadre'), h('button', { className: 'wide', id: 'pcrop', style: 'margin-bottom:10px', onclick: () => A.crop(c) }, icon('crop'), ' Elegir el recuadro'),
    select('Ajuste', c.fit, { cover: 'Llenar', contain: 'Completo', blur: 'Fondo borroso' }, v => { c.fit = v; commit(); }), select('Movimiento', c.motion, { none: 'Ninguno', acercar: 'Acercar', alejar: 'Alejar', izquierda: 'A la izquierda', derecha: 'A la derecha', pulso: 'Pulso' }, v => { c.motion = v; commit(); }),
    slider('Tamaño', () => P().scale, pset('scale'), { min: .1, max: 4, ...o }), slider('Rotación', () => P().rot, pset('rot'), { min: -180, max: 180, step: 1, f: v => Math.round(v) + '°', ...o }), slider('Opacidad', () => P().op, pset('op'), o), slider('Esquinas', () => c.rad, set('rad'), o), check('Voltear', c.flip, v => { c.flip = v; commit(); }),
    h('button', { className: 'wide', onclick: () => { Object.assign(c, { scale: 1, x: 0, y: 0, rot: 0, kf: null }); commit(); } }, 'Volver al centro'), ...motion(c), ...backdrop(c),
    c.track === Mo.mainTrack().id && Mo.onTrack(c.track).length > 1 ? h('button', { className: 'wide', style: 'margin-top:8px', onclick: () => A.pip(c) }, 'Poner encima, en pequeño') : '',
    h('h3', {}, 'Filtro'), h('div', { className: 'grid' }, Object.entries(FILTERS).map(([n, f]) => h('button', { 'aria-pressed': JSON.stringify(f) === JSON.stringify(c.fx), style: 'font-size:13px;padding:6px 4px' + (JSON.stringify(f) === JSON.stringify(c.fx) ? ';box-shadow:inset 0 0 0 2px var(--hot)' : ''), onclick: () => { c.fx = { ...f }; commit(); } }, n))), h('div', { style: 'height:10px' }),
    ...[['Brillo', 'b', .5], ['Sombras', 'g', 1, 0], ['Contraste', 'c', .8], ['Saturación', 's', 1], ['Temperatura', 't', 1], ['Viñeta', 'v', 1, 0], ['Desvaído', 'f', 1, 0]].map(([n, q, mx, mn]) => slider(n, () => c.fx[q] || 0, v => { c.fx[q] = v; }, { min: mn ?? -mx, max: mx, ...o })),
    h('button', { className: 'wide', onclick: () => { for (const q of S.P.clips) if (q.fx && q.track === c.track) { q.fx = { ...c.fx }; q.nit = c.nit; } commit(); toast('Color copiado a toda la pista'); } }, 'Copiar color a toda la pista'));
  p.replaceChildren(...k); if (same) p.scrollTop = y;
}
export function markCap(t) { follow(t); const c = S.P.clips.find(c => c.type === 'cap' && t >= c.start && t < end(c)); document.querySelectorAll('.seg.on').forEach(e => { if (e.dataset.id !== c?.id) e.classList.remove('on'); }); if (c) document.querySelector(`.seg[data-id="${c.id}"]`)?.classList.add('on'); }

// ---- Acciones con espera ----
async function reframeAll() {
  const ctl = new AbortController(); st.rf = { ctl, p: 0 }; A.pause(); panel('magia');
  try { const r = await autoAll(p => { if (!st.rf) return; st.rf.p = p; if ($('rfb')) { $('rfb').style.width = p * 100 + '%'; $('rft').textContent = `Buscando caras… ${Math.floor(p * 100)}%`; } }, ctl.signal); toast(r.n ? 'Encuadre listo. Con «Elegir el recuadro» lo corriges a mano.' : 'No encontré caras claras. Elige el recuadro a mano.', 5000); }
  catch (e) { if (e.name !== 'AbortError') { console.error(e); toast('No se pudo. ' + e.message, 6000); } }
  st.rf = null; if ($('panel').dataset.t === 'magia') panel('magia');
}
// Voz e imagen de todo el proyecto.
function better() {
  const vs = S.P.media.filter(m => m.kind === 'video' && S.P.clips.some(c => c.media === m.id && c.type === 'video' && !c.marca)), voz = S.P.media.filter(m => m.kind === 'video' && m.hasAudio && S.P.clips.some(c => c.media === m.id && audible(c) && !c.marca)), low = vs.filter(m => !m.hd), on = voz.length && voz.every(m => S.P.clips.every(c => c.media !== m.id || (c.voz && vozOk(c)) || !audible(c)));
  return [h('h3', {}, 'Mejorar la voz'), h('p', {}, 'Quita ruido de fondo, iguala el volumen y da claridad.'), h('button', { className: 'wide', id: 'vozall', disabled: !voz.length, onclick: () => A.voiceJob(voz, !on, voz[0].voz || 'natural') }, on ? 'Volver al sonido original' : 'Mejorar la voz de los videos'),
    h('h3', {}, 'Mejorar la imagen'), h('p', {}, !vs.length ? 'Añade primero un video.' : low.length ? 'Sube los videos a Full HD o 4K, o limpia los que ya son HD y no se ven bien.' : 'Tus videos ya están mejorados.'), ...low.map(m => h('button', { className: 'wide', style: 'margin-bottom:6px', onclick: () => A.hdDialog(m) }, `${m.name}, ${Math.min(m.w, m.h)}p`))];
}
export function cutFillers() { const l = fillers(); A.pause(); for (const [a, b] of [...l].reverse()) Mo.cutRange(a, b); S.P.clips = S.P.clips.filter(c => c.type !== 'cap' || c.words.length); return l.length; }
export const voiceOpts = () => ({ model: A.models.includes(st.model) ? st.model : 'base', lang: st.lang });
// Tramos de video que ocupan las muletillas elegidas.
function fillers() {
  const cl = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), want = st.mul.split(',').map(x => x.trim().split(/\s+/).map(cl).filter(Boolean)).filter(x => x.length).sort((a, b) => b.length - a.length), W = Mo.allWords(), out = [];
  for (let i = 0; i < W.length; i++) { const m = want.find(x => x.every((q, j) => W[i + j] && cl(W[i + j].w) === q)); if (!m) continue; const l = W[i + m.length - 1], nx = W[i + m.length], b = Math.min(nx ? nx.t : total(), l.t + l.d + .05); if (b - W[i].t > .04) out.push([W[i].t, b]); i += m.length - 1; }
  return out;
}
async function generate() {
  const me = st.busy = { label: 'Preparando el audio', p: 0 }; A.pause(); panel('subs');
  const stage = (label, p) => { if (st.busy !== me) return; me.label = label; me.p = p; if ($('stg')) { $('stg').textContent = `${label}… ${Math.floor(p * 100)}%`; $('stp').style.width = p * 100 + '%'; } };
  try {
    const only = st.voice && S.P.tracks.some(t => t.id === st.voice) ? c => c.track === st.voice && !c.marca : c => !c.marca;
    const w = await transcribe({ model: A.models.includes(st.model) ? st.model : 'base', lang: st.lang, english: st.eng && st.lang !== 'en', only, stage, partial: ws => { if (st.busy !== me || !ws.length) return; Mo.setCaptions(ws); A.timeline(); A.draw(); } });
    if (st.busy !== me) return; st.busy = null;
    if (!w?.length) toast('No encontré palabras en el audio'); else { Mo.setCaptions(w); st.view = 'texto'; st.a = st.b = -1; S.P.demo = false; toast(`Listo: ${w.length} palabras`); }
    commit();
  } catch (e) { if (st.busy !== me) return; console.error(e); if (st.busy === me) { st.busy = null; stop(); toast('No pude generar los subtítulos. ' + e.message, 7000); panel('subs'); } }
}
function script() {
  const ta = h('textarea', { id: 'script', placeholder: 'Pega aquí lo que se dice en el video' });
  dialog(h('h2', {}, 'Pegar guion'), h('p', {}, 'Reparto las palabras sobre los momentos con voz. Luego puedes ajustar cada frase.'), ta, h('div', { className: 'row' }, h('button', { onclick: closeDlg }, 'Cancelar'), h('button', { className: 'go', onclick: async e => {
    const list = ta.value.trim().split(/\s+/).filter(Boolean).map(w => ({ w })); if (!list.length) return; e.target.disabled = true;
    const T = total() || list.length * .4; let on = [[0, T]];
    if (S.P.clips.some(audible)) { const s = silences(await listen(T, null, null, false), .35, .05).list; on = []; let a = 0; for (const [x, y] of s) { if (x - a > .1) on.push([a, x]); a = y; } if (T - a > .1) on.push([a, T]); if (!on.length) on = [[0, T]]; }
    const sum = on.reduce((q, [a, b]) => q + b - a, 0), warp = u => { for (const [a, b] of on) { if (u <= b - a) return a + u; u -= b - a; } return on.at(-1)[1]; };
    Mo.setCaptions(Mo.spread(list, 0, sum).map(w => { const a = warp(w.t + 1e-4), b = warp(w.t + w.d - 1e-4); return { ...w, t: a, d: Math.min(w.d, Math.max(.05, b - a)) }; })); closeDlg(); commit();
  } }, 'Crear subtítulos')));
}
// Al cambiar de proyecto: se para lo que esté en marcha y se olvida lo del anterior.
export function leave() { if (st.busy) { st.busy = null; stop(); } st.rf?.ctl.abort(); st.rf = null; Object.assign(st, { q: '', voice: '', sil: null, view: 'texto', a: -1, b: -1, more: false }); forget(); }
export function reset() { st.sil = null; }

export async function voiceReady() {
  // Si algún clip con voz mejorada se alargó, se completa antes de exportar.
  const vz = S.P.media.filter(m => S.P.clips.some(c => c.media === m.id && c.voz && audible(c) && !vozOk(c))); for (const m of vz) await A.voiceJob([m], true, m.voz || 'natural');
}
