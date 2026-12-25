/* SquareHint engine: seeded daily boards + solver. No dependencies. */
(function () {
  'use strict';
  var WORDS = (window.SH_WORDS || []).map(function (w) { return w.toUpperCase(); });
  var WORD_SET = new Set(WORDS);

  /* Trie for fast board solving */
  var root = { next: {}, end: false };
  WORDS.forEach(function (w) {
    var node = root;
    for (var i = 0; i < w.length; i++) {
      var ch = w[i];
      if (!node.next[ch]) node.next[ch] = { next: {}, end: false };
      node = node.next[ch];
    }
    node.end = true;
  });

  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Letter pool weighted toward common English letters and useful endings */
  var POOL = 'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGGBBCCMMPPFFHHVVWWYYKJXQZ';
  var VOWELS = 'AEIOU';

  function neighbours(size) {
    var map = [];
    for (var i = 0; i < size * size; i++) {
      var r = Math.floor(i / size), c = i % size, list = [];
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) list.push(nr * size + nc);
      }
      map.push(list);
    }
    return map;
  }
  var NEIGH = { 3: neighbours(3), 4: neighbours(4), 10: neighbours(10) };

  /* Display position of board cell i after `turns` clockwise quarter turns.
     Rotation is an isometry: neighbours stay neighbours, so every word path
     on the original board is still a valid path on the rotated board. */
  function rotatedPos(i, size, turns) {
    var r = Math.floor(i / size), c = i % size;
    for (var t = 0; t < ((turns % 4) + 4) % 4; t++) {
      var nr = c, nc = size - 1 - r;
      r = nr; c = nc;
    }
    return r * size + c;
  }

  /* Solve a board: returns Map word -> first path (array of cell indexes) */
  function solve(letters, size, minLen) {
    minLen = minLen || 4;
    var found = new Map();
    var neigh = NEIGH[size] || neighbours(size);
    var visited = new Array(size * size).fill(false);
    var path = [];
    function dfs(cell, node, word) {
      var ch = letters[cell];
      var next = node.next[ch];
      if (!next) return;
      visited[cell] = true; path.push(cell); word += ch;
      if (next.end && word.length >= minLen && !found.has(word)) found.set(word, path.slice());
      if (word.length < 10) {
        var list = neigh[cell];
        for (var i = 0; i < list.length; i++) {
          if (!visited[list[i]]) dfs(list[i], next, word);
        }
      }
      path.pop(); visited[cell] = false;
    }
    for (var i = 0; i < letters.length; i++) dfs(i, root, '');
    return found;
  }

  function scoreWord(w) {
    var n = w.length;
    if (n <= 4) return 1;
    if (n === 5) return 2;
    if (n === 6) return 3;
    if (n === 7) return 5;
    return 8 + (n - 8) * 2;
  }

  function makeBoard(dateStr, mode) {
    var size = (mode === 'express' || mode === 'mini') ? 3 : mode === 'big' ? 10 : 4;
    var minWords = size === 3 ? 14 : size === 10 ? 120 : 38;
    var rand = rng(hashSeed('squarehint:' + mode + ':' + dateStr));
    var best = null;
    for (var attempt = 0; attempt < (size === 10 ? 30 : 400); attempt++) {
      var letters = [];
      for (var i = 0; i < size * size; i++) letters.push(POOL[Math.floor(rand() * POOL.length)]);
      var vowels = letters.filter(function (l) { return VOWELS.indexOf(l) >= 0; }).length;
      var minV = size === 3 ? 2 : size === 10 ? 25 : 4, maxV = size === 3 ? 5 : size === 10 ? 48 : 8;
      if (vowels < minV || vowels > maxV) continue;
      var words = solve(letters, size);
      var longest = 0;
      words.forEach(function (_p, w) { longest = Math.max(longest, w.length); });
      /* Mini counts three letter words too. Board choice still uses the
         four letter count above, so the daily letters do not change. */
      var playWords = mode === 'mini' ? solve(letters, size, 3) : words;
      var total = 0;
      playWords.forEach(function (_p, w) { total += scoreWord(w); });
      var candidate = { letters: letters, size: size, words: playWords, longest: longest, totalScore: total, date: dateStr, mode: mode, minLen: mode === 'mini' ? 3 : 4 };
      if (!best || words.size > best.words.size) best = candidate;
      if (words.size >= minWords && longest >= (size === 3 ? 6 : size === 10 ? 8 : 7)) return candidate;
    }
    return best;
  }

  function dateKey(d) {
    d = d || new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function shiftDate(key, days) {
    var parts = key.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2] + days);
    return dateKey(d);
  }
  function prettyDate(key) {
    var parts = key.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  /* Puzzle number counts from launch date 2026-12-25 */
  function puzzleNumber(key) {
    var a = Date.UTC(2026, 11, 25);
    var p = key.split('-').map(Number);
    var b = Date.UTC(p[0], p[1] - 1, p[2]);
    return Math.max(1, Math.round((b - a) / 86400000) + 1);
  }

  window.SH = {
    WORDS: WORDS, WORD_SET: WORD_SET, solve: solve, makeBoard: makeBoard,
    scoreWord: scoreWord, dateKey: dateKey, shiftDate: shiftDate,
    prettyDate: prettyDate, puzzleNumber: puzzleNumber, NEIGH: NEIGH,
    rotatedPos: rotatedPos
  };
})();
