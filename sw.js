/* Service worker: keeps the app working with no signal, without ever pinning an old version.
   - The version lives in version.js (bump it on every deploy). Browsers byte-check imported scripts,
     so a new version.js installs a new worker on the next open.
   - App files are NETWORK-FIRST (4 s timeout, cache fallback). The old worker served the cached copy
     first and re-cached through the browser's HTTP cache, which is how tfc-v4's "Fill weights"
     button never reached the installed app.
   - Install fetches with cache:'reload' so a new version can't be filled from stale HTTP cache.
   - Google sign-in, the Sheets API and the FitCo sign-in Worker always go to the network. */
importScripts('./version.js');
/* Cache names carry an app prefix: both FitCo apps live on the same site, and each must only ever
   clear ITS OWN old caches (before 1.5.0 each app's update wiped the other app's offline copy). */
const PREFIX = 'tfc-', VERSION = PREFIX + self.TFC_VERSION;
const SHELL = ['./', 'index.html', 'config.js', 'version.js', 'auth.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'logo.png', 'cards.js', 'ptr.js', 'qa.js', 'flags.js', 'extras.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && (k.startsWith(PREFIX) || /^tfc-v\d+$/.test(k))).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/googleapis\.com$/.test(url.hostname) && url.hostname !== 'fonts.googleapis.com') return; // Sheets API: network only
  if (url.hostname === 'accounts.google.com' || /workers\.dev$/.test(url.hostname)) return;     // sign-in: network only
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;
  if (isFont || /\.(png|svg|ico)$/.test(url.pathname)) {   // static assets: cache first
    e.respondWith(caches.open(VERSION).then(async cache => {
      const hit = await cache.match(e.request);
      return hit || fetch(e.request).then(r => { if (r && (r.ok || r.type === 'opaque')) cache.put(e.request, r.clone()); return r; });
    }));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {   // app files: network first
    try {
      const r = await Promise.race([fetch(e.request, { cache: 'no-store' }), timeout(4000)]);
      if (r && r.ok) cache.put(e.request, r.clone());
      return r;
    } catch (err) {
      return (await cache.match(e.request, { ignoreSearch: true })) || (await cache.match('index.html')) || Response.error();
    }
  }));
});
