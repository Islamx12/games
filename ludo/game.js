/* لودو — محرك اللعبة (مشترك بين اللعب المحلي والغرف أونلاين) */
(function(){
  'use strict';
  var CELL = 40, SIZE = 15;

  /* مسار البورد: ٥٢ مربع بالترتيب */
  var RING = [[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14]];

  var P = [
    {name:'الأحمر', color:'#d64545', dark:'#a82f2f', light:'#fbe9e9', start:13,
     home:[[1,7],[2,7],[3,7],[4,7],[5,7]], yard:[[1.5,1.5],[3.5,1.5],[1.5,3.5],[3.5,3.5]], homeOff:[-22,0]},
    {name:'الأخضر', color:'#2e8b57', dark:'#1e6b41', light:'#e6f4ec', start:26,
     home:[[7,1],[7,2],[7,3],[7,4],[7,5]], yard:[[10.5,1.5],[12.5,1.5],[10.5,3.5],[12.5,3.5]], homeOff:[0,-22]},
    {name:'الأصفر', color:'#e0a800', dark:'#a97d00', light:'#fdf3d7', start:39,
     home:[[13,7],[12,7],[11,7],[10,7],[9,7]], yard:[[10.5,10.5],[12.5,10.5],[10.5,12.5],[12.5,12.5]], homeOff:[22,0]},
    {name:'الأزرق', color:'#2f6fb5', dark:'#1f4f86', light:'#e7eef8', start:0,
     home:[[7,13],[7,12],[7,11],[7,10],[7,9]], yard:[[1.5,10.5],[3.5,10.5],[1.5,12.5],[3.5,12.5]], homeOff:[0,22]}
  ];

  var SAFE = {};
  P.forEach(function(p){ SAFE[p.start] = true; SAFE[(p.start + 8) % 52] = true; });
  var START_OWNER = {};
  P.forEach(function(p, i){ START_OWNER[p.start] = i; });

  var YARD_AT = [0, 9, 9, 0], YARD_Y = [0, 0, 9, 9];

  var el = function(id){ return document.getElementById(id); };
  var board = el('board'), diceBtn = el('dice'), msg = el('msg'), winBox = el('winBox');
  var turnDot = el('turnDot'), turnName = el('turnName'), turnHint = el('turnHint');
  var setupSec = el('setup'), gameSec = el('game');
  var ar = function(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); };

  var timers = [], rollIv = null;
  function later(fn, ms){
    var id = setTimeout(function(){ timers = timers.filter(function(t){ return t !== id; }); fn(); }, ms);
    timers.push(id);
    return id;
  }
  function clearTimers(){
    timers.forEach(function(t){ clearTimeout(t); });
    timers = [];
    if (rollIv) { clearInterval(rollIv); rollIv = null; diceBtn.classList.remove('rolling'); }
  }

  var state = {
    humans: 1,
    players: [],
    turn: 0,
    dice: 0,
    sixStreak: 0,
    movable: [],
    busy: false,
    over: false,
    started: false,
    online: false,
    mySeat: -1,
    v: 0,
    winner: null,
    onChange: null
  };

  /* ---------- رسم البورد ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs){
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function px(n){ return n * CELL; }

  var layerBoard, layerTokens;

  function drawBoard(){
    board.innerHTML = '';
    layerBoard = svg('g', {});
    layerTokens = svg('g', {});
    board.appendChild(layerBoard);
    board.appendChild(layerTokens);

    /* البيوت */
    P.forEach(function(p, i){
      var x = px(YARD_AT[i]), y = px(YARD_Y[i]);
      layerBoard.appendChild(svg('rect', {x:x+4, y:y+4, width:px(6)-8, height:px(6)-8, rx:18,
        fill:p.light, stroke:p.color, 'class':'yard'}));
      layerBoard.appendChild(svg('rect', {x:x+34, y:y+34, width:px(6)-68, height:px(6)-68, rx:12,
        fill:'#ffffff', stroke:p.color, 'stroke-width':1.5, opacity:.9}));
      p.yard.forEach(function(c){
        layerBoard.appendChild(svg('circle', {cx:px(c[0]), cy:px(c[1]), r:16, fill:p.light, stroke:p.color, 'stroke-width':2}));
      });
    });

    /* مربعات البورد */
    RING.forEach(function(c, idx){
      var cls = 'cell';
      if (START_OWNER[idx] !== undefined) cls += ' start-' + ['red','green','yellow','blue'][START_OWNER[idx]];
      else if (SAFE[idx]) cls += ' safe';
      var attrs = {x:px(c[0])+1, y:px(c[1])+1, width:CELL-2, height:CELL-2, rx:4, 'class':cls};
      layerBoard.appendChild(svg('rect', attrs));
      if (SAFE[idx] && START_OWNER[idx] === undefined) {
        var cx = px(c[0]) + CELL/2, cy = px(c[1]) + CELL/2;
        layerBoard.appendChild(svg('path', {
          d: 'M' + cx + ' ' + (cy-9) + 'l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.8z',
          fill:'#b9b09a', opacity:.85
        }));
      }
    });

    /* أعمدة البيت */
    P.forEach(function(p){
      p.home.forEach(function(c){
        layerBoard.appendChild(svg('rect', {x:px(c[0])+1, y:px(c[1])+1, width:CELL-2, height:CELL-2, rx:4,
          fill:p.light, stroke:p.color, 'stroke-width':1.4, 'class':'homerow'}));
      });
    });

    /* النص */
    var cx0 = px(6), cy0 = px(6), s = px(3), mid = px(7.5);
    layerBoard.appendChild(svg('rect', {x:cx0, y:cy0, width:s, height:s, fill:'#ffffff', stroke:'#ddd6c7'}));
    layerBoard.appendChild(svg('path', {d:'M'+cx0+' '+cy0+'L'+(cx0+s)+' '+cy0+'L'+mid+' '+mid+'Z', fill:P[1].color, opacity:.92}));
    layerBoard.appendChild(svg('path', {d:'M'+(cx0+s)+' '+cy0+'L'+(cx0+s)+' '+(cy0+s)+'L'+mid+' '+mid+'Z', fill:P[2].color, opacity:.92}));
    layerBoard.appendChild(svg('path', {d:'M'+(cx0+s)+' '+(cy0+s)+'L'+cx0+' '+(cy0+s)+'L'+mid+' '+mid+'Z', fill:P[3].color, opacity:.92}));
    layerBoard.appendChild(svg('path', {d:'M'+cx0+' '+(cy0+s)+'L'+cx0+' '+cy0+'L'+mid+' '+mid+'Z', fill:P[0].color, opacity:.92}));
  }

  /* مكان القطعة بالبكسل */
  function tokenXY(pi, ti){
    var p = P[pi], t = state.players[pi].tokens[ti], pos = t.pos;
    if (pos < 0) {
      var y = p.yard[ti];
      return [px(y[0]), px(y[1])];
    }
    if (pos === 56) {
      var o = [[-10,-10],[10,-10],[-10,10],[10,10]][ti];
      return [px(7.5) + p.homeOff[0] * 1.9 + o[0], px(7.5) + p.homeOff[1] * 1.9 + o[1]];
    }
    var cell;
    if (pos <= 50) cell = RING[(p.start + pos) % 52];
    else cell = p.home[pos - 51];
    var x = px(cell[0]) + CELL/2, y2 = px(cell[1]) + CELL/2;
    /* وقوف فوق بعض */
    var same = [];
    state.players.forEach(function(pl, qi){
      pl.tokens.forEach(function(tk, k){
        if (tk.pos !== pos) return;
        if (pos <= 50) {
          if ((P[qi].start + tk.pos) % 52 !== (p.start + pos) % 52) return;
        } else if (qi !== pi) return;
        same.push([qi, k]);
      });
    });
    if (same.length > 1) {
      var idx = same.findIndex(function(s){ return s[0] === pi && s[1] === ti; });
      var ang = (Math.PI * 2 / same.length) * idx - Math.PI/2;
      var rad = same.length === 2 ? 8 : 9;
      x += Math.cos(ang) * rad;
      y2 += Math.sin(ang) * rad;
    }
    return [x, y2];
  }

  var tokenEls = [];
  function buildTokens(){
    layerTokens.innerHTML = '';
    tokenEls = [];
    state.players.forEach(function(pl, pi){
      tokenEls[pi] = [];
      pl.tokens.forEach(function(tk, ti){
        var g = svg('g', {'class':'token', 'role':'button', 'aria-label':'قطعة ' + P[pi].name + ' ' + ar(ti + 1)});
        var body = svg('g', {'class':'token-g'});
        body.appendChild(svg('circle', {cx:0, cy:0, r:15, fill:'#00000022'}));
        body.appendChild(svg('circle', {cx:0, cy:-1, r:14, fill:P[pi].color, stroke:'#ffffff', 'stroke-width':3, 'class':'tk-body'}));
        body.appendChild(svg('circle', {cx:0, cy:-1, r:5, fill:'#ffffff', opacity:.75, 'class':'tk-ring'}));
        g.appendChild(body);
        g.addEventListener('click', function(){ onTokenTap(pi, ti); });
        layerTokens.appendChild(g);
        tokenEls[pi][ti] = g;
      });
    });
    renderTokens();
  }

  function renderTokens(){
    state.players.forEach(function(pl, pi){
      pl.tokens.forEach(function(tk, ti){
        var xy = tokenXY(pi, ti);
        var g = tokenEls[pi][ti];
        var tr = 'translate(' + xy[0].toFixed(1) + ',' + xy[1].toFixed(1) + ')';
        if (tk.pos === 56) tr += ' scale(0.62)';
        g.setAttribute('transform', tr);
        var canMove = !state.busy && state.movable.some(function(m){ return m.pi === pi && m.ti === ti; }) && isHumanTurn();
        g.setAttribute('class', 'token' + (canMove ? ' can' : ''));
        g.style.cursor = canMove ? 'pointer' : 'default';
        g.setAttribute('aria-disabled', canMove ? 'false' : 'true');
        g.style.display = (tk.pos === 56) ? '' : '';
      });
    });
  }

  /* ---------- الزهر ---------- */
  var PIPS = {1:[4], 2:[0,8], 3:[0,4,8], 4:[0,2,6,8], 5:[0,2,4,6,8], 6:[0,2,3,5,6,8]};
  function renderDice(v){
    var pips = diceBtn.querySelectorAll('.pip');
    var show = v || 6;
    for (var i = 0; i < 9; i++) {
      var on = PIPS[show].indexOf(i) !== -1;
      pips[i].className = 'pip' + (on ? ' on' : '') + (v ? '' : ' dim');
    }
    diceBtn.setAttribute('aria-label', v ? 'الزهر ' + ar(v) : 'ارمي الزهر');
  }

  /* ---------- منطق اللعب ---------- */
  function isHumanTurn(){
    return state.players[state.turn] && state.players[state.turn].isHuman;
  }

  /* هل اللاعب اللي عليه الدور يقدر يلعب من الجهاز ده؟ */
  function canAct(){
    if (state.over || state.busy) return false;
    var p = state.players[state.turn];
    if (!p) return false;
    return state.online ? !!p.isMe : !!p.isHuman;
  }

  function pushState(){
    if (!state.online || !state.onChange) return;
    state.v = (state.v || 0) + 1;
    state.onChange(serialize());
  }

  function ringIndex(pi, pos){ return (P[pi].start + pos) % 52; }

  function legalMoves(pi, d){
    var moves = [];
    state.players[pi].tokens.forEach(function(tk, ti){
      if (tk.pos === 56) return;
      if (tk.pos < 0) {
        if (d === 6) moves.push({pi:pi, ti:ti, from:-1, to:0});
        return;
      }
      var to = tk.pos + d;
      if (to <= 56) moves.push({pi:pi, ti:ti, from:tk.pos, to:to});
    });
    return moves;
  }

  function opponentsAt(pi, ringIdx){
    var hits = [];
    state.players.forEach(function(pl, qi){
      if (qi === pi) return;
      pl.tokens.forEach(function(tk, k){
        if (tk.pos >= 0 && tk.pos <= 50 && ringIndex(qi, tk.pos) === ringIdx) hits.push([qi, k]);
      });
    });
    return hits;
  }

  function setMsg(text, kind){
    msg.textContent = text || '';
    msg.className = kind === 'win' ? 'win' : (kind === 'lose' ? 'lose' : '');
  }

  function updateTurnBar(){
    var pl = state.players[state.turn];
    if (!pl) return;
    turnDot.style.background = P[state.turn].color;
    if (state.online) {
      turnName.textContent = 'دور ' + P[state.turn].name + ' — ' + (pl.nick || 'لاعب') + (pl.isMe ? ' (إنت)' : '');
    } else {
      turnName.textContent = 'دور ' + P[state.turn].name + (pl.isHuman ? (state.humans > 1 ? ' — دورك إنت' : ' — دورك') : ' — الكمبيوتر');
    }
    if (state.over) turnHint.textContent = 'خلصت';
    else if (state.online) turnHint.textContent = pl.isMe ? (state.dice ? 'اختار القطعة' : 'دوس على الزهر') : 'مستنيين دوره';
    else if (pl.isHuman) turnHint.textContent = state.dice ? 'اختار القطعة' : 'دوس على الزهر';
    else turnHint.textContent = 'بيستنى…';
  }

  function beginTurn(){
    if (state.over) return;
    state.dice = 0;
    state.movable = [];
    state.busy = false;
    renderDice(0);
    renderTokens();
    updateTurnBar();
    diceBtn.disabled = !canAct();
    if (!state.online && !isHumanTurn()) {
      later(function(){ if (!state.over && !isHumanTurn()) rollDice(); }, 750);
    }
  }

  function rollDice(){
    if (state.busy || state.over) return;
    if (state.online && !canAct()) return;
    state.busy = true;
    diceBtn.disabled = true;
    diceBtn.classList.add('rolling');
    var ticks = 0;
    var iv = rollIv = setInterval(function(){
      renderDice(1 + Math.floor(Math.random() * 6));
      if (++ticks >= 7) {
        clearInterval(iv);
        rollIv = null;
        diceBtn.classList.remove('rolling');
        finishRoll(1 + Math.floor(Math.random() * 6));
      }
    }, 55);
  }

  function finishRoll(d){
    state.dice = d;
    renderDice(d);
    var pi = state.turn;
    var p = P[pi];
    if (d === 6) state.sixStreak++;
    else state.sixStreak = 0;

    if (state.sixStreak === 3) {
      setMsg('تلات ستات ورا بعض — الدور راح.', 'lose');
      state.sixStreak = 0;
      later(function(){ nextTurn(); }, 900);
      return;
    }

    var moves = legalMoves(pi, d);
    if (!moves.length) {
      setMsg('جبت ' + ar(d) + ' ومفيش حركة ممكنة. الدور بيعدّي.', 'lose');
      later(function(){ nextTurn(); }, 950);
      return;
    }
    state.movable = moves;
    renderTokens();
    updateTurnBar();

    if (moves.length === 1) {
      setMsg('جبت ' + ar(d) + '. فيه حركة واحدة بس، بمشيها.');
      later(function(){ doMove(moves[0]); }, 550);
      return;
    }
    if (!state.players[pi].isHuman) {
      setMsg('الكمبيوتر جاب ' + ar(d) + '…');
      later(function(){ doMove(aiPick(pi, moves, d)); }, 650);
      return;
    }
    setMsg('جبت ' + ar(d) + '. دوس على القطعة اللي عايز تحرّكها.', 'win');
    state.busy = false;
    renderTokens();
  }

  function onTokenTap(pi, ti){
    if (state.busy || state.over) return;
    if (pi !== state.turn || !isHumanTurn()) return;
    var m = state.movable.filter(function(x){ return x.pi === pi && x.ti === ti; })[0];
    if (!m) return;
    doMove(m);
  }

  function doMove(m){
    if (!m) { nextTurn(); return; }
    state.busy = true;
    state.movable = [];
    renderTokens();
    var pi = m.pi, ti = m.ti;
    var tok = state.players[pi].tokens[ti];
    var from = tok.pos, to = m.to;
    var step = from;
    function walk(){
      if (step >= to) { landed(); return; }
      step++;
      tok.pos = step;
      renderTokens();
      later(walk, 80);
    }
    walk();

    function landed(){
      var captured = 0;
      if (to <= 50) {
        var ri = ringIndex(pi, to);
        if (!SAFE[ri]) {
          opponentsAt(pi, ri).forEach(function(o){
            state.players[o[0]].tokens[o[1]].pos = -1;
            captured++;
          });
        }
      }
      renderTokens();
      var finished = (to === 56);
      if (finished) {
        var left = state.players[pi].tokens.filter(function(t){ return t.pos !== 56; }).length;
        setMsg(P[pi].name + ' وصّل قطعة للبيت' + (left ? ' (فاضل ' + ar(left) + ')' : '') + '.', 'win');
      } else if (captured) {
        setMsg(P[pi].name + ' أكل ' + (captured > 1 ? ar(captured) + ' قطع' : 'قطعة') + '! رمية كمان.', 'win');
      } else {
        setMsg(P[pi].name + ' لعب ' + ar(to - from) + '.');
      }

      var won = state.players[pi].tokens.every(function(t){ return t.pos === 56; });
      if (won) { winGame(pi); return; }

      var extra = (state.dice === 6) || captured > 0 || finished;
      if (extra) {
        if (captured || finished) state.sixStreak = 0;
        state.busy = false;
        state.dice = 0;
        state.movable = [];
        renderDice(0);
        renderTokens();
        updateTurnBar();
        diceBtn.disabled = !canAct();
        if (!state.online && !isHumanTurn()) later(function(){ if (!state.over) rollDice(); }, 700);
        else setMsg(msg.textContent + ' ليك رمية كمان.');
        pushState();
      } else {
        pushState();
        later(nextTurn, 520);
      }
    }
  }

  function nextTurn(){
    if (state.over) return;
    state.sixStreak = 0;
    state.turn = (state.turn + 1) % state.players.length;
    beginTurn();
    pushState();
  }

  function winGame(pi){
    state.over = true;
    state.busy = true;
    state.winner = pi;
    diceBtn.disabled = true;
    showWinner(pi);
    updateTurnBar();
    pushState();
  }

  function showWinner(pi){
    winBox.hidden = false;
    winBox.style.borderColor = P[pi].color;
    winBox.textContent = '🎉 ' + P[pi].name + ' كسب! وصّل الأربع قطع للبيت.';
    setMsg(P[pi].name + ' كسب اللعبة.', 'win');
  }

  /* ---------- الكمبيوتر ---------- */
  function riskAt(pi, ri){
    var risky = false;
    state.players.forEach(function(pl, qi){
      if (qi === pi) return;
      pl.tokens.forEach(function(tk){
        if (tk.pos < 0 || tk.pos > 50) return;
        var d = (ri - ringIndex(qi, tk.pos) + 52) % 52;
        if (d >= 1 && d <= 6) risky = true;
      });
    });
    return risky;
  }

  function aiPick(pi, moves, d){
    var best = moves[0], bestScore = -1e9;
    moves.forEach(function(m){
      var s = m.to * 0.2;
      if (m.to === 56) s += 120;
      else if (m.to >= 51) s += 48;
      if (m.from < 0) s += 58;
      if (m.to <= 50) {
        var ri = ringIndex(pi, m.to);
        if (!SAFE[ri]) {
          var hits = opponentsAt(pi, ri);
          if (hits.length) s += 95 * hits.length;
          if (riskAt(pi, ri)) s -= 34;
        } else s += 20;
        /* خروج قطعة جديدة أحسن لو البيت فاضي */
        if (m.from < 0) {
          var inYard = state.players[pi].tokens.filter(function(t){ return t.pos < 0; }).length;
          if (inYard >= 3) s += 20;
        }
      }
      s += Math.random() * 5;
      if (s > bestScore) { bestScore = s; best = m; }
    });
    return best;
  }

  /* ---------- شاشة البداية ---------- */
  function seatPlan(humans){
    return P.map(function(p, i){ return {i:i, human: i < humans}; });
  }
  function paintSeats(){
    var plan = seatPlan(state.humans);
    var box = el('seatlist');
    box.innerHTML = '';
    plan.forEach(function(s){
      var d = document.createElement('span');
      d.className = 'seat';
      d.innerHTML = '<i style="background:' + P[s.i].color + '"></i>' + P[s.i].name + ' · ' + (s.human ? (state.humans > 1 ? 'لاعب' : 'إنت') : 'كمبيوتر');
      box.appendChild(d);
    });
    Array.prototype.forEach.call(el('seats').children, function(b){
      b.setAttribute('aria-pressed', String(Number(b.dataset.h) === state.humans));
    });
  }

  function startGame(){
    clearTimers();
    state.players = seatPlan(state.humans).map(function(s){
      return {
        isHuman: s.human,
        tokens: [0,1,2,3].map(function(){ return {pos:-1}; })
      };
    });
    state.turn = 0;
    state.sixStreak = 0;
    state.dice = 0;
    state.movable = [];
    state.busy = false;
    state.over = false;
    state.started = true;
    winBox.hidden = true;
    setMsg('');
    setupSec.hidden = true;
    gameSec.hidden = false;
    drawBoard();
    buildTokens();
    beginTurn();
  }

  /* ---------- ربط الأزرار ---------- */
  el('seats').addEventListener('click', function(e){
    var b = e.target.closest('button[data-h]');
    if (!b) return;
    state.humans = Number(b.dataset.h);
    paintSeats();
  });
  el('startGame').addEventListener('click', startGame);
  diceBtn.addEventListener('click', rollDice);
  el('again').addEventListener('click', startGame);
  el('changeSeats').addEventListener('click', function(){
    gameSec.hidden = true;
    setupSec.hidden = false;
    state.over = true;
    state.busy = true;
    winBox.hidden = true;
  });

  /* ---------- وضع الغرف أونلاين ---------- */
  function serialize(){
    return {
      v: state.v || 0,
      turn: state.turn,
      dice: state.dice,
      sixStreak: state.sixStreak,
      over: state.over,
      winner: state.winner,
      status: state.over ? 'done' : (state.started ? 'playing' : 'waiting'),
      tokens: state.players.map(function(p){ return p.tokens.map(function(t){ return t.pos; }); })
    };
  }

  function startOnline(seats, mySeat){
    state.online = true;
    state.mySeat = mySeat;
    state.humans = 4;
    state.players = seats.map(function(seat, i){
      return {
        isHuman: true,
        isMe: i === mySeat,
        nick: seat.nick,
        playerId: seat.player_id,
        tokens: [0,1,2,3].map(function(){ return {pos:-1}; })
      };
    });
    state.turn = 0; state.dice = 0; state.sixStreak = 0; state.movable = [];
    state.busy = false; state.over = false; state.started = true;
    state.v = 0; state.winner = null;
    clearTimers();
    winBox.hidden = true;
    setMsg('');
    if (setupSec) setupSec.hidden = true;
    gameSec.hidden = false;
    drawBoard();
    buildTokens();
    beginTurn();
  }

  function applyRemote(rem){
    if (!rem || !state.players.length) return;
    if (typeof rem.v === 'number' && rem.v < (state.v || 0)) return;
    state.v = rem.v || 0;
    if (rem.tokens) {
      rem.tokens.forEach(function(row, pi){
        if (!state.players[pi]) return;
        row.forEach(function(pos, ti){
          if (state.players[pi].tokens[ti]) state.players[pi].tokens[ti].pos = pos;
        });
      });
    }
    state.turn = rem.turn || 0;
    state.dice = rem.dice || 0;
    state.sixStreak = rem.sixStreak || 0;
    state.over = !!rem.over;
    state.winner = (typeof rem.winner === 'number') ? rem.winner : null;
    state.movable = [];
    state.busy = false;
    clearTimers();
    renderDice(state.dice);
    renderTokens();
    updateTurnBar();
    diceBtn.disabled = !canAct();
    if (state.over && state.winner !== null) showWinner(state.winner);
  }

  window.LudoGame = {
    state: state,
    startOnline: startOnline,
    applyRemote: applyRemote,
    serialize: serialize,
    setChangeHandler: function(fn){ state.onChange = fn; },
    isMyTurn: function(){ return state.players[state.turn] && state.players[state.turn].isMe; }
  };

  paintSeats();
  drawBoard();
  renderDice(0);
})();
