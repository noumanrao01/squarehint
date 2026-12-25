/* SquareHint game UI. Used on /, /today/, /express/, /mini/, /10x10/, /unlimited/. */
(function () {
  'use strict';
  var root = document.getElementById('game');
  if (!root || !window.SH) return;
  var mode = root.dataset.mode || 'daily';
  var params = new URLSearchParams(location.search);
  var today = SH.dateKey();
  var date = params.get('date') || today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) date = today;
  var isUnlimited = mode === 'unlimited';
  var isToday = !isUnlimited && date === today;
  var seed = isUnlimited ? 'u' + Date.now() + '-' + Math.floor(Math.random() * 1e9) : date;
  var board = SH.makeBoard(seed, isUnlimited ? 'daily' : mode);
  var size = board.size;
  var allWords = Array.from(board.words.keys()).sort(function (a, b) {
    return b.length - a.length || a.localeCompare(b);
  });
  var storeKey = 'squarehint:' + mode + ':' + seed;
  var found = new Set();
  try {
    (JSON.parse(localStorage.getItem(storeKey) || '[]')).forEach(function (w) {
      if (board.words.has(w)) found.add(w);
    });
  } catch (e) { /* fresh start */ }

  var els = {
    date: document.getElementById('puzzle-date'),
    meta: document.getElementById('puzzle-meta'),
    grid: document.getElementById('grid'),
    current: document.getElementById('current'),
    progress: document.getElementById('progress-bar'),
    progressText: document.getElementById('progress-text'),
    stars: document.getElementById('stars'),
    words: document.getElementById('found-words'),
    countPill: document.getElementById('count-pill'),
    scorePill: document.getElementById('score-pill'),
    streakPill: document.getElementById('streak-pill'),
    hintBtn: document.getElementById('hint-btn'),
    shareBtn: document.getElementById('share-btn'),
    soundBtn: document.getElementById('sound-btn'),
    clearBtn: document.getElementById('clear-btn'),
    rotateBtn: document.getElementById('rotate-btn'),
    newBtn: document.getElementById('new-btn'),
    tabs: document.getElementById('word-tabs')
  };
  var filter = 'all';
  var hintsUsed = 0;
  var soundOn = localStorage.getItem('squarehint:sound') !== 'off';
  var actx = null;
  function beep(freq, dur, gain) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), v = actx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      v.gain.setValueAtTime(gain || 0.05, actx.currentTime);
      v.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + (dur || 0.07));
      o.connect(v); v.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + (dur || 0.07));
    } catch (e) { /* sound is optional */ }
  }
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  if (els.date) els.date.textContent = isUnlimited ? 'Unlimited free play' : SH.prettyDate(date);
  if (els.meta) {
    els.meta.textContent = isUnlimited
      ? 'Random board · ' + allWords.length + ' words to find · Tap New board any time'
      : 'Puzzle #' + SH.puzzleNumber(date) + ' · ' + allWords.length +
        ' words to find · ' + (isToday ? 'New puzzle at midnight' : 'Archive puzzle');
  }

  /* Build tiles */
  var tiles = [];
  board.letters.forEach(function (ch, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tile'; b.textContent = ch;
    b.setAttribute('aria-label', 'Letter ' + ch);
    b.dataset.index = i;
    els.grid.appendChild(b); tiles.push(b);
  });

  /* Rotate only changes where each tile is displayed (CSS order). Tiles keep
     their board index, so selection, adjacency, hints and word checking all
     work exactly as before at any rotation. */
  var rotation = 0;
  function applyRotation() {
    tiles.forEach(function (t, i) { t.style.order = SH.rotatedPos(i, size, rotation); });
  }

  var sel = [], dragging = false;
  function adjacent(a, b) { return SH.NEIGH[size][a].indexOf(b) >= 0; }
  function currentWord() { return sel.map(function (i) { return board.letters[i]; }).join(''); }
  function renderSel() {
    tiles.forEach(function (t, i) { t.classList.toggle('sel', sel.indexOf(i) >= 0); });
    if (sel.length) {
      els.current.textContent = currentWord();
      els.current.classList.remove('bad');
    } else {
      els.current.innerHTML = '<small>Swipe or tap the letters</small>';
    }
  }
  function pick(i) {
    var at = sel.indexOf(i);
    if (at >= 0) {
      if (at === sel.length - 1 && sel.length > 1) { /* stay */ }
      else { sel = sel.slice(0, at + 1); beep(320); }
    } else if (!sel.length || adjacent(sel[sel.length - 1], i)) {
      sel.push(i); beep(420 + sel.length * 55);
    } else {
      return;
    }
    renderSel();
  }
  function cellFromEvent(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    if (el && el.classList && el.classList.contains('tile')) return Number(el.dataset.index);
    return -1;
  }
  els.grid.addEventListener('pointerdown', function (e) {
    var i = cellFromEvent(e);
    if (i < 0) return;
    e.preventDefault();
    dragging = true; sel = []; pick(i);
  });
  els.grid.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var i = cellFromEvent(e);
    if (i >= 0) pick(i);
  });
  window.addEventListener('pointerup', function () {
    if (!dragging) return;
    dragging = false;
    if (sel.length) submit();
  });
  /* Tap-to-build fallback: click adds, Enter submits */
  els.grid.addEventListener('click', function (e) {
    if (e.detail === 0) return;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && sel.length) submit();
    if (e.key === 'Escape') { sel = []; renderSel(); }
    if (e.key === 'Backspace') { sel.pop(); renderSel(); }
  });

  function score() {
    var s = 0;
    found.forEach(function (w) { s += SH.scoreWord(w); });
    return s;
  }
  function starsFor(pct) {
    if (pct >= 90) return 5;
    if (pct >= 70) return 4;
    if (pct >= 50) return 3;
    if (pct >= 30) return 2;
    if (pct >= 15) return 1;
    return 0;
  }
  function save() {
    try { localStorage.setItem(storeKey, JSON.stringify(Array.from(found))); } catch (e) {}
    if (isToday && found.size > 0) updateStreak();
  }
  function updateStreak() {
    var key = 'squarehint:streak:' + mode;
    var data = { last: '', count: 0 };
    try { data = JSON.parse(localStorage.getItem(key) || '{"last":"","count":0}'); } catch (e) {}
    if (data.last === today) { /* already counted */ }
    else if (data.last === SH.shiftDate(today, -1)) data = { last: today, count: data.count + 1 };
    else data = { last: today, count: 1 };
    try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
    return data.count;
  }
  function readStreak() {
    try {
      var data = JSON.parse(localStorage.getItem('squarehint:streak:' + mode) || '{"last":"","count":0}');
      if (data.last === today || data.last === SH.shiftDate(today, -1)) return data.count;
    } catch (e) {}
    return 0;
  }

  function render() {
    var pct = allWords.length ? Math.round(found.size / allWords.length * 100) : 0;
    if (els.progress) els.progress.style.width = pct + '%';
    if (els.progressText) {
      els.progressText.textContent = pct + '% complete · ' + found.size + ' of ' + allWords.length + ' words';
    }
    if (els.stars) {
      var n = starsFor(pct), html = '';
      for (var i = 0; i < 5; i++) html += i < n ? '★' : '<span class="off">★</span>';
      els.stars.innerHTML = html;
      els.stars.setAttribute('aria-label', n + ' of 5 stars');
    }
    if (els.countPill) els.countPill.textContent = found.size + ' / ' + allWords.length + ' words';
    if (els.scorePill) els.scorePill.textContent = 'Score ' + score() + ' / ' + board.totalScore;
    if (els.streakPill) {
      if (isUnlimited) els.streakPill.textContent = 'Free play · streak safe';
      else {
        var st = readStreak();
        els.streakPill.textContent = st > 0 ? st + ' day streak' : 'Play today to start a streak';
      }
    }
    if (els.words) {
      els.words.innerHTML = '';
      var shown = allWords.filter(function (w) {
        if (filter === 'all') return true;
        if (filter === '7') return w.length >= 7;
        return w.length === Number(filter);
      });
      shown.forEach(function (w) {
        var s = document.createElement('span');
        if (found.has(w)) s.textContent = w;
        else { s.className = 'miss'; s.textContent = '• '.repeat(w.length).trim(); s.title = w.length + ' letters'; }
        els.words.appendChild(s);
      });
      if (!shown.length) els.words.innerHTML = '<span class="miss">No words in this group</span>';
    }
  }

  function submit() {
    var w = currentWord();
    sel = [];
    var minLen = board.minLen || 4;
    if (w.length < minLen) {
      els.current.innerHTML = '<small>Words need at least ' + minLen + ' letters</small>';
      beep(220, 0.12, 0.06); renderSelKeep();
      return;
    }
    if (found.has(w)) {
      toast('Already found: ' + w); beep(300, 0.1, 0.05);
    } else if (board.words.has(w)) {
      found.add(w); save(); render();
      toast(w + ' +' + SH.scoreWord(w));
      beep(880, 0.12, 0.07);
      setTimeout(function () { beep(1174, 0.14, 0.07); }, 90);
      if (found.size === allWords.length) toast('Board complete. Every word found.');
    } else {
      els.current.textContent = w;
      els.current.classList.add('bad');
      beep(200, 0.14, 0.06);
      setTimeout(renderSel, 650);
      return;
    }
    renderSel();
  }
  function renderSelKeep() { tiles.forEach(function (t) { t.classList.remove('sel'); }); }

  if (els.clearBtn) els.clearBtn.addEventListener('click', function () { sel = []; renderSel(); });
  if (els.rotateBtn) els.rotateBtn.addEventListener('click', function () {
    rotation = (rotation + 1) % 4;
    sel = []; renderSel();
    applyRotation();
    beep(520);
  });
  if (els.newBtn) els.newBtn.addEventListener('click', function () { location.reload(); });
  if (els.soundBtn) {
    var paintSound = function () { els.soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off'; };
    paintSound();
    els.soundBtn.addEventListener('click', function () {
      soundOn = !soundOn;
      try { localStorage.setItem('squarehint:sound', soundOn ? 'on' : 'off'); } catch (e) {}
      paintSound(); if (soundOn) beep(660);
    });
  }
  if (els.hintBtn) els.hintBtn.addEventListener('click', function () {
    var missing = allWords.filter(function (w) { return !found.has(w); })
      .sort(function (a, b) { return a.length - b.length; });
    if (!missing.length) { toast('Nothing left to hint. Board complete.'); return; }
    var w = missing[Math.min(hintsUsed, missing.length - 1)];
    hintsUsed++;
    var path = board.words.get(w);
    var reveal = Math.min(1 + Math.floor(hintsUsed / 3), w.length);
    toast('Hint: a ' + w.length + ' letter word starts with ' + w.slice(0, reveal));
    path.slice(0, reveal).forEach(function (cell) {
      tiles[cell].classList.add('hintflash');
      setTimeout(function () { tiles[cell].classList.remove('hintflash'); }, 1600);
    });
    beep(740, 0.1, 0.05);
  });
  if (els.shareBtn) els.shareBtn.addEventListener('click', function () {
    var pct = allWords.length ? Math.round(found.size / allWords.length * 100) : 0;
    var n = starsFor(pct);
    var text = (isUnlimited ? 'SquareHint Unlimited' : 'SquareHint #' + SH.puzzleNumber(date) + (mode === 'express' ? ' Express' : mode === 'mini' ? ' Mini' : mode === 'big' ? ' 10x10' : '')) +
      '\n' + '★'.repeat(n) + '☆'.repeat(5 - n) + ' ' + found.size + '/' + allWords.length +
      ' words · Score ' + score() + '\nhttps://squarehint.com' + (isUnlimited ? '/unlimited/' : mode === 'express' ? '/express/' : mode === 'mini' ? '/mini/' : mode === 'big' ? '/10x10/' : '/today/');
    if (navigator.share) {
      navigator.share({ title: 'SquareHint', text: text }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function () { toast('Result copied. Paste it anywhere.'); });
    } else {
      toast(text);
    }
  });
  if (els.tabs) {
    els.tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      filter = b.dataset.filter;
      els.tabs.querySelectorAll('button').forEach(function (x) { x.classList.toggle('active', x === b); });
      render();
    });
  }

  renderSel();
  render();
})();
