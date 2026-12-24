/* لودو أونلاين — الغرف: حساب بسيط، لينك غرفة، مزامنة الحالة، شات */
(function(){
  'use strict';
  var SB = 'https://xvmhjjmhetkdfnxqrhaq.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh2bWhqam1oZXRrZGZueHFyaGFxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5NTYxODMsImV4cCI6MjExMzUzMjE4M30.VLD3dQup-8vIXK0ocaDSO315ADg5QikYjcYIz9ZzpZk';
  var TOKEN_KEY = 'laabna_ludo_token';
  var BLOCK_KEY = 'laabna_ludo_blocked';

  var el = function(id){ return document.getElementById(id); };
  var state = {
    token: null, me: null, code: null, seat: -1,
    lastV: -1, lastChat: 0, started: false, timer: null, busy: false
  };

  function headers(extra){
    var h = { 'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json' };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function rpc(name, body){
    return fetch(SB + '/rest/v1/rpc/' + name, { method:'POST', headers: headers(), body: JSON.stringify(body || {}) })
      .then(function(r){ return r.json(); });
  }
  function rest(path){
    return fetch(SB + '/rest/v1/' + path, { headers: headers() }).then(function(r){ return r.json(); });
  }

  /* ---------- الشاشات ---------- */
  function show(which){
    el('auth').hidden = which !== 'auth';
    el('lobby').hidden = which !== 'lobby';
    el('room').hidden = which !== 'room';
  }

  /* ---------- الحساب ---------- */
  var mode = 'signup';
  el('tabSignup').addEventListener('click', function(){ mode = 'signup'; paintTabs(); });
  el('tabLogin').addEventListener('click', function(){ mode = 'login'; paintTabs(); });
  function paintTabs(){
    el('tabSignup').setAttribute('aria-pressed', String(mode === 'signup'));
    el('tabLogin').setAttribute('aria-pressed', String(mode === 'login'));
    el('doAuth').textContent = mode === 'signup' ? 'اعمل الحساب' : 'ادخل';
  }

  var ERRORS = {
    nick_len: 'الاسم لازم من حرفين لـ ١٦ حرف.',
    nick_bad: 'الاسم ده مش مناسب، جرّب اسم تاني.',
    nick_taken: 'الاسم محجوز، جرّب اسم تاني.',
    pass_short: 'الباسورد لازم ٦ حروف على الأقل.',
    bad_login: 'الاسم أو الباسورد غلط.'
  };

  el('doAuth').addEventListener('click', function(){
    var nick = el('nick').value.trim();
    var pass = el('pass').value;
    el('authErr').textContent = '';
    if (!nick || !pass) { el('authErr').textContent = 'اكتب الاسم والباسورد.'; return; }
    el('doAuth').disabled = true;
    var call = mode === 'signup' ? rpc('ludo_signup', {p_nick:nick, p_pass:pass}) : rpc('ludo_login', {p_nick:nick, p_pass:pass});
    call.then(function(res){
      el('doAuth').disabled = false;
      if (!res || !res.ok) {
        el('authErr').textContent = ERRORS[res && res.error] || 'حصلت مشكلة، جرّب تاني.';
        return;
      }
      state.token = res.token;
      state.me = { id: res.player_id, nick: res.nick };
      try { localStorage.setItem(TOKEN_KEY, res.token); } catch(e) {}
      enterLobby();
    }).catch(function(){
      el('doAuth').disabled = false;
      el('authErr').textContent = 'مش قادر أوصل للسيرفر. اتأكد من النت.';
    });
  });

  el('logout').addEventListener('click', function(){
    try { localStorage.removeItem(TOKEN_KEY); } catch(e) {}
    state.token = null; state.me = null; state.code = null;
    stopPolling();
    show('auth');
  });

  function enterLobby(){
    el('whoNick').textContent = state.me.nick;
    show('lobby');
    var params = new URLSearchParams(location.search);
    var code = (params.get('room') || '').toUpperCase();
    if (code && code.length === 6) joinRoom(code);
  }

  /* ---------- الغرف ---------- */
  el('createRoom').addEventListener('click', function(){
    el('lobbyErr').textContent = '';
    rpc('ludo_create_room', {p_token: state.token}).then(function(res){
      if (!res || !res.ok) { el('lobbyErr').textContent = 'مش قادر أعمل غرفة دلوقتي.'; return; }
      state.code = res.room; state.seat = res.seat;
      enterRoom();
    });
  });

  el('joinRoom').addEventListener('click', function(){
    var code = el('joinCode').value.trim().toUpperCase();
    if (code.length !== 6) { el('lobbyErr').textContent = 'الكود ٦ حروف/أرقام.'; return; }
    joinRoom(code);
  });

  function joinRoom(code){
    el('lobbyErr').textContent = '';
    rpc('ludo_join_room', {p_token: state.token, p_room: code}).then(function(res){
      if (!res || !res.ok) {
        var m = { no_room: 'الغرفة دي مش موجودة.', full: 'الغرفة مليانة (٤ لاعبين).', auth: 'سجّل دخولك تاني.' };
        el('lobbyErr').textContent = m[res && res.error] || 'مش قادر أدخل الغرفة.';
        return;
      }
      state.code = res.room; state.seat = res.seat;
      enterRoom();
    });
  }

  function roomLink(){ return location.origin + '/ludo/online/?room=' + state.code; }

  el('copyLink').addEventListener('click', function(){
    var link = roomLink();
    var done = function(){
      el('copyLink').textContent = 'اتنسخ ✓';
      setTimeout(function(){ el('copyLink').textContent = 'انسخ لينك الغرفة'; }, 1600);
    };
    if (navigator.share) {
      navigator.share({ title:'لودو — لعبنا', text:'تعالى نلعب لودو', url: link }).then(done).catch(function(){});
      return;
    }
    if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function(){ prompt('انسخ اللينك:', link); });
    else prompt('انسخ اللينك:', link);
  });

  el('leaveRoom').addEventListener('click', function(){
    stopPolling();
    state.code = null; state.started = false; state.lastV = -1; state.lastChat = 0;
    if (history.replaceState) history.replaceState({}, '', location.pathname);
    show('lobby');
  });

  function enterRoom(){
    el('roomCode').textContent = state.code;
    el('roomNote').textContent = 'ابعت اللينك ده لأصحابك: ' + roomLink();
    if (history.replaceState) history.replaceState({}, '', location.pathname + '?room=' + state.code);
    show('room');
    startPolling();
    refresh();
  }

  /* ---------- الكراسي ---------- */
  var COLORS = ['الأحمر','الأخضر','الأصفر','الأزرق'];
  function occupied(seats){
    return (seats || []).slice().sort(function(a,b){ return a.seat - b.seat; });
  }

  function paintSeats(seats){
    var box = el('seatRow');
    box.innerHTML = '';
    var occ = occupied(seats);
    for (var i = 0; i < 4; i++) {
      var s = occ[i];
      var d = document.createElement('span');
      d.className = 'seat' + (s && s.player_id === state.me.id ? ' me' : '');
      d.innerHTML = '<i style="background:' + ['#d64545','#2e8b57','#e0a800','#2f6fb5'][i] + '"></i>' + COLORS[i] + ' · ' + (s ? s.nick : 'فاضي');
      box.appendChild(d);
    }
    var isHost = occ.length && occ[0].player_id === state.me.id;
    el('startOnline').hidden = !(isHost && !state.started);
    el('startOnline').disabled = occ.length < 2;
    if (isHost && !state.started) {
      el('startOnline').textContent = occ.length < 2 ? 'مستني حد تاني يدخل' : 'ابدأ اللعبة (' + String(occ.length).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }) + ' لاعبين)';
    }
  }

  el('startOnline').addEventListener('click', function(){
    var fresh = { v: 1, turn: 0, dice: 0, sixStreak: 0, over: false, winner: null, status: 'playing',
      tokens: [[-1,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1]] };
    rpc('ludo_save_state', {p_token: state.token, p_room: state.code, p_state: fresh, p_turn: state.me.id})
      .then(function(){ refresh(); });
  });

  /* ---------- المزامنة ---------- */
  function startPolling(){
    stopPolling();
    state.timer = setInterval(function(){
      if (document.hidden) return;
      refresh();
    }, 1500);
  }
  function stopPolling(){
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
  }

  function refresh(){
    if (!state.code || !state.token) return;
    rpc('ludo_room_view', {p_room: state.code}).then(function(view){
      if (!view || !view.room) return;
      paintSeats(view.seats);
      if (view.state && view.state.status === 'playing' || (view.state && view.state.status === 'done')) {
        if (!state.started) startEngine(view.seats, view.state);
        else if (view.state.v > state.lastV) {
          state.lastV = view.state.v;
          LudoGame.applyRemote(view.state);
        }
      }
    }).catch(function(){});
    loadChat();
  }

  function startEngine(seats, rem){
    var occ = occupied(seats);
    var mySeat = 0;
    var ordered = occ.map(function(s, i){
      if (s.player_id === state.me.id) mySeat = i;
      return { seat: i, player_id: s.player_id, nick: s.nick };
    });
    state.started = true;
    state.lastV = rem.v;
    LudoGame.setChangeHandler(function(st){
      rpc('ludo_save_state', {p_token: state.token, p_room: state.code, p_state: st, p_turn: state.me.id});
    });
    LudoGame.startOnline(ordered, mySeat);
    LudoGame.applyRemote(rem);
    el('startOnline').hidden = true;
  }

  /* ---------- الشات ---------- */
  function blockedList(){
    try { return JSON.parse(localStorage.getItem(BLOCK_KEY) || '[]'); } catch(e) { return []; }
  }
  function block(id){
    var list = blockedList();
    if (list.indexOf(id) === -1) list.push(id);
    try { localStorage.setItem(BLOCK_KEY, JSON.stringify(list)); } catch(e) {}
    rpc('ludo_block', {p_token: state.token, p_target: id});
    el('chatlog').querySelectorAll('[data-pid="' + id + '"]').forEach(function(n){ n.remove(); });
    el('chatNote').textContent = 'حجبت اللاعب ده. رسايله مش هتظهر عندك تاني.';
  }

  function addMessage(m){
    if (blockedList().indexOf(m.player_id) !== -1) return;
    var log = el('chatlog');
    var empty = log.querySelector('.fine');
    if (empty) empty.remove();
    var d = document.createElement('div');
    d.className = 'msgline' + (m.player_id === state.me.id ? ' mine' : '');
    d.setAttribute('data-pid', m.player_id || '');
    var nick = document.createElement('b');
    nick.textContent = m.nick;
    var body = document.createElement('span');
    body.textContent = m.body;
    d.appendChild(nick); d.appendChild(body);
    if (m.player_id && m.player_id !== state.me.id) {
      var acts = document.createElement('div');
      acts.className = 'acts';
      var rep = document.createElement('button');
      rep.type = 'button'; rep.textContent = 'بلّغ';
      rep.addEventListener('click', function(){
        rpc('ludo_report', {p_token: state.token, p_room: state.code, p_message_id: m.id, p_reason: 'chat'});
        rep.textContent = 'اتبلّغ ✓'; rep.disabled = true;
      });
      var blk = document.createElement('button');
      blk.type = 'button'; blk.textContent = 'احجب';
      blk.addEventListener('click', function(){ block(m.player_id); });
      acts.appendChild(rep); acts.appendChild(blk);
      d.appendChild(acts);
    }
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }

  function loadChat(){
    if (!state.code) return;
    rest('ludo_chat?room_id=eq.' + encodeURIComponent(state.code) + '&id=gt.' + state.lastChat +
         '&select=id,nick,body,player_id&order=id.asc&limit=50')
      .then(function(rows){
        if (!Array.isArray(rows) || !rows.length) return;
        rows.forEach(function(m){
          if (m.id > state.lastChat) state.lastChat = m.id;
          addMessage(m);
        });
      }).catch(function(){});
  }

  el('chatform').addEventListener('submit', function(e){
    e.preventDefault();
    var body = el('chatinput').value.trim();
    if (!body) return;
    el('chatinput').value = '';
    rpc('ludo_send_chat', {p_token: state.token, p_room: state.code, p_body: body}).then(function(res){
      if (!res || !res.ok) {
        var m = { word: 'الرسالة فيها كلام مش مناسب.', len: 'الرسالة طويلة أو فاضية.', auth: 'سجّل دخولك تاني.', not_in_room: 'إنت مش في الغرفة.', rate: 'استنى شوية — مينفعش تبعت أكتر من ١٠ رسايل في الدقيقة.' };
        el('chatNote').textContent = m[res && res.error] || 'مش قادر أبعت دلوقتي.';
        el('chatinput').value = body;
        return;
      }
      loadChat();
    });
  });

  /* ---------- استرجاع الجلسة ---------- */
  (function boot(){
    paintTabs();
    var t = null;
    try { t = localStorage.getItem(TOKEN_KEY); } catch(e) {}
    if (!t) { show('auth'); return; }
    rpc('ludo_whoami', {p_token: t}).then(function(res){
      if (res && res.ok) {
        state.token = t;
        state.me = { id: res.player_id, nick: res.nick };
        enterLobby();
      } else {
        try { localStorage.removeItem(TOKEN_KEY); } catch(e) {}
        show('auth');
      }
    }).catch(function(){ show('auth'); });
  })();
})();
