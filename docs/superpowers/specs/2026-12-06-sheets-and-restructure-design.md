# Retro Snowboard Arcade: Google Sheets results + restructure

Date: 2026-12-06

## Why

The game runs on one laptop hooked to a TV at events. Players enter a name and
(optionally) a phone number, play, and the result should land in a Google Sheet
the organiser can read and export. Today the code is one 2,500-line HTML file,
the Sheets link has to be set up by hand on every device through an in-game
panel, and the copy we received does not even parse (16 template strings lost
their backticks in a copy-paste).

## Goals

- Every finished game is saved as a row in Google Sheets, without anyone
  configuring anything on the device at the event.
- No result is lost when Wi-Fi drops: unsent results are resent automatically.
- The TOP 5 on the menu comes from the sheet, one entry per player.
- The code is split into small files by responsibility, still opened by
  double-clicking `index.html` (no server, no build step).
- Setup instructions for the organiser, in Polish.

## Non-goals

- No database or backend other than Google Apps Script.
- No change to gameplay, graphics, sounds or controls.
- No multi-device or multi-stand support beyond what Sheets gives for free.

## Anti-goals (would be a failure even if it "works")

- Phone numbers visible or downloadable from the player-facing screen.
- A player at the stand able to change where results are sent.
- Duplicate rows in the sheet caused by resending.

## Approaches considered

**Where results go**
1. *Google Sheets through an Apps Script web app* (picked). Free, no server, the
   data lands where the organiser reads it, export is File → Download. Easily
   within quotas for a few hundred games a day.
2. *Hosted database (Supabase/Firebase).* Needs accounts, keys in the client and
   correct security rules, or phone numbers leak. Export is an extra step. Only
   worth it for many devices or thousands of games a day.
3. *Keep the per-device ⚙ setup panel.* Fragile at events, and lets players
   redirect data. Rejected.

**How to split the code**
1. *Plain `<script src>` files sharing global scope* (picked). Works when the
   file is opened from disk (`file://`), which is how it runs at events.
2. *ES modules (`type="module"`).* Cleaner, but browsers block module loading
   from `file://`, so the game would need a local server. Rejected.
3. *Bundler (Vite etc.).* Adds a build step for a hobby project. Rejected.

## Decisions (agreed with the user)

- **Q1** Runs on one laptop, file opened from disk; must also work if hosted.
- **Q2** The Apps Script URL lives in `js/config.js`. The ⚙ setup panel and its
  modal are removed from the game.
- **Q3** Sheet columns: date and time, name, phone, score, best combo.
- **Q4** Phone stays optional. A one-line consent notice under the phone field:
  "Podając numer, zgadzasz się na kontakt w sprawie konkursu." (wording to be
  confirmed by whoever runs the promotion).
- **Q5** Stay with Google Sheets. Unsent results are queued and resent until
  the sheet confirms.
- **Q6** TOP 5 comes from the sheet. The invented starter scores are removed;
  empty places show `---`.
- **Q7** Local backup of all results stays, but the CSV download moves from a
  visible button to a hidden shortcut: **Ctrl+Shift+E**.
- **Q8** Split into files (layout below); no other behaviour changes.
- **Q9** README and Apps Script comments in Polish.
- **Q10** TOP 5 shows each player once (best score). A player is name + phone
  digits; with no phone, name alone.
- **Q11** TOP 5 is all-time over the `Wyniki` tab. To reset, rename the tab;
  the script creates a fresh one.
- **Q12** Phone field accepts only digits, `+` and spaces; if filled it needs at
  least 9 digits. The on-screen keyboard ignores letters while the phone field
  is active.
- **Q13** Tested locally against a fake sheet server; the organiser does the
  real setup from the README, ending with a test-row check.

## Design

### File layout

```
index.html            markup only
css/style.css         all styles (moved as-is)
js/config.js          window.GAME_CONFIG = { sheetsUrl, ... }
js/audio.js           RetroAudio
js/ui.js              showToast, sheets status pill
js/scores.js          results: local backup, outbox + resend, TOP 5, CSV
js/keyboard.js        on-screen keyboard and player fields
js/input.js           gamepad, keyboard, touch
js/game.js            game state, rules, start/end
js/render.js          drawing
js/main.js            main loop and startup wiring
apps-script/Code.gs   script pasted into the spreadsheet
tests/                Node tests for Code.gs and scores logic, fake sheet server
INSTRUKCJA.html       Polish step-by-step guide for non-developers
README.md             short pointer + developer notes
```

Script tags load in the order above. Top-level `const`/`let` in classic scripts
are shared across files, so the split is mechanical. The 16 broken template
strings are restored.

### Sending results

- On game end the result `{id, timestamp, name, phone, score, maxCombo}` is
  appended to the local backup and to an **outbox** in `localStorage`. `id` is a
  random unique string; `timestamp` is the moment the game ended.
- The outbox is flushed on game end, on page load, on the browser `online`
  event and every 60 seconds. Entries go one at a time as
  `POST SHEETS_URL` with a `text/plain` JSON body (no CORS preflight).
- An entry leaves the outbox only when the response is readable JSON
  `{status: "ok"}`. Any error keeps it for the next flush.
- The status pill on the menu shows: no URL set / connected / sending /
  `NIEWYSŁANE: n` (unsent count).

### Apps Script (`Code.gs`)

- `doPost`: takes a script lock, gets or creates the `Wyniki` tab with headers
  `Data i czas | Imię | Telefon | Wynik | Maks. kombo | ID`, and **skips the
  append if that ID already exists** (so resends never duplicate). Phone is
  written as text. Date is stored as a real date. Returns `{status:"ok"}`.
- `doGet`: reads `Wyniki`, keeps each player's best score (key = upper-case
  name + phone digits), sorts, and returns the top 5 as `{name, score}` only.
  Phone numbers never leave the sheet.

### TOP 5 on the menu

- Read from the sheet on load, after each successful send, and every 60 s while
  on the menu.
- If the sheet can't be reached, it falls back to a TOP 5 built from the local
  backup with the same per-player rule.
- After a game, the player's score is placed into the board straight away
  (highlighted, as today), then replaced by the sheet's answer.

### Player fields

- Phone input filters characters as typed (physical and on-screen keyboard).
- Start is blocked with a toast if a phone is entered with fewer than 9 digits.
- An empty phone is saved as an empty cell (previously "BRAK").
- The old "PRYWATNOŚĆ" legend line (no longer accurate) is replaced by the
  consent notice under the phone field.

### Guide for a non-developer (added after review)

The user asked that running the game on the event machine be easy for someone
with no development experience.

- `INSTRUKCJA.html`: a Polish step-by-step guide that opens in the browser by
  double-click (a `.md` file shows raw symbols outside GitHub). Big numbered
  steps, one action per step, the exact Polish names of Google menus and
  buttons, a "what you should see" line after each step, and a short "if
  something goes wrong" section. Covers both Windows and Mac.
  1. Copy the folder to the laptop.
  2. Start the game: double-click `index.html` (Chrome recommended), connect the
     TV, PEŁNY EKRAN, connect the pad and press any button on it.
  3. One-time Google Sheet setup (create sheet → Rozszerzenia → Apps Script →
     paste `Code.gs` → Wdróż → Nowe wdrożenie → Aplikacja internetowa, Wykonaj
     jako: Ja, Kto ma dostęp: Każdy → copy the `/exec` address).
  4. Paste the address into `js/config.js` with Notepad / TextEdit, replacing
     only the text between the quotes (TextEdit: plain text mode first).
  5. Check: the status line says connected, play one game, see the row.
  6. At the event: how to read the unsent counter, Ctrl+Shift+E backup, how to
     reset TOP 5 (rename the tab), and that changing `Code.gs` later needs
     "Zarządzaj wdrożeniami → nowa wersja" so the address stays the same.
  7. (added later at the owner's request) Viewing results online: the sheet
     itself is the online view — sheets.google.com and the Arkusze Google phone
     app; sharing with named people via Udostępnij (never "Każdy, kto ma link":
     phone numbers); the script's "Każdy" access does not make the sheet public.
     Step 3 recommends the game owner creates the sheet on their own account.
- `README.md`: short, points to `INSTRUKCJA.html`, plus developer notes (file
  layout, how to run the tests).
- **Mistake-proof config:** `js/config.js` sets `window.GAME_CONFIG = {...}` and
  the game reads it defensively. If the file is broken (e.g. curly quotes from
  TextEdit) or the address doesn't look like `https://script.google.com/.../exec`,
  the game still runs and the status line says in plain Polish what is wrong
  with `config.js`, instead of failing silently.

### Testing

- Node tests (no dependencies): `Code.gs` against a mocked
  SpreadsheetApp/LockService (append, dedupe by ID, best-per-player TOP 5,
  phone kept private) and the client scores logic (phone validation, TOP 5
  fallback, outbox removal only on confirmed `ok`).
- A small Node fake-sheet server with the same API, used to play through the
  game in a browser: send, go offline, resend, TOP 5 refresh.

## Calls made by Claude (not discussed)

- Added an `ID` column to the sheet, needed to stop duplicate rows on resend.
- Empty phone saved as an empty cell instead of "BRAK".
- The status pill stays on the menu (no ⚙ button) so the operator can see
  whether sending works; it shows an unsent count.
- The date in the sheet is when the game ended, not when the row arrived.

## Left to the builder

Exact wording of toasts and status texts (Polish, matching the current
style), the outbox flush timing details, and how the fake server is started.
