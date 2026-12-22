/* عامل الخدمة — لعبنا: بيخلي الموقع يفتح من غير نت */
var CACHE = 'laabna-v2';
var SHELL = [
  './', './all/', './ludo/', './flag/', './memory/', './rps/', './math/', './snake/', './breakout/',
  './puzzle/', './anagram/', './simon/', './reaction/', './leaderboard/',
  './assets/style.css', './assets/app.js', './assets/leaderboard.js', './assets/share.js', './assets/pwa.js',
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

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      e.respondWith(
        fetch(req).then(function (r) {
          var copy = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
          return r;
        }).catch(function () {
          return caches.match(req).then(function (m) { return m || caches.match('./'); });
        })
      );
      return;
    }
    e.respondWith(caches.match(req).then(function (m) {
      return m || fetch(req).then(function (r) {
        if (r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return r;
      });
    }));
    return;
  }
  if (url.hostname === 'flagcdn.com') {
    e.respondWith(caches.match(req).then(function (m) {
      return m || fetch(req).then(function (r) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); return r; });
    }).catch(function () { return caches.match(req); }));
  }
});
