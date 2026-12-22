/* لوحة الترتيب المشتركة — لعبنا */
(function(){
  var SB_URL = 'https://ethurfqrxctgdixahakp.supabase.co';
  var SB_KEY = 'sb_publishable_tQIemXIsxmPnTN3YwJr3hg_gGPonZ2k';

  var GAMES = {
    memory:   { name:'لعبة الذاكرة أونلاين',  dir:'low',  unit:'محاولة', sub:'أقل عدد محاولات توصل لكل البطاقات.' },
    flag:     { name:'خمن العلم أونلاين',     dir:'high', unit:'إجابة',  sub:'أكبر عدد إجابات صح من ١٠.' },
    rps:      { name:'حجر ورقة مقص أونلاين',  dir:'low',  unit:'ثانية',  sub:'أسرع ماتش تكسبه ٥ نقاط.' },
    math:     { name:'تحدي الحساب أونلاين',   dir:'high', unit:'إجابة',  sub:'أكبر عدد إجابات صح في ٦٠ ثانية.' },
    snake:    { name:'الثعبان أونلاين',       dir:'high', unit:'تفاحة',  sub:'أكبر عدد تفاح في الجولة.' },
    reaction: { name:'سرعة الرد أونلاين',     dir:'low',  unit:'ms',     sub:'أسرع رد، بالمللي ثانية.' },
    simon:    { name:'تسلسل الألوان أونلاين', dir:'high', unit:'خطوة',   sub:'أطول تسلسل وصلت له.' },
    anagram:  { name:'فكّ الكلمة أونلاين',    dir:'low',  unit:'ثانية',  sub:'أسرع وقت للعشر كلمات.' },
    puzzle:   { name:'لغز الترتيب أونلاين',   dir:'low',  unit:'حركة',   sub:'أقل عدد حركات لحل اللغز.' },
    breakout: { name:'الطوب أونلاين',         dir:'high', unit:'نقطة',   sub:'أعلى نتيجة في الطوب.' }
  };

  var BAD_AR = ['شرموط','متناك','خول','عرص','قحبة','قحبه','قحب','زانية','زانيه','زاني','لبوة','لبوه','طيز','خرا','عير','سكس','شاذ','كسمك','كسم','شرموطة','مومس','عاهرة','عاهره','داعر','فاجر','منيوك','منيك'];
  var BAD_SHORT = ['كس','زب','نيك'];
  var BAD_EN = ['sex','porn','xxx','fuck','shit','bitch','nigger','cunt','dick','cock','asshole','tits','slut','whore','rape','nazi','hentai','onlyfans'];

  function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function ls(key, val){
    try {
      if (val === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, val);
    } catch (e) {}
    return null;
  }
  function device(){
    var d = ls('laabna_lb_dev');
    if (!d) {
      d = '';
      try { d = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ''; } catch (e) {}
      if (!d) d = 'd' + String(Date.now()) + String(Math.floor(Math.random() * 1e9));
      d = d.replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
      ls('laabna_lb_dev', d);
    }
    return d;
  }
  function headers(extra){
    var h = { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function fmtValue(game, v){
    var g = GAMES[game];
    return ar(v) + ' ' + g.unit;
  }
  function clean(name){
    var v = String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (v.length < 2 || v.length > 16) return null;
    if (/https?:|www\.|@|\.com|\.net|\.org/.test(v)) return null;
    if (/^\d+$/.test(v)) return null;
    if (/admin|moderator|instinct|لعبنا/.test(v)) return null;
    var i;
    for (i = 0; i < BAD_AR.length; i++) if (v.indexOf(BAD_AR[i]) !== -1) return null;
    for (i = 0; i < BAD_EN.length; i++) if (v.indexOf(BAD_EN[i]) !== -1) return null;
    var toks = v.split(/[^A-Za-z0-9\u0621-\u064A\u0660-\u0669]+/);
    for (i = 0; i < toks.length; i++) if (BAD_SHORT.indexOf(toks[i]) !== -1) return null;
    return String(name).replace(/\s+/g, ' ').trim();
  }

  function api(path, opts){
    opts = opts || {};
    opts.headers = headers(opts.headers);
    return fetch(SB_URL + path, opts);
  }
  function topRows(game, limit){
    var ord = GAMES[game].dir === 'low' ? 'asc' : 'desc';
    return api('/rest/v1/lb_scores?game=eq.' + game + '&select=name,value&order=value.' + ord + ',created_at.asc&limit=' + (limit || 10))
      .then(function(r){ return r.ok ? r.json() : []; });
  }
  function submit(game, value, name){
    return api('/rest/v1/rpc/lb_submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_game: game, p_device: device(), p_name: name, p_value: value })
    }).then(function(r){ return r.json(); });
  }

  function rowsHtml(game, rows){
    var mine = ls('laabna_lb_name_' + game);
    var mineVal = Number(ls('laabna_lb_best_' + game) || 0);
    var html = '<table class="lb-table"><thead><tr><th>#</th><th>الاسم</th><th>' + esc(GAMES[game].unit) + '</th></tr></thead><tbody>';
    for (var i = 0; i < rows.length; i++) {
      var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : ar(i + 1);
      var me = (mine && rows[i].name === mine && Number(rows[i].value) === mineVal) ? ' class="lb-me"' : '';
      html += '<tr' + me + '><td class="lb-rank">' + medal + '</td><td>' + esc(rows[i].name) + '</td><td>' + ar(rows[i].value) + '</td></tr>';
    }
    return html + '</tbody></table>';
  }

  function paint(el){
    var game = el.getAttribute('data-lb');
    if (!GAMES[game]) return;
    var limit = Number(el.getAttribute('data-lb-limit') || 10);
    var body = el.querySelector('.lb-body');
    if (!body) { body = document.createElement('div'); body.className = 'lb-body'; el.appendChild(body); }
    topRows(game, limit).then(function(rows){
      if (!rows || !rows.length) {
        body.innerHTML = '<p class="lb-empty">لسه مفيش حد سجّل نتيجة هنا. خلص جولة واكتب اسمك تبقى الأول.</p>';
        return;
      }
      body.innerHTML = rowsHtml(game, rows);
    }).catch(function(){
      body.innerHTML = '<p class="lb-empty">لوحة الترتيب مش متاحة دلوقتي. جرّب تحديث الصفحة.</p>';
    });
  }

  function refreshAll(){
    var els = document.querySelectorAll('[data-lb]');
    for (var i = 0; i < els.length; i++) paint(els[i]);
  }

  var dialog = null;
  function closeDialog(){
    if (dialog && dialog.parentNode) dialog.parentNode.removeChild(dialog);
    dialog = null;
  }
  function openDialog(game, value){
    var g = GAMES[game];
    closeDialog();
    dialog = document.createElement('div');
    dialog.className = 'lb-modal';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.innerHTML =
      '<div class="lb-box">' +
        '<div class="lb-score">نتيجتك: <b>' + esc(fmtValue(game, value)) + '</b></div>' +
        '<p class="lb-prompt">تحب اسمك يبان في لوحة الترتيب؟ ده اختياري خالص — لو مش عايز، دوس «بعدين» ونتيجتك هتتحفظ على جهازك بس.</p>' +
        '<input class="lb-name" type="text" maxlength="16" placeholder="اسم أو لقب (من ٢ لـ ١٦ حرف)" autocomplete="off" aria-label="اسمك أو لقبك">' +
        '<p class="lb-err" role="alert"></p>' +
        '<div class="row">' +
          '<button type="button" class="btn lb-save">احفظ نتيجتي</button>' +
          '<button type="button" class="btn ghost lb-skip">بعدين</button>' +
        '</div>' +
        '<p class="lb-fine">أي لقب ينفع — متكتبش اسمك الكامل ولا رقم تليفونك. والاسم اللي هتكتبه هيظهر لكل اللي بيلعب، وتقدر تسجّل باسم تاني بعدين لو غيّرت رأيك.</p>' +
      '</div>';
    document.body.appendChild(dialog);
    var input = dialog.querySelector('.lb-name');
    var err = dialog.querySelector('.lb-err');
    var save = dialog.querySelector('.lb-save');
    setTimeout(function(){ try { input.focus(); } catch (e) {} }, 60);
    dialog.querySelector('.lb-skip').addEventListener('click', function(){
      ls('laabna_lb_skip_' + game, '1');
      closeDialog();
    });
    function doSave(){
      var name = clean(input.value);
      if (!name) { err.textContent = 'الاسم لازم يبقى من ٢ لـ ١٦ حرف، ومن غير روابط أو كلام مش مناسب.'; return; }
      save.disabled = true; save.textContent = 'بيتحفظ…'; err.textContent = '';
      submit(game, value, name).then(function(res){
        if (res && res.ok) {
          ls('laabna_lb_best_' + game, String(value));
          ls('laabna_lb_name_' + game, name);
          dialog.innerHTML =
            '<div class="lb-box">' +
              '<div class="lb-score">تم ✔</div>' +
              '<p class="lb-prompt">إنت رقم <b>' + ar(res.rank) + '</b> من ' + ar(res.total) + ' في ' + esc(g.name) + '.</p>' +
              '<div class="row"><button type="button" class="btn lb-close">تمام</button></div>' +
            '</div>';
          dialog.querySelector('.lb-close').addEventListener('click', function(){ closeDialog(); });
          refreshAll();
        } else {
          save.disabled = false; save.textContent = 'احفظ نتيجتي';
          var e = res && res.error;
          if (e === 'name_blocked') err.textContent = 'الاسم ده مش مناسب، جرّب اسم تاني.';
          else if (e === 'name_short') err.textContent = 'الاسم قصير أوي، اكتب حرفين على الأقل.';
          else if (e === 'too_fast') err.textContent = 'استنى ثانية وجرّب تاني.';
          else if (e === 'value_range') err.textContent = 'النتيجة دي مش ممكنة في اللعبة دي، فمش هنحفظها.';
          else if (e === 'rate_limited') err.textContent = 'إنت بتحاول كتير ورا بعض. استنى شوية وجرّب تاني.';
          else err.textContent = 'مش عارف أحفظ دلوقتي. جرّب تاني بعد شوية.';
        }
      }).catch(function(){
        save.disabled = false; save.textContent = 'احفظ نتيجتي';
        err.textContent = 'مفيش نت. جرّب تاني لما الاتصال يرجع.';
      });
    }
    save.addEventListener('click', doSave);
    input.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); doSave(); } });
    dialog.addEventListener('click', function(e){ if (e.target === dialog) closeDialog(); });
  }

  /* تنادى في آخر الجولة */
  function offer(game, value){
    if (!GAMES[game]) return;
    value = Math.round(Number(value));
    if (!isFinite(value) || value <= 0) return;
    var prev = Number(ls('laabna_lb_best_' + game) || 0);
    var better = GAMES[game].dir === 'high' ? (prev === 0 || value > prev) : (prev === 0 || value < prev);
    if (!better) return;
    setTimeout(function(){ openDialog(game, value); }, 700);
  }

  window.Laabna = window.Laabna || {};
  window.Laabna.lb = { offer: offer, refresh: refreshAll, games: GAMES, fmtValue: fmtValue, ar: ar };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refreshAll);
  else refreshAll();
})();
