export const $ = id => document.getElementById(id);
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k.startsWith('on') || k in e && !k.includes('-') && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
}
const I = {
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  first: '<path d="M6 5v14M19 6v12l-9-6z"/>', last: '<path d="M18 5v14M5 6v12l9-6z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.300 9.300a2.800 2.800 0 1 1 4 2.500c-.900.500-1.300 1-1.300 1.900M12 17h.01"/>', varios: '<path d="M4 8V4h4M12 4h3M19 4v3M4 12v3"/><rect x="9" y="9" width="11" height="11" rx="2"/><path d="m12 14.500 2 2 3.500-3.500"/>',
  iglesia: '<path d="M12 2v6M9.500 4.500h5M4 21V13l8-5 8 5v8zM10 21v-5h4v5"/>',
  theme: '<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 2-2 0-1.700 1-2.500 2.500-2.500H18a3 3 0 0 0 3-3C21 7.500 17 3 12 3z"/><path d="M7.500 11.500h.01M10.500 7.500h.01M15 8h.01" stroke-width="2.600"/>',
  medios: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>', subs: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 14h4M14 14h3M7 10.5h2M12 10.5h5"/>',
  texto: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', trans: '<path d="M3 5h7l4 14h7M3 19h7l1.2-4M12.8 9 14 5h7"/>', magia: '<path d="m4 20 11-11M14 4v3M20 10h-3M18.5 5.5l-2 2M9 5l.5 1.5M19 15l-1.5-.5"/>',
  clip: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  play: '<path d="m8 5 11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  cut: '<path d="M12 3v18M8 8l-4 4 4 4M16 8l4 4-4 4"/>', audio: '<path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', close: '<path d="M4 5v14M20 5v14M7 12h4M9 10l2 2-2 2M17 12h-4M15 10l-2 2 2 2"/>', dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',
  left: '<path d="M5 4v16M20 12H9M13 8l-4 4 4 4"/>', right: '<path d="M19 4v16M4 12h11M11 8l4 4-4 4"/>', magnet: '<path d="M6 3v9a6 6 0 0 0 12 0V3h-4v9a2 2 0 0 1-4 0V3zM6 7h4M14 7h4"/>', fit: '<path d="M3 5v14M21 5v14M6 12h12M9 9l-3 3 3 3M15 9l3 3-3 3"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', eyeoff: '<path d="m3 3 18 18M10 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.6M6.5 6.7A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4.5-1"/>', vol: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', crop: '<path d="M7 2v15h15M2 7h15v15"/>', star: '<path d="m12 4 2.5 5.2 5.7.8-4.1 4 1 5.6L12 17l-5.1 2.6 1-5.6-4.1-4 5.7-.8z"/>', merge: '<path d="M12 4v10M8 10l4 4 4-4M5 19h14"/>',
};
export const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = I[n] || ''; return s; };
let tt, te; // con una ventana abierta, el aviso va dentro de ella para que no quede tapado
export function toast(m, ms = 3200) { const d = $('dlg'), e = te ||= $('toast'); if (!d.dataset.t) { d.dataset.t = 1; d.addEventListener('close', () => document.body.append(te)); } const to = d.open ? d : document.body; if (e.parentNode !== to) to.append(e); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); }
export function dialog(...kids) { const d = $('dlg'); if (te && d.contains(te)) document.body.append(te); d.replaceChildren(...kids.flat().filter(k => k != null && k !== false)); d.oncancel = null; if (!d.open) d.showModal(); return d; }
export const closeDlg = () => $('dlg').close();
export function slider(label, get, set, { min = 0, max = 1, step = .01, f = v => Math.round(v * 100) + '%', live, done }) {
  const o = h('output', {}, f(get())), id = 's-' + label.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '');
  const i = h('input', { type: 'range', id, min, max, step, ariaLabel: label }); i.value = get();
  i.oninput = () => { set(+i.value); o.textContent = f(+i.value); live?.(); }; i.onchange = () => done?.();
  i.ondblclick = () => { i.value = i.defaultValue; i.oninput(); done?.(); };
  return h('label', { className: 'fld' }, label, o, i);
}
export const check = (label, v, fn) => h('label', { className: 'chk' }, label, h('input', { type: 'checkbox', checked: !!v, onchange: e => fn(e.target.checked) }));
export const select = (label, v, opts, fn) => { const s = h('select', { onchange: () => fn(s.value) }, Object.entries(opts).map(([k, n]) => h('option', { value: k }, n))); s.value = v; return h('label', { className: 'sel' }, label, s); };
// ---- Almacén local (IndexedDB) ----
let db; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('tijera', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('files'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (st, mode, f) => { const d = await open(); return new Promise((ok, no) => { const x = d.transaction(st, mode), r = f(x.objectStore(st)); x.oncomplete = () => ok(r.result); x.onerror = x.onabort = () => no(x.error); }); };
const put = (s, k, v) => run(s, 'readwrite', o => o.put(v, k));
// Algunos navegadores (Safari en privado) no guardan archivos tal cual: se guarda su contenido y se rehace al leer.
export const store = {
  get: async (s, k) => { const v = await run(s, 'readonly', o => o.get(k)); return v?.raw instanceof ArrayBuffer ? new File([v.raw], v.name || '', { type: v.type }) : v; },
  set: (s, k, v) => put(s, k, v).catch(async e => { if (!(v instanceof Blob) || e?.name === 'QuotaExceededError') throw e; return put(s, k, { raw: await v.arrayBuffer(), name: v.name, type: v.type }); }), del: (s, k) => run(s, 'readwrite', o => o.delete(k)), keys: s => run(s, 'readonly', o => o.getAllKeys()) };
