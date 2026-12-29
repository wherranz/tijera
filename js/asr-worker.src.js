// Reconocimiento de voz (Whisper) dentro del navegador. Se empaqueta en vendor/asr-worker.js con build.sh
import { pipeline, env } from '@huggingface/transformers';
let base = '';
const real = self.fetch.bind(self);
const memo = new Map();
let man = null, got = 0, all = 1, kept = true;
const stat = () => postMessage({ type: 'load', p: Math.min(1, got / all), got, all });
// Cada parte descargada se guarda: si se cancela o se corta, se continúa desde ahí.
const store = async () => { try { return await caches.open('tijera-voz-1'); } catch { return null; } };
async function grab(url) {
  const c = await store(), old = await c?.match(url).catch(() => null);
  if (old) { const b = await old.blob(); got += b.size; stat(); return [b]; }
  for (let n = 0; ; n++) {
    let mine = 0;
    try {
      const r = await real(url); if (!r.ok) throw Error('HTTP ' + r.status);
      const rd = r.body.getReader(), out = []; for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); mine += value.length; got += value.length; stat(); }
      const b = new Blob(out); await (c ? c.put(url, new Response(b)) : Promise.reject()).catch(() => { kept = false; }); return [b];
    } catch (e) { got -= mine; stat(); if (n >= 3) throw Error('Se cortó la descarga. Revisa tu conexión y vuelve a intentarlo'); await new Promise(z => setTimeout(z, 1000 * 2 ** n)); }
  }
}
// Los archivos grandes van en partes; aquí se vuelven a unir.
const joined = async (u, init) => {
  const s = String(u?.url || u), k = s.split('/models/')[1];
  if (!k || !man) return real(u, init);
  const f = man.files[k.slice(k.indexOf('/') + 1)];
  if (!f) return new Response('', { status: 404 });
  // La librería pide cada archivo dos veces (comprobar y leer): se descarga una sola.
  if (!memo.has(k)) memo.set(k, Promise.all(f.parts.map(p => grab(base + 'models/' + man.id + '/' + p + '?v=' + f.size))).then(l => { const b = new Blob(l.flat()); return f.gz ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob() : b; }));
  const b = await memo.get(k); return new Response(b, { headers: { 'content-length': b.size, 'content-type': k.endsWith('.json') ? 'application/json' : 'application/octet-stream' } });
};
self.fetch = joined; env.fetch = joined;
Object.assign(env, { allowRemoteModels: false, allowLocalModels: true, localModelPath: '/models/', useBrowserCache: false, useWasmCache: false });
env.backends.onnx.wasm.numThreads = 1;                      // se reparte por trozos entre varios trabajadores (speech.js)
env.backends.onnx.wasm.wasmPaths = undefined;                 // usa el motor empaquetado, no el del CDN
self.onunhandledrejection = e => postMessage({ type: 'error', message: String(e.reason?.message || e.reason) });
let pipe = null, id = null;
onmessage = async ({ data: d }) => {
  try {
    if (d.base) base = d.base;
    if (d.type === 'init' && id !== d.model) {
      man = await (await real(base + 'models/' + d.model + '/manifest.json')).json(); man.id = d.model; got = 0;
      all = Object.values(man.files).reduce((s, f) => s + f.size, man.wasmSize);
      env.backends.onnx.wasm.wasmBinary = await new Blob(await grab(base + 'vendor/ort.wasm?v=' + man.wasmSize)).arrayBuffer();
      pipe = await pipeline('automatic-speech-recognition', d.model, { dtype: 'q8', device: 'wasm' }); memo.clear(); id = d.model;
    }
    if (d.type === 'init') postMessage({ type: 'ready', kept });
    if (d.type === 'run') {
      const r = await pipe(d.audio, { return_timestamps: 'word', task: d.english ? 'translate' : 'transcribe', ...(d.lang ? { language: d.lang } : {}) });
      postMessage({ type: 'words', n: d.n, words: (r.chunks || []).map(c => ({ w: c.text, s: c.timestamp[0], e: c.timestamp[1] })) });
    }
  } catch (e) { postMessage({ type: 'error', message: String(e?.message || e) }); }
};
