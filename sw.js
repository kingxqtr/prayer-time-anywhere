/* Keeps the dashboard working without the internet. The newest files are asked for first, the kept ones answer when there is no answer. */
'use strict';
const KEPT = 'pta-1';
const FILES = ['./', 'css/app.css', 'js/core.js', 'js/fmt.js', 'js/icons.js', 'js/cities.js', 'js/hisn.js', 'js/state.js', 'js/sky.js', 'js/widgets.js', 'js/ui.js', 'icons/favicon.svg', 'icons/icon-192.png', 'manifest.webmanifest'];

self.addEventListener('install', e => e.waitUntil(caches.open(KEPT).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('pta-') && k !== KEPT).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function answer(request) {
  const kept = await caches.open(KEPT), soon = new AbortController(), timer = setTimeout(() => soon.abort(), 4000);
  try {
    const fresh = await fetch(request, { signal: soon.signal, cache: 'no-cache' });
    if (fresh.ok) kept.put(request, fresh.clone());
    return fresh;
  } catch (e) {
    const old = await kept.match(request, { ignoreSearch: true }) || request.mode === 'navigate' && await kept.match('./');
    return old || Response.error();
  } finally { clearTimeout(timer); }
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && url.origin === self.location.origin && url.href.startsWith(self.registration.scope)) e.respondWith(answer(e.request));
});

/** A tap on an alert brings the page to the front. */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => all.length ? all[0].focus() : self.clients.openWindow('./')));
});
