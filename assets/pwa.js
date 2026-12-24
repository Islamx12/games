/* تنزيل الموقع كتطبيق — لعبنا */
(function () {
  var seg = location.pathname.split('/')[1];
  var base = seg === 'games' ? '/games/' : '/';
  var deferred = null;
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function track(name, params) { try { if (window.gtag) window.gtag('event', name, params); } catch (e) {} }
  function addLink(rel, href, extra) {
    if (document.querySelector('link[rel="' + rel + '"]')) return;
    var l = document.createElement('link'); l.rel = rel; l.href = href;
    if (extra) for (var k in extra) l.setAttribute(k, extra[k]);
    document.head.appendChild(l);
  }
  function addMeta(name, content) {
    if (document.querySelector('meta[name="' + name + '"]')) return;
    var m = document.createElement('meta'); m.name = name; m.content = content;
    document.head.appendChild(m);
  }

  addLink('manifest', base + 'manifest.webmanifest');
  addLink('apple-touch-icon', base + 'assets/icon-180.png', { sizes: '180x180' });
  addMeta('theme-color', '#12705c');
  addMeta('apple-mobile-web-app-capable', 'yes');
  addMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
  addMeta('apple-mobile-web-app-title', 'لعبنا');

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    var hadController = !!navigator.serviceWorker.controller;
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloading) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker.register(base + 'sw.js', { scope: base, updateViaCache: 'none' }).then(function (reg) {
      try { reg.update(); } catch (e) {}
    }).catch(function () {});
  }

  if (standalone) return;

  var heroRow = document.querySelector('.hero .row');
  var host = heroRow || document.querySelector('nav.main') || document.querySelector('header.site .wrap');
  if (!host) return;
  var btn = document.createElement('a');
  btn.className = 'install-btn' + (heroRow ? ' install-btn-hero' : '');
  btn.href = '#';
  btn.setAttribute('role', 'button');
  btn.innerHTML = '<span class="install-ico" aria-hidden="true">⬇</span><span>نزّل التطبيق</span>';
  btn.hidden = true;
  host.appendChild(btn);

  var tip = null;
  function showTip() {
    if (tip) { tip.hidden = false; return; }
    tip = document.createElement('div');
    tip.className = 'ios-tip';
    tip.setAttribute('role', 'status');
    tip.innerHTML = '<b>تثبيت على الآيفون:</b> دوس زرار المشاركة في سفاري (المربع اللي فيه سهم لفوق)، وبعدين «أضف إلى الشاشة الرئيسية». <button type="button" class="ios-tip-x" aria-label="قفل">×</button>';
    var host = document.querySelector('header.site') || document.body;
    host.parentNode.insertBefore(tip, host.nextSibling);
    tip.querySelector('.ios-tip-x').addEventListener('click', function () { tip.hidden = true; });
  }

  btn.addEventListener('click', function (e) {
    e.preventDefault();
    if (deferred) {
      track('pwa_install_prompt', { platform: 'android' });
      deferred.prompt();
      deferred.userChoice.then(function (choice) {
        track('pwa_install_choice', { choice: choice && choice.outcome ? choice.outcome : 'unknown' });
        deferred = null;
        btn.hidden = true;
      });
      return;
    }
    if (isIOS) { track('pwa_ios_tip'); showTip(); }
  });

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
  });
  window.addEventListener('appinstalled', function () {
    btn.hidden = true;
    if (tip) tip.hidden = true;
    track('pwa_installed');
  });

  if (isIOS) { btn.hidden = false; track('pwa_ios_available'); }
})();
