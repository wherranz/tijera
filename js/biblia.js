// Biblia sin conexión a servicios: encuentra una cita, lee su texto y la reconoce cuando se dice en el video.
export const BIBLES = { vbl: { n: 'Versión Biblia Libre', s: 'VBL' }, rv1909: { n: 'Reina-Valera 1909', s: 'RV1909' } };
// Nombre, y otras formas de escribirlo o decirlo (sin tildes).
const B = `Génesis,gen,gn|Éxodo,ex,exo|Levítico,lev,lv|Números,num,nm|Deuteronomio,deut,dt|Josué,jos|Jueces,jue|Rut|1 Samuel,1 sam,1 s|2 Samuel,2 sam,2 s|1 Reyes,1 re,1 r|2 Reyes,2 re,2 r|1 Crónicas,1 cr|2 Crónicas,2 cr|Esdras,esd|Nehemías,neh|Ester,est|Job|Salmos,salmo,sal|Proverbios,proverbio,prov,pr|Eclesiastés,ecl|Cantares,cantar de los cantares,cant|Isaías,is,isa|Jeremías,jer|Lamentaciones,lam|Ezequiel,ez,ezeq|Daniel,dan,dn|Oseas,os|Joel,jl|Amós,am|Abdías,abd|Jonás,jon|Miqueas,miq|Nahúm,nah|Habacuc,hab|Sofonías,sof|Hageo,ageo,hag|Zacarías,zac|Malaquías,mal|Mateo,mt,mat|Marcos,mr,mc|Lucas,lc,luc|Juan,jn|Hechos,hechos de los apostoles,hch|Romanos,rom,ro|1 Corintios,1 cor,1 co|2 Corintios,2 cor,2 co|Gálatas,gal|Efesios,ef|Filipenses,fil,flp|Colosenses,col|1 Tesalonicenses,1 tes,1 ts|2 Tesalonicenses,2 tes,2 ts|1 Timoteo,1 tim,1 ti|2 Timoteo,2 tim,2 ti|Tito,tit|Filemón,flm|Hebreos,heb|Santiago,stg|1 Pedro,1 ped,1 p|2 Pedro,2 ped,2 p|1 Juan,1 jn|2 Juan,2 jn|3 Juan,3 jn|Judas,jud|Apocalipsis,ap,apoc`.split('|').map(s => s.split(','));
export const BOOKS = B.map(b => b[0]);
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const full = new Map(), short = new Map(); B.forEach(([n, ...o], i) => { full.set(flat(n), i); for (const k of o) (k.replace(/^\d /, '').length > 4 ? full : short).set(k, i); });
const NUM = {}; 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve treinta'.split(' ').forEach((w, i) => { NUM[w] = i; });
Object.assign(NUM, { un: 1, primero: 1, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100 });
const ORD = { i: 1, ii: 2, iii: 3, primera: 1, primer: 1, '1a': 1, '1ra': 1, '1ª': 1, segunda: 2, segundo: 2, '2a': 2, '2da': 2, '2ª': 2, tercera: 3, '3a': 3, '3ra': 3, '3ª': 3, uno: 1, dos: 2, tres: 3 };

const got = {};
// Se descarga una vez (1,3 MB) y queda guardada con la aplicación.
export const bible = k => got[k] ||= (async () => { const r = await fetch(new URL('../models/biblia/' + k + '.bin', import.meta.url)); if (!r.ok) throw Error('Revisa tu conexión a internet'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json(); })().catch(e => { delete got[k]; throw e; });

// Divide en palabras y números: «Juan 3:16-18» → juan, 3, :, 16, -, 18
const toks = s => flat(s).replace(/([ªº])/g, '$1').match(/\d+[ªº]|\d+(?:ra|da|a)\b|\d+|[:.,;\-–]|[\p{L}]+/gu) || [];
// Lee un número a partir de i, en cifras o en palabras: [valor, siguiente]
function num(T, i) {
  if (/^\d+$/.test(T[i] || '')) return [+T[i], i + 1];
  let v = NUM[T[i]]; if (v == null) return null; i++;
  if (v === 100 && T[i] in NUM && NUM[T[i]] < 100) { v += NUM[T[i++]]; if (NUM[T[i - 1]] >= 30 && T[i] === 'y' && NUM[T[i + 1]] < 10) { v += NUM[T[i + 1]]; i += 2; } }
  else if (v >= 30 && v < 100 && T[i] === 'y' && NUM[T[i + 1]] < 10) { v += NUM[T[i + 1]]; i += 2; }
  return [v, i];
}
function book(T, i, abbr) {
  let n = null, j = i; const t = T[i]; if (/^[123]$/.test(t)) n = +t; else if (ORD[t]) n = ORD[t]; if (n) { j++; while (/^(de|a|los|las|epistola|carta|libro|san)$/.test(T[j])) j++; }
  for (const L of [5, 1]) {
    const k = T.slice(j, j + L).join(' '), q = n ? n + ' ' + k : k; if (full.has(q)) return [full.get(q), j + L]; if (abbr && short.has(q)) return [short.get(q), j + L + (T[j + L] === '.' ? 1 : 0)];
  }
  if (full.has(T.slice(j, j + 4).join(' ')) && !n) return [full.get(T.slice(j, j + 4).join(' ')), j + 4];
  return null;
}
function read(T, i, abbr) {
  const b = book(T, i, abbr); if (!b) return null; let j = b[1], said = false; const skip = (...w) => { while (w.includes(T[j])) j++; };
  skip(',', '.', 'el', 'en', 'del'); if (/^(capitulo|cap)$/.test(T[j])) { j++; said = true; skip('.', 'numero'); }
  const c = num(T, j); if (!c) return null; let ch = c[0]; j = c[1]; let v = null, z = null, m = j;
  skip(':', '.', ',', ';', 'y', 'el', 'en', 'del', 'desde', 'los'); if (/^(versiculos?|versos?|vers?|v|vv)$/.test(T[j])) { j++; said = true; skip('.', 'numero', 'del', 'el'); }
  const w = num(T, j); if (w) { v = w[0]; j = w[1]; m = j; skip(','); if (/^(-|–|a|al|hasta|y)$/.test(T[j])) { const y = T[j] === 'y'; j++; skip('el', 'versiculo'); const u = num(T, j); if (u && u[0] > v && (!y || u[0] === v + 1)) { z = u[0]; m = u[1]; } } }
  return { b: b[0], c: ch, v, z, next: m, said };
}
const ok = (D, r) => { const C = D[r.b]?.[r.c - 1]; if (!C) return null; if (r.v && !C[r.v - 1]) return null; return { ...r, z: r.z ? Math.min(r.z, C.length) : null }; };
export const label = r => `${r.b === 18 ? 'Salmo' : BOOKS[r.b]} ${r.c}${r.v ? ':' + r.v + (r.z ? '-' + r.z : '') : ''}`;
export function parseRef(D, s) { const T = toks(s), r = T.length && read(T, 0, true); return r ? ok(D, r) : null; }
export function verses(D, r) {
  const C = D[r.b][r.c - 1], a = r.v || 1, z = r.z || (r.v ? r.v : 1); let s = C.slice(a - 1, z).filter(Boolean).join(' ');
  // Comillas que se abren aquí y se cierran en otro versículo.
  for (const [p, q] of [['“', '”'], ['«', '»'], ['‘', '’']]) { const n = s.split(p).length - s.split(q).length; if (n > 0) s = s.replace(p, ''); if (n < 0) { const i = s.lastIndexOf(q); s = s.slice(0, i) + s.slice(i + 1); } }
  return s.replace(/\s+/g, ' ').trim();
}
// Citas dichas en voz alta. Los nombres que también son de persona necesitan capítulo y versículo, o decir «capítulo».
export function spoken(D, words) {
  const T = [], at = []; words.forEach((w, i) => { for (const k of toks(w.w)) { T.push(k); at.push(i); } }); const out = [];
  for (let i = 0; i < T.length; i++) {
    const r0 = read(T, i, false), r = r0 && ok(D, r0); if (!r || !(r.v || r.said || r.b === 18)) continue;
    const t = words[at[i]].t, l = words[at[Math.min(T.length, r.next) - 1]], k = label(r), pv = out.at(-1);
    if (!pv || pv.k !== k || t - pv.t > 60) out.push({ ...r, k, t, e: l.t + l.d }); i = r.next - 1;
  }
  return out;
}
// Reparte un pasaje largo en varias pantallas, cortando en la puntuación.
export function pages(s, max = 38) {
  const W = s.split(' '), n = Math.ceil(W.length / max), out = []; let a = 0;
  for (let i = 0; i < n; i++) { const want = a + Math.ceil((W.length - a) / (n - i)); let b = want; if (i < n - 1) for (let d = 0; d < 9; d++) { const z = [want - d, want + d].find(q => q > a + 4 && q < W.length - 3 && /[.;:,!?]["”»)]*$/.test(W[q - 1])); if (z) { b = z; break; } } else b = W.length; out.push(W.slice(a, b).join(' ')); a = b; }
  return out;
}
export const reading = s => Math.max(4, s.split(' ').length / 2.6 + 1.5);
