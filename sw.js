// Keeps InvoYou working offline. Raise VERSION with every release.
const VERSION = 'invoyou-v22';
const SHELL = ['/', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/cdn-cgi/')) return;
  if (r.mode === 'navigate'){
    // Newest version first; fall back to the saved copy when offline or slow.
    e.respondWith((async () => {
      const saved = await caches.match('/'), net = fetch(r).then(async x => { if (x.ok && !x.redirected && u.pathname === '/') await (await caches.open(VERSION)).put('/', x.clone()); return x; });
      if (!saved) return net;
      return Promise.race([net.catch(() => saved), new Promise(ok => setTimeout(() => ok(saved), 3000))]);
    })());
    return;
  }
  e.respondWith(caches.match(r).then(x => x || fetch(r)));
});
