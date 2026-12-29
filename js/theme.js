// Temas de la interfaz. Los colores viven en css/app.css; aquí solo se elige y se recuerda cuál.
import { $, h, dialog, closeDlg } from './util.js';
export const THEMES = { auto: 'Automático', carbon: 'Carbón', noche: 'Noche', vino: 'Vino', claro: 'Claro', arena: 'Arena', contraste: 'Alto contraste' };
const root = document.documentElement, sys = matchMedia('(prefers-color-scheme: light)');
let cur = 'carbon'; try { cur = localStorage.getItem('tijera-tema') || cur; } catch { } if (!THEMES[cur]) cur = 'carbon';
const real = k => (k === 'auto' ? (sys.matches ? 'claro' : 'carbon') : k);
let memo = {};
// Color del tema para lo que se pinta en canvas.
export const ink = n => memo[n] ||= getComputedStyle(root).getPropertyValue('--' + n).trim();
let redraw = () => { };
function apply() { root.dataset.tema = real(cur); memo = {}; $('tcolor').content = ink('p1'); redraw(); }
export function initTheme(fn) { redraw = fn; apply(); sys.addEventListener('change', () => cur === 'auto' && apply()); }
export function themeDialog() {
  const pick = k => { cur = k; try { localStorage.setItem('tijera-tema', k); } catch { } apply(); for (const b of $('temas').children) b.setAttribute('aria-pressed', b.dataset.k === k); };
  dialog(h('h2', {}, 'Apariencia'), h('p', {}, 'Cambia los colores del editor. No afecta a tu video.'),
    h('div', { id: 'temas' }, Object.entries(THEMES).map(([k, n]) => h('button', { 'data-k': k, 'aria-pressed': k === cur, onclick: () => pick(k) },
      h('span', { className: 'mini', 'aria-hidden': 'true', 'data-tema': k === 'auto' ? 'carbon' : k }, h('i'), h('i'), h('i'), h('i'), k === 'auto' ? h('span', { className: 'mini half', 'data-tema': 'claro' }, h('i'), h('i'), h('i'), h('i')) : null), n))),
    h('button', { className: 'wide', style: 'margin:16px 0 0', onclick: closeDlg }, 'Listo'));
}
