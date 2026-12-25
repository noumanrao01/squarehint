# SquareHint

Original daily word grid game for https://squarehint.com
Built 25 December 2026. Static site: plain HTML, CSS and JavaScript.
No build step, no dependencies, no external fonts or CDNs.

## Pages

- `/` Daily 4x4 puzzle
- `/today/` Today's daily puzzle (same board/progress as `/`)
- `/express/` Express 3x3 puzzle
- `/unlimited/` Random free-play boards, New board button
- `/bonus-word/` Today's bonus words: extra three letter words beyond the main list, staged reveal
- `/mini/` 3x3 where three letter words count (Express stays four letters or more)
- `llms.txt` page list and facts for AI assistants
- `/hints/` Today's staged hints
- `/answers/` Yesterday's answers (hidden until revealed)
- `/solver/` 4x4 word grid solver
- `/archive/` Last 30 daily puzzles
- `/how-to-play/`, `/about/`, `/privacy/`, `/contact/`
- `404.html`, `sitemap.xml`, `robots.txt`, `favicon.svg`

## How the game works

- Boards are generated in the browser from the date (seeded), so every
  player gets the same board on the same day, in their local timezone.
- Generation retries until the board has enough findable words
  (daily: at least 38 words and a 7+ letter word; express: at least 14
  words and a 6+ letter word), checked against the embedded word list.
- Word list: `assets/words.js`, 11,192 common English words (incl. 495 three letter words) (curated
  base vocabulary with regular inflections). Words need 4+ letters.
- Progress, streaks and the sound setting live in browser localStorage.
  Nothing is sent to a server.
- Archive games use `/?date=YYYY-MM-DD` and do not affect streaks.
- Puzzle #1 is 25 December 2026.

## Files

- `assets/style.css` all styling (plain white background, mobile first)
- `assets/words.js` word list
- `assets/engine.js` seeded board generation + solver
- `assets/game.js` daily/today/express/unlimited game UI
- `assets/pages.js` hints, answers, bonus word, solver, archive logic

## Editing

- Text on a page: open that page's `index.html` (for example
  `hints/index.html`) and edit the words between the tags. Keep the
  `<title>` at 60 characters or fewer and the meta description at
  160 or fewer.
- Colours: change the variables at the top of `assets/style.css`.
- Scoring or star thresholds: `assets/game.js` (`starsFor`) and
  `assets/engine.js` (`scoreWord`).
- Adding words: append to the list in `assets/words.js` in uppercase,
  4 to 10 letters. Board difficulty targets are in `makeBoard` in
  `assets/engine.js`.

## Deploying

Any static host works: Cloudflare Pages, GitHub Pages, Netlify, or
ordinary web hosting. Upload the whole folder as-is. For Cloudflare
Pages connected to GitHub, use no build command and set the output
directory to the repository root. The same files can later be copied
to direct hosting unchanged.

Before launch, set up the `contact@squarehint.com` mailbox (the
contact page already points to it) and replace the reserved
advertisement slots (`.adslot` divs) with real ad code only after
AdSense approval.

## Legal note

SquareHint is an original game and brand. It is not affiliated with
Squaredle or Squaredle LLC. Hints, answers and solver pages mention
Squaredle only as a reference for players searching for that style of
game, with a disclaimer on each such page and in the footer. Do not
copy Squaredle puzzles, logo or design.


New pages (25 Dec 2026 keyword pass): /app/, /games-like-squaredle/, /mini/, /10x10/. Solver includes 3x3 express solver.
