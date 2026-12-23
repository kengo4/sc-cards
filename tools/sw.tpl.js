// tools/build.mjs が作るファイル。直接書き換えない
const VER = 'v-__VER__', FILES = __FILES__;
const PRE = 'sc-cards ';
// GitHub Pagesは10分間キャッシュさせるので、必ず取り直す
self.addEventListener('install', e => e.waitUntil(caches.open(PRE + VER).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== PRE + VER).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(PRE + VER).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
