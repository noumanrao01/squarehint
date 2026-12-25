/* Square Hint helper pages: hints, answers, bonus word, solver, archive. */
(function () {
  'use strict';
  if (!window.SH) return;
  var today = SH.dateKey();

  function boardMini(el, board, path) {
    el.className = 'boardmini' + (board.size === 3 ? ' size3' : '');
    el.innerHTML = '';
    board.letters.forEach(function (ch, i) {
      var s = document.createElement('span');
      s.textContent = ch;
      if (path && path.indexOf(i) >= 0) s.className = 'path';
      el.appendChild(s);
    });
  }
  function groupWords(words) {
    var groups = {};
    words.forEach(function (w) { (groups[w.length] = groups[w.length] || []).push(w); });
    return Object.keys(groups).sort(function (a, b) { return b - a; })
      .map(function (len) { return { len: Number(len), words: groups[len].sort() }; });
  }
  function wordChips(words) {
    return '<div class="words">' + words.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>';
  }

  /* Hints */
  var hintsEl = document.getElementById('hints-app');
  if (hintsEl) {
    var board = SH.makeBoard(today, 'daily');
    var words = Array.from(board.words.keys());
    var groups = groupWords(words);
    var level = 0;
    function renderHints() {
      var html = '<p class="small">' + SH.prettyDate(today) + ' · Puzzle #' + SH.puzzleNumber(today) +
        ' · ' + words.length + ' words on today\'s board.</p><div id="hints-board"></div>';
      html += '<h3>How many words of each length?</h3><table class="plain"><tr><th>Length</th><th>Words</th></tr>' +
        groups.map(function (g) { return '<tr><td>' + g.len + ' letters</td><td>' + g.words.length + '</td></tr>'; }).join('') + '</table>';
      if (level >= 1) {
        html += '<h3>First letters</h3>' + groups.map(function (g) {
          return '<p><strong>' + g.len + ' letters:</strong> ' +
            g.words.map(function (w) { return w[0] + '•'.repeat(g.len - 1); }).join(' · ') + '</p>';
        }).join('');
      }
      if (level >= 2) {
        html += '<h3>First two letters</h3>' + groups.map(function (g) {
          return '<p><strong>' + g.len + ' letters:</strong> ' +
            g.words.map(function (w) { return w.slice(0, 2) + '•'.repeat(g.len - 2); }).join(' · ') + '</p>';
        }).join('');
      }
      if (level >= 3) {
        html += '<h3>All of today\'s words</h3>' + groups.map(function (g) {
          return '<p><strong>' + g.len + ' letters</strong></p>' + wordChips(g.words);
        }).join('');
      }
      html += '<div class="actions" style="justify-content:flex-start">' +
        (level < 3 ? '<button class="btn green" id="hints-more">' +
          ['Show first letters', 'Show first two letters', 'Reveal all words'][level] + '</button>' : '') +
        '<a class="btn primary" href="/">Back to today\'s puzzle</a></div>';
      hintsEl.innerHTML = html;
      boardMini(document.getElementById('hints-board'), board);
      var btn = document.getElementById('hints-more');
      if (btn) btn.addEventListener('click', function () { level++; renderHints(); });
    }
    renderHints();
  }

  /* Answers: yesterday, revealed on request */
  var answersEl = document.getElementById('answers-app');
  if (answersEl) {
    var yKey = SH.shiftDate(today, -1);
    var yBoard = SH.makeBoard(yKey, 'daily');
    var yWords = Array.from(yBoard.words.keys());
    var shown = false;
    function renderAnswers() {
      var html = '<p class="small">' + SH.prettyDate(yKey) + ' · Puzzle #' + SH.puzzleNumber(yKey) +
        ' · ' + yWords.length + ' words.</p><div id="answers-board"></div>';
      if (shown) {
        html += groupWords(yWords).map(function (g) {
          return '<h3>' + g.len + ' letter words (' + g.words.length + ')</h3>' + wordChips(g.words);
        }).join('');
        html += '<div class="actions" style="justify-content:flex-start"><a class="btn primary" href="/">Play today\'s puzzle</a>' +
          '<a class="btn" href="/?date=' + yKey + '">Replay yesterday</a></div>';
      } else {
        html += '<p>Answers stay hidden until you ask, so nothing is spoiled by accident.</p>' +
          '<div class="actions" style="justify-content:flex-start"><button class="btn green" id="answers-show">Show yesterday\'s answers</button>' +
          '<a class="btn" href="/?date=' + yKey + '">Try yesterday first</a></div>';
      }
      answersEl.innerHTML = html;
      boardMini(document.getElementById('answers-board'), yBoard);
      var btn = document.getElementById('answers-show');
      if (btn) btn.addEventListener('click', function () { shown = true; renderAnswers(); });
    }
    renderAnswers();
  }


  /* Bonus word: today's long words (7+ letters), staged reveal */
  var bonusEl = document.getElementById('bonus-app');
  if (bonusEl) {
    var bBoard = SH.makeBoard(today, 'daily');
    var bonusWords = Array.from(bBoard.words.keys())
      .filter(function (w) { return w.length >= 7; })
      .sort(function (a, b) { return b.length - a.length || a.localeCompare(b); });
    var bLevel = 0;
    function renderBonus() {
      var html = '<p class="small">' + SH.prettyDate(today) + ' · Puzzle #' + SH.puzzleNumber(today) +
        ' · ' + bBoard.words.size + ' words on today\'s board.</p><div id="bonus-board"></div>';
      html += '<p><strong>' + bonusWords.length + ' bonus word' + (bonusWords.length === 1 ? '' : 's') +
        ' today</strong> (' + bonusWords.map(function (w) { return w.length; }).join(', ') + ' letters).</p>';
      if (bLevel >= 1) {
        html += '<h3>First letters</h3><p>' + bonusWords.map(function (w) {
          return w[0] + '•'.repeat(w.length - 1);
        }).join(' · ') + '</p>';
      }
      if (bLevel >= 2) {
        html += '<h3>First two letters</h3><p>' + bonusWords.map(function (w) {
          return w.slice(0, 2) + '•'.repeat(w.length - 2);
        }).join(' · ') + '</p>';
      }
      if (bLevel >= 3) {
        html += '<h3>Today\'s bonus words</h3>' + wordChips(bonusWords);
      }
      html += '<div class="actions" style="justify-content:flex-start">' +
        (bLevel < 3 ? '<button class="btn green" id="bonus-more">' +
          ['Show first letters', 'Show first two letters', 'Reveal bonus words'][bLevel] + '</button>' : '') +
        '<a class="btn primary" href="/today/">Back to today\'s puzzle</a></div>';
      bonusEl.innerHTML = html;
      boardMini(document.getElementById('bonus-board'), bBoard);
      var btn = document.getElementById('bonus-more');
      if (btn) btn.addEventListener('click', function () { bLevel++; renderBonus(); });
    }
    renderBonus();
  }

  /* Solver */
  var solverEl = document.getElementById('solver-app');
  if (solverEl) {
    var inputs = Array.from(solverEl.querySelectorAll('input'));
    inputs.forEach(function (input, i) {
      input.addEventListener('input', function () {
        input.value = input.value.replace(/[^a-zA-Z]/g, '').slice(-1).toUpperCase();
        if (input.value && inputs[i + 1]) inputs[i + 1].focus();
      });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !input.value && inputs[i - 1]) inputs[i - 1].focus();
      });
      input.addEventListener('paste', function (e) {
        e.preventDefault();
        var text = (e.clipboardData.getData('text') || '').replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 16);
        text.split('').forEach(function (ch, j) { if (inputs[j]) inputs[j].value = ch; });
      });
    });
    var out = document.getElementById('solver-out');
    var lastBoard = null, lastWords = null;
    function runSolver() {
      var letters = inputs.map(function (i) { return i.value.toUpperCase(); });
      if (letters.some(function (l) { return !l; })) {
        out.innerHTML = '<p class="notice">Fill all 16 squares first. You can paste 16 letters in one go.</p>';
        return;
      }
      lastBoard = { letters: letters, size: 4 };
      lastWords = SH.solve(letters, 4);
      var words = Array.from(lastWords.keys());
      if (!words.length) {
        out.innerHTML = '<p class="notice">No words of 4 or more letters found in that grid. Check the letters and try again.</p>';
        return;
      }
      var html = '<p><strong>' + words.length + ' words found.</strong> Tap a word to see its path.</p><div id="solver-board"></div>';
      html += groupWords(words).map(function (g) {
        return '<h3>' + g.len + ' letter words (' + g.words.length + ')</h3><div class="words">' +
          g.words.map(function (w) {
            return '<span><button type="button" class="btn" style="padding:2px 8px;border:0;background:transparent;font:inherit" data-word="' + w + '">' + w + '</button></span>';
          }).join('') + '</div>';
      }).join('');
      out.innerHTML = html;
      boardMini(document.getElementById('solver-board'), lastBoard);
      out.querySelectorAll('[data-word]').forEach(function (b) {
        b.addEventListener('click', function () {
          boardMini(document.getElementById('solver-board'), lastBoard, lastWords.get(b.dataset.word));
        });
      });
    }
    document.getElementById('solver-run').addEventListener('click', runSolver);
    document.getElementById('solver-clear').addEventListener('click', function () {
      inputs.forEach(function (i) { i.value = ''; });
      out.innerHTML = ''; inputs[0].focus();
    });
    document.getElementById('solver-today').addEventListener('click', function () {
      var b = SH.makeBoard(today, 'daily');
      b.letters.forEach(function (ch, i) { inputs[i].value = ch; });
      runSolver();
    });
  }

  /* Archive */
  var archiveEl = document.getElementById('archive-app');
  if (archiveEl) {
    var html = '<ul class="archive-list">';
    for (var i = 0; i < 30; i++) {
      var key = SH.shiftDate(today, -i);
      if (key < '2026-12-25') break;
      var b = SH.makeBoard(key, 'daily');
      html += '<li><span><strong>Puzzle #' + SH.puzzleNumber(key) + '</strong> · ' + SH.prettyDate(key) +
        (i === 0 ? ' · Today' : '') + '</span><span class="small">' + b.words.size + ' words</span>' +
        '<a class="btn" href="/?date=' + key + '">Play</a></li>';
    }
    html += '</ul>';
    archiveEl.innerHTML = html;
  }
})();
