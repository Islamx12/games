/* التحدي اليومي — نفس الجولة لكل الناس، من غير سيرفر */
(function () {
  var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function key(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function seed(d) {
    d = d || new Date();
    return Number(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate());
  }

  /* مولر-32: مولّد أرقام ثابت، نفس البذرة بتدي نفس السلسلة */
  function rng(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rand) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor((rand || Math.random)() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }

  function label(d) {
    d = d || new Date();
    return ar(d.getDate()) + ' ' + MONTHS[d.getMonth()];
  }

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }

  function dayNumber(d) {
    d = d || new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  /* الحالة المتخزنة: { last: 'YYYY-MM-DD', streak: n, score: n } */
  function state(game) {
    try { return JSON.parse(ls('laabna_daily_' + game) || '{}') || {}; } catch (e) { return {}; }
  }

  function streak(game) {
    var s = state(game);
    var today = key();
    if (s.last === today) return s.streak || 1;
    if (s.last && dayNumber(new Date(s.last + 'T12:00:00')) === dayNumber() - 1) return (s.streak || 0) + 1;
    return 0;
  }

  function playedToday(game) {
    var s = state(game);
    return s.last === key() ? Number(s.score) : null;
  }

  function record(game, score) {
    var s = state(game);
    var today = key();
    var run = 1;
    if (s.last === today) run = s.streak || 1;
    else if (s.last && dayNumber(new Date(s.last + 'T12:00:00')) === dayNumber() - 1) run = (s.streak || 0) + 1;
    var dayScore = s.last === today ? Math.max(Number(s.score) || 0, Number(score) || 0) : Number(score) || 0;
    var next = { last: today, streak: run, score: dayScore, best: Math.max(Number(s.best) || 0, Number(score) || 0) };
    ls('laabna_daily_' + game, JSON.stringify(next));
    return next;
  }

  window.Laabna = window.Laabna || {};
  window.Laabna.daily = {
    key: key, seed: seed, rng: rng, shuffle: shuffle, label: label, ar: ar,
    streak: streak, playedToday: playedToday, record: record, state: state
  };
})();

/* سطر تحدي النهارده في الصفحة الرئيسية */
(function () {
  var NAMES = { math: 'تحدي الحساب', flag: 'خمن العلم' };
  function render() {
    var el = document.getElementById('dailyLine');
    if (!el || !window.Laabna || !Laabna.daily) return;
    var D = Laabna.daily, parts = [];
    ['math', 'flag'].forEach(function (g) {
      var played = D.playedToday(g);
      var st = D.state(g);
      var run = D.streak(g);
      if (played !== null) {
        parts.push(NAMES[g] + ': خلصته النهارده بـ' + D.ar(played) + ' · سلسلة ' + D.ar(st.streak || 1) + ' يوم');
      } else if (st.last && run > 0) {
        parts.push(NAMES[g] + ': سلسلتك ' + D.ar(run) + ' يوم — العب النهارده وكمّلها');
      } else if (st.last) {
        parts.push(NAMES[g] + ': سلسلتك اتقطعت — ابدأ من جديد');
      } else {
        parts.push(NAMES[g] + ': ابدأ سلسلتك النهارده');
      }
    });
    el.textContent = parts.join(' · ');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
