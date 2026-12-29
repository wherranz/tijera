// ZIP sin comprimir (los videos ya lo están): junta varios archivos en una sola descarga.
const T = new Uint32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
async function crc(blob) { let c = 0xffffffff; const rd = blob.stream().getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; for (let i = 0; i < value.length; i++) c = T[(c ^ value[i]) & 255] ^ (c >>> 8); } return (c ^ 0xffffffff) >>> 0; }
export async function zip(files) {
  if (files.reduce((s, f) => s + f.blob.size + 400, 0) > 4e9) throw Error('Son demasiado grandes para un solo ZIP.');
  const parts = [], dir = []; let at = 0; const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, day = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
  const head = (len, put) => { const v = new DataView(new ArrayBuffer(len)); put(v); return v.buffer; };
  for (const { name, blob } of files) {
    const n = new TextEncoder().encode(name), c = await crc(blob), pos = at;
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, day, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, blob.size, true); v.setUint32(o + 18, blob.size, true); v.setUint16(o + 22, n.length, true); };
    parts.push(head(30, v => { v.setUint32(0, 0x04034b50, true); common(v, 4); }), n, blob); at += 30 + n.length + blob.size;
    dir.push(head(46, v => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, pos, true); }), n);
  }
  const size = dir.reduce((s, b) => s + b.byteLength, 0);
  return new Blob([...parts, ...dir, head(22, v => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); })], { type: 'application/zip' });
}
