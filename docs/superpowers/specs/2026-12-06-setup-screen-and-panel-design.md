# Setup screen in the game, Panel tab in the sheet, template sheet — design

> **Superseded (never built)** by `2026-12-07-eska-winter-patrol-design.md` — Hubert asked for a website, a tablet app and a separate admin panel, which replace this design.

## Why

The game reaches people as a ZIP from GitHub. The hardest part for the non-developer running it is the one-time
setup (paste code into Google, deploy, then edit `js/config.js` by hand), and Hubert wants to follow results
from his phone. Goal: setup with no file editing and no code pasting, and a results view that works on a phone
without adding anything new that could leak players' phone numbers.

## Decisions (from the question round)

- Q1 a — the phone is for watching results (an admin view), not for setup or playing.
- Q2 a — the phone view is a **Panel** tab inside the existing Google Sheet, opened in the Arkusze Google app.
  It is as private as the sheet; no new website, login or hosting.
- Q3 yes — a hidden **setup screen in the game** replaces editing `config.js`; `config.js` stays as a fallback.
- Q4 yes — a **template sheet** with the script already inside, owned by Wojciech, so setup is
  "open link → Utwórz kopię → Wdróż" instead of pasting code.
- Q5 yes — Hubert has a Google account; the guide gets a one-line "create an account" fallback.

## Approaches considered

Phone view: (a) Panel tab in the sheet — chosen; (b) a mobile page served by the script behind the owner's
Google login — nicer, but an extra deployment and a page that exposes phone numbers if misconfigured;
(c) a separate website with its own login — hosting and Google app verification, out of proportion.
Setup: in-game screen (chosen) vs. a separate `ustawienia.html` — a second page opened from disk may not share
browser storage with the game in every browser, so the address could be saved where the game never reads it.

## Sheet side (`apps-script/Code.gs`)

**Panel tab** — named `Panel`, inserted as the first tab, rebuilt completely by the script (any manual edit is
overwritten). Layout:

| Row | A | B |
|---|---|---|
| 1 | `PANEL — RETRO SNOWBOARD` | |
| 2 | `Ta zakładka odświeża się sama — nie wpisuj tu nic.` | |
| 4 | `Ostatni kontakt z grą` | date-time of the last request from the game |
| 5 | `Ostatni zapisany wynik` | date-time of the newest row in `Wyniki` |
| 6 | `Zjazdy dzisiaj` | rows in `Wyniki` dated today (spreadsheet time zone) |
| 7 | `Zjazdy w zakładce Wyniki` | all rows in `Wyniki` |
| 8 | `Adres dla gry` | the game's address, or `pojawi się po sprawdzeniu połączenia w grze` |
| 10 | `Miejsce` · `Imię` · `Telefon` · `Wynik` · `Kiedy` | (header, columns A–E) |
| 11–20 | TOP 10: best score per player (same player rule as the game: name + phone digits) | |

Dates are written as text `dd.MM.yyyy HH:mm`; names, phones and the address are written as text (`'` prefix)
like in `Wyniki`. Data comes only from the current `Wyniki` tab, so renaming it (the TOP 5 reset) also resets
the Panel. No `Wyniki` tab → zeros and an empty TOP 10.

**When it is rebuilt:** after a saved result (`doPost`), after every TOP 5 read (`doGet` — game start, after each
game, every 60 s while the game sits in the menu, so "Ostatni kontakt z grą" doubles as a "laptop is online"
signal), after the setup screen's connection check, and when the sheet is opened on a computer (`onOpen`, best
effort, no "last contact" update). `doGet` and `onOpen` take the script lock with a short `tryLock`; if busy they
skip the rebuild. Rebuild failures never fail the request.

**Connection check from the game:** `POST {"type":"hello","url":"…"}` → `{"status":"ok"}`, appends no row.
If the URL matches `https://script.google.com/(macros|a/macros/<domain>)/s/<id>/exec` and no address is stored
yet for this spreadsheet, it is stored (Script Properties, together with the spreadsheet ID) and shown in B8.
First write wins, so someone who learns the address later cannot replace it with their own. The spreadsheet ID
check means a copy made from the template never inherits the template's stored address.
Why the game reports the address: Google's own way for a script to read its address
(`ScriptApp.getService().getUrl()`) has returned test (`/dev`) or unusable addresses across versions.

`doGet` keeps returning only names and scores. No new permissions: Script Properties, Utilities and the lock
need no extra consent; the script stays `@OnlyCurrentDoc`.

## Game side

**Address:** the setup screen saves the address in browser storage (`retro_snowboard_sheets_url_pl`). A valid
saved address wins over `config.js`; otherwise `config.js` is used exactly as today.

**Status texts:** `SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)` becomes
`SHEETS: BRAK ADRESU ARKUSZA (ZAPIS LOKALNY)`. The `config.js` error texts stay (they only appear when nothing
is saved in the browser). All other texts unchanged.

**Opening the setup screen:** `Ctrl + Shift + U` (Mac: also `⌘ Cmd + Shift + U`) anywhere except during a run;
and a `⚙ USTAWIENIA` button next to the status, visible only while there is no working address (status not
`ok`), so a first-time user finds it without knowing the shortcut, and players never see it at an event.

**Setup screen contents** (overlay in the existing retro style, Polish, capitals like the rest of the UI):
- current status line;
- `ADRES ARKUSZA (Z KROKU 3 INSTRUKCJI)` field, prefilled, with where it comes from
  (`ZAPISANY W TEJ PRZEGLĄDARCE` / `Z PLIKU config.js` / `BRAK`);
- `ZAPISZ I SPRAWDŹ` (also Enter in the field): empty → `WKLEJ ADRES`; wrong shape → explains it must start with
  `https://script.google.com/` and end with `/exec` and is not saved; right shape → saved, then the hello check:
  ✓ `POŁĄCZONO ✓ — WYNIKI BĘDĄ ZAPISYWANE W ARKUSZU` or ✗ `ZAPISANO, ALE BRAK POŁĄCZENIA — SPRAWDŹ INTERNET
  I USTAWIENIE „KTO MA DOSTĘP: KAŻDY”`; then the queue is sent and the TOP 5 refreshed;
- `NIEWYSŁANE WYNIKI: N`;
- `POBIERZ KOPIĘ (CSV)` — same as Ctrl+Shift+E (which stays);
- `USUŃ DANE GRACZY Z LAPTOPA` — refused while anything is unsent (`NAJPIERW MUSZĄ SIĘ WYSŁAĆ WSZYSTKIE WYNIKI
  (NIEWYSŁANE: N)`); otherwise a second click within 5 s confirms; removes the local backup and queue, **keeps the
  address**; message `USUNIĘTO DANE GRACZY. ADRES ARKUSZA ZOSTAŁ.`;
- `ZAMKNIJ` (also Esc).

While it is open, the game ignores keyboard and pad input (no accidental start), and typing goes to the field.

*Change against the question round (Q3):* the after-event cleanup now uses the setup screen's button instead of
clearing all browser data, so the address survives between events and the operator is not logged out of other
sites. The Panel still shows the address for a new laptop or a reset browser.

## Template sheet

Wojciech makes it once: new sheet → Apps Script → paste `Code.gs` → save, **do not deploy** → share as
"Każdy, kto ma link — Przeglądający" (the template holds no data) → link with `/edit…` replaced by `/copy`.
When `Code.gs` changes, the template is updated too (earlier copies keep their old code until someone pastes the
new one and deploys a new version). The guide shows the template path only once the link is filled in
(one constant in `INSTRUKCJA.html`); the paste-code path stays as the alternative.

## Guide and README (Polish)

Step 3: "Sposób A — z szablonu" (when the link exists) and "Sposób B — wklej kod"; no-Google-account line.
Step 4: setup screen instead of editing `config.js` (config.js kept as a short "inny sposób").
Step 5: also check that the Panel tab appeared with the address in B8.
Step 6: `Ctrl + Shift + U`; after the event use `USUŃ DANE GRACZY Z LAPTOPA` + delete CSV files.
Step 7: Panel tab on the phone. Troubleshooting: new status text, ⚙ button, where to find a lost address
(Panel B8, or Apps Script → Wdróż → Zarządzaj wdrożeniami).

## Non-goals

No separate admin website, no login, no game on phones, no change to gameplay, scoring, the `Wyniki` columns,
or the public `doGet` reply.

## Left to the builder

Exact styling of the overlay (reuse the old modal's look from the original file), column widths on the Panel,
and file split (pure logic in `js/scores.js` so it can be tested; screen wiring in a new `js/admin.js`).
