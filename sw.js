/* عامل الخدمة — لعبنا: بيخلي الموقع يفتح من غير نت، وبيجيب آخر نسخة أول ما النت موجود */
var CACHE = 'laabna-v4';
var SHELL = [
  './', './all/', './ludo/', './flag/', './memory/', './rps/', './math/', './snake/', './breakout/',
  './puzzle/', './anagram/', './simon/', './reaction/', './leaderboard/',
  './ludo/game.js', './ludo/game.css', './ludo/online/', './assets/style.css', './assets/app.js', './assets/leaderboard.js', './assets/share.js', './assets/daily.js', './assets/pwa.js',
  './favicon.svg', './assets/icon-192.png', './assets/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* نفس الأصل: الشبكة الأول (عشان أي تعديل يوصل فورًا)، والكاش بديل لما النت يقطع */
function networkFirst(req) {
  return fetch(req).then(function (r) {
    if (r && r.ok) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return r;
  }).catch(function () {
    return caches.match(req).then(function (m) {
      return m || (req.mode === 'navigate' ? caches.match('./') : Response.error());
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    e.respondWith(networkFirst(req));
    return;
  }
  if (url.hostname === 'flagcdn.com') {
    e.respondWith(caches.match(req).then(function (m) {
      return m || fetch(req).then(function (r) {
        if (r && (r.ok || r.type === 'opaque')) {
          var copy = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return r;
      });
    }).catch(function () { return caches.match(req); }));
  }
});
