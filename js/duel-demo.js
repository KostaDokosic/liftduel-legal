/* LiftDuels: a small interactive duel for the landing page hero. Two phones show the same duel from each player's side.
 * It plays by itself (the friend and you), and a tap on a phone takes that side over. Scoring is the same as the app (docs/duels.md):
 * an exercise goes to the player with more than 2% more volume, then to the better estimated 1RM (Epley, reps in reserve count).
 * Names and numbers are examples. No cookies, no tracking, no requests. */
(function () {
  'use strict';
  var d = document;
  var root = d.querySelector('[data-demo]');
  if (!root) return;
  var T = JSON.parse(root.getAttribute('data-i18n'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var NAMES = { A: 'Alex', B: 'Sam' };
  var OTHER = { A: 'B', B: 'A' };
  var PLAN = [{ name: T.ex1, detail: T.ex1d, w: 60, r: 10 }, { name: T.ex2, detail: T.ex2d, w: 50, r: 12 }];
  // [ms, side, exercise, set, kg, reps, rir]: what each player does, in time order. Side A is "you" on the left phone.
  var SCRIPT = [
    [2500, 'B', 0, 0, 62.5, 10, 2], [4000, 'A', 0, 0, 60, 10, 3],
    [6500, 'B', 0, 1, 62.5, 9, 1], [8000, 'A', 0, 1, 62.5, 10, 2],
    [10500, 'B', 0, 2, 62.5, 8, 0], [12000, 'A', 0, 2, 65, 8, 1],
    [14000, 'B', 1, 0, 45, 12, 2], [15500, 'A', 1, 0, 52.5, 12, 2],
    [17000, 'B', 1, 1, 50, 12, 1], [18500, 'A', 1, 1, 52.5, 12, 1],
    [20500, 'B', 1, 2, 50, 11, 0], [22000, 'A', 1, 2, 50, 10, 1],
  ];
  var END_HOLD = 6000;

  var S, ms, next, running = false, visible = true, timer = 0, holdUntil = 0;

  function mk() { return PLAN.map(function (p) { return [0, 1, 2].map(function () { return { w: p.w, r: p.r, rir: null, done: false }; }); }); }
  function fresh() {
    S = { A: mk(), B: mk(), open: { A: null, B: null }, manual: { A: false, B: false }, finished: false };
    ms = 0; next = 0; holdUntil = 0;
  }

  // ---- scoring (same rules as src/lib/duel-scoring.ts) ----
  function vol(sets) { return sets.reduce(function (a, s) { return a + (s.done ? (s.w > 0 ? s.w * s.r : s.r) : 0); }, 0); }
  function str(s) { return s.done ? (s.w > 0 ? s.w * (1 + (s.r + (s.rir || 0)) / 30) : s.r) : 0; }
  function top(sets) { return sets.reduce(function (a, s) { return Math.max(a, str(s)); }, 0); }
  function more(a, b) { return a - b > Math.max(a, b) * 0.02; }
  function lead(m, t) {
    var mv = vol(m), tv = vol(t);
    if (!mv && !tv) return 'tied';
    if (more(mv, tv)) return 'mine';
    if (more(tv, mv)) return 'theirs';
    var a = top(m), b = top(t);
    if (more(a, b)) return 'mine';
    if (more(b, a)) return 'theirs';
    return 'tied';
  }
  function num(n) { return String(Math.round(n * 100) / 100).replace('.', T.dec); }
  function beat(cur, prev) { // the line under a row once both players finished it
    if (!(cur.done && prev.done)) return null;
    var mine = str(cur), theirs = str(prev);
    if (!more(mine, theirs) && !more(theirs, mine)) return null;
    var a = mine > theirs ? cur : prev, b = mine > theirs ? prev : cur, parts = [];
    if (a.w > b.w) parts.push('+' + num(a.w - b.w) + ' kg');
    if (a.r > b.r) parts.push('+' + (a.r - b.r) + (a.r - b.r === 1 ? ' ' + T.rep : ' ' + T.reps));
    return { mine: mine > theirs, label: parts.join(' · ') || '+' };
  }
  function score(side) {
    var m = 0, t = 0;
    PLAN.forEach(function (_, e) { var l = lead(S[side][e], S[OTHER[side]][e]); if (l === 'mine') m++; else if (l === 'theirs') t++; });
    return { m: m, t: t };
  }

  // ---- markup ----
  var ICON = {
    chk: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    up: '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M6 13l6 6 6-6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M6 15l6-6 6 6"/></svg>',
  };
  function pill(l, who, kg) {
    if (l === 'tied') return '<span class="d-lead d-lead--tied">= ' + T.tied + '</span>';
    return '<span class="d-lead d-lead--' + (l === 'mine' ? 'me' : 'them') + '">' + who + (kg ? ' +' + num(kg) + ' kg' : '') + '</span>';
  }
  function oppLine(side, e, i) {
    var me = S[side][e][i], th = S[OTHER[side]][e][i], name = NAMES[OTHER[side]];
    if (!th.done) return '<div class="d-opp"><b>' + name + '</b><span class="d-opp__dim">' + T.notYet + '</span><i class="d-opp__dash"></i></div>';
    var b = beat(me, th);
    return '<div class="d-opp is-done"><b>' + name + '</b><span class="d-opp__res">' + num(th.w) + ' kg × ' + th.r + '</span>' +
      (th.rir != null ? '<em>RIR ' + th.rir + '</em>' : '') +
      (b ? '<span class="d-beat d-beat--' + (b.mine ? 'me' : 'them') + '">' + (b.mine ? ICON.up : ICON.down) + b.label + '</span>' : '<span class="d-opp__sp"></span>') +
      '<i class="d-opp__chk">' + ICON.chk + '</i></div>';
  }
  function setBlock(side, e, i) {
    var s = S[side][e][i], k = side + '-' + e + '-' + i;
    return '<div class="d-set' + (s.done ? ' is-done' : '') + '"><div class="d-row"><span class="d-n">' + (i + 1) + '</span>' +
      '<div class="d-step"><button type="button" data-a="w-" data-k="' + k + '-w-" aria-label="' + T.less + ' ' + T.weight + '">−</button><b>' + num(s.w) + '</b><button type="button" data-a="w+" data-k="' + k + '-w+" aria-label="' + T.more + ' ' + T.weight + '">+</button></div>' +
      '<div class="d-step"><button type="button" data-a="r-" data-k="' + k + '-r-" aria-label="' + T.less + ' ' + T.reps + '">−</button><b>' + s.r + '</b><button type="button" data-a="r+" data-k="' + k + '-r+" aria-label="' + T.more + ' ' + T.reps + '">+</button></div>' +
      '<button type="button" class="d-rir' + (s.rir != null ? ' is-set' : '') + '" data-a="rir" data-k="' + k + '-rir" aria-label="RIR">' + (s.rir != null ? s.rir : 'RIR') + '</button>' +
      '<button type="button" class="d-chk' + (s.done ? ' is-on' : '') + '" data-a="done" data-k="' + k + '-done" aria-pressed="' + s.done + '" aria-label="' + T.done + '">' + (s.done ? ICON.chk : '') + '</button></div>' +
      oppLine(side, e, i) + '</div>';
  }
  function exercise(side, e, open) {
    var p = PLAN[e], mine = S[side][e], theirs = S[OTHER[side]][e], l = lead(mine, theirs);
    var diff = Math.abs(vol(mine) - vol(theirs)), doneN = mine.filter(function (s) { return s.done; }).length;
    var badge = !(vol(mine) || vol(theirs)) ? '' : (l === 'tied' ? pill('tied') : pill(l, l === 'mine' ? T.you : NAMES[OTHER[side]], diff));
    var head = '<button type="button" class="d-exhead" data-a="open" data-e="' + e + '" data-k="' + side + '-' + e + '-open" aria-expanded="' + open + '"><span class="d-thumb" aria-hidden="true">' + (e === 0 ? '▬' : '≡') + '</span><span class="d-exname"><b>' + p.name + '</b><small>' + p.detail + '</small></span>' + badge +
      (open ? '' : '<span class="d-prog">' + doneN + '/3</span>') + '<span class="d-chev' + (open ? '' : ' is-closed') + '" aria-hidden="true">' + ICON.chev + '</span></button>';
    if (!open) return '<div class="d-ex">' + head + '</div>';
    return '<div class="d-ex is-open">' + head + '<div class="d-cols"><span></span><span>' + T.weight + '</span><span>' + T.reps + '</span><span>RIR</span><span></span></div>' + [0, 1, 2].map(function (i) { return setBlock(side, e, i); }).join('') + '</div>';
  }
  function openIndex(side) {
    if (S.open[side] != null) return S.open[side];
    for (var e = 0; e < PLAN.length; e++) if (S[side][e].some(function (s) { return !s.done; })) return e;
    return PLAN.length - 1;
  }
  function clock() { var m = Math.floor(ms / 60000), c = Math.floor(ms / 1000) % 60; return (m < 10 ? '0' : '') + m + ':' + (c < 10 ? '0' : '') + c; }
  function screen(side) {
    var sc = score(side), t = clock();
    var oi = openIndex(side), other = NAMES[OTHER[side]];
    function who(name, n, cls, ring) { return '<div class="d-who"><span class="d-av d-av--' + cls + '">' + name[0] + '</span><b>' + name + '</b><strong class="d-score d-score--' + cls + '">' + n + '</strong></div>'; }
    var toast = '';
    if (S.finished) {
      var msg = sc.m > sc.t ? T.win.replace('{a}', sc.m).replace('{b}', sc.t) : sc.t > sc.m ? T.lose.replace('{n}', other).replace('{a}', sc.t).replace('{b}', sc.m) : T.draw;
      toast = '<div class="d-toast" role="status">' + msg + '</div>';
    }
    return '<div class="d-main"><div class="d-top"><div><small>' + T.duel + '</small><b>' + T.title + '</b></div><span class="d-timer">' + t + '</span></div>' +
      '<div class="d-board">' + who(T.you, sc.m, 'me') + '<div class="d-vs"><small>' + T.vs + '</small><span>' + PLAN.length + ' ' + T.exercises + '</span></div>' + who(other, sc.t, 'them') + '</div>' +
      PLAN.map(function (_, e) { return exercise(side, e, e === oi); }).join('') + '</div>' + (toast || '<div class="d-fin" aria-hidden="true"><b>' + T.finish + '</b><small>' + T.finishHint + '</small></div>');
  }

  // ---- build the phones ----
  var stage = root.querySelector('.demo__stage');
  var phones = {};
  ['A', 'B'].forEach(function (side) {
    var layers = '';
    for (var i = 1; i <= 12; i++) layers += '<i style="--z:-' + i + '"></i>';
    var wrap = d.createElement('div');
    wrap.className = 'demo__phone demo__phone--' + side;
    wrap.setAttribute('data-side', side);
    wrap.innerHTML = '<div class="demo__body">' + layers + '<div class="demo__front" role="group" aria-label="' + (side === 'A' ? T.phoneA : T.phoneB) + '"><div class="demo__scr"><div class="d-ui"></div></div></div></div>';
    stage.appendChild(wrap);
    phones[side] = { el: wrap, ui: wrap.querySelector('.d-ui'), scr: wrap.querySelector('.demo__scr') };
  });
  function fit() {
    ['A', 'B'].forEach(function (s) {
      var w = phones[s].scr.clientWidth;
      if (w) phones[s].ui.style.setProperty('--k', (w / 340).toFixed(4));
    });
  }
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(fit); ['A', 'B'].forEach(function (s) { ro.observe(phones[s].scr); }); }
  window.addEventListener('resize', fit);

  var pressing = false, dirty = false;
  function render() {
    if (pressing) { dirty = true; return; } // never swap the buttons under a finger or a mouse that is pressing one
    dirty = false;
    var ae = d.activeElement, key = ae && ae.getAttribute && ae.getAttribute('data-k');
    ['A', 'B'].forEach(function (s) { phones[s].ui.innerHTML = screen(s); });
    if (key) { var again = root.querySelector('[data-k="' + key + '"]'); if (again) again.focus({ preventScroll: true }); }
  }

  // ---- play ----
  function apply(ev) {
    var side = ev[1];
    if (S.manual[side]) return;
    var s = S[side][ev[2]][ev[3]];
    s.w = ev[4]; s.r = ev[5]; s.rir = ev[6]; s.done = true;
  }
  function allDone() { return ['A', 'B'].every(function (s) { return S[s].every(function (ex) { return ex.every(function (x) { return x.done; }); }); }); }
  function tick() {
    if (!running || !visible || d.hidden) return;
    ms += 250;
    var changed = false;
    while (next < SCRIPT.length && SCRIPT[next][0] <= ms) { apply(SCRIPT[next]); next++; changed = true; }
    if (!S.finished && allDone()) { S.finished = true; holdUntil = ms + END_HOLD; changed = true; }
    if (S.finished && !S.manual.A && !S.manual.B && ms >= holdUntil) { start(); return; }
    if (changed) render();
    else if (ms % 1000 === 0) root.querySelectorAll('.d-timer').forEach(function (el) { el.textContent = clock(); });
  }
  function start() { fresh(); render(); if (!reduce) { running = true; } }
  function stopLoop() { clearInterval(timer); timer = 0; }
  function startLoop() { if (!timer && !reduce) timer = setInterval(tick, 250); }

  // ---- input: a tap on a phone takes that side over ----
  root.addEventListener('click', function (ev) {
    var btn = ev.target.closest && ev.target.closest('[data-a]');
    var ph = ev.target.closest && ev.target.closest('.demo__phone');
    if (!ph) return;
    var side = ph.getAttribute('data-side');
    if (!btn) return;
    var a = btn.getAttribute('data-a');
    var k = (btn.getAttribute('data-k') || '').split('-');
    if (a === 'open') { S.open[side] = Number(btn.getAttribute('data-e')); render(); return; }
    var s = S[side][Number(k[1])] && S[side][Number(k[1])][Number(k[2])];
    if (!s) return;
    S.manual[side] = true;
    if (a === 'w+') s.w = Math.min(300, Math.round((s.w + 2.5) * 10) / 10);
    else if (a === 'w-') s.w = Math.max(0, Math.round((s.w - 2.5) * 10) / 10);
    else if (a === 'r+') s.r = Math.min(50, s.r + 1);
    else if (a === 'r-') s.r = Math.max(1, s.r - 1);
    else if (a === 'rir') s.rir = s.rir == null ? 3 : s.rir === 0 ? null : s.rir - 1;
    else if (a === 'done') s.done = !s.done;
    if (!allDone()) S.finished = false;
    else if (!S.finished) { S.finished = true; holdUntil = ms + END_HOLD; }
    render();
  });
  root.addEventListener('pointerdown', function () { pressing = true; });
  function released() { if (pressing) { pressing = false; if (dirty) render(); } }
  d.addEventListener('pointerup', function () { setTimeout(released, 0); }); d.addEventListener('pointercancel', function () { setTimeout(released, 0); });
  var replay = root.querySelector('[data-replay]');
  if (replay) replay.addEventListener('click', function () { start(); startLoop(); });
  root.querySelectorAll('[data-view]').forEach(function (b) {
    b.addEventListener('click', function () {
      root.setAttribute('data-show', b.getAttribute('data-view'));
      root.querySelectorAll('[data-view]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      fit();
    });
  });

  // Play only while on screen and in a visible tab.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(root);
  }

  fresh();
  if (reduce) { // no autoplay: show the duel part way, the friend ahead on the first exercise, and let people tap
    while (next < SCRIPT.length && SCRIPT[next][0] <= 9000) { apply(SCRIPT[next]); next++; }
    ms = 9000;
  }
  root.classList.add('is-live');
  render();
  fit();
  running = true;
  startLoop();
})();
