// tools/build.mjs が作るファイル。直接書き換えない
const VER = 'v-2a4b4d16', FILES = ["index.html","style.css","app.js","core.js","sync.js","art.js","draw.js","manifest.webmanifest","cards/auth.js","cards/auth2.js","cards/crypto.js","cards/crypto2.js","cards/db.js","cards/db2.js","cards/dev.js","cards/dev2.js","cards/dev3.js","cards/genres.js","cards/index.js","cards/log.js","cards/log2.js","cards/mail.js","cards/mail2.js","cards/malware.js","cards/malware2.js","cards/malware3.js","cards/mgmt.js","cards/mgmt2.js","cards/mgmt3.js","cards/more.js","cards/net.js","cards/net2.js","cards/net3.js","cards/norm.js","cards/tls.js","cards/tls2.js","cards/web.js","cards/web2.js","cards/wifi.js","cards/wifi2.js","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon-mask.png"];
const PRE = 'sc-cards ';
// GitHub Pagesは10分間キャッシュさせるので、必ず取り直す
self.addEventListener('install', e => e.waitUntil(caches.open(PRE + VER).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== PRE + VER).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(PRE + VER).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
