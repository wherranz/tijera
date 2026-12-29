// Mis proyectos: guardar, abrir, duplicar y borrar, todo en este navegador (IndexedDB).
// kv 'p:<id>' es el proyecto, 'm:<id>' su ficha para la lista y 'cur' el último abierto. Los archivos los comparten los proyectos por su id.
import * as Mo from './model.js';
import { $, h, icon, toast, dialog, closeDlg, store } from './util.js';
import { pack, unpack } from './backup.js';
const { S, M, total, fmt } = Mo;
let A; export const setProjectActions = a => { A = a; };
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const can = { save: true };

function shot() {
  const v = $('view'); if (!S.P.clips.length || !v.width) return null;
  const c = h('canvas', { width: 240, height: 180 }), x = c.getContext('2d'), k = Math.min(240 / v.width, 180 / v.height); x.fillStyle = '#111'; x.fillRect(0, 0, 240, 180);
  try { x.drawImage(v, (240 - v.width * k) / 2, (180 - v.height * k) / 2, v.width * k, v.height * k); return c.toDataURL('image/jpeg', .7); } catch { return null; }
}
let chain = Promise.resolve();                             // las escrituras van en orden
export function save() {
  if (S.P.demo || S.lock) return Promise.resolve();
  const id = S.pid, j = JSON.stringify(S.P), meta = { name: S.P.name, at: Date.now(), dur: total(), ratio: S.P.ratio, img: shot() };
  return (chain = chain.catch(() => {}).then(async () => { await store.set('kv', 'p:' + id, j); await store.set('kv', 'm:' + id, meta); await store.set('kv', 'cur', id); }));
}
const ids = async () => (await store.keys('kv')).filter(k => String(k).startsWith('p:')).map(k => k.slice(2));
export async function list() {
  const out = []; for (const id of await ids()) { let m = await store.get('kv', 'm:' + id); if (!m) { try { m = { name: JSON.parse(await store.get('kv', 'p:' + id)).name, at: 0, dur: 0 }; } catch { continue; } } out.push({ id, ...m }); }
  return out.sort((a, b) => b.at - a.at);
}
export async function freshName() { let used = []; try { used = (await list()).map(p => p.name); } catch { } let n = 1, s = 'Mi video'; while (used.includes(s)) s = 'Mi video ' + ++n; return s; }
export async function load(id) {
  const j = await store.get('kv', 'p:' + id); if (!j) return null;
  const P = JSON.parse(j), files = new Map(); for (const m of P.media) { const f = await store.get('files', m.id); if (f) files.set(m, [f, m.voz && await store.get('files', m.id + ':voz').catch(() => null)]); }
  const lost = P.media.filter(m => !files.has(m)); P.media = P.media.filter(m => files.has(m)); const has = new Set(P.media.map(m => m.id)); P.clips = P.clips.filter(c => !c.media || has.has(c.media));
  return { P, files, lost: lost.length };
}
// El proyecto único de las versiones anteriores pasa a ser el primero de la lista.
export async function migrate() {
  const old = await store.get('kv', 'project'); if (!old) return;
  const P = JSON.parse(old);
  if (!P.demo && P.media.length) { const id = newId(); await store.set('kv', 'p:' + id, old); await store.set('kv', 'm:' + id, { name: P.name, at: Date.now(), dur: P.clips.reduce((m, c) => Math.max(m, c.start + c.dur), 0), ratio: P.ratio, img: null }); await store.set('kv', 'cur', id); }
  await store.del('kv', 'project');
}
const inUse = async () => { const u = new Set(S.P.media.map(m => m.id)); for (const id of await ids()) for (const m of JSON.parse(await store.get('kv', 'p:' + id)).media) u.add(m.id); return u; };
// Al abrir, y solo si no hay otra pestaña con Tijera, se quitan los archivos que ya no usa ningún proyecto.
export async function sweep() {
  if (!navigator.locks) return;
  await navigator.locks.request('tijera', { ifAvailable: true }, async l => { if (!l) return; const u = await inUse(); for (const k of await store.keys('files')) if (!String(k).startsWith('marca:') && !u.has(String(k).split(':')[0])) await store.del('files', k); });
  navigator.locks.request('tijera', { mode: 'shared' }, () => new Promise(() => {})).catch(() => {});
}
async function remove(id) {
  await chain.catch(() => {});
  const j = await store.get('kv', 'p:' + id); await store.del('kv', 'p:' + id); await store.del('kv', 'm:' + id);
  if (!j) return; const u = await inUse(); for (const m of JSON.parse(j).media) if (!u.has(m.id)) { await store.del('files', m.id); await store.del('files', m.id + ':voz'); }
}
async function copy(id) {
  const P = JSON.parse(await store.get('kv', 'p:' + id)), m = await store.get('kv', 'm:' + id), n = newId(), names = (await list()).map(p => p.name); let s = P.name + ' (copia)', i = 1; while (names.includes(s)) s = `${P.name} (copia ${++i})`;
  P.name = s; await store.set('kv', 'p:' + n, JSON.stringify(P)); await store.set('kv', 'm:' + n, { ...m, name: s, at: Date.now() });
}
async function backup(id) {
  await A.flush(); await chain.catch(() => {}); const r = await pack(id);
  if (r.lost) toast(`Al respaldo le faltan ${r.lost} archivos que este navegador ya no tenía.`, 7000); else if (!window.claude) toast(`Respaldo de ${r.blob.size > 1e9 ? (r.blob.size / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(r.blob.size / 1e6)) + ' MB'}. Guárdalo en un disco o en la nube.`, 6000);
  await A.save(r.blob, 'tijera', r.name);
}
// Abre un respaldo como proyecto nuevo; nunca pisa los que ya hay.
export async function restore(f) {
  toast('Abriendo el respaldo…', 60000); navigator.storage?.persist?.().catch(() => {});
  try { const id = newId(); await A.flush().catch(() => {}); await unpack(f, id, (await list()).map(p => p.name)); if ($('dlg').open) closeDlg(); await A.open(id); } catch (e) { fail(e); }
}
const when = t => { const s = (Date.now() - t) / 1000; if (!t) return ''; if (s < 90) return 'ahora mismo'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`; return new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }); };
const fail = e => { console.error(e); toast('No se pudo. ' + (e.name === 'QuotaExceededError' ? 'No queda espacio en este navegador.' : e.message), 6000); };

export async function projectsDialog() {
  A.pause(); let L, use = '';
  try { await A.flush(); L = await list(); } catch { return A.blank(); }
  try { const u = (await navigator.storage.estimate()).usage; if (u > 1e6) use = ` Ocupan ${u > 1e9 ? (u / 1e9).toFixed(1) + ' GB' : Math.round(u / 1e6) + ' MB'}.`; } catch { }
  const again = async fn => { try { await fn(); await projectsDialog(); } catch (e) { fail(e); } };
  const card = p => {
    const cur = p.id === S.pid && !S.P.demo, row = h('div', { className: 'prow' }), open = () => { if (cur) return closeDlg(); closeDlg(); A.open(p.id).catch(fail); };
    const acts = () => row.replaceChildren(
      h('button', { title: `Cambiar el nombre de «${p.name}»`, onclick: () => { const i = h('input', { value: p.name, maxLength: 80, 'aria-label': 'Nombre del proyecto' }); let ok = false; const end = () => { if (ok) return; ok = true; const v = i.value.trim(); if (!v || v === p.name) return acts(); again(() => A.rename(p.id, v)); }; i.onkeydown = e => { if (e.key === 'Enter') end(); if (e.key === 'Escape') { e.preventDefault(); ok = true; acts(); } }; i.onblur = end; row.replaceChildren(i); i.focus(); i.select(); } }, 'Nombre'),
      h('button', { title: `Duplicar «${p.name}»`, onclick: () => again(() => copy(p.id)) }, 'Duplicar'),
      h('button', { title: `Guardar «${p.name}» con sus videos en un archivo aparte`, className: 'pback', onclick: async e => { const b = e.currentTarget; b.disabled = true; try { await backup(p.id); } catch (x) { fail(x); } b.disabled = false; } }, 'Respaldar'),
      h('button', { title: `Borrar «${p.name}»`, className: 'pdel', onclick: () => { row.replaceChildren(h('button', { onclick: acts }, 'Conservar'), h('button', { className: 'go', onclick: () => again(async () => { await A.leaving(p.id); await remove(p.id); if (cur) await A.after(); }) }, 'Borrar')); } }, icon('del')));
    acts();
    return h('div', { className: 'proj' + (cur ? ' cur' : ''), 'data-id': p.id }, h('button', { className: 'popen', title: `Abrir «${p.name}»`, onclick: open }, p.img ? h('img', { src: p.img, alt: '' }) : h('span', { className: 'noimg' }, icon('medios')), h('b', {}, p.name), h('em', {}, [cur ? 'Abierto' : when(p.at), p.dur ? fmt(p.dur) : 'Vacío'].filter(Boolean).join(', '))), row);
  };
  dialog(h('h2', {}, 'Mis proyectos'), h('p', {}, `Se guardan solos en este navegador.${use} Si borras los datos del navegador, se pierden: usa «Respaldar» para guardar una copia aparte o llevar un proyecto a otro computador.`),
    h('button', { className: 'go wide', id: 'pnew', onclick: () => { closeDlg(); A.create().catch(fail); } }, icon('plus'), ' Proyecto nuevo'), h('button', { className: 'wide', id: 'pback', onclick: () => $('pickback').click() }, icon('folder'), ' Abrir un respaldo'), h('div', { id: 'plist' }, L.map(card)), h('button', { className: 'wide', onclick: closeDlg }, 'Cerrar')).classList.add('projs');
  $('dlg').onclose = () => { $('dlg').classList.remove('projs'); $('dlg').onclose = null; };
}
