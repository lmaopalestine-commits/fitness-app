/* Fitness App service worker: offline cache + reminder notifications. */
const CACHE = 'fitness-app-v1';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    // network first so updates arrive, cached shell when offline
    e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put('/', copy)); return r; }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  })));
});

self.addEventListener('push', (e) => {
  let msg = { title: 'Fitness App', body: 'Time for a quick check-in.', kind: 'open' };
  try { msg = { ...msg, ...e.data.json() }; } catch {}
  e.waitUntil(self.registration.showNotification(msg.title, {
    body: msg.body, tag: msg.kind, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { kind: msg.kind },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const kind = (e.notification.data && e.notification.data.kind) || e.notification.tag || 'open';
  const url = kind === 'open' ? '/' : `/?checkin=${encodeURIComponent(kind)}`;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { c.postMessage({ type: 'checkin', kind }); return c.focus(); }
    }
    return self.clients.openWindow(url);
  })());
});
