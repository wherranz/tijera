// Respaldo: un proyecto entero en un solo archivo .tijera, para guardarlo aparte o abrirlo en otro computador.
// Formato: 'TIJERA1\n', 4 bytes con el tamaño del índice, el índice en JSON y los archivos uno tras otro.
import * as Mo from './model.js';
import { store } from './util.js';
const MAGIC = 'TIJERA1\n';
export const isBackup = f => /\.tijera(\.zip)?$/i.test(f.name || '');

export async function pack(id) {
  const j = await store.get('kv', 'p:' + id), meta = await store.get('kv', 'm:' + id); if (!j) throw Error('Ese proyecto ya no está.');
  const P = JSON.parse(j), files = [], blobs = []; let lost = 0;
  for (const m of P.media) for (const key of m.voz ? [m.id, m.id + ':voz'] : [m.id]) {
    const f = await store.get('files', key); if (!f) { if (key === m.id) lost++; continue; }
    files.push({ key, name: f.name || '', type: f.type || '', size: f.size }); blobs.push(f);
  }
  const head = new TextEncoder().encode(JSON.stringify({ v: 1, project: P, img: meta?.img || null, dur: meta?.dur || 0, files }));
  // El Blob solo apunta a los archivos: no los carga en memoria.
  return { blob: new Blob([MAGIC, new Uint32Array([head.length]), head, ...blobs], { type: 'application/octet-stream' }), name: P.name, lost };
}

const bad = t => Error(t || 'Ese archivo no es un respaldo de Tijera o está dañado.');
const num = v => typeof v === 'number' && isFinite(v);
export async function unpack(f, id, names) {
  const at = MAGIC.length + 4; if (f.size < at || await f.slice(0, MAGIC.length).text() !== MAGIC) throw bad();
  const n = new DataView(await f.slice(MAGIC.length, at).arrayBuffer()).getUint32(0, true); if (n > 1e8 || at + n > f.size) throw bad();
  let H; try { H = JSON.parse(await f.slice(at, at + n).text()); } catch { throw bad(); }
  const P = H?.project; if (H?.v > 1) throw bad('Este respaldo es de una versión más nueva de Tijera. Recarga la página y vuelve a intentarlo.');
  if (!P || !Mo.RATIOS[P.ratio] || ![P.media, P.clips, P.tracks, H.files].every(Array.isArray) || !P.caps || !P.clips.every(c => c && num(c.start) && num(c.dur) && P.tracks.some(t => t.id === c.track))) throw bad();
  if (H.files.some(x => !num(x.size) || x.size < 0) || H.files.reduce((s, x) => s + x.size, at + n) !== f.size) throw bad('El respaldo está incompleto. Vuelve a copiarlo o descargarlo.');
  // Si el mismo archivo ya está en este navegador se comparte; si no, entra con un identificador nuevo.
  let j = JSON.stringify(P), pos = at + n; const ids = new Map(), saved = [];
  try {
    for (const m of P.media) {
      const x = H.files.find(q => q.key === m.id), old = x && await store.get('files', m.id).catch(() => null);
      ids.set(m.id, old && old.size === x.size && old.name === x.name && old.type === x.type ? { id: m.id, same: true } : { id: Mo.uid('m') });
    }
    for (const x of H.files) {
      const [k, ext] = String(x.key).split(':'), to = ids.get(k), a = pos; pos += x.size; if (!to) continue;
      const key = to.id + (ext === 'voz' ? ':voz' : ''); if (to.same && await store.get('files', key).catch(() => null)) continue;
      await store.set('files', key, new File([f.slice(a, pos)], x.name, { type: x.type })); saved.push(key);
    }
    for (const [a, b] of ids) if (a !== b.id) j = j.replaceAll(JSON.stringify(a), JSON.stringify(b.id));
    const Q = JSON.parse(j); let s = String(Q.name || 'Mi video').slice(0, 80), i = 1; const b0 = s; while (names.includes(s)) s = `${b0} (${++i})`; Q.name = s; delete Q.demo;
    await store.set('kv', 'p:' + id, JSON.stringify(Q)); await store.set('kv', 'm:' + id, { name: s, at: Date.now(), dur: num(H.dur) ? H.dur : 0, ratio: Q.ratio, img: /^data:image\/jpeg;base64,/.test(H.img) ? H.img : null });
  } catch (e) { for (const k of saved) await store.del('files', k).catch(() => {}); throw e; }
}
