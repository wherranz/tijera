// Panel «Iglesia»: versículos en pantalla y la marca de la iglesia (logo, nombre, entrada y cierre).
import * as Mo from './model.js';
import { h, icon, toast, check, store } from './util.js';
import { CARDS } from './cards.js';
import { BIBLES, bible, parseRef, verses, label, spoken, pages, reading } from './biblia.js';
const { S, M, commit, end, total, fmt } = Mo;
let A, redraw; export const setChurch = (a, r) => { A = a; redraw = r; };
const st = { ref: '', txt: '', ver: 'vbl', key: '', found: null, busy: false, err: '' };
let marca = null;
const base = () => ({ iglesia: '', predicador: '', cargo: '', web: '', color: '#16233f', logo: null, on: { logo: true, nombre: true, entrada: true, cierre: true }, esquina: 'der', auto: false, own: {} });
// Entrada y cierre propios: el archivo va aparte ('marca:entrada', 'marca:cierre') y en la ficha solo quedan su nombre y su tamaño.
const mem = {}, ownFile = async k => mem[k] ||= await store.get('files', 'marca:' + k).catch(() => null);
export const ready = () => !!(marca && (marca.logo || marca.iglesia || marca.predicador || marca.own.entrada || marca.own.cierre));
export async function loadMarca() { try { marca = { ...base(), ...await store.get('kv', 'marca') }; marca.own ||= {}; } catch { marca = base(); } try { st.ver = localStorage.getItem('tijera-biblia') || st.ver; } catch { } if (!BIBLES[st.ver]) st.ver = 'vbl'; }
const keep = () => store.set('kv', 'marca', marca).catch(e => { console.warn(e); toast('Este navegador no pudo guardar los datos de tu iglesia.', 6000); });

// ---- Versículos ----
export function addVerse(text, sub, at, preset = 'verso') {
  // Un versículo cerca del final se lee más deprisa, pero no alarga el video.
  const P = pages(text), room = Mo.content()[1] - at, need = P.reduce((s, p) => s + reading(p), 0), k = room > 1 ? Math.min(1, room / need) : 1;
  let t = at; const made = [];
  for (const p of P) { const c = Mo.makeClip('text', { preset, text: p, sub, y: -.1, anim: 'ninguna', dur: reading(p) * k }); Mo.place(c, null, t); S.P.clips.push(c); made.push(c); t += c.dur; }
  apart(); return made;
}
// Dos versículos nunca se ven a la vez: el primero deja paso al segundo, con 3 segundos como mínimo.
function apart() {
  const l = S.P.clips.filter(c => CARDS[c.preset]?.kind === 'verso').sort((a, b) => a.start - b.start);
  l.forEach((c, i) => { const n = l[i + 1]; if (!n || end(c) <= n.start) return; if (n.start - c.start < 3) { const d = Math.min(3, c.dur) - (n.start - c.start); n.start += d; n.dur = Math.max(1, n.dur - d); } c.dur = n.start - c.start; });
}
async function lookup() {
  st.err = ''; st.key = '';
  if (!st.ref.trim()) return toast('Escribe la cita, por ejemplo Juan 3:16');
  st.busy = true; redraw();
  try { const D = await bible(st.ver), r = parseRef(D, st.ref); if (!r) st.err = 'No encontré esa cita. Escríbela así: Juan 3:16 o Salmo 23:1-3.'; else { st.txt = verses(D, r); st.key = label(r) + ' ' + BIBLES[st.ver].s; } }
  catch (e) { console.error(e); st.err = 'No pude abrir la Biblia. ' + e.message; }
  st.busy = false; redraw();
}
async function search() {
  st.busy = true; redraw();
  try { const D = await bible(st.ver); st.found = spoken(D, Mo.allWords()); } catch (e) { console.error(e); st.err = 'No pude abrir la Biblia. ' + e.message; }
  st.busy = false; redraw();
}
async function putFound(l) {
  const D = await bible(st.ver); let n = 0;
  for (const r of l) { const sub = label(r) + ' ' + BIBLES[st.ver].s; if (S.P.clips.some(c => c.type === 'text' && c.sub === sub && Math.abs(c.start - r.t) < 1)) continue; addVerse(verses(D, r), sub, Math.min(r.t, Math.max(0, total() - .5))); n++; }
  commit(); if (l.length === 1) A.seek(l[0].t + .6); toast(n ? `${n} ${n === 1 ? 'versículo puesto' : 'versículos puestos'}. Muévelos o cámbialos como cualquier texto.` : 'Ya estaban puestos', 4000);
}

// ---- Marca ----
const has = () => S.P.clips.some(c => c.marca);
const same = (m, l) => m.marca === `${l.name}|${l.size}` && M.has(m.id);
export function strip() { S.P.clips = S.P.clips.filter(c => !c.marca); Mo.syncMarca(); A.tidy(); }
export async function apply(quiet) {
  const b = marca; if (!S.P.clips.some(c => !c.marca)) return toast('Añade primero un video');
  if (!ready()) return toast('Escribe el nombre de tu iglesia o elige un logo');
  const pid = S.pid; let logo = null;
  if (b.logo) { logo = S.P.media.find(m => same(m, b.logo)) || await A.adopt(b.logo, { marca: `${b.logo.name}|${b.logo.size}` }); if (pid !== S.pid) return; }
  const own = {}; for (const k of ['entrada', 'cierre']) if (b.on[k] && b.own[k]) {
    const x = b.own[k]; own[k] = S.P.media.find(m => same(m, x)); if (own[k]) continue;
    const f = await ownFile(k); if (!f) { toast(`No encuentro tu video de ${k}. Vuelve a elegirlo en «Iglesia».`, 6000); continue; } own[k] = await A.adopt(f, { marca: `${x.name}|${x.size}` }); if (pid !== S.pid) return;
  }
  const [RW, RH] = Mo.RATIOS[S.P.ratio], film = (k, o) => { const m = own[k]; S.P.clips.push(Object.assign(Mo.makeClip(m.kind, { media: m.id, marca: k, dur: m.kind === 'image' ? 4 : m.dur, fit: fits(m, RW, RH), ...o }), { track: Mo.addTrack('video') })); };
  strip(); const top = b.iglesia || b.predicador, card = top || logo;
  if (own.entrada) film('entrada', { fadeOut: .4 }); else if (b.on.entrada && card) { const c = Mo.makeClip('text', { preset: 'portada', marca: 'entrada', text: top, sub: b.iglesia ? b.predicador : '', color: b.color, logo: logo?.id, anim: 'ninguna', y: 0, dur: 3 }); S.P.clips.push(Object.assign(c, { track: Mo.addTrack('text') })); }
  if (own.cierre) film('cierre', { start: total(), fadeIn: .4 }); else if (b.on.cierre && card) { const c = Mo.makeClip('text', { preset: 'portada', marca: 'cierre', text: top, sub: b.web, color: b.color, logo: logo?.id, anim: 'ninguna', y: 0, dur: 4 }); S.P.clips.push(Object.assign(c, { start: total(), track: Mo.addTrack('text') })); }
  if (b.on.logo && logo) S.P.clips.push(Object.assign(Mo.makeClip('image', { media: logo.id, marca: 'logo', fit: 'contain', ...corner(logo) }), { track: Mo.addTrack('video') }));
  Mo.syncMarca();
  if (b.on.nombre && b.predicador) { const [a, z] = Mo.content(), c = Mo.makeClip('text', { preset: 'nombre', marca: 'nombre', text: b.predicador, sub: b.cargo || b.iglesia, color: b.color, y: .2, anim: 'ninguna', dur: Math.min(5, Math.max(1, z - a - .6)) }); Mo.place(c, null, a + Math.min(1, (z - a) / 4)); S.P.clips.push(c); }
  commit(); if (!S.lock) A.fit(); if (!quiet) toast('Listo. Si cambias el video, el logo y el cierre se ajustan solos.', 4500); return true;
}
// Tamaño y esquina del logo según el formato: ocupa como mucho un 16 % del lado corto.
function corner(m) {
  const [W, H] = Mo.RATIOS[S.P.ratio], U = Math.min(W, H), r = Math.min(W / m.w, H / m.h), k = Math.min(U * .24 / (m.w * r), U * .13 / (m.h * r)), w = m.w * r * k / W, t = m.h * r * k / H, g = U * .05;
  return { scale: k, x: (marca.esquina === 'izq' ? -1 : 1) * (.5 - w / 2 - g / W), y: -(.5 - t / 2 - g / H) };
}
const fits = (m, W, H) => (Math.abs(Math.log(m.w / m.h / (W / H))) > .06 ? 'blur' : 'cover');
export function reratio() { for (const c of S.P.clips) if (c.media && (c.marca === 'entrada' || c.marca === 'cierre')) { const m = Mo.mediaOf(c); if (m) c.fit = fits(m, ...Mo.RATIOS[S.P.ratio]); } else if (c.marca === 'logo') { const m = Mo.mediaOf(c); if (m) Object.assign(c, corner(m)); } }
export const auto = async () => { if (marca?.auto && !has() && await apply(true)) toast('Añadí la marca de tu iglesia. La cambias en «Iglesia».', 5000); };
export const hasMarca = has;

const url = {}; const logoUrl = f => { if (url.f !== f) { if (url.u) URL.revokeObjectURL(url.u); url.f = f; url.u = URL.createObjectURL(f); } return url.u; };
const field = (id, n, k, ph) => h('label', { className: 'sel' }, n, h('input', { id, value: marca[k], placeholder: ph, maxLength: 60, onchange: e => { marca[k] = e.target.value.trim(); keep(); } }));

export function churchPanel() {
  if (!marca) return [h('h2', {}, 'Iglesia')];
  const caps = Mo.capClips().length, out = [h('h2', {}, 'Iglesia'), h('h3', { style: 'margin-top:0' }, 'Versículo en pantalla')];
  out.push(h('label', { className: 'sel' }, 'Biblia', h('select', { id: 'vver', onchange: e => { st.ver = e.target.value; try { localStorage.setItem('tijera-biblia', st.ver); } catch { } if (st.key) lookup(); else redraw(); } }, Object.entries(BIBLES).map(([k, b]) => h('option', { value: k, selected: k === st.ver }, b.n)))),
    h('div', { className: 'row' }, h('input', { id: 'vref', value: st.ref, placeholder: 'Juan 3:16', 'aria-label': 'Cita bíblica', style: 'flex:2', oninput: e => { st.ref = e.target.value; }, onkeydown: e => { if (e.key === 'Enter') lookup(); } }), h('button', { id: 'vgo', disabled: st.busy, onclick: lookup }, st.busy ? 'Buscando…' : 'Buscar')));
  if (st.err) out.push(h('p', { role: 'alert' }, st.err));
  if (st.key) out.push(h('textarea', { id: 'vtxt', rows: 5, value: st.txt, 'aria-label': 'Texto del versículo', style: 'margin-bottom:8px', oninput: e => { st.txt = e.target.value; } }),
    h('label', { className: 'sel' }, 'Cita', h('input', { id: 'vkey', value: st.key, oninput: e => { st.key = e.target.value || ' '; } })),
    h('p', {}, 'Si usas otra traducción, pega aquí su texto y cambia las siglas de la cita.'),
    h('button', { className: 'go wide', id: 'vput', onclick: () => { if (!st.txt.trim()) return toast('Falta el texto'); if (S.P.demo && !S.P.clips.length) return; const l = addVerse(st.txt.trim(), st.key.trim(), S.t); S.sel = l[0].id; commit(); A.seek(l[0].start + .6); toast(l.length > 1 ? `Es largo: lo repartí en ${l.length} pantallas` : 'Versículo puesto donde está el cursor'); } }, 'Poner donde está el cursor'));
  out.push(h('button', { className: 'wide', id: 'vfind', disabled: !caps || st.busy, onclick: search }, 'Buscar los que se mencionan'), h('p', {}, caps ? 'Busca en los subtítulos las citas que se dicen y las pone en su momento.' : 'Primero genera los subtítulos y podré encontrar las citas que se dicen en el video.'));
  if (caps && st.found) {
    if (!st.found.length) out.push(h('p', {}, 'No oí ninguna cita con capítulo y versículo.'));
    for (const r of st.found) out.push(h('div', { className: 'moment cita' }, h('b', {}, r.k), h('div', { className: 'row' }, h('button', { onclick: () => { A.seek(r.t); A.play(); } }, 'Oír, ' + fmt(r.t)), h('button', { onclick: () => putFound([r]) }, 'Poner'))));
    if (st.found.length > 1) out.push(h('button', { className: 'go wide', id: 'vall', onclick: () => putFound(st.found) }, `Poner los ${st.found.length}`));
  }
  const pick = h('input', { type: 'file', id: 'mlogo', accept: 'image/*', hidden: true, onchange: async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { (await createImageBitmap(f)).close(); } catch { return toast('No pude abrir esa imagen. Prueba con PNG o JPG.', 5000); } marca.logo = f; keep(); redraw(); } });
  const film = k => {
    const x = marca.own[k], f = h('input', { type: 'file', id: 'mv' + k, accept: 'video/*,image/*', hidden: true, onchange: async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!/^(video|image)\//.test(f.type) && !/\.(mp4|mov|webm|mkv|m4v)$/i.test(f.name)) return toast('Elige un video o una imagen.');
      mem[k] = f; marca.own[k] = { name: f.name, size: f.size }; marca.on[k] = true; keep(); redraw(); store.set('files', 'marca:' + k, f).then(() => toast(`Guardé tu ${k}. Se pondrá en tus videos.`)).catch(e => { console.warn(e); toast('Este navegador no pudo guardarlo. Sirve hasta que cierres la página.', 6000); }); } });
    return h('div', { className: 'own' }, x ? h('span', { title: x.name }, x.name) : null, h('button', { onclick: () => f.click() }, x ? 'Cambiar' : `Usar mi propio video de ${k}`), x ? h('button', { title: `Quitar mi video de ${k}`, onclick: () => { delete marca.own[k]; delete mem[k]; keep(); store.del('files', 'marca:' + k).catch(() => { }); redraw(); } }, 'Quitar') : null, f);
  };
  const on = (k, n) => check(n, marca.on[k], v => { marca.on[k] = v; keep(); });
  out.push(h('h3', { style: 'margin-top:26px' }, 'Tu iglesia'), h('p', {}, 'Lo escribes una vez y queda guardado para todos tus videos en este navegador.'),
    h('div', { className: 'row' }, marca.logo ? h('img', { className: 'mlogo', src: logoUrl(marca.logo), alt: 'Tu logo' }) : null, h('button', { onclick: () => pick.click() }, marca.logo ? 'Cambiar logo' : 'Elegir logo'), marca.logo ? h('button', { onclick: () => { marca.logo = null; keep(); redraw(); } }, 'Quitar') : null, pick),
    field('migle', 'Iglesia', 'iglesia', 'Nombre de la iglesia'), field('mpred', 'Predicador', 'predicador', 'Nombre'), field('mcargo', 'Cargo', 'cargo', 'Pastor'), field('mweb', 'Web o redes', 'web', '@tuiglesia'),
    h('label', { className: 'chk' }, 'Color', h('input', { type: 'color', id: 'mcolor', value: marca.color, onchange: e => { marca.color = e.target.value; keep(); } })),
    on('entrada', marca.own.entrada ? 'Entrada, tu video' : 'Entrada, 3 segundos'), film('entrada'), on('nombre', 'Nombre del predicador al empezar'), on('logo', 'Logo en la esquina'),
    h('label', { className: 'sel' }, 'Esquina', h('select', { id: 'mesq', onchange: e => { marca.esquina = e.target.value; keep(); } }, h('option', { value: 'der', selected: marca.esquina !== 'izq' }, 'Arriba a la derecha'), h('option', { value: 'izq', selected: marca.esquina === 'izq' }, 'Arriba a la izquierda'))),
    on('cierre', marca.own.cierre ? 'Cierre, tu video' : 'Cierre, 4 segundos'), film('cierre'), check('Ponerlo solo en los proyectos nuevos', marca.auto, v => { marca.auto = v; keep(); }),
    h('button', { className: 'go wide', id: 'mput', onclick: () => apply().catch(e => { console.error(e); toast('No se pudo. ' + e.message, 6000); }) }, has() ? 'Actualizar en este video' : 'Poner en este video'));
  if (has()) out.push(h('button', { className: 'wide', id: 'mquit', onclick: () => { strip(); S.sel = null; commit(); toast('Quité la marca de este video'); } }, 'Quitar de este video'));
  if (st.ver === 'vbl') out.push(h('p', { style: 'margin-top:14px' }, 'Versión Biblia Libre, © Jonathan Gallagher, licencia CC BY-SA 4.0.'));
  return out;
}
export const cardOptions = c => Object.fromEntries(Object.entries(CARDS).filter(([, v]) => v.kind === CARDS[c.preset].kind).map(([k, v]) => [k, v.n]));
