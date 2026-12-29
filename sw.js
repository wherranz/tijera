// Para abrir Tijera sin internet. Con conexión siempre manda la versión de la web; la copia guardada solo se usa si no hay red.
const C = 'tijera-app-1';
const APP = ['./', 'css/app.css', 'manifest.webmanifest', 'iconos/192.png', ...'alargar backup biblia cards clips crop demo emojis engine enhance export fondo grupo guia hd iglesia layout media model moments panels projects recetas reframe salida speech theme transitions ui util voice zip'.split(' ').map(n => `js/${n}.js`), 'vendor/mediabunny.js', 'vendor/aac-encoder.js', 'models/index.json'];
const LATER = ['vendor/asr-worker.js', 'vendor/face-worker.js', 'vendor/voice-worker.js', 'vendor/websr.js', 'vendor/websr-gl.js', 'models/caras.bin', 'models/persona.bin', 'models/biblia/vbl.bin', 'models/biblia/rv1909.bin', 'models/hd/rapida.bin', 'models/hd/cnn-m.bin', 'models/hd/cnn-s.bin'];
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(APP))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tijera-app-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'resto') e.waitUntil((async () => { const c = await caches.open(C); for (const u of LATER) if (!(await c.match(u))) await c.add(u).catch(() => { }); })()); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || q.headers.has('range')) return;
  const font = FONTS.test(q.url); if (!font && !q.url.startsWith(self.registration.scope)) return;
  if (/\/models\/(base|small)\/.*\.bin$/.test(u.pathname) || u.pathname.endsWith('/ort.wasm') && u.search) return;   // los modelos de voz ya los guarda su trabajador
  e.respondWith((async () => {
    const c = await caches.open(C), key = font ? q.url : u.origin + u.pathname, put = r => { if (r.ok) e.waitUntil(c.put(key, r.clone()).catch(() => { })); return r; };
    if (font) return await c.match(key) || put(await fetch(q));
    try { return put(await fetch(q)); } catch (x) { const r = await c.match(key); if (r) return r; throw x; }
  })());
});
