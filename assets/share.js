/* زرار «شارك نتيجتك» + تحدي «اكسرني» — لعبنا */
(function () {
  var SITE = 'https://laabna.pages.dev/';
  var BRAND = '«لعبنا»';

  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function cnt(n, one, few) { n = Math.round(Number(n)); return ar(n) + ' ' + (n >= 3 && n <= 10 ? few : one); }

  /* dir: high = الرقم الكبير أحسن، low = الرقم الصغير أحسن */
  var GAMES = {
    memory: {
      dir: 'low', emoji: '🃏',
      mine: function (v) { return 'خلّصت لعبة الذاكرة في ' + cnt(v, 'محاولة', 'محاولات'); },
      theirs: function (v) { return 'خلّص لعبة الذاكرة في ' + cnt(v, 'محاولة', 'محاولات'); },
      what: function (v) { return cnt(v, 'محاولة', 'محاولات'); }
    },
    word: {
      dir: 'low', emoji: '🔤',
      mine: function (v) { return 'حليت كلمة اليوم في ' + cnt(v, 'محاولة', 'محاولات'); },
      theirs: function (v) { return 'حل كلمة اليوم في ' + cnt(v, 'محاولة', 'محاولات'); },
      what: function (v) { return cnt(v, 'محاولة', 'محاولات'); }
    },
    rps: {
      dir: 'low', emoji: '✊',
      mine: function (v) { return 'كسبت الكمبيوتر في حجر ورقة مقص في ' + cnt(v, 'ثانية', 'ثواني'); },
      theirs: function (v) { return 'كسب الكمبيوتر في حجر ورقة مقص في ' + cnt(v, 'ثانية', 'ثواني'); },
      what: function (v) { return cnt(v, 'ثانية', 'ثواني'); }
    },
    math: {
      dir: 'high', emoji: '➗',
      mine: function (v) { return 'جبت ' + cnt(v, 'إجابة', 'إجابات') + ' صح في تحدي الحساب'; },
      theirs: function (v) { return 'جاب ' + cnt(v, 'إجابة', 'إجابات') + ' صح في تحدي الحساب'; },
      what: function (v) { return cnt(v, 'إجابة', 'إجابات') + ' صح'; },
      day: function (v) { return 'جبت ' + ar(v) + ' من ٢٠ إجابة صح في تحدي الحساب'; }
    },
    snake: {
      dir: 'high', emoji: '🐍',
      mine: function (v) { return 'أكلت ' + cnt(v, 'تفاحة', 'تفاحات') + ' في الثعبان'; },
      theirs: function (v) { return 'أكل ' + cnt(v, 'تفاحة', 'تفاحات') + ' في الثعبان'; },
      what: function (v) { return cnt(v, 'تفاحة', 'تفاحات'); }
    },
    reaction: {
      dir: 'low', emoji: '⚡',
      mine: function (v) { return 'ردّيت في ' + ar(v) + ' مللي في اختبار سرعة الرد'; },
      theirs: function (v) { return 'ردّ في ' + ar(v) + ' مللي في اختبار سرعة الرد'; },
      what: function (v) { return ar(v) + ' مللي'; }
    },
    simon: {
      dir: 'high', emoji: '🎵',
      mine: function (v) { return 'وصلت لـ ' + cnt(v, 'خطوة', 'خطوات') + ' في تسلسل الألوان'; },
      theirs: function (v) { return 'وصل لـ ' + cnt(v, 'خطوة', 'خطوات') + ' في تسلسل الألوان'; },
      what: function (v) { return cnt(v, 'خطوة', 'خطوات'); }
    },
    anagram: {
      dir: 'low', emoji: '🔀',
      mine: function (v) { return 'فكّيت العشر كلمات في ' + cnt(v, 'ثانية', 'ثواني'); },
      theirs: function (v) { return 'فكّ العشر كلمات في ' + cnt(v, 'ثانية', 'ثواني'); },
      what: function (v) { return cnt(v, 'ثانية', 'ثواني'); }
    },
    puzzle: {
      dir: 'low', emoji: '🔢',
      mine: function (v) { return 'حليت لغز الترتيب في ' + cnt(v, 'حركة', 'حركات'); },
      theirs: function (v) { return 'حل لغز الترتيب في ' + cnt(v, 'حركة', 'حركات'); },
      what: function (v) { return cnt(v, 'حركة', 'حركات'); }
    },
    flag: {
      dir: 'high', emoji: '🌍',
      mine: function (v) { return 'جبت ' + cnt(v, 'إجابة', 'إجابات') + ' صح من ١٠ في خمن العلم'; },
      theirs: function (v) { return 'جاب ' + cnt(v, 'إجابة', 'إجابات') + ' صح من ١٠ في خمن العلم'; },
      what: function (v) { return cnt(v, 'إجابة', 'إجابات') + ' صح من ١٠'; }
    },
    breakout: {
      dir: 'high', emoji: '🧱',
      mine: function (v) { return 'جبت ' + cnt(v, 'نقطة', 'نقاط') + ' في الطوب'; },
      theirs: function (v) { return 'جاب ' + cnt(v, 'نقطة', 'نقاط') + ' في الطوب'; },
      what: function (v) { return cnt(v, 'نقطة', 'نقاط'); }
    }
  };

  var current = null;   /* نتيجتك في آخر جولة */
  var target = null;    /* التحدي اللي اتفتح من لينك «اكسرني» */
  var bar = null, note = null, wa = null, cp = null, chal = null;

  function beats(game, value, ref) {
    return GAMES[game].dir === 'high' ? value > ref : value < ref;
  }
  function link(game, value) { return SITE + game + '/?beat=' + value; }
  function message(game, value, ref, daily) {
    var g = GAMES[game];
    var head = g.mine(value);
    if (ref && beats(game, value, ref)) head = 'كسرت التحدي 💪 ' + head;
    var D = window.Laabna && window.Laabna.daily ? window.Laabna.daily : null;
    var url = link(game, value);
    if (daily && D) {
      head = 'تحدي ' + D.label() + ' اليومي: ' + (g.day ? g.day(value) : head);
      url = SITE + game + '/?daily=1&beat=' + value + '&d=' + D.key().replace(/-/g, '');
    }
    return head + ' على ' + BRAND + ' ' + g.emoji + '\nاكسرني: ' + url;
  }
  function track(name, params) {
    try { if (window.gtag) window.gtag('event', name, params); } catch (e) {}
  }
  function el(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }

  function copyText(text, btn) {
    var old = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', old);
    var done = function () {
      btn.textContent = 'اتنسخت ✔';
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    var fallback = function () {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  function buildBar() {
    var msg = document.getElementById('msg');
    if (!msg || !msg.parentNode) return null;
    bar = el('div', 'share-bar');
    bar.hidden = true;
    bar.innerHTML =
      '<p class="share-note"></p>' +
      '<div class="row">' +
        '<a class="btn share-wa" role="button" target="_blank" rel="noopener">شارك نتيجتك</a>' +
        '<button type="button" class="btn ghost share-cp">انسخ الرسالة</button>' +
      '</div>' +
      '<p class="share-fine">الرسالة فيها نتيجتك ولينك «اكسرني» — اللي يفتحه يلعب نفس اللعبة ويشوف رقمك قدامه.</p>';
    msg.parentNode.insertBefore(bar, msg.nextSibling);
    note = bar.querySelector('.share-note');
    wa = bar.querySelector('.share-wa');
    cp = bar.querySelector('.share-cp');
    wa.addEventListener('click', function () {
      if (!current) return;
      track('share_result', { game: current.game, value: current.value, method: 'whatsapp' });
    });
    cp.addEventListener('click', function () {
      if (!current) return;
      copyText(message(current.game, current.value, refFor(current.game), current.daily), cp);
      track('share_result', { game: current.game, value: current.value, method: 'copy' });
    });
    return bar;
  }

  function refFor(game) { return target && target.game === game ? target.value : null; }

  /* تنادى في آخر كل جولة: Laabna.share.round('snake', score) */
  function round(game, value, opts) {
    value = Math.round(Number(value));
    if (!GAMES[game] || !isFinite(value) || value <= 0) return;
    current = { game: game, value: value, daily: !!(opts && opts.daily) };
    var b = bar || buildBar();
    if (!b) return;
    var ref = refFor(game), g = GAMES[game], won = ref ? beats(game, value, ref) : false;
    note.textContent = g.mine(value) + (current.daily ? ' — تحدي اليوم' : '') + (ref ? (won ? ' — كسرت التحدي 💪' : ' — التحدي كان ' + g.what(ref)) : '');
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(message(game, value, ref, current.daily));
    b.hidden = false;
    if (ref) {
      track(won ? 'challenge_beaten' : 'challenge_missed', { game: game, value: value, target: ref });
      if (chal) {
        chal.className = 'challenge-bar' + (won ? ' won' : '');
        chal.querySelector('.ch-txt').textContent = won
          ? 'كسرت التحدي 💪 رقمك بقى ' + g.what(value) + ' — ابعت رقمك الجديد لحد تاني.'
          : 'التحدي لسه: ' + g.theirs(ref) + '. جرّب تاني.';
      }
    }
  }

  function gameFromPath() {
    var parts = location.pathname.replace(/\/+$/, '').split('/');
    var key = parts[parts.length - 1] || '';
    return GAMES[key] ? key : null;
  }

  function readTarget(game) {
    var m = /[?&]beat=(\d{1,6})/.exec(location.search);
    if (!m) return null;
    var dm = /[?&]d=(\d{8})/.exec(location.search);
    if (dm && window.Laabna && window.Laabna.daily && dm[1] !== window.Laabna.daily.key().replace(/-/g, '')) return null;
    var v = parseInt(m[1], 10);
    return v > 0 && isFinite(v) ? v : null;
  }

  function showChallenge(game, value) {
    var card = document.querySelector('main .card') || document.querySelector('.card');
    if (!card) return;
    chal = el('div', 'challenge-bar');
    chal.setAttribute('role', 'status');
    chal.innerHTML = '<span class="ch-ico" aria-hidden="true">🎯</span> <span class="ch-txt"></span>';
    chal.querySelector('.ch-txt').textContent = GAMES[game].theirs(value) + ' — تقدر تكسره؟';
    card.insertBefore(chal, card.firstChild);
    track('challenge_open', { game: game, target: value });
  }

  /* أول ما تبدأ جولة جديدة (الرسالة تتفضى) نخفي زرار المشاركة القديم */
  function watchMsg() {
    var msg = document.getElementById('msg');
    if (!msg || !window.MutationObserver) return;
    new MutationObserver(function () {
      if (bar && !bar.hidden && !msg.textContent.trim()) bar.hidden = true;
    }).observe(msg, { childList: true, characterData: true, subtree: true });
  }

  function init() {
    watchMsg();
    var game = gameFromPath();
    if (!game) return;
    var v = readTarget(game);
    if (!v) return;
    target = { game: game, value: v };
    showChallenge(game, v);
  }

  window.Laabna = window.Laabna || {};
  window.Laabna.share = { round: round, message: message, link: link, games: GAMES };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
