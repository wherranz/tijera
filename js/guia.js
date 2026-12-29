// Ayuda: lista de atajos y recorrido inicial por el editor.
import { $, h, dialog, closeDlg, icon } from './util.js';
const mac = /Mac|iP(hone|ad|od)/.test(navigator.platform || navigator.userAgent), C = mac ? '⌘' : 'Ctrl', M = mac ? '⇧' : 'Mayús', DEL = mac ? '⌫' : 'Supr';
// Las teclas de una combinación van juntas; las alternativas, en listas aparte.
const KEYS = {
  'Ver y moverse': [['Reproducir o pausar', ['Espacio']], ['Un fotograma atrás o adelante', ['←'], ['→']], ['Un segundo atrás o adelante', [M, '←'], [M, '→']], ['Ir al inicio o al final', ['Inicio'], ['Fin']], ['Acercar la línea de tiempo', [C, 'rueda del ratón']]],
  'Cortar': [['Dividir en el cursor', ['S']], ['Quitar lo de antes del cursor', ['Q']], ['Quitar lo de después del cursor', ['W']], ['Borrar', [DEL]], ['Borrar y cerrar el hueco', [M, DEL]]],
  'Seleccionar': [['Sumar o quitar un clip', [M, 'clic'], [C, 'clic']], ['Varios a la vez', ['arrastrar en una zona vacía']], ['Todo', [C, 'A']], ['Nada', ['Esc']], ['Duplicar', [C, 'D']], ['Copiar', [C, 'C']], ['Pegar en el cursor', [C, 'V']]],
  'Tramo para exportar': [['Empieza aquí', ['I']], ['Termina aquí', ['O']], ['Quitar el tramo', ['P']]],
  'Más': [['Deshacer', [C, 'Z']], ['Rehacer', [C, M, 'Z']], ['Separar el audio', ['A']], ['Elegir el recuadro', ['X']], ['Ver esta lista', ['?']]],
};
export function helpDialog() {
  dialog(h('h2', {}, 'Ayuda'), h('button', { className: 'go wide', id: 'tourgo', onclick: () => { closeDlg(); tour(); } }, 'Ver el recorrido'),
    Object.entries(KEYS).map(([n, l]) => [h('h3', {}, n), h('dl', { className: 'keys' }, l.map(([t, ...alt]) => [h('dt', {}, t), h('dd', {}, alt.map((k, i) => [i ? ' o ' : null, h('span', { className: 'combo' }, k.map(x => h('kbd', {}, x)))]).flat())]).flat())]).flat(),
    h('button', { className: 'wide', style: 'margin:16px 0 0', onclick: closeDlg }, 'Cerrar')).classList.add('help');
  $('dlg').addEventListener('close', () => $('dlg').classList.remove('help'), { once: true });
}

// ---- Recorrido ----
const STEPS = [
  ['#panel', 'Añade tus archivos', 'Videos, música, voces o fotos. También puedes arrastrarlos a la ventana. Nada se sube a internet.', 'medios'],
  ['#time', 'Corta en la línea de tiempo', 'Mueve el cursor y pulsa Dividir. Arrastra los clips para moverlos y sus bordes para recortarlos. Si algo sale mal, usa Deshacer.'],
  ['#panel', 'Pon subtítulos', 'Tijera escucha la voz y los escribe sola. Luego tocas una palabra para corregirla, borrarla o ir a ese momento.', 'subs'],
  ['#panel', 'Deja que Tijera ayude', 'Aquí quitas silencios, sacas varios clips de un video largo, sigues las caras y bajas la música cuando alguien habla.', 'magia'],
  ['#export', 'Guarda el resultado', 'Exporta el video entero o un tramo, solo el audio o solo los subtítulos.'],
];
let A, off = null;
const seen = v => { try { return v ? localStorage.setItem('tijera-guia', '1') : localStorage.getItem('tijera-guia'); } catch { return '1'; } };
export const setHelp = a => { A = a; };
function end() { off?.(); off = null; seen(true); }
export function tour() {
  end(); A.pause(); let i = 0; const ring = h('div', { id: 'ring', 'aria-hidden': 'true' }), card = h('div', { id: 'tour', role: 'dialog', 'aria-label': 'Recorrido', tabIndex: -1 });
  const put = () => {
    const r = document.querySelector(STEPS[i][0]).getBoundingClientRect(), W = innerWidth, H = innerHeight, k = card.offsetWidth, a = card.offsetHeight, g = 14;
    Object.assign(ring.style, { left: r.left + 3 + 'px', top: r.top + 3 + 'px', width: r.width - 6 + 'px', height: r.height - 6 + 'px' });
    // Al lado si cabe; si no, encima o debajo de lo señalado.
    let x = r.right + g, y = r.top + 40; if (x + k > W - 8) { x = Math.min(Math.max(8, r.left + r.width / 2 - k / 2), W - k - 8); y = r.top - a - g < 8 ? r.bottom + g : r.top - a - g; }
    card.style.left = x + 'px'; card.style.top = Math.max(8, Math.min(H - a - 8, y)) + 'px';
  };
  const show = () => {
    const [, t, d, tab] = STEPS[i], last = i === STEPS.length - 1; if (tab) A.tab(tab);
    card.replaceChildren(h('b', {}, t), h('p', {}, d), h('div', { className: 'tf' }, h('span', {}, `${i + 1} de ${STEPS.length}`), last ? null : h('button', { onclick: end }, 'Salir'), i ? h('button', { onclick: () => { i--; show(); } }, 'Atrás') : null, h('button', { className: 'go', id: 'tnext', onclick: () => { if (last) { end(); A.tab('medios'); } else { i++; show(); } } }, last ? 'Empezar' : 'Siguiente'))); put(); $('tnext').focus();
  };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(); } };
  document.body.append(ring, card); addEventListener('resize', put); addEventListener('keydown', key, true); off = () => { ring.remove(); card.remove(); removeEventListener('resize', put); removeEventListener('keydown', key, true); }; show();
}
// La primera vez se ofrece, sin tapar ni bloquear: al usar el editor se quita.
export function welcome() {
  if (seen()) return;
  const card = h('div', { id: 'tour', className: 'hola' }, h('b', {}, 'Te enseño Tijera en un minuto'), h('p', {}, 'Son cinco pasos. Puedes volver a verlo en Ayuda.'), h('div', { className: 'tf' }, h('span', {}), h('button', { onclick: () => end() }, 'Ahora no'), h('button', { className: 'go', id: 'tourya', onclick: () => tour() }, 'Ver el recorrido')));
  const out = e => { if (!card.contains(e.target)) end(); }; document.body.append(card); addEventListener('pointerdown', out, true); off = () => { card.remove(); removeEventListener('pointerdown', out, true); };
}
export const helpButtons = () => h('button', { className: 'wide', id: 'ayuda2', onclick: helpDialog }, 'Ayuda y atajos');
export const helpIcon = b => { b.append(icon('help')); b.onclick = helpDialog; };
