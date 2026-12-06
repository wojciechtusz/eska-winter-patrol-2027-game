# Sheets Results + Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split the single-file snowboard game into focused files, save every finished game to Google Sheets with automatic resending, read the TOP 5 from the sheet, and ship a Polish guide a non-developer can follow.

**Architecture:** Plain `<script src>` files sharing global scope (works from `file://`). All result handling lives in `js/scores.js`; the sheet side is one Apps Script file (`apps-script/Code.gs`). Tests run in Node's built-in runner, loading the browser scripts and `Code.gs` into `vm` sandboxes with fakes.

**Tech Stack:** HTML/CSS/vanilla JS (no build), Google Apps Script, Node 22 `node:test` (no npm dependencies).

**Spec:** `docs/superpowers/specs/2026-12-06-sheets-and-restructure-design.md`

## Global Constraints

- Game must start by double-clicking `index.html` (file://). No ES modules, no bundler, no npm packages.
- Gameplay, graphics, sounds and controls unchanged.
- All player-facing text and the guide in Polish, in the existing upper-case arcade style.
- Sheet tab `Wyniki`, headers exactly: `Data i czas | Imię | Telefon | Wynik | Maks. kombo | ID`.
- Phone: optional; allowed characters digits, `+`, space; max 15 chars; if non-empty needs ≥ 9 digits.
- Consent line under the phone field: `Podając numer, zgadzasz się na kontakt w sprawie konkursu.`
- Phone numbers never returned by `doGet`, never shown on the player screen, CSV only via Ctrl+Shift+E.
- Status line texts (the guide quotes these, keep them exact):
  - `SHEETS: ŁĄCZENIE...` before first contact
  - `SHEETS: POŁĄCZONO ✓` after a successful contact, nothing unsent
  - `SHEETS: WYSYŁANIE...` while sending
  - `SHEETS: NIEWYSŁANE: <n> (PONOWIĘ AUTOMATYCZNIE)` when the outbox is not empty
  - `SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)` when URL empty or placeholder
  - `SHEETS: BŁĘDNY ADRES W config.js` when URL doesn't look like an Apps Script `/exec` address
  - `SHEETS: BŁĄD W PLIKU config.js` when `window.GAME_CONFIG` is missing (file broken)
- Resend and TOP 5 refresh interval: 60 000 ms.
- localStorage keys: backup `retro_snowboard_players_registry_pl` (reuse the old key so existing local data is kept), outbox `retro_snowboard_outbox_pl`.

## Review Focus

1. Real Apps Script reply read from `file://` (redirect to googleusercontent): if unreadable, results must stay queued and resends must not duplicate rows → Task 3 test `doPost ignores a repeated ID`.
2. Broken `config.js` (curly quotes from TextEdit, deleted line) → game still starts, status says `BŁĄD W PLIKU config.js` → Task 2 test `config status: missing GAME_CONFIG is broken`, Task 4 browser check.
3. Same player typed differently (`kasia ` vs `KASIA`, phone `600 100 200` vs `600100200`) → one TOP 5 entry → Task 2 and Task 3 `topFive` tests.
4. Phone pasted with dashes/letters via physical keyboard → filtered → Task 2 test `normalizePhoneInput`.
5. Two flushes at once (game end + timer) → each result sent once → Task 2 test `flushOutbox does not run twice concurrently`. Corrupted localStorage JSON → treated as empty, game continues → Task 2 test `loadList`.

---

### Task 1: Split into files and repair the script

**Files:**
- Create: `index.html`, `css/style.css`, `js/audio.js`, `js/ui.js`, `js/scores.js`, `js/keyboard.js`, `js/game.js`, `js/render.js`, `js/input.js`, `js/main.js`, `tests/smoke.test.js`
- Delete: `shared_code.html` (`git rm`; the original stays in history, commit `a1879e3`)

**Interfaces:**
- Produces: same global functions and variables as the original, now spread across files. Script load order in `index.html`: `js/audio.js`, `js/ui.js`, `js/scores.js`, `js/keyboard.js`, `js/game.js`, `js/render.js`, `js/input.js`, `js/main.js` (Task 2 adds `js/config.js` in front).

Mapping from `shared_code.html` (line numbers of commit `a1879e3`):
`css/style.css` ← 12–707 · `js/audio.js` ← 869–959 · `js/ui.js` ← 961–970 · `js/scores.js` ← 972–1283 · `js/keyboard.js` ← 1285–1410 · `js/input.js` ← 1412–1605 · `js/game.js` ← 1607–2140 · `js/render.js` ← 2142–2466 · `js/main.js` ← 2468–2516 · `index.html` ← head (1–10) with `<link rel="stylesheet" href="css/style.css">`, body markup 710–861, then the script tags.

- [ ] **Step 1: Write `tests/smoke.test.js`**: test `every js file parses` (for each `js/*.js`, `new vm.Script(source, {filename})` does not throw); test `index.html loads scripts in order` (extract `<script src>` values, assert deep-equal to the order above); test `index.html links the stylesheet`.
- [ ] **Step 2: Run** `node --test tests/` → FAIL (files missing).
- [ ] **Step 3: Create the files** by moving the code as-is. Restore backticks on the 16 broken template strings (original lines 1070, 1074, 1138, 1139, 1149, 1432, 1777, 1888, 2005, 2060, 2079, 2104, 2382, 2386, 2390, 2416). `git rm shared_code.html`.
- [ ] **Step 4: Run** `node --test tests/` → PASS.
- [ ] **Step 5: Browser check.** Open `index.html` from disk in the built-in browser (if `file://` is refused, serve the folder with `python3 -m http.server 8000` through `.claude/launch.json` and note it). Expect: no console errors, menu with on-screen keyboard and TOP 5 visible, typing a name + Enter starts the game (`gameState === 'PLAYING'`), losing 3 lives shows KONIEC GRY then returns to the menu.
- [ ] **Step 6: Commit** `refactor: split game into html/css/js files and fix broken template strings`.

---

### Task 2: Results logic in `js/scores.js` + `js/config.js`

**Files:**
- Create: `js/config.js`, `tests/helpers/browser-sandbox.js`, `tests/scores.test.js`
- Modify: `js/scores.js` (replace the old Sheets/modal/registry code; keep nothing DOM-touching at top level), `index.html` (add `js/config.js` tag first)

**Interfaces:**
- Consumes: from `js/ui.js` (Task 4 finalises): `renderLeaderboard(entries)`, `setSheetsStatus(text, kind)`, `showToast(msg)`. Tests stub these.
- Produces (globals in `js/scores.js`):
  - `type Result = { id: string, timestamp: string /*ISO*/, name: string, phone: string, score: number, maxCombo: number }`
  - `getSheetsConfigStatus(config) -> { state: 'ok'|'missing'|'invalid'|'broken', url: string }`. `broken` if `config` is not an object; `missing` if `sheetsUrl` empty/whitespace or contains `WKLEJ_TUTAJ`; `ok` if trimmed URL matches `^https://script\.google\.com/(macros|a/macros/[^/]+)/s/[\w-]+/exec$` or `^http://(localhost|127\.0\.0\.1):\d+/` (local fake sheet); else `invalid`.
  - `normalizePhoneInput(raw: string) -> string` (keep `[0-9+ ]`, cut to 15)
  - `isPhoneValid(phone: string) -> boolean` (empty → true, else ≥ 9 digits)
  - `playerKey(name: string, phone: string) -> string` (`name.trim().toUpperCase() + '|' + digits(phone)`)
  - `topFivePerPlayer(results: {name, phone?, score}[]) -> {name, score}[]`
  - `createResult(name, phone, score, maxCombo, now = new Date()) -> Result` (id: `Date.now().toString(36) + '-' + random base36`; score/maxCombo floored)
  - `loadList(key) -> any[]`, `saveList(key, list) -> void` (never throw)
  - `sendResult(url, result) -> Promise<boolean>`: `fetch(url, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(result)})`, `true` only if the JSON reply has `status === 'ok'`; any throw → `false`
  - `fetchTopFive(url) -> Promise<{name,score}[] | null>` (`null` on any failure)
  - `flushOutbox() -> Promise<void>`: no-op unless config state `ok`; sends oldest first, removes an entry only on `true`, stops at the first `false`; a second call while one runs returns immediately; updates the status line; after at least one successful send calls `refreshLeaderboard()`.
  - `recordGameResult(name, phone, score, maxCombo) -> { isNewRecord: boolean }`: appends to backup and outbox, renders the current board with this score inserted (`isNew: true`), starts `flushOutbox()`. `isNewRecord` = score > 0 and the player lands in the top 5 of the board shown before the game.
  - `refreshLeaderboard() -> Promise<void>`: sheet TOP 5 if reachable, else `topFivePerPlayer(loadList(BACKUP_KEY))`.
  - `exportBackupCsv() -> void` (`;`-separated, BOM, columns as the sheet; old backup records without `maxCombo`/`id` export empty cells)
  - `initScores() -> void`: initial status, `flushOutbox()`, `refreshLeaderboard()`, `setInterval` both every 60 000 ms (refresh only when `gameState === 'MENU'`), `window.addEventListener('online', flushOutbox)`.

`js/config.js`:
```js
// Wklej adres aplikacji Google Apps Script MIĘDZY cudzysłowy poniżej.
window.GAME_CONFIG = {
    sheetsUrl: "WKLEJ_TUTAJ_ADRES_KONCZACY_SIE_NA_/exec"
};
```

- [ ] **Step 1: Write `tests/helpers/browser-sandbox.js`**: `createBrowserSandbox({ config, fetch }) -> context` — vm context with Map-backed `localStorage`, `window` = context, `GAME_CONFIG`, given `fetch`, timers, `console`, `gameState = 'MENU'`, and stubs for `renderLeaderboard`, `setSheetsStatus`, `showToast` that record calls; runs `js/scores.js` in it.
- [ ] **Step 2: Write `tests/scores.test.js`** with these tests:
  - `config status`: `undefined → broken`; `{sheetsUrl:''} → missing`; placeholder → `missing`; `'https://script.google.com/macros/s/AKfy_x-1/exec' → ok`; `'https://script.google.com/a/macros/firma.pl/s/AKfy/exec' → ok`; `'https://docs.google.com/spreadsheets/d/x' → invalid`; `'http://localhost:8787/exec' → ok`; URL with surrounding spaces → `ok`.
  - `normalizePhoneInput('600-100-200abc') === '600100200'`; `('+48 600 100 200') === '+48 600 100 200'`; 20 digits → length 15.
  - `isPhoneValid('') === true`, `('12345678') === false`, `('+48 600 100 200') === true`.
  - `playerKey('kasia ', '600 100 200') === playerKey('KASIA', '600100200')`.
  - `topFivePerPlayer`: 7 results with KASIA twice (100, 300) → KASIA appears once with 300, length 5, sorted desc, entries have only `name` and `score`.
  - `loadList` returns `[]` when stored value is `'{broken'`.
  - `sendResult` true on reply `{status:'ok'}`; false on `{status:'error'}`, on non-JSON, on fetch rejecting.
  - `flushOutbox` with 2 queued and fetch ok → outbox empty, fetch called twice in order; with first reply failing → both stay, fetch called once.
  - `flushOutbox does not run twice concurrently`: call twice without awaiting, 1 queued → fetch called once.
  - `flushOutbox` with config `missing` → fetch not called, outbox unchanged.
  - `recordGameResult` → backup +1, outbox +1, `renderLeaderboard` called with the new entry flagged `isNew`; `isNewRecord` true when board has < 5 entries and score > 0, false for score 0.
- [ ] **Step 3: Run** `node --test tests/scores.test.js` → FAIL.
- [ ] **Step 4: Implement** `js/config.js` and the new `js/scores.js`; add the config script tag; update `tests/smoke.test.js` expected order.
- [ ] **Step 5: Run** `node --test tests/` → PASS.
- [ ] **Step 6: Commit** `feat: results outbox with automatic resend and per-player TOP 5`.

---

### Task 3: Apps Script and fake sheet server

**Files:**
- Create: `apps-script/Code.gs`, `tests/helpers/apps-script-sandbox.js`, `tests/apps-script.test.js`, `tests/fake-sheet-server.js`

**Interfaces:**
- Produces (`Code.gs`, Polish comments): `doPost(e)` → JSON `{status:'ok'}` or `{status:'error', message}`; `doGet(e)` → JSON `[{name, score}]` (max 5). Helpers `getOrCreateSheet_()`, `topFive_(rows)`.
- `doPost` behaviour: `LockService.getScriptLock().waitLock(10000)` (release in `finally`); parse `e.postData.contents`; get/create tab `Wyniki` with the header row (frozen); if the `ID` column already holds `data.id` → reply ok without appending; else `appendRow([date, name, phone ? "'" + phone : '', score, maxCombo, id])` where `date = new Date(data.timestamp)` (fallback `new Date()` if invalid), `name` upper-cased, max 12 chars, default `GRACZ`.
- `doGet` behaviour: missing tab → `[]`; best score per `name.toUpperCase() + '|' + phone digits`, sorted desc, top 5, `{name, score}` only.
- `createAppsScriptSandbox() -> { context, rows }`: fake `SpreadsheetApp` (`getActiveSpreadsheet().getSheetByName/insertSheet`, sheet `appendRow/getLastRow/getRange(r,c,nr,nc).getValues/getDataRange().getValues/setFrozenRows`), `LockService`, `ContentService` (`createTextOutput(s).setMimeType()` returning `{getContent: () => s}`), `MimeType.JSON`; runs `Code.gs`; `rows` is the live 2-D array of tab `Wyniki`.
- `tests/fake-sheet-server.js`: `node tests/fake-sheet-server.js [port=8787]` — HTTP server backed by the apps-script sandbox: `POST /exec` → `doPost`, `GET /exec` → `doGet`, `GET /rows` → all rows as JSON (dev only); every reply has `Access-Control-Allow-Origin: *`.

- [ ] **Step 1: Write `tests/apps-script.test.js`**:
  - `doPost creates the Wyniki tab with headers` → `rows[0]` deep-equals the header list.
  - `doPost stores one row`: posting `{id:'a1', timestamp:'2026-12-06T18:00:00.000Z', name:'kasia', phone:'600100200', score:1234.7, maxCombo:3}` → row `[Date(2026-12-06T18:00Z), 'KASIA', "'600100200", 1234, 3, 'a1']`, reply `{status:'ok'}`.
  - `doPost ignores a repeated ID` → posting the same id twice leaves 2 rows total (header + 1), both replies ok.
  - `doPost with empty phone stores an empty cell`.
  - `doPost with invalid JSON replies status error` and adds no row.
  - `doGet returns best score per player`: rows for KASIA/600100200 (100, 900), kasia/600 100 200 (500), OLA (no phone) 700, 4 others → KASIA once with 900, length 5, desc, no `phone` key on any entry.
  - `doGet without the tab returns []`.
- [ ] **Step 2: Run** `node --test tests/apps-script.test.js` → FAIL.
- [ ] **Step 3: Implement** `Code.gs`, the sandbox helper and the fake server.
- [ ] **Step 4: Run** `node --test tests/` → PASS; start the fake server, `curl -s -X POST --data '{"id":"t","name":"x","score":5}' localhost:8787/exec` → `{"status":"ok"}`, `curl -s localhost:8787/exec` → `[{"name":"X","score":5}]`.
- [ ] **Step 5: Commit** `feat: Apps Script for the results sheet with duplicate-safe saves`.

---

### Task 4: Wire it into the game screens

**Files:**
- Modify: `index.html`, `css/style.css`, `js/ui.js`, `js/keyboard.js`, `js/game.js`, `js/main.js`, `js/input.js`

**Interfaces:**
- Consumes: Task 2 globals.
- Produces in `js/ui.js`: `renderLeaderboard(entries: {name, score, isNew?}[]) -> void` (always 5 rows; empty places show `---` with no score), `setSheetsStatus(text: string, kind: 'ok'|'warn'|'local') -> void` (green dot for `ok`, orange text for `warn`, grey for `local`).

Changes:
- `index.html`: remove the Sheets modal, the `⚙ GOOGLE SHEETS` and `CSV` buttons; keep the status pill; add the consent line under the phone input; remove the `PRYWATNOŚĆ` legend line.
- `css/style.css`: drop modal/`.code-snippet-box`/`.url-input-field` rules; add a small style for the consent line.
- `js/keyboard.js`: when the phone field is active, on-screen letters/`Ą…Ż`/`-` are ignored (digits, `+`, `SPACJA`, `USUŃ`, `ZMIEŃ POLE` work); physical typing/paste into the phone input passes through `normalizePhoneInput` on `input`.
- `js/game.js`: `attemptStartGame` blocks start with toast `NUMER TELEFONU MUSI MIEĆ MIN. 9 CYFR` and focuses the phone field when `!isPhoneValid`; empty phone → `''` (not `BRAK`); `endGame` calls `recordGameResult(currentPlayerName, currentPlayerPhone, score, maxCombo)` and uses its `isNewRecord`.
- `js/input.js`: remove the modal checks; Ctrl+Shift+E (`e.code === 'KeyE' && e.ctrlKey && e.shiftKey`) → `exportBackupCsv()` in any state.
- `js/main.js`: startup calls `initScores()` instead of the old modal/leaderboard/fetch calls; remove the CSV button listener.

- [ ] **Step 1: Make the changes above.** Run `node --test tests/` → PASS (update smoke test only if script order changed — it shouldn't).
- [ ] **Step 2: Browser check against the fake sheet.** Start `node tests/fake-sheet-server.js`; temporarily set `sheetsUrl: "http://localhost:8787/exec"` in `js/config.js`; open `index.html`. Expect, in order:
  1. Status `SHEETS: POŁĄCZONO ✓`, TOP 5 from the server (`---` places when empty), no ⚙/CSV buttons, consent line visible.
  2. Phone field: on-screen `A` does nothing, typed `600-100-2a00` shows `600100200`; phone `1234` + START → toast, game doesn't start.
  3. Play to game over → `curl localhost:8787/rows` shows the row with correct name/phone/score/combo; TOP 5 shows the player.
  4. Stop the server, play again → status `SHEETS: NIEWYSŁANE: 1 (PONOWIĘ AUTOMATYCZNIE)`; start the server → within 60 s status back to `POŁĄCZONO ✓`, row present exactly once.
  5. Ctrl+Shift+E downloads a CSV with both games.
  6. Set `sheetsUrl` to `""` → `BRAK ADRESU…`; to `"https://docs.google.com/x"` → `BŁĘDNY ADRES…`; break the file (replace `"` with `“`) → `BŁĄD W PLIKU config.js` and the game still starts and plays.
- [ ] **Step 3: Restore** `js/config.js` to the placeholder (`git diff js/config.js` empty).
- [ ] **Step 4: Commit** `feat: save results to the sheet from the game, phone checks, hidden backup export`.

---

### Task 5: Guide for a non-developer and README

**Files:**
- Create: `INSTRUKCJA.html`, `README.md`

**Interfaces:** quotes the status texts from Global Constraints and the file/menu names from earlier tasks.

`INSTRUKCJA.html`: self-contained page (inline CSS, no external fonts needed), Polish, big numbered steps, one action per step, a highlighted "Co powinieneś zobaczyć:" line after each, Windows and Mac variants side by side where they differ. Sections, in order, exactly as in the spec's "Guide for a non-developer": 1 copy folder · 2 start the game (Chrome, TV, PEŁNY EKRAN, pad + press a button, click once for sound) · 3 one-time Google Sheet setup (exact Polish Google UI names: Rozszerzenia → Apps Script; Wdróż → Nowe wdrożenie → typ "Aplikacja internetowa"; Wykonaj jako: Ja; Kto ma dostęp: Każdy; Autoryzuj dostęp → Zaawansowane → Przejdź do projektu; copy the `/exec` address; include the full `Code.gs` in a box with a "Kopiuj kod" button) · 4 paste the address into `js/config.js` (Notatnik / TextEdit; TextEdit: Format → Utwórz zwykły tekst; replace only text between quotes; save) · 5 check (status line, play one test game, row in `Wyniki`) · 6 at the event (unsent counter meaning, Ctrl+Shift+E, reset TOP 5 by renaming the tab, editing `Code.gs` later via Zarządzaj wdrożeniami → Edytuj → Nowa wersja) · "Coś nie działa?" table: each status text → what to do.

`README.md`: two lines pointing to `INSTRUKCJA.html`, then developer notes: file layout, `node --test tests/`, `node tests/fake-sheet-server.js`.

- [ ] **Step 1: Write both files.** The `Code.gs` copy inside `INSTRUKCJA.html` must match `apps-script/Code.gs`: add test `guide embeds the current Code.gs` to `tests/smoke.test.js` (HTML-unescaped `<textarea id="code-gs">` content equals the file).
- [ ] **Step 2: Run** `node --test tests/` → PASS. Open `INSTRUKCJA.html` in the browser: readable, copy button works, no console errors.
- [ ] **Step 3: Commit** `docs: Polish step-by-step guide for running the game and connecting the sheet`.

---

### Task 6: Final check

- [ ] **Step 1:** `node --test tests/` → all PASS.
- [ ] **Step 2:** Fresh browser profile (clear localStorage), open `index.html` with the placeholder config → status `BRAK ADRESU W config.js (ZAPIS LOKALNY)`, game fully playable, TOP 5 fills from local results.
- [ ] **Step 3:** Report to the user what was verified locally and what only the real Google sheet can prove (Review Focus 1).
