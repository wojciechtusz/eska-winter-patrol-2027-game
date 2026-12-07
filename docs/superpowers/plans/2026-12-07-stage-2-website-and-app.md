# Stage 2 — Website and Tablet App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put ESKA WINTER PATROL on a public website (phone, tablet, desktop, embeddable) and in a signed Android tablet app with pad support, with one fixed-size slope so every device plays the same game.

**Architecture:** The game stays plain classic scripts. Game logic always runs on a fixed 720 × 720 slope (`SLOPE` in `js/rules.js`); the renderer scales it into a screen viewport and paints forest, HUD and touch buttons around it. A small `js/pad.js` reads either the browser Gamepad API or a `window.nativePad` object that the Android app fills from native pad events. A Node script copies an allow-list of public files into a folder that GitHub Pages publishes and the Android build bundles. The Android app is one hand-written Java activity with a WebView served by `WebViewAssetLoader`, built and signed only by GitHub Actions.

**Tech Stack:** HTML/CSS/classic JS, Canvas 2D, Node 22 `node:test` (no dependencies), GitHub Actions (Pages, Android build), Android Gradle Plugin 8 + Java 17, `androidx.webkit`.

**Spec:** `docs/superpowers/specs/2026-12-07-eska-winter-patrol-design.md` — section "Stage 2 — website and tablet app", Constraints, decisions Q4–Q6, Q13–Q15, Q17, Q22, Q23.

## Global Constraints

- Classic `<script src>` files only — no ES modules, no service worker, no build step for the game; `gra.html` opened by double-click (`file://`) keeps working.
- Colours stay exactly as they are (Q11); the start screen (`index.html`) keeps its current look.
- Browser storage keys keep their `retro_snowboard_*` names.
- No secrets in the repo: the signing key, its passwords and any `*.p12` / `*.jks` / `*.keystore` file never get committed. Claude never sees or types the key passwords — Wojciech runs the key commands himself.
- No real phone numbers, no CSV files in the repo. `js/config.js` may hold the real Apps Script address (spec: it is public anyway).
- Switching the repo to public and enabling Pages: only with Wojciech's explicit OK at that moment (Task 10).
- Downloading any file (fonts): ask Wojciech first with name, source and size (Task 8).
- The website address and embed code are **not** handed to ESKA before stage 3 is live (Q17); guides say so.
- Polish guides (`INSTRUKCJA.html`, `README.md`) stay in sync with every user-visible change — each task updates them for its own change.
- Pages address: `https://wojciechtusz.github.io/eska-gra-hubert/`. App id: `io.github.wojciechtusz.eskawinterpatrol`. Minimum Android 9 (API 28). APK name: `eska-winter-patrol-<version>.apk`; version tags `v<major>.<minor>.<patch>`.
- Tests: `node --test "tests/*.test.js"` must stay green after every task.

## Review Focus

- A pad connecting or disconnecting mid-run (Bluetooth drop, pad switched on late): touch buttons appear/disappear without a stuck direction, and a native pad plus a browser pad never both drive the game — Task 1 and Task 5 tests.
- The screen rotating or resizing mid-run (phone rotation, leaving full screen, iframe resize): the run continues unchanged on the same slope, only the viewport moves — Task 4 test.
- The embed running where storage is blocked (third-party iframe, private mode) or the sheet is unreachable: the game still starts and plays, nothing is sent before play is pressed — Task 7 tests.
- The APK started with no internet: launcher, game and fonts all work, results wait in the outbox — Task 8 (fonts) and Task 3 (bundled files) checks, confirmed on the tablet.
- An APK update installed over an older one: same signature and a higher version code, so storage (and unsent results) survives — Task 3 workflow check.

---

### Task 1: Pad module with native bridge (JS side)

**Files:**
- Create: `js/pad.js`, `tests/pad.test.js`
- Modify: `js/input.js` (`pollGamepad` uses `activePad`), `index.html` (launcher pad loop uses `activePad`; adds `<script src="js/pad.js"></script>` before its inline script), `gra.html` (`<script src="js/pad.js"></script>` right before `js/input.js`), `tests/smoke.test.js` (`SCRIPT_ORDER` for `gra.html` gets `js/pad.js` before `js/input.js`)

**Interfaces:**
- Produces (global, classic script):
  - `window.nativePad` — set only by the Android app: `{ connected: boolean, id: string, buttons: boolean[17], axes: number[4] }`, button indices in the W3C standard-gamepad order (0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 SELECT, 9 START, 10 L3, 11 R3, 12 up, 13 down, 14 left, 15 right, 16 home).
  - `activePad(browserPads, nativePad) -> { id, buttons: [{ pressed }], axes: number[] } | null` — the native pad when `nativePad && nativePad.connected`, else the first connected browser pad, else `null`. Never both.
  - `readPad() -> same` — `activePad(navigator.getGamepads ? navigator.getGamepads() : [], window.nativePad)`.

- [ ] **Step 1: Write the failing tests** in `tests/pad.test.js` (load `js/pad.js` in a `vm` context with a fake `navigator`):

```js
test('the native pad wins over a browser pad, so the game is never driven twice', () => {
    const browser = { id: 'X', connected: true, buttons: [{ pressed: true }], axes: [0, 0] };
    const native = { connected: true, id: 'Tablet pad', buttons: [false, true], axes: [0.5, 0, 0, 0] };
    const pad = c.activePad([browser], native);
    assert.equal(pad.id, 'Tablet pad');
    assert.equal(pad.buttons[0].pressed, false);
    assert.equal(pad.buttons[1].pressed, true);
    assert.deepEqual(pad.axes, [0.5, 0, 0, 0]);
});
test('a browser pad is used when no native pad is connected', () => {
    const browser = { id: 'X', connected: true, buttons: [], axes: [] };
    assert.equal(c.activePad([null, browser], { connected: false, buttons: [], axes: [] }).id, 'X');
    assert.equal(c.activePad([null, browser], undefined).id, 'X');
});
test('no pad at all gives null', () => {
    assert.equal(c.activePad([], null), null);
    assert.equal(c.activePad([{ id: 'gone', connected: false, buttons: [], axes: [] }], null), null);
});
```

- [ ] **Step 2: Run** `node --test tests/pad.test.js` — Expected: FAIL (`activePad` is not defined).
- [ ] **Step 3: Implement** `js/pad.js`; switch `pollGamepad` in `js/input.js` and the launcher loop in `index.html` to `readPad()`. The launcher tracks the previous state per pad id instead of `pad.index`. The `gamepadconnected` badge text stays; `pollGamepad` already sets the badge when a pad is active, which now covers the native pad too.
- [ ] **Step 4: Run** `node --test "tests/*.test.js"` — Expected: PASS (smoke order updated).
- [ ] **Step 5: Commit** — `feat: one pad reader for browser and native pads`

---

### Task 2: Public file list and site build

**Files:**
- Create: `tools/public-files.js`, `tools/build-site.js`, `tests/public-files.test.js`, `tests/public-safety.test.js`
- Modify: `.gitignore` (add `*.p12`, `*.jks`, `*.keystore`, `*.pem`, `_site/`, `android/app/src/main/assets/www/`, `android/**/build/`, `android/.gradle/`)

**Interfaces:**
- Produces:
  - `PUBLIC_PATHS` = `['index.html', 'gra.html', 'regulamin.html', 'osadz.html', 'css', 'js', 'fonts', 'quiz']` (paths that do not exist yet are skipped, so the list can name files later tasks add).
  - `listPublicFiles(root: string) -> string[]` — repo-relative POSIX paths of every file under `PUBLIC_PATHS`, sorted.
  - CLI: `node tools/build-site.js <outDir>` — empties `<outDir>`, copies `listPublicFiles(repoRoot)` into it keeping paths, prints the count. Used by Pages (Task 10) and the APK (Task 3).

- [ ] **Step 1: Write the failing tests.** `tests/public-files.test.js`:
  - `listPublicFiles` contains `index.html`, `gra.html`, `regulamin.html`, `js/game.js`, `css/style.css`.
  - It contains nothing under `tests/`, `docs/`, `apps-script/`, `android/`, `tools/`, `static-files-info/`, `.claude/`, `.github/`, and not `README.md` or `INSTRUKCJA.html`.
  - Every `src`/`href` that `gra.html` and `index.html` load locally (scripts, stylesheets, links to `.html` pages) is in the list.
  - Running `build-site.js` into a temp dir (`fs.mkdtempSync`) produces exactly the listed files.

  `tests/public-safety.test.js` (reads `git ls-files`):
  - No tracked `*.csv`, `*.p12`, `*.jks`, `*.keystore`, `*.pem`.
  - `.gitignore` contains `*.p12`, `*.jks`, `*.keystore`, `*.pem`.
  - No tracked text file contains a Polish mobile number other than the fake examples `600 100 200`, `600 123 456`, `600100200`, `600123456`, `+48 600 100 200` — pattern: 9 digits starting with a mobile prefix from `POLISH_MOBILE_PREFIXES`, optionally spaced `3-3-3` or with `+48`/`0048`. Skip `static-files-info/` only if Wojciech confirms its numbers are ESKA's published business contacts (record the ruling).
  - `https://script.google.com/macros/s/` appears in no tracked file except `js/config.js`.
- [ ] **Step 2: Run** `node --test tests/public-files.test.js tests/public-safety.test.js` — Expected: FAIL (`tools/public-files.js` missing; `.gitignore` lacks the key patterns).
- [ ] **Step 3: Implement** both tools and the `.gitignore` lines. If the safety test finds a real number or address in a tracked file, stop and show Wojciech the file and line (never paste the number into chat or a commit message).
- [ ] **Step 4: Run** `node --test "tests/*.test.js"` — Expected: PASS.
- [ ] **Step 5: Commit** — `feat: public file list and site build for Pages and the app`

---

### Task 3: Android app, signing and build workflow (bare APK first)

**Files:**
- Create: `android/settings.gradle`, `android/build.gradle`, `android/gradle.properties`, `android/app/build.gradle`, `android/app/proguard-rules.pro` (empty), `android/app/src/main/AndroidManifest.xml`, `android/app/src/main/java/io/github/wojciechtusz/eskawinterpatrol/MainActivity.java`, `android/app/src/main/java/io/github/wojciechtusz/eskawinterpatrol/PadBridge.java`, `android/app/src/main/res/values/strings.xml` (`app_name` = `ESKA Winter Patrol`), `android/app/src/main/res/mipmap-*/ic_launcher.png` (simple generated icon, existing colours), `.github/workflows/android.yml`, `tests/android.test.js`
- Modify: `README.md` ("Dla programistów": how the APK is built and how to make the signing key — exact commands below)

**Interfaces:**
- Consumes: `tools/build-site.js` (Task 2), `window.nativePad` shape (Task 1).
- Produces: app loads `https://appassets.androidplatform.net/assets/www/index.html`; user agent ends with ` EskaWinterPatrolApp/<versionName>` (Task 9 reads it); Android back button loads `index.html` when not already on it, and does nothing there.

- [ ] **Step 1: Write the failing test** `tests/android.test.js` (static checks — the real build runs in Actions):
  - `AndroidManifest.xml` has `android:screenOrientation="sensorLandscape"` and the `INTERNET` permission; no other permissions.
  - `app/build.gradle` has `minSdk 28`, `applicationId "io.github.wojciechtusz.eskawinterpatrol"`, a `release` signing config that reads `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` from the environment with `storeType "pkcs12"`, and `versionCode`/`versionName` from Gradle properties `appVersionCode`/`appVersionName`.
  - `PadBridge.java` maps every index 0–16 of the standard order (Task 1) — assert each `KEYCODE_BUTTON_A`→0, `KEYCODE_BUTTON_B`→1, `KEYCODE_BUTTON_X`→2, `KEYCODE_BUTTON_Y`→3, `KEYCODE_BUTTON_L1`→4, `KEYCODE_BUTTON_R1`→5, `KEYCODE_BUTTON_L2`→6, `KEYCODE_BUTTON_R2`→7, `KEYCODE_BUTTON_SELECT`→8, `KEYCODE_BUTTON_START`→9, `KEYCODE_BUTTON_THUMBL`→10, `KEYCODE_BUTTON_THUMBR`→11, `KEYCODE_DPAD_UP`→12, `KEYCODE_DPAD_DOWN`→13, `KEYCODE_DPAD_LEFT`→14, `KEYCODE_DPAD_RIGHT`→15, `KEYCODE_BUTTON_MODE`→16 appears as a mapping line.
  - `.github/workflows/android.yml` runs `node tools/build-site.js android/app/src/main/assets/www`, uses Java 17, passes `-PappVersionCode=${{ github.run_number }}` and `-PappVersionName` from the tag without the `v` (or `0.0.<run_number>-test` for a manual run), and names the file `eska-winter-patrol-<version>.apk`.
- [ ] **Step 2: Run** `node --test tests/android.test.js` — Expected: FAIL (files missing).
- [ ] **Step 3: Implement the project.**
  - `MainActivity` (plain `android.app.Activity`): `WebView` with JavaScript and DOM storage on, `setMediaPlaybackRequiresUserGesture(false)`; `WebViewClient.shouldInterceptRequest` → `WebViewAssetLoader` (`/assets/` handler); immersive full screen (hide system bars, swipe shows them briefly); `FLAG_KEEP_SCREEN_ON`; user agent suffix; back → `index.html` rule above; on `onPageFinished` re-send the current pad state.
  - `PadBridge`: handles `dispatchKeyEvent` for events from `SOURCE_GAMEPAD`/`SOURCE_DPAD`/`SOURCE_JOYSTICK` and `onGenericMotionEvent` for `SOURCE_JOYSTICK` — `AXIS_X`, `AXIS_Y` → `axes[0..1]`, `AXIS_Z`, `AXIS_RZ` → `axes[2..3]`, `AXIS_HAT_X/Y` → buttons 14/15/12/13 (±0.5), `AXIS_LTRIGGER` or `AXIS_BRAKE` > 0.5 → button 6, `AXIS_RTRIGGER` or `AXIS_GAS` > 0.5 → button 7. After each change it runs `evaluateJavascript("window.nativePad=" + json + ";", null)`; `connected` follows `InputManager` device added/removed for gamepad devices. Pad events are consumed (not passed on), so the WebView never also sees them as keys.
  - Gradle: AGP `8.7.x`, `compileSdk 35`, `targetSdk 35`, dependency `androidx.webkit:webkit:1.12.1`; no Gradle wrapper jar (Actions installs Gradle `8.10.2` with `gradle/actions/setup-gradle`).
  - Workflow `android.yml`: on `push: tags: ['v*']` and `workflow_dispatch`. Steps: checkout → setup-node 22 → build site into assets → setup-java temurin 17 → setup-gradle → decode secret `ANDROID_KEYSTORE_BASE64` to `$RUNNER_TEMP/release.p12` → `keytool -list -storetype pkcs12` sanity check → `gradle -p android assembleRelease` → rename to `eska-winter-patrol-<version>.apk` → manual run: upload as artifact; tag: `gh release create <tag> <apk> --generate-notes`. Fail with a clear message when a secret is missing.
- [ ] **Step 4: Run** `node --test "tests/*.test.js"` — Expected: PASS. Commit — `feat: Android tablet app with pad bridge, built by GitHub Actions`.
- [ ] **Step 5: STOP for Wojciech — signing key.** He runs, on his Mac (no Java needed), and keeps `eska-release.p12` plus its password in a safe place outside GitHub:

```bash
openssl req -x509 -newkey rsa:4096 -sha256 -days 10950 -nodes -subj "/CN=ESKA Winter Patrol" -keyout eska-key.pem -out eska-cert.pem
openssl pkcs12 -export -inkey eska-key.pem -in eska-cert.pem -name eska -out eska-release.p12
base64 -i eska-release.p12 | gh secret set ANDROID_KEYSTORE_BASE64
gh secret set ANDROID_KEYSTORE_PASSWORD
gh secret set ANDROID_KEY_ALIAS --body eska
rm eska-key.pem eska-cert.pem
```

  A manual run needs the workflow on the default branch: merge Tasks 1–3 into `main` locally, push `main` only with Wojciech's OK, then `gh workflow run android.yml`. Expected: green run, artifact `eska-winter-patrol-0.0.<n>-test.apk`. If `keytool` rejects the file, re-export with `-keypbe AES-256-CBC -certpbe AES-256-CBC` and record a ruling.
- [ ] **Step 6: Tablet check (Q22, Wojciech, asynchronous).** Install the test APK on the tablet, pair the pad, and check: start screen opens; pad moves the tile choice and [A] opens the game; in the game menu the pad types, reaches the tick box and START; in a run left/right/jump/tuck work; back button returns to the start screen; switching Wi-Fi off and reopening still shows the start screen. Record the result in the ledger; keep going with Task 4 while waiting. Any pad finding becomes a fix in `PadBridge` with its test line in Step 1.

---

### Task 4: Same slope on every screen (Q23)

**Files:**
- Modify: `js/rules.js` (`SLOPE`, `slopeViewport`), `js/game.js` (logic on `SLOPE`; screen size separate), `js/render.js` (viewport transform, side forest, screen-space HUD), `tests/helpers/game-sandbox.js` (window size ≠ slope size), `tests/rules.test.js`, `tests/game.test.js`, `INSTRUKCJA.html`/`README.md` (one line: the slope is the same size everywhere)

**Interfaces:**
- Produces:
  - `SLOPE = { width: 720, height: 720 }`.
  - `slopeViewport(screenW, screenH, touchButtons) -> { scale, x, y, w, h, hudTop }`: `hudTop = 150` and the bottom band `= touchButtons ? 120 : 0` are reserved when the screen is portrait (`screenH > screenW`) or when the unreserved scale would be below `0.9`; otherwise both are `0` (HUD overlays the top of the slope as today). `scale = min(screenW / 720, availableH / 720)`; the slope is centred horizontally and vertically inside the available band.
  - In `game.js`: `width === SLOPE.width` and `height === SLOPE.height` always (every rule keeps using them); new globals `screenW`, `screenH`, `view` (the `slopeViewport` result), recomputed on `resize` and whenever `touchButtonsShown` (Task 5; default `false`) changes. `resizeCanvas` sizes the canvas to the screen and never moves the rider or obstacles.
- [ ] **Step 1: Write the failing tests.**

```js
test('slopeViewport fits the same slope on every screen', () => {
    const v = (w, h, t) => c.slopeViewport(w, h, t);
    assert.deepEqual(pick(v(1280, 720, false)), { scale: 1, x: 280, y: 0, hudTop: 0 });
    assert.deepEqual(pick(v(1920, 1080, false)), { scale: 1.5, x: 420, y: 0, hudTop: 0 });
    assert.deepEqual(pick(v(1280, 800, true)), { scale: 800 / 720, x: 240, y: 0, hudTop: 0 });
    const phone = v(390, 844, true); // portrait: HUD above, touch buttons below
    assert.equal(phone.hudTop, 150);
    assert.equal(phone.w, 390);
    assert.equal(phone.y, 150 + (844 - 150 - 120 - 390) / 2);
});
test('every screen plays the same run for the same seed', () => {
    const runs = [[390, 844], [1280, 720], [1920, 1080]].map(([w, h]) => {
        const g = createGameSandbox({ screenW: w, screenH: h, seed: 3 });
        g.start();
        return g.runBot(steeringBot(g), 90);
    });
    assert.deepEqual(runs[1], runs[0]);
    assert.deepEqual(runs[2], runs[0]);
});
test('rotating the screen mid-run keeps the rider and obstacles where they are', () => {
    // run 5 s at 390×844, snapshot player and obstacles, resize to 844×390, step once with dt 0 — same snapshot, new view
});
```

  Replace the old "rider stays on the slope after the screen narrows" test with the rotation test. `createGameSandbox` takes `screenW`/`screenH` (window size) instead of `width`/`height`; existing callers that passed a width only cared about the window, so they move to `screenW`.
- [ ] **Step 2: Run** `node --test tests/rules.test.js tests/game.test.js` — Expected: FAIL (`slopeViewport` missing; runs differ by screen).
- [ ] **Step 3: Implement.** Render order: fill the whole canvas with the snow colour `#f8fbff`; side areas get the existing `drawTree` sprites in two scrolling columns per side (spaced 140 px in screen space, scrolling with `distanceTraveled × scale`); then `ctx.setTransform(scale, 0, 0, scale, x, y)` and draw the slope exactly as today (stripes, trees, rider, particles, floating texts); then reset the transform and draw the HUD and level banner in screen space — HUD bar across the full screen width at `y = 56` (landscape) or in the reserved band (portrait); below 600 px screen width the HUD uses two rows (`GRACZ` + hearts / `WYNIK` + `KOMBO`) at 12 px. Clip slope drawing to the viewport rectangle.
- [ ] **Step 4: Tune** on the fixed slope with the Task 8 playtest script approach (20 seeds, steering bot): adjust only `LEVELS` and the `obstaclesForWidth` reference so the average run is 60–90 s; edge, no-input and mashing acceptance tests stay green. Skiers start at a random x inside the slope (closes the stage 1 minor). Re-record `maxPointsPerSecond` values in the comment. Ledger the before/after averages.
- [ ] **Step 5: Run** `node --test "tests/*.test.js"` — Expected: PASS. Browser check at 1280×720, 1920×1080, 390×844 and 844×390: slope centred, forest at the sides, HUD readable, no console errors.
- [ ] **Step 6: Commit** — `feat: one fixed-size slope on every screen`

---

### Task 5: Touch buttons only without a pad; system keyboard on touch

**Files:**
- Modify: `js/pad.js` (`touchMode`, `touchButtonsVisible`), `js/input.js` (apply classes each poll; clear touch input when buttons hide), `css/style.css` (`.touch-controls.visible`, `body.touch-mode` hides `.virtual-keyboard` and the pad hint; buttons 96 px at `min-width: 768px`), `tests/pad.test.js`, `INSTRUKCJA.html`/`README.md`

**Interfaces:**
- Produces: `touchMode({ coarsePointer, padConnected }) -> boolean` (`coarsePointer && !padConnected`); `touchButtonsVisible({ coarsePointer, padConnected, playing }) -> boolean`; `applyPadState({ padConnected, coarsePointer })` in `js/input.js` (called every poll: sets body/button classes, `touchButtonsShown`, and clears `inputState.touchLeft/Right/Down` when the buttons hide); global `touchButtonsShown` (consumed by Task 4's viewport).
- [ ] **Step 1: Failing tests** in `tests/pad.test.js`: visible only for `{ coarsePointer: true, padConnected: false, playing: true }` (check all 8 combinations); `touchMode` true only for coarse pointer without pad; and "a pad connecting mid-run clears held touch directions" — after `applyPadState` (the function `pollGamepad` calls) switches from touch to pad, `inputState.touchLeft/Right/Down` are `false`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.** `coarsePointer` = `matchMedia('(pointer: coarse)').matches`. In touch mode the name/phone fields take the system keyboard (they are normal inputs; `type="tel"` already gives digits) and the on-screen keyboard is hidden; with a pad they behave as today.
- [ ] **Step 4: Run** all tests — PASS. Browser check: mobile preset shows buttons in a run, hides the on-screen keyboard in the menu; a desktop window shows neither.
- [ ] **Step 5: Commit** — `feat: touch buttons only when no pad is connected`

---

### Task 6: Menu that fits a phone in portrait

**Files:** Modify `css/style.css`, `gra.html` (only if order must change), `INSTRUKCJA.html`/`README.md` if a described screen changes.

- [ ] **Step 1:** Browser check first (it is the test here): at 390×700 with the mobile preset, measure with `getBoundingClientRect()` that `#btnStartGame` bottom ≤ 700 and the TOP 5 panel comes after START; record the failing numbers.
- [ ] **Step 2:** CSS for `max-width: 600px` portrait: one column — title, fields, tick box (with the `REGULAMIN` link), START, then TOP 5 and controls legend below (scrolling allowed only below START); top buttons wrap to one compact row and never cover the title (keep the 2026-12-07 title fix).
- [ ] **Step 3:** Re-measure at 390×700, 360×640 and 768×1024; screenshot each; desktop 1280×720 unchanged. Run all tests — PASS.
- [ ] **Step 4: Commit** — `feat: game menu fits a phone in portrait`

---

### Task 7: Embed mode and the embed help page

**Files:**
- Create: `osadz.html` (Polish help page: the game snippet, a copy button, a live preview iframe, and the warning "Nie przekazuj tego kodu ESCE przed uruchomieniem etapu 3"), `tests/embed.test.js`
- Modify: `js/main.js` (start-up decision), `gra.html` (`#embedCard` overlay: title, three short rules lines, `ZAGRAJ ▶`), `css/style.css`, `INSTRUKCJA.html`

**Interfaces:**
- Produces: `pageStart(search, screenW, screenH) -> 'menu' | 'card-inline' | 'card-newtab'` — `'menu'` without `embed=1`; with it, `'card-newtab'` when `Math.min(screen.width, screen.height) < 600` (phone-sized device), else `'card-inline'`.
  - `'card-inline'`: card shown; `initScores()` is **not** called until `ZAGRAJ`; then the card hides and the menu works as normal.
  - `'card-newtab'`: `ZAGRAJ` opens `gra.html` (no `embed`) in a new tab with `noopener`; the iframe never loads scores.
- Snippet (exact): `<div style="max-width:1100px;margin:0 auto"><iframe src="https://wojciechtusz.github.io/eska-gra-hubert/gra.html?embed=1" style="width:100%;aspect-ratio:16/10;min-height:520px;border:0" allow="fullscreen; gamepad; autoplay" allowfullscreen title="ESKA WINTER PATROL"></iframe></div>` (points at `gra.html`, since `index.html` is now the start screen).
- [ ] **Step 1: Failing tests** in `tests/embed.test.js`:
  - `pageStart('', 1280, 720) === 'menu'`, `pageStart('?embed=1', 1920, 1080) === 'card-inline'`, `pageStart('?embed=1', 390, 844) === 'card-newtab'`, `pageStart('?embed=0', 390, 844) === 'menu'`.
  - Loading the page scripts with `?embed=1` and running `window.onload` makes **no** `fetch` call; after the card's `ZAGRAJ` (inline) the first `fetch` happens.
  - With a `localStorage` getter that throws (blocked storage), `onload` and a full bot run complete without an exception and `createResult` still returns a result.
  - `osadz.html` contains the exact snippet above.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.** Note the sheet is untouched by idle embeds (spec Constraints).
- [ ] **Step 4: Run** all tests — PASS. Browser check: `osadz.html` preview at desktop size plays inside the iframe; at 390×844 `ZAGRAJ` opens a new tab; network panel shows no request to `script.google.com` before `ZAGRAJ`.
- [ ] **Step 5: Commit** — `feat: embed mode and embed help page`

---

### Task 8: Fonts bundled for offline use

**Files:**
- Create: `fonts/PressStart2P-Regular.ttf`, `fonts/VT323-Regular.ttf`, `fonts/Inter-Variable.ttf`, `fonts/OFL-PressStart2P.txt`, `fonts/OFL-VT323.txt`, `fonts/OFL-Inter.txt`, `css/fonts.css`
- Modify: `gra.html`, `index.html`, `regulamin.html`, `osadz.html` (Google Fonts links → `<link rel="stylesheet" href="css/fonts.css">`), `tests/smoke.test.js`

- [ ] **Step 1: Failing test** in `tests/smoke.test.js`: `gra.html`, `index.html`, `regulamin.html`, `osadz.html` contain no `fonts.googleapis.com`/`fonts.gstatic.com` and link `css/fonts.css`; every `url(...)` in `css/fonts.css` points at an existing file in `fonts/`. (`quiz/` is stage 4.)
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: STOP — ask Wojciech** before downloading: the three TTF files and their OFL licence texts from the Google Fonts repository `github.com/google/fonts` (`ofl/pressstart2p`, `ofl/vt323`, `ofl/inter`), about 1 MB in total (state exact sizes from the GitHub listing). After his yes, download, check each file starts with a TrueType header, write `css/fonts.css` (`@font-face` for `'Press Start 2P'`, `'VT323'`, `'Inter'` weight range `100 900`, `font-display: swap`), swap the links.
- [ ] **Step 4: Run** all tests — PASS. Browser check with the network offline (devtools throttling "Offline" after load, then reload from cache is not enough — open via `file://`): text renders in the pixel font with Polish letters.
- [ ] **Step 5: Commit** — `feat: bundle fonts so the app works offline`

---

### Task 9: Start screen in the app; way back from the game

**Files:**
- Create: `js/app.js` (classic script, loaded by `index.html` and `gra.html` before `js/pad.js`)
- Modify: `index.html` (version label; quiz tile hidden in the app until stage 4), `js/input.js` (pad B back rule), `tests/pad.test.js` or new `tests/app.test.js`, `tests/smoke.test.js`, `INSTRUKCJA.html`

**Interfaces:**
- Produces: `appVersionFromUserAgent(ua) -> string | null` (`'... EskaWinterPatrolApp/1.2.0'` → `'1.2.0'`, browsers → `null`); `isApp()`.
- Pad B rule: in the game menu B deletes a character as today; **when both name and phone are empty**, B goes to `index.html`. On the game-over screen B goes to the menu as [A] does.
- [ ] **Step 1: Failing tests:** version parsing (app UA, Chrome UA, empty); "B with empty fields goes to the start screen, B with text deletes" — stub `window.location` and check `href` is set to `index.html` only in the empty case.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** (version shown bottom-right on the start screen, small, existing colours; in the app the quiz tile is hidden and the game tile fills the row — spec: the quiz tile appears in stage 4). **Step 4: Run** — PASS. **Step 5: Commit** — `feat: app version on the start screen and pad B back to it`

---

### Task 10: Pages workflow and going public

**Files:** Create `.github/workflows/pages.yml`; modify `README.md`, `INSTRUKCJA.html` (website address section).

- [ ] **Step 1:** Workflow: on `push` to `main` and `workflow_dispatch`; `permissions: pages: write, id-token: write, contents: read`; `concurrency: pages`; steps: checkout → setup-node 22 → `node tools/build-site.js _site` → `actions/upload-pages-artifact@v3` (path `_site`) → `actions/deploy-pages@v4`.
- [ ] **Step 2:** History check before going public — run and read (don't paste matches into chat if they are real numbers; show file and commit only):

```bash
git log --all --name-only --format='' | grep -E '\.(csv|p12|jks|keystore|pem)$' | sort -u
git log --all -p | grep -nE '(\+48|0048)?[ -]?(45|50|51|53|57|60|66|69|72|73|78|79|88)[0-9][ -]?[0-9]{3}[ -]?[0-9]{3}' | grep -vE '600 ?100 ?200|600 ?123 ?456' | head
git log --all -p | grep -c 'script.google.com/macros/s/'
```

  Expected: no key/CSV files; no phone matches; Apps Script addresses only in `js/config.js` history.
- [ ] **Step 3: STOP — ask Wojciech** for an explicit OK to (a) make `wojciechtusz/eska-gra-hubert` public and (b) set Settings → Pages → Source to "GitHub Actions". He does it himself, or says the executor may run `gh repo edit wojciechtusz/eska-gra-hubert --visibility public --accept-visibility-change-consequences`. Never before that OK.
- [ ] **Step 4:** Ask Wojciech whether the website should save results now; if yes, he gives the Apps Script `/exec` address and it is committed in `js/config.js` (public by design, spec "The sheet address"). After merge to `main` and a green Pages run: open `https://wojciechtusz.github.io/eska-gra-hubert/`, `gra.html` and `osadz.html` in the browser; check start screen → game → play → back; no console errors. Guides get the address with the reminder that it is not handed to ESKA before stage 3.
- [ ] **Step 5: Commit** — `feat: publish the website with GitHub Pages`

---

### Task 11: Polish guides for the website and the tablet

**Files:** Modify `INSTRUKCJA.html`, `README.md`, `tests/smoke.test.js` (guide mentions).

- [ ] **Step 1: Failing test:** `INSTRUKCJA.html` has sections with ids `strona` (website), `tablet` (APK install/update), `osadzanie` (embed); `README.md` has the same three headings; both mention `NIEWYSŁANE: 0` before an update and "nie odinstalowuj".
- [ ] **Step 2: Run** — FAIL. **Step 3: Write** (Polish, step by step, same style as today):
  - **Laptop + TV:** open the website address in Chrome, `PEŁNY EKRAN`; the folder stays as a backup — when replacing the folder with a new version, copy your `js/config.js` over first (stage 1 review gap).
  - **Tablet:** allow installs from the browser/Files app; download `eska-winter-patrol-<wersja>.apk` from the GitHub Releases page; install; open; pin the app (`Przypinanie aplikacji`); pair the pad. **Update:** check `NIEWYSŁANE: 0` on the tablet, then install the new APK over the old one — **never uninstall first** (it wipes unsent results).
  - **Embed:** where `osadz.html` is, what the snippet does on phones vs desktops, and that it goes to ESKA only after stage 3.
- [ ] **Step 4: Run** all tests — PASS. Read both guides once in the browser.
- [ ] **Step 5: Commit** — `docs: website, tablet app and embed guides`

---

## Stage check (after Task 11)

- Full suite green; browser checks of Tasks 4–7 repeated on the merged branch.
- A tagged release `v1.0.0` built by Actions (Wojciech's OK to push the tag), installed **over** the earlier test APK on the tablet with one result queued offline — the result must still be there and send once online (Review Focus 5).
