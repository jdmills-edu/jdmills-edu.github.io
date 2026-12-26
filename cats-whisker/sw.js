// Works without a signal once it has been opened. The network always wins when there is one, so updates arrive straight away.
const V = '1', CACHE = 'cats-whisker-' + V, q = '?v=' + V;
const FILES = ['./', 'style.css' + q, 'game.js' + q, 'morse.js' + q, 'words.js' + q, 'sprites.js' + q, 'manifest.webmanifest' + q, 'icon-192.png' + q, 'apple-touch-icon.png' + q, 'fonts/fredoka.woff2', 'fonts/jersey10.woff2', 'audio/loaf_mrrp.wav', 'audio/loaf_mew.wav', 'audio/loaf_meow.wav'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cats-whisker-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
