# ESKA WINTER PATROL — website, Android tablet app, admin panel, try limit, harder game, quiz — design

Date: 2026-12-07. Supersedes `2026-12-06-setup-screen-and-panel-design.md` (never built).

> **Changes decided by Wojciech after approval (2026-12-08):**
> - **No Android app.** The tablet at the stand opens the website in Chrome ("once we have public page on github
>   we don't need it actually … we can delete it to simplify"). Everything below about the APK, its build, signing
>   key, pad bridge and app start screen is dropped; the tablet sections of the guides describe Chrome instead.
>   Bundled fonts stay (the laptop folder works offline and the site does not wait on Google Fonts).
> - **Hosting (Q13 a) stands:** the repo is public and Pages is on, but the repo was renamed — the address is
>   `https://wojciechtusz.github.io/eska-winter-patrol-2027-game/`.
> - **The sheet address** in `js/config.js` is Hubert's own sheet, committed on `main` with Wojciech's OK.

## Why

Hubert (the game's owner, working with Radio ESKA) wants the snowboard game to become a proper contest:
played at events on an **Android tablet** (the main place players play) and on the laptop + TV, and also
**embedded on ESKA's website** for phones and computers, with **one shared contest** and prizes. Each phone
number gets a limited number of tries. He wants **one admin panel** to run it all, including the instruction
steps. The game must be harder over time (today a player can ride along the edge forever), it gets a new name,
**ESKA WINTER PATROL**, and the separate ESKA quiz (`quiz.txt`, Dolny Śląsk × Radio ESKA) joins the project.

Wojciech relays the requests; the people running it day to day are not developers, so every operating step
must be doable from the admin panel or a Polish step-by-step guide.

## Decisions (question rounds, 2026-12-07)

| # | Decision |
|---|---|
| Q1 a | One contest: results from website, tablet and laptop go to the same sheet and the same TOP 5, with a column saying where each came from. Server-side score checks, because public web scores can be faked. |
| Q2 a | **5 tries per phone number for the whole contest** (number set in the panel). A try counts when a run **starts**. Hubert can reset a number. With no internet at a stand, the game still runs and counts tries on the device, syncing later. |
| Q3 yes | Phone is **required** and must be a **Polish mobile number** (9 digits, optional `+48`). No SMS verification; staff check the number when handing out a prize. |
| Q4 | ESKA's website team needs **iframe code** to paste. |
| Q5 b | The tablet runs a **real Android app (APK), installed by hand**. |
| Q6 | Pad keeps working (tablet and laptop). **Touch buttons appear when no pad is connected.** The laptop + TV setup stays. |
| Q7 | The admin panel manages **both** the setup/operating guide steps and the how-to-play text players see. |
| Q8 a | The admin panel opens only for **Google accounts Hubert adds**. Yesterday's setup-screen/Panel-tab design is dropped. |
| Q9 (rec accepted) | A typical run: **~60–90 s for an average player, 3 min+ for a good one**. Levels every ~20 s: faster, denser, narrower gates, then moving hazards, with a `POZIOM N!` banner. |
| Q10 a (rec accepted) | The quiz becomes part of this project: same site and sheet, name + phone + try limit, questions edited in the panel, reward codes the panel can check. |
| Q11 (changed 2026-12-07) | **Colours stay exactly as they are** (Wojciech, during stage 1 — replaces the accepted yellow/black restyle). Only the name changes. |
| Q12 a | Backend stays **Google Sheet + Apps Script**, hardened for load (cache for TOP 5, little work per save). |
| Q13 a | **This repo becomes public**; the website is hosted on **GitHub Pages**. |
| Q14 a | The APK has **the game inside** (works when Wi-Fi drops), is **built by GitHub in the cloud** and downloaded from the repo's Releases page. Pad buttons are passed to the game by the app itself. |
| Q15 yes | The tablet app opens on a screen with **two tiles: ESKA WINTER PATROL and QUIZ**. On the website the quiz has its own embed code. |
| Q16 | The quiz has its **own try limit**, separate from the game. |
| Q17 | **The embed code goes to ESKA only after stage 3** (try limit and score checks live). Event, go-live and contest-end dates are not known yet. |
| Q18 | Website traffic: **a regular page, no on-air "play now" push** (taken as the recommended case; see Constraints). |
| Q19 a | Results enter the TOP 5 at once; Hubert can **hide any result** (cheats, rude names) with one click in the panel, and **checks winners before prizes**. No server re-run of games. |
| Q20 | **One TOP 5 place per phone number.** Quiz: **only the first passing round per phone gets a reward code.** Website winners are **called by ESKA** on their number; the code is the proof. |
| Q21 | A required **"Akceptuję regulamin" tick box**, saved with each try; ESKA provides the rules link and privacy text (editable in the panel). |
| Q22 | Tablet and pad models unknown yet; **test on the real devices as soon as stage 2 produces an APK**. |
| Q23 (2026-12-07, after stage 1 review) | **Same slope on every device**: the playable slope has one fixed size, scaled to fit the screen; spare space shows forest (landscape sides) or holds the HUD and touch buttons (portrait). Makes the shared TOP 5 fair — a bot scored ~108k on a phone, ~42k on a laptop and ~22k on a wide TV with full-width slopes. |

## Goals

- One contest across website, tablet and laptop; one TOP 5; every result in the sheet with its source.
- A phone number can start at most N runs of the game and M rounds of the quiz per contest (N = M = 5 by
  default), enforced by the sheet.
- Impossible scores sent straight to the sheet don't reach the TOP 5; believable fakes can be hidden by Hubert
  in one click, and winners are checked before prizes (Q19).
- The game plays well on a phone (portrait, touch), a computer (keyboard/pad), the tablet (pad or touch) and
  the laptop + TV (pad/keyboard).
- No effortless play: riding along the edge, standing still or mashing jump loses lives quickly and doesn't
  out-score normal play.
- Hubert runs the contest from a panel on his phone or computer: results, tries, new contest, texts, quiz
  questions, instructions, embed codes, APK link, stand devices.
- Installing and updating the tablet app is a written, step-by-step procedure in Polish.

## Non-goals

- SMS or any other phone verification.
- Google Play listing; PWA/offline install of the website.
- Any backend other than Apps Script; any login other than Google accounts.
- Rate-limiting by IP (Apps Script can't see it) or bot detection.
- Re-running games on the server to prove a score (Q19 c); scores that are believable but fake are handled by
  Hubert hiding them and checking winners.
- Leaderboards per source or per day; contest history views beyond archived sheet tabs.
- Deleting a single player's data from the panel (Hubert deletes rows in the sheet by hand).

## Anti-goals (a failure even if it "works")

- Phone numbers visible to players, on the website, in the APK, in the repo, or in anything `doGet` returns
  without panel access.
- A player able to change where results go, or to reach the panel.
- A tablet update that silently loses unsent results.
- A stand that stops working because Wi-Fi dropped.
- Instructions only a developer could follow.

## Constraints

- **Apps Script limits.** About 30 requests run at the same moment for one script; writes are serialized by a
  lock. Design target: events plus steady website traffic, up to a few thousand runs a day and short bursts of a
  few starts per second. Per Q18, ESKA does not run an on-air "play now" push to a mass audience; if that
  changes, revisit Q12 (database service) before that campaign. To keep idle page views off the script, **the
  embed sends nothing to the sheet until a player presses play** (no `config` or TOP 5 request on page load in
  embed mode; the TOP 5 loads when the menu opens).
- **Every Code.gs change needs a redeploy** ("Zarządzaj wdrożeniami → Edytuj → Nowa wersja") of both
  deployments (game API and panel), done by whoever owns the sheet. The guide must say so.
- **No Android tools on Wojciech's Mac** (no Java, no Android SDK): the APK is built only by GitHub Actions.
- **The APK must always be signed with the same key**, or Android refuses to install an update over the old
  app, and uninstalling first wipes the app's storage — including unsent results.
- **The repo will be public**: no secrets in it (signing key lives in GitHub Actions secrets), no real phone
  numbers, no CSV backups. Check the git history before switching to public.
- The double-click folder (`file://`) keeps working as a backup on the laptop: classic `<script>` files, no ES
  modules, no service worker, no build step for the game itself.
- **Keep existing browser storage keys** (`retro_snowboard_*`) so a laptop with queued results doesn't lose them
  after the update.
- Fonts must work offline in the APK: bundle Press Start 2P, VT323 and Inter (all OFL) instead of Google Fonts.
  The quiz must stop depending on the Tailwind CDN.

## Approaches considered

**Backend (Q12).** (a) Extend the Google Sheet + Apps Script — **chosen**: free, Hubert already uses the sheet,
Google login for the panel; ceiling of ~30 simultaneous requests. (b) Supabase — scales to on-air rushes, but a
new account to own, possible monthly cost, separate logins, results only reach the sheet by export, ~1.5–2× the
work.

**Website hosting (Q13).** (a) Public repo + GitHub Pages — **chosen**, free, nothing secret in the repo.
(b) Private repo + Cloudflare Pages — one more account. (c) GitHub Pro, $4/month.

**Tablet app (Q5, Q14).** Installable website (PWA) — rejected by Hubert in favour of a real app. Google Play —
developer account and weeks of review. **APK with the game inside, built by GitHub Actions — chosen**: works
offline; update = install the new APK over the old one. APK that only opens the website full screen (Trusted Web
Activity) — needs internet to start and its own domain (asset-links file at the domain root, impossible on a
`github.io/<repo>` path).

**App wrapper (Claude's call).** A small hand-written Android project (one WebView activity, `androidx.webkit`
`WebViewAssetLoader` serving the bundled files from `https://appassets.androidplatform.net/`) instead of
Capacitor: we need custom native code for the pad either way, and this avoids an npm/Capacitor toolchain.

**Quiz anti-cheat (Claude's call).** Answers stay in the quiz page so feedback after each answer is instant.
Someone reading them from the page gains nothing over googling the answers. What matters is enforced by the
sheet: the try limit, the sheet re-grading the submitted answers, and reward codes that are only valid once the
sheet has accepted a passing round.

## Design

### Stage order

Built and shipped in four stages, each usable on its own:

1. **Game changes** — name and look, edges, difficulty, phone format (laptop flow as today).
2. **Website and tablet app** — public repo, GitHub Pages, embed code, phone/desktop layout, touch/pad
   switching, APK build and install guide.
3. **Tries, score checks, admin panel** — new Apps Script API, stand devices, panel.
4. **Quiz** — moved into the project, connected to the sheet and panel, tile on the tablet.

Stage 3 changes the API the game calls, so the game update in stage 3 and the Code.gs redeploy must go out
together (the guide says in which order).

**Go-live (Q17):** the website exists from stage 2 (needed for testing on phones), but its address and the embed
code are not handed to ESKA until stage 3 is live — before that the public site would run the prize contest
with no try limit or score checks. No dates are fixed yet; if an event date arrives before stage 3 is ready,
the tablet/laptop can run stage 2 at a staffed stand (staff watch who plays).

---

### Stage 1 — game changes

**Name and look.** `ESKA WINTER PATROL` everywhere players or operators see the name: `<title>`, menu title,
game-over screen, Code.gs header comment, guide, README, CSV file name. Subtitle under the title: builder's call
(e.g. `★ RADIO ESKA ★`). **Colours stay exactly as they are** — no palette change, no restyle (Q11). Storage
keys keep their old names.

**No safe lane (corners).** Today obstacles never spawn within 75 px of an edge while the rider can ride 34 px
from it. Fix:
- Obstacles, ramps, gates and stars spawn across the full width the rider can reach.
- A **tree line along both edges**: trees in the outer edge zone, close enough together that riding in that zone
  crashes into one within a few seconds. Visually it reads as the slope's border.
- From level 2 a share of obstacles spawns **in the rider's current lane** (rising with level), so no lane is
  safe for long, including the middle.
- Acceptance: a rider pressed against either edge loses all 3 lives in under ~15 s at level 1; a rider with no
  input at all loses all lives in under ~25 s.

**No jump-mashing (found in review, Claude's call under Hubert's "no effortless runs").** Today the rider can
jump again the moment they land (`js/game.js` `triggerJumpOrTrick`), stays above obstacle height (z ≥ 34) about
75% of the time, and 3 tricks per jump at combo x10 give ~20,000 points per second. Fix:
- A short pause after landing before the next jump from the ground (tunable; ~0.6 s as a start).
- A jump from the ground is a small hop: at most **one trick**, worth less; the full **3-trick chain needs a
  ramp** launch.
- Combo still caps at x10, but tricks from ground hops don't raise it (gates, ramps and clean ramp landings do).
- Acceptance: holding or mashing jump with no steering scores less than a normal run of the same length and
  loses all lives in under ~25 s.

**Difficulty (Q9).** Levels advance every ~20 s of play (`POZIOM N!` banner with a sound, level shown in the
HUD). Each level raises speed and obstacle density and narrows gates; from level 3 moving hazards appear (e.g.
a skier crossing the slope sideways); the share of in-lane obstacles grows. Speed and density are capped so the
game stays fair (always a gap you can steer through at the current speed). Difficulty scales with screen width:
a narrow phone in portrait gets fewer obstacles per row, not the same count squeezed in. Tuning target: an
average player finishes in ~60–90 s, a good one lasts 3 min+. Exact numbers are the builder's, set by
playtesting; the curve lives in one table of per-level values so it's easy to retune.

Other scoring rules stay as they are (distance, tuck bonus, ramps, gates, stars, combo up to x10). After tuning,
the builder writes down the **highest points per second** a perfect player could reach at each level; stage 3
uses it for the score check (stored in `Ustawienia`, so it can be loosened if real players get flagged).

**Phone (Q3).** Required. Accepted input: digits, spaces, an optional leading `+48` / `48` / `0048`. After
removing spaces and the prefix it must be exactly 9 digits starting with a Polish mobile prefix (45, 50, 51, 53,
57, 60, 66, 69, 72, 73, 78, 79, 88). Stored and sent as the 9 digits (the sheet shows them as `600 123 456`).
Messages: empty → `PODAJ NUMER TELEFONU`; wrong → `PODAJ POLSKI NUMER KOMÓRKOWY (9 CYFR)`. The on-screen
keyboard keeps ignoring letters in the phone field. The consent line under the field becomes editable text from
the panel in stage 3 (until then: today's wording).

**Rules tick box (Q21).** Under the phone field: `☐ AKCEPTUJĘ REGULAMIN` (with the rules link when one is set,
opened in a new tab; not clickable on the stand devices, where the text is shown on request instead). Required to
start: `ZAAKCEPTUJ REGULAMIN, ABY ZAGRAĆ`. Reachable and toggled with the pad (it joins the menu's pad
navigation, `[A]` toggles), keyboard and touch. Cleared for each new player. From stage 3 it is sent with
`start` and saved in `Próby`.

---

### Stage 2 — website and tablet app

**Public repo and hosting (Q13).** Before switching the repo to public: scan the git history for real phone
numbers, real Apps Script addresses and CSV files. Switching to public is done by Wojciech (or with his explicit
OK at that moment). GitHub Pages is published by a GitHub Actions workflow that copies **only the public files**
(game, quiz from stage 4, launcher, fonts, embed help page) — not `tests/`, `docs/`, `apps-script/`.
Address: `https://wojciechtusz.github.io/eska-winter-patrol-2027-game/` (can move to Hubert's account later; the embed
code and app would then need the new address).

**The sheet address** lives in `js/config.js`, committed, used by the website, the APK and the folder alike
(it's visible to any visitor anyway; the server checks are what protect the contest).

**Embed code (Q4).** Two snippets, given in the guide and in the panel (stage 3): game and quiz (stage 4).
Shape (builder finalises):

```html
<div style="max-width:1100px;margin:0 auto">
  <iframe src="https://wojciechtusz.github.io/eska-winter-patrol-2027-game/?embed=1"
          style="width:100%;aspect-ratio:16/10;min-height:520px;border:0"
          allow="fullscreen; gamepad; autoplay" allowfullscreen
          title="ESKA WINTER PATROL"></iframe>
</div>
```

In embed mode on a **phone-sized screen**, the iframe shows a start card (title, short rules, `ZAGRAJ`) that
opens the game full-page in a new tab — iPhones can't make an iframe full screen, and typing into fields inside
a small iframe is clumsy. On larger screens the game plays inside the iframe, with the `PEŁNY EKRAN` button.

**Phone and desktop layout.** The menu works in portrait (fields, TOP 5 and rules stacked, start button
reachable without scrolling on a ~390 × 700 screen). The slope has one fixed size on every device (Q23), scaled
to fit: on landscape screens forest fills the sides, in portrait the HUD sits above the slope and the touch
buttons below it, so every player gets the same reaction distance. On touch devices with no pad, the system keyboard is used for name and
phone (`type="tel"` gives a number pad) and the pad-style on-screen keyboard is hidden. Sound starts on the
first tap (browser rule).

**Pad or touch (Q6).** Touch buttons (◀ ▶ ▼ SKOK) show during a run on touch devices **when no pad is
connected**, and hide as soon as one connects; they come back if it disconnects. Buttons are larger on tablets.
Keyboard and pad work everywhere as today.

**Laptop + TV.** Opens the website address in Chrome, `PEŁNY EKRAN`. The double-click folder stays as a backup.

**Tablet app (Q5, Q14, Q15).**
- Android project in `android/`: one activity, WebView with the game files bundled (copied from the repo at
  build time — one source), `WebViewAssetLoader` origin so storage and requests to the sheet work. Landscape
  only, full screen (system bars hidden), screen kept on, back button doesn't leave the app (goes back to the
  launcher screen).
- **Pad bridge:** the activity receives the pad's key and stick events from Android and passes them to the game
  (a small JS hook the game's input code reads alongside the browser Gamepad API). Same controls as on the
  laptop. Uses Android's standard gamepad key codes and stick axes, so any standard Bluetooth or USB pad works.
  **Must be checked on the real tablet with the real pad as soon as the first APK exists** (Q22; models not
  known yet) — it's the riskiest part, so the plan builds a bare APK with the bridge early in stage 2, before
  the layout work.
- Opens on a **launcher screen** with two tiles, `ESKA WINTER PATROL` and `QUIZ` (quiz tile appears in stage 4),
  and a small version number. Game and quiz have a way back to the launcher (pad B / on-screen `◀ MENU` when not
  in a run).
- Minimum Android version: builder's call (target what a current mid-range tablet runs; at least Android 9).
- **Build:** GitHub Actions builds a signed release APK on a version tag and attaches it to a GitHub Release
  (`eska-winter-patrol-<version>.apk`). The signing key is created once, kept as an Actions secret and backed up
  by Wojciech outside GitHub. Version number in the app = release tag.
- **Install guide (Polish, in INSTRUKCJA and the panel):** allow installs from the browser/Files app, download
  the APK from the Releases page, install, open, pin the app (`Przypinanie aplikacji` in Android settings) so
  players can't leave it. **Update:** first check `NIEWYSŁANE: 0` on the tablet, then install the new APK over
  the old one (never uninstall first).

---

### Stage 3 — tries, score checks, admin panel

#### Sheet tabs

| Tab | Contents |
|---|---|
| `Wyniki` | Existing columns A–F unchanged (`Data i czas, Imię, Telefon, Wynik, Maks. kombo, ID`), new columns appended: `Źródło` (WWW / STOISKO: <device name>), `Czas gry (s)`, `Sprawdzenie` (empty = OK, otherwise e.g. `ZA WYSOKI WYNIK`, `BEZ BILETU`, `PONAD LIMIT`, `UKRYTY` — set by Hubert). Flagged rows don't count for the TOP 5. |
| `Próby` | One row per started run: date, phone (9 digits), game (`GRA` / `QUIZ`), ticket ID, source, rules accepted (`TAK`), finished yes/no, over-limit flag. Tries are counted from here. |
| `Quiz` | Stage 4: date, name, phone, score, passed, reward code, source, ID, check column. |
| `Ustawienia` | Key/value: try limits (game, quiz), contest name, how-to-play lines, consent text, rules (regulamin) link, quiz pass mark and round size, max points per second (advanced). |
| `Instrukcja` | Guide steps: number, title, text, for whom (setup / event day / tablet). |
| `Pytania quizu` | Stage 4: ID, category, illustration (from the quiz's built-in list), question, A, B, C, correct, explanation, active. |
| `Urządzenia` | Stand devices: name, key, created, last seen, active. |

The panel is the normal way to change these; the tabs stay readable in Sheets.

#### Game ↔ sheet API (deployment 1: "Wykonaj jako: Ja", "Kto ma dostęp: Każdy")

All `POST` bodies are `text/plain` JSON (no CORS preflight), as today.

- **`start`** `{type, game: 'GRA'|'QUIZ', name, phone, acceptedRules, source, deviceKey?}` — refused without
  `acceptedRules: true` (Q21). Under the lock: normalise the
  phone, count this phone's tries for this game in `Próby`; if at the limit →
  `{status:'limit', used, limit}`; else add a `Próby` row and return
  `{status:'ok', ticket, remaining}` (for the quiz also the round's question IDs, stage 4). The game shows
  `PRÓBA 2 Z 5` before the run and `WYKORZYSTANO WSZYSTKIE PRÓBY (5)` when refused.
- **`result`** `{type, ticket?, id, name, phone, score, maxCombo, durationSec, source, deviceKey?}` — dedupe by
  `id` as today. With a valid, unused ticket: elapsed time = now − ticket start (server clock); if the score is
  above `maxPointsPerSecond × elapsed × safety margin` → row written with `Sprawdzenie = ZA WYSOKI WYNIK`.
  Ticket marked used.
- **Stands offline (Q2).** When `start` can't reach the sheet (timeout ~4 s) and the device is a registered
  stand (has a valid device key stored), the run is allowed: the device counts tries for that phone locally
  (together with the last count it got from the sheet) and refuses at the limit. The result and its try are sent
  later with the device key; the sheet records the try, checks the score against the reported duration, and
  writes `PONAD LIMIT` if the phone had already used its tries. **The website never plays offline**: no ticket →
  `BRAK POŁĄCZENIA — SPRÓBUJ ZA CHWILĘ`.
- A result without a ticket and without a valid device key → written with `BEZ BILETU`, not in the TOP 5.
- **`config`** (GET) — public settings: limits, texts, rules link, quiz questions with answers (stage 4). The game
  loads it at start and keeps the last copy for offline use.
- **TOP 5** (GET) — names and scores only, **one place per phone number** (Q20; the name shown is the one used
  with that phone's best score; today's grouping by name + phone goes away, in the game's local fallback too).
  Served from a script cache, rebuilt from the sheet on each accepted result and at least every 60 s, so rows
  Hubert hides or edits by hand drop out within a minute; reads otherwise don't touch the sheet.
- Phone numbers never appear in any response.

**Stand devices.** The panel creates a device (name, e.g. `Tablet 1`) and shows a short key (e.g.
`K7QM-4TZP`). On the tablet/laptop a hidden **stand settings** screen (laptop: `Ctrl + Shift + U`; tablet: five
taps on the version number on the launcher) takes the key, and also shows `NIEWYSŁANE: N`, `WYŚLIJ TERAZ`,
`POBIERZ KOPIĘ (CSV)` (Ctrl + Shift + E stays) and `USUŃ DANE GRACZY Z URZĄDZENIA` (refused while anything is
unsent; keeps the device key). The key marks the source as `STOISKO: <name>` and allows offline play; a revoked
key stops both.

#### Admin panel (deployment 2)

Served by the same script, deployed separately as "Wykonaj jako: Użytkownik uzyskujący dostęp",
"Kto ma dostęp: Każdy z kontem Google". **Access rule, checked on every panel call:** the signed-in Google
account must be the owner or an editor of the spreadsheet. So "who can use the panel" = "who Hubert shared the
sheet with as Edytor" (Q8). Anyone else, and anyone reaching the panel through deployment 1, gets
`Brak dostępu — poproś właściciela arkusza o udostępnienie`.

Polish, in the game's own colours (Q11: colours stay as they are), works on a phone. Sections:
- **Pulpit:** last contact per stand device and from the website, runs today / total, quiz rounds today / passed,
  TOP 10 with phone numbers (this is where Hubert sees who to call), flagged results count. Each TOP 10 row has
  `UKRYJ` (Q19: cheats, rude names) — sets `UKRYTY` on that result; the TOP 5 updates within a minute.
- **Sprawdź gracza:** search by phone → tries used (game, quiz), all results with play time and source (to judge
  whether a winning score is believable before a prize), quiz codes, flagged rows; `UKRYJ` / `POKAŻ` per result;
  `RESETUJ PRÓBY` for that number (logged in `Próby`).
- **Sprawdź kod:** quiz reward code → valid / invalid, whose, when; `WYDANO NAGRODĘ` marks it as given.
- **Konkurs:** try limits; contest name; `NOWY KONKURS` (double confirmation) archives `Wyniki`, `Próby` and
  `Quiz` as `… – <contest name> <date>` and starts empty ones — fresh TOP 5 and fresh tries.
- **Teksty:** how-to-play lines shown in the game, consent text under the phone field, rules link.
- **Pytania quizu** (stage 4): list, add, edit, deactivate; pass mark and round size.
- **Instrukcja:** all guide steps, viewable and editable (title + text per step, reorder), grouped: setup,
  event day, tablet app. Seeded from `INSTRUKCJA.html`.
- **Osadzanie i aplikacja:** the embed codes to copy; link to the latest APK on the Releases page.
- **Urządzenia:** add, rename, revoke stand devices; their keys.
- Results themselves stay in the sheet (`OTWÓRZ ARKUSZ` link); export is File → Download as today.

**Instructions (Q7), Claude's call:** `INSTRUKCJA.html` keeps only what has to happen *before* the panel exists
(create the sheet, paste the code, two deployments, open the panel) plus a pointer to the panel. Everything after
that — event day, tablet install/update, troubleshooting, embed — lives in the panel's `Instrukcja` section,
seeded with today's guide text, editable by Hubert.

**Setup changes for the operator.** The script becomes two files to paste (`Code.gs` and `Panel.html`) and two
deployments. Yesterday's template-sheet idea is dropped with that design (can come back later).

---

### Stage 4 — quiz

- Moves into `quiz/` (from `quiz.txt`; original committed first as received). Same look (it's already ESKA
  yellow/black). Tailwind CDN replaced by a static stylesheet; fonts bundled.
- **Before the round:** name + phone (same validation and on-screen keyboard as the game, pad and touch),
  then `start` with `game: 'QUIZ'` → its own try limit (Q16), `PRÓBA N Z M`.
- **Questions** come from the `Pytania quizu` tab via `config` (built-in 40 as the fallback when the sheet has
  never been reached). Round size and pass mark from `Ustawienia` (default 10 and 8). The 40 built-in SVG
  illustrations stay; a question picks one by name (generic map scene if none). The per-device "fresh questions"
  rotation stays.
- **Result:** answers sent with the ticket; the sheet re-grades them against the current questions and writes
  the `Quiz` row. **Only the first passing round per phone gets a reward code** (Q20): a random, unguessable
  code (e.g. `ESKA-7KQ2-M9XD`) that becomes valid in the panel once the sheet accepts the round. A later pass
  by the same phone shows `ZALICZONE! KOD NAGRODY DLA TEGO NUMERU ZOSTAŁ JUŻ WYDANY`.
  - Website: the code is shown only after the sheet confirms, with `ZACHOWAJ KOD — ESKA ZADZWONI DO ZWYCIĘZCÓW
    NA PODANY NUMER` (Q20; text editable in the panel).
  - Stand: `POKAŻ TEN EKRAN EKIPIE RADIO ESKA` as today. Offline: the code is shown at once with
    `KOD ZOSTANIE ZAREJESTROWANY PO POŁĄCZENIU`; if the sheet later finds an earlier pass for that phone, the code
    is recorded as `DUPLIKAT` (invalid in `Sprawdź kod`). Staff check the code in the panel before handing over a
    prize.
- Website: own page and embed code. Tablet: second tile on the launcher.
- The old guessable code formula and the `RESETUJ PULĘ` button visible to players are removed (pool reset moves
  to stand settings).

---

### Testing

- Node tests (no dependencies), extending today's: phone validation (accepted/refused examples incl. prefixes),
  difficulty table (monotonic, capped), spawn rules (edge zone always gets trees; no spawn outside reachable
  area), jump rules (pause after landing, one trick per ground hop), Code.gs against the mocked
  Sheets/Lock/Cache services: try counting and limit per game, `start` refused without accepted rules, ticket
  single use, score check, offline stand results, `PONAD LIMIT`, `BEZ BILETU`, `UKRYTY` rows out of the TOP 5,
  TOP 5 one place per phone, device key revoke, panel access rule (owner/editor allowed, others and anonymous
  refused), `NOWY KONKURS` archiving, phone never in public responses, quiz re-grading, first-pass-only codes,
  `DUPLIKAT`.
- Simulated runs (headless, game logic only): edge-hugging, no-input and jump-mashing bots meet the acceptance
  times above.
- Fake sheet server updated to the new API, for playing through in a browser.
- Browser checks: phone portrait, tablet landscape, desktop, embed page with the iframe; touch buttons show/hide
  with a pad connect/disconnect.
- APK: built by Actions; installed and played on the real tablet with the real pad by Wojciech/Hubert, including
  an update over an older version with results queued.

## Calls made by Claude (not discussed — check these)

- Jump-mashing fix: pause after landing, one trick per ground hop, 3-trick chains only from ramps, ground hops
  don't raise the combo.
- Tree line along the edges plus obstacles spawning in the rider's lane from level 2.
- Plain Android WebView project instead of Capacitor; minimum Android 9.
- Stand devices with a short key entered on a hidden settings screen — the only way a stand can play offline
  and be named as the source.
- The website never plays offline; without a ticket it asks to try again.
- Quiz answers stay in the page; the sheet re-grades and only then validates the code.
- `INSTRUKCJA.html` shrinks to first-time setup; everything else moves to the panel's editable `Instrukcja`.
- Panel access = editors of the sheet (second deployment, runs as the visiting user).
- Embed on phones opens the game in a new tab; the embed makes no requests until play is pressed.
- TOP 5 cache rebuilt at least every 60 s so hidden rows drop out within a minute.
- Template sheet from the 2026-12-06 design dropped.
- Storage keys keep their `retro_snowboard_*` names.

## Left to the builder

Exact difficulty numbers and hazard types beyond the moving skier; sprite/colour details; how the edge tree line
looks; ticket ID format and cache times; how tries are counted fast in `Próby` (e.g. TextFinder) as long as a
request stays well under a second at ~50,000 rows; panel layout; the stand-settings screen layout; Android
minimum version and project layout; GitHub Actions details; static stylesheet for the quiz; wording of messages
not quoted here (Polish, matching the current style).
