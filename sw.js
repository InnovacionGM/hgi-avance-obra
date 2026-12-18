// Service worker: permite abrir la app sin señal. La API (POST a Apps Script) no se cachea.
const CACHE = 'hgi-obra-v2';
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './logo-blanco.png', './logo-color.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Red primero (para recibir actualizaciones); si no hay señal, la copia guardada.
  e.respondWith(fetch(req).then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
});
