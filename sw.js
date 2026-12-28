// Service worker: permite abrir la app sin señal. La API (POST a Apps Script) no se cachea.
// v3: si la red tarda más de 5 s se usa la copia guardada (evita la pantalla en blanco con señal débil)
//     y nunca se guarda una respuesta con error.
const CACHE = 'hgi-obra-v12';
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './logo-blanco.png', './logo-color.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });

function guardada(req) {
  return caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(new Promise(resolve => {
    let listo = false;
    const usarGuardada = () => guardada(req).then(r => { if (r && !listo) { listo = true; resolve(r); } return r; });
    // Red primero (para recibir actualizaciones) con tiempo límite de 5 s
    const t = setTimeout(usarGuardada, 5000);
    fetch(req).then(r => {
      clearTimeout(t);
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      if (!listo) {
        if (r.ok) { listo = true; resolve(r); }
        else usarGuardada().then(g => { if (!g && !listo) { listo = true; resolve(r); } });
      }
    }).catch(() => {
      clearTimeout(t);
      usarGuardada().then(g => { if (!g && !listo) { listo = true; resolve(new Response('Sin conexión', { status: 503 })); } });
    });
  }));
});
