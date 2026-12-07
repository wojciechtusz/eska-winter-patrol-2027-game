# ESKA WINTER PATROL — Stage 1 (game changes) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename the game to ESKA WINTER PATROL (colours unchanged), remove effortless play (edges, standing still, jump-mashing), add levels that speed up every 20 s, require a Polish mobile number and a rules tick box.

**Architecture:** Game rules that can be tested without a browser move into a new pure file `js/rules.js` (levels, row spawning, jump/trick rules, collision, score ceiling). `js/game.js` keeps the run state and calls those rules. Tests run the real `rules.js` + `scores.js` + `game.js` in a Node `vm` sandbox with a fake DOM and a seeded random, and drive "bots" through whole runs to prove the acceptance times.

**Tech Stack:** Plain browser JavaScript in classic `<script src>` files (no modules, no build), Canvas 2D, Node's built-in `node:test` (no npm dependencies).

**Spec:** `docs/superpowers/specs/2026-12-07-eska-winter-patrol-design.md` — section "Stage 1 — game changes".

## Global Constraints

- The game still opens by double-clicking `index.html` (`file://`): classic `<script src>` files only, no ES modules, no build step.
- Keep browser storage keys exactly: `retro_snowboard_players_registry_pl`, `retro_snowboard_outbox_pl`.
- Colours stay exactly as they are (Wojciech, 2026-12-07 — replaces the planned yellow/black); keep the pixel fonts (Press Start 2P, VT323), the CRT overlay and the 16-bit drawing style.
- Name everywhere players or operators see it: `ESKA WINTER PATROL`.
- All player-facing text in Polish capitals, matching the current style.
- `apps-script/Code.gs` behaviour does not change in stage 1 (only its header comment), so no redeploy is needed; `INSTRUKCJA.html` must still embed the exact current `Code.gs` (smoke test).
- Every user-visible change is reflected in `INSTRUKCJA.html` and `README.md` (Polish), in the task that makes it.
- Tests: `node --test "tests/*.test.js"`, no dependencies. Only fake phone numbers in tests.

## Review Focus

- Very narrow phones (320 px wide) and very wide TVs (2560 px): every row must still leave a free gap and edge trees must not close the middle — Task 2 tests widths 320, 390, 768, 1280, 1920, 2560.
- A lag frame (`dt` capped at 0.05 s) at top speed: an obstacle must not pass through the rider unnoticed — Task 3 `overlapsRider` swept test.
- The window shrinking mid-run (tablet rotation, leaving full screen): the rider must stay on the slope — Task 4 resize test.
- Phone numbers pasted with brackets, dashes, non-breaking spaces or a trailing space — Task 5 test cases.
- The next player inheriting the previous player's tick, name or phone after the 2-second auto-return — Task 6 test.

---

## File Structure

| File | Change |
|---|---|
| `js/rules.js` | **New.** Pure rules: level table, row spawning (edge trees, full width, in-lane, moving skier, gap guarantee), jump/trick rules, swept collision, score ceiling. |
| `js/game.js` | Uses `rules.js`: play time, levels, spawning, hops vs ramp jumps, moving hazards, swept collision, level banner; phone and tick-box checks on start. |
| `js/render.js` | ESKA colours, edge tree line, skier sprite, level in HUD, `POZIOM N!` banner, outlined texts over snow. |
| `js/audio.js` | New `playLevelUp()`. |
| `js/scores.js` | Polish mobile validation; phone stored as `600 123 456`; CSV file name. |
| `js/keyboard.js` | Tick box in pad navigation (`nextMenuFocus`, `toggleRules`). |
| `js/input.js` | Pad `[A]` on the tick box toggles it; START index constant. |
| `index.html` | Title, menu texts, tick box, `rules.js` script tag. |
| `css/style.css` | ESKA palette; tick box styles. |
| `apps-script/Code.gs` | Header comment rename only. |
| `INSTRUKCJA.html`, `README.md` | Name, phone rules, tick box, levels, CSV name, new file in the file table. |
| `tests/helpers/rng.js` | **New.** Seeded random (`mulberry32`). |
| `tests/helpers/fake-dom.js` | **New.** Minimal fake `document` and elements. |
| `tests/helpers/game-sandbox.js` | **New.** Runs `rules.js` + `scores.js` + `game.js` headless; bot runner. |
| `tests/rules.test.js`, `tests/game.test.js`, `tests/menu.test.js` | **New.** |
| `tests/scores.test.js`, `tests/smoke.test.js` | Updated. |

---

### Task 1: Level table in `js/rules.js`

**Files:**
- Create: `js/rules.js`, `tests/helpers/rng.js`, `tests/rules.test.js`
- Modify: `index.html` (add `<script src="js/rules.js"></script>` right before `js/game.js`), `tests/smoke.test.js` (`SCRIPT_ORDER` gets `'js/rules.js'` before `'js/game.js'`), `README.md` (file table: `js/rules.js — zasady gry: poziomy, rozmieszczanie przeszkód, skoki`)

**Interfaces:**
- Produces (globals in `js/rules.js`):
  - `LEVEL_SECONDS = 20`
  - `LEVELS`: array of 8 objects `{ speed, rowGap, obstaclesPerRow, gateWidth, inLaneShare, movingChance }`
  - `levelForTime(seconds: number) -> number` (1-based, never above `LEVELS.length`)
  - `levelParams(level: number) -> object` (the `LEVELS` entry; levels above 8 return level 8's)
  - `obstaclesForWidth(perRow: number, width: number) -> number` (integer ≥ 1)
- `tests/helpers/rng.js` exports `mulberry32(seed: number) -> () => number` (floats in [0, 1)).

Starting values (the builder retunes by playtesting in Task 8; tests below check shape, not these exact numbers):

| Level | speed | rowGap | obstaclesPerRow | gateWidth | inLaneShare | movingChance |
|---|---|---|---|---|---|---|
| 1 | 260 | 165 | 1 | 180 | 0 | 0 |
| 2 | 300 | 155 | 1 | 165 | 0.15 | 0 |
| 3 | 340 | 145 | 2 | 150 | 0.20 | 0.15 |
| 4 | 380 | 135 | 2 | 140 | 0.25 | 0.20 |
| 5 | 420 | 125 | 2 | 130 | 0.30 | 0.25 |
| 6 | 460 | 118 | 3 | 120 | 0.35 | 0.30 |
| 7 | 500 | 112 | 3 | 115 | 0.40 | 0.30 |
| 8 | 540 | 105 | 3 | 110 | 0.45 | 0.35 |

- [ ] **Step 1: Write the failing tests** in `tests/rules.test.js`. Load `js/rules.js` into a `vm` context (same pattern as `tests/helpers/browser-sandbox.js`; read `let`/`const` values with `vm.runInContext(name, ctx)`).

```js
test('levelForTime: a new level every 20 s, capped at the last level', () => {
    assert.equal(r.levelForTime(0), 1);
    assert.equal(r.levelForTime(19.99), 1);
    assert.equal(r.levelForTime(20), 2);
    assert.equal(r.levelForTime(65), 4);
    assert.equal(r.levelForTime(10000), 8);
});
test('levels get harder and stop getting harder at the cap', () => {
    for (let i = 1; i < LEVELS.length; i++) {
        assert.ok(LEVELS[i].speed > LEVELS[i - 1].speed);
        assert.ok(LEVELS[i].rowGap <= LEVELS[i - 1].rowGap);
        assert.ok(LEVELS[i].gateWidth <= LEVELS[i - 1].gateWidth);
        assert.ok(LEVELS[i].inLaneShare >= LEVELS[i - 1].inLaneShare);
    }
    assert.deepEqual(plain(r.levelParams(12)), plain(r.levelParams(8)));
    assert.equal(LEVELS[0].inLaneShare, 0);              // in-lane obstacles start at level 2
    assert.equal(LEVELS[1].movingChance, 0);             // moving hazards start at level 3
    assert.ok(LEVELS[2].movingChance > 0);
});
test('obstaclesForWidth: fewer per row on narrow screens, never zero', () => {
    assert.equal(r.obstaclesForWidth(3, 1280), 3);
    assert.equal(r.obstaclesForWidth(3, 2560), 3);
    assert.equal(r.obstaclesForWidth(3, 390), 1);
    assert.equal(r.obstaclesForWidth(1, 320), 1);
});
```

- [ ] **Step 2: Run** `node --test tests/rules.test.js` — Expected: FAIL (`js/rules.js` missing).
- [ ] **Step 3: Implement** the interfaces above in `js/rules.js` (header comment in Polish like the other files). `obstaclesForWidth` = `max(1, round(perRow × clamp(width / 1280, 0.4, 1)))`.
- [ ] **Step 4: Run** `node --test "tests/*.test.js"` — Expected: all PASS (smoke test sees the new script order).
- [ ] **Step 5: Commit** — `feat: level table for ESKA Winter Patrol difficulty`

---

### Task 2: Row spawning without a safe lane

**Files:**
- Modify: `js/rules.js`, `tests/rules.test.js`

**Interfaces:**
- Consumes: `levelParams`, `obstaclesForWidth` (Task 1).
- Produces (globals in `js/rules.js`):
  - `EDGE_MARGIN = 34` (closest the rider gets to a side; moved here from `game.js`)
  - `EDGE_TREE_BAND = [26, 52]` (edge trees stand this many px from each side; a rider at `EDGE_MARGIN` is always within hit range)
  - `HIT_RADIUS = { tree: 24, rock: 22, snowman: 24, skier: 20 }`
  - `MIN_GAP = 110` (free gap every row keeps, px)
  - `CAMP_SECONDS = 3`, `CAMP_RADIUS = 40` (a rider who stays within 40 px of one spot for 3 s is camping)
  - `spawnRow({ width, level, playerX, y, rng, camping = false }) -> { obstacles, ramps, gates, pickups }` — object shapes exactly as `game.js` uses today: obstacle `{ x, y, type, hit: false }` (+ `edge: true` for edge trees, + `vx` for `type: 'skier'`), ramp `{ x, y, w: 76, h: 34, used: false }`, gate `{ x, y, width, color, passed: false }`, pickup `{ x, y, bob, collected: false }`.
  - `largestRowGap(row, width) -> number` (largest free horizontal span in `[EDGE_MARGIN, width - EDGE_MARGIN]` not covered by `[x - HIT_RADIUS[type], x + HIT_RADIUS[type]]` of the row's non-moving obstacles)

Row rules (from the spec):
- Every row gets one edge tree on each side, `x` in `EDGE_TREE_BAND` from that side.
- Branch as today by `rng()`: `< 0.22` gate (width `min(params.gateWidth, width × 0.3)`, placed between the edge bands), `< 0.38` ramp (+ star above it 70% of the time), else `obstaclesForWidth(params.obstaclesPerRow, width)` obstacles of type tree/tree/rock/snowman (+ a loose star 32% of the time).
- Regular obstacles spawn anywhere in `[EDGE_MARGIN, width - EDGE_MARGIN]`; ramps, gates and stars stay out of the edge bands.
- With probability `params.inLaneShare`, one obstacle of an obstacle row is placed at `playerX ± 20`.
- **Anti-camping (plan decision, needed for the spec's "no input → out within ~25 s" at level 1, where random
  in-lane obstacles don't exist yet):** with `camping: true`, every obstacle row places one obstacle at
  `playerX ± 20`, at any level.
- With probability `params.movingChance`, the row also gets a `skier` starting near one side with `vx` of 80–140 px/s toward the other side.
- If `largestRowGap < MIN_GAP`, drop placed obstacles (never edge trees) until it isn't.

- [ ] **Step 1: Write the failing tests** (use `mulberry32`; `WIDTHS = [320, 390, 768, 1280, 1920, 2560]`, levels 1–8, 300 rows each):

```js
test('every row has a tree on each edge that hits a rider pressed to that edge', () => {
    // for each width/level/row: one obstacle with edge && x in [26, 52],
    // one with edge && width - x in [26, 52];
    // and Math.abs(x - EDGE_MARGIN) < HIT_RADIUS.tree (left), same on the right
});
test('every row leaves a gap the rider can steer through', () => {
    // largestRowGap(row, width) >= MIN_GAP for every generated row
});
test('nothing spawns where the rider cannot reach', () => {
    // all non-edge obstacles: EDGE_MARGIN <= x <= width - EDGE_MARGIN
    // gates: x >= 52 && x + gate.width <= width - 52; ramps and pickups within [52, width - 52]
});
test('obstacles reach the whole slope, edges included', () => {
    // width 1280, level 1, 2000 rows: some non-edge obstacle with x < 80 and some with x > 1200
});
test('in-lane obstacles appear from level 2 and grow with level', () => {
    // count rows with a non-edge obstacle within 20 px of playerX = 640:
    // level 1 share lower than level 2 share, level 2 lower than level 8 share
});
test('a camping rider gets an obstacle in their lane in every obstacle row, even at level 1', () => {
    // level 1, playerX 640, camping: true, 300 rows: every row without a gate or ramp has a
    // non-edge obstacle with |x - 640| <= 20 (and the MIN_GAP test above still holds for these rows)
});
test('moving skiers appear only from level 3', () => {
    // level 1 and 2: no obstacle with type 'skier'; level 3: some, each with 80 <= |vx| <= 140
});
```

- [ ] **Step 2: Run** `node --test tests/rules.test.js` — Expected: FAIL (`spawnRow` not defined).
- [ ] **Step 3: Implement** `spawnRow` and `largestRowGap` in `js/rules.js` (`rng` is the only source of randomness).
- [ ] **Step 4: Run** `node --test tests/rules.test.js` — Expected: PASS.
- [ ] **Step 5: Commit** — `feat: spawn rows with an edge tree line, full-width and in-lane obstacles`

---

### Task 3: Jump, trick and collision rules; score ceiling

**Files:**
- Modify: `js/rules.js`, `tests/rules.test.js`

**Interfaces:**
- Consumes: `LEVELS`, `levelForTime`, `levelParams` (Task 1).
- Produces (globals in `js/rules.js`):
  - `GRAVITY = 1150`, `HOP_VZ = 300` (ground hop, peak ≈ 39 px), `RAMP_VZ = 580` (unchanged), `JUMP_COOLDOWN = 0.6` (s after landing), `CLEAR_HEIGHT = 50` (obstacles only miss a rider higher than this — ramp jumps clear, hops don't)
  - `MAX_TRICKS = { hop: 1, ramp: 3 }`, `TRICK_POINTS = { hop: 100, ramp: 250 }`
  - `canHop({ isAirborne, sinceLanding }) -> boolean`
  - `canTrick({ isAirborne, z, launch, trickCount }) -> boolean` (`isAirborne && z > 18 && trickCount < MAX_TRICKS[launch]`)
  - `trickPoints(launch, trickNumber, combo) -> number` (`TRICK_POINTS[launch] × trickNumber × combo`)
  - `comboAfterLanding(combo, launch, tricks) -> number` (ramp: `min(10, combo + tricks)`; hop: unchanged)
  - `overlapsRider({ obX, obYBefore, obYAfter, riderX, riderY, radius }) -> boolean` — true when `|obX − riderX| < radius` and the obstacle's vertical sweep this frame `[obYAfter, obYBefore]` overlaps `[riderY − 18, riderY + 18]`
  - `maxPointsPerSecond(level) -> number` and `maxScoreForSeconds(seconds) -> number` (integral of `maxPointsPerSecond(levelForTime(t))`) — a theoretical ceiling for stage 3: tucked top speed distance score at combo x10, plus every ramp in reach taken with 3 tricks at x10 (at most one per ramp airtime), plus every gate and star at x10. Write the formula as a comment.

- [ ] **Step 1: Write the failing tests:**

```js
test('a hop needs 0.6 s on the ground after landing', () => {
    assert.equal(r.canHop({ isAirborne: false, sinceLanding: 0.59 }), false);
    assert.equal(r.canHop({ isAirborne: false, sinceLanding: 0.6 }), true);
    assert.equal(r.canHop({ isAirborne: true, sinceLanding: 5 }), false);
});
test('a hop allows one trick, a ramp jump three', () => {
    assert.equal(r.canTrick({ isAirborne: true, z: 30, launch: 'hop', trickCount: 0 }), true);
    assert.equal(r.canTrick({ isAirborne: true, z: 30, launch: 'hop', trickCount: 1 }), false);
    assert.equal(r.canTrick({ isAirborne: true, z: 30, launch: 'ramp', trickCount: 2 }), true);
    assert.equal(r.canTrick({ isAirborne: true, z: 30, launch: 'ramp', trickCount: 3 }), false);
    assert.equal(r.canTrick({ isAirborne: true, z: 10, launch: 'ramp', trickCount: 0 }), false);
});
test('trick points and combo', () => {
    assert.equal(r.trickPoints('hop', 1, 1), 100);
    assert.equal(r.trickPoints('ramp', 3, 2), 1500);
    assert.equal(r.comboAfterLanding(4, 'hop', 1), 4);
    assert.equal(r.comboAfterLanding(4, 'ramp', 3), 7);
    assert.equal(r.comboAfterLanding(9, 'ramp', 3), 10);
});
test('a hop never clears obstacles, a ramp jump does', () => {
    assert.ok(HOP_VZ ** 2 / (2 * GRAVITY) < CLEAR_HEIGHT);
    assert.ok(RAMP_VZ ** 2 / (2 * GRAVITY) > CLEAR_HEIGHT * 2);
});
test('overlapsRider catches an obstacle that jumps past the rider in one slow frame', () => {
    // top speed 540 px/s × tuck 1.28 × 0.05 s ≈ 35 px per frame
    assert.equal(r.overlapsRider({ obX: 100, obYBefore: 230, obYAfter: 190, riderX: 100, riderY: 210, radius: 24 }), true);
    assert.equal(r.overlapsRider({ obX: 100, obYBefore: 300, obYAfter: 260, riderX: 100, riderY: 210, radius: 24 }), false);
    assert.equal(r.overlapsRider({ obX: 130, obYBefore: 230, obYAfter: 190, riderX: 100, riderY: 210, radius: 24 }), false);
});
test('score ceiling grows with time and level', () => {
    assert.ok(r.maxPointsPerSecond(8) > r.maxPointsPerSecond(1));
    assert.ok(r.maxScoreForSeconds(60) > r.maxScoreForSeconds(30));
    assert.equal(r.maxScoreForSeconds(0), 0);
});
```

- [ ] **Step 2: Run** `node --test tests/rules.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** the interfaces above in `js/rules.js`.
- [ ] **Step 4: Run** `node --test tests/rules.test.js` — Expected: PASS.
- [ ] **Step 5: Commit** — `feat: hop and ramp jump rules, swept collision, score ceiling`

---

### Task 4: Game uses the rules — levels, spawning, jumps, moving skiers; bot acceptance runs

**Files:**
- Create: `tests/helpers/fake-dom.js`, `tests/helpers/game-sandbox.js`, `tests/game.test.js`
- Modify: `js/game.js`, `js/render.js` (edge trees, skier sprite, `POZIOM N` in the HUD, `POZIOM N!` banner), `js/audio.js` (`playLevelUp()`), `INSTRUKCJA.html` and `README.md` (one line each where the game is described: the game speeds up every 20 s, `POZIOM` on screen; riding along the edge crashes into trees)

**Interfaces:**
- Consumes: everything from Tasks 1–3.
- Produces in `js/game.js` (globals): `let playTime = 0` (s of the current run), `let level = 1`, `let sinceLanding = 99`, `let campX`, `let campTime = 0`, `player.launch` (`'hop' | 'ramp'`), `let levelBanner = null` (`{ text, life }`, read by `render.js`). `startGame()` resets them; `updateGame(dt)` advances them.
- Produces `tests/helpers/fake-dom.js`: `fakeElement(init?) -> element` (supports `value`, `checked`, `style`, `textContent`, `innerHTML`, `dataset`, `classList.add/remove/toggle/contains`, `addEventListener`, `appendChild`, `querySelectorAll() -> []`, `focus()`, `getContext() -> object whose methods are no-ops`), `fakeDocument() -> { getElementById(id), createElement(tag) }` (same element per id).
- Produces `tests/helpers/game-sandbox.js`: `createGameSandbox({ width = 1280, height = 720, seed = 1 }) -> { c, get(expr), set(name, value), step(dt), start(), runBot(bot, maxSeconds) }` where `runBot` calls `bot(c)` then `c.updateGame(1 / 60)` each frame until `gameState === 'GAMEOVER'` or `maxSeconds` of play, and returns `{ seconds, score, lives, level }`. Loads `js/rules.js`, `js/scores.js`, `js/game.js` into one context; stubs: `window` (`innerWidth`, `innerHeight`, `addEventListener`), `document = fakeDocument()`, `localStorage` in memory, `fetch` rejecting, `audio` (any method is a no-op), `showToast` (recorded), `renderLeaderboard`, `setSheetsStatus`, `keysDown = {}`, `inputState = {}`, `nameInput`/`phoneInput`/`rulesCheckbox` (fake elements), `setActiveInputField`, `updateMenuFocusVisuals`, `MENU_FOCUS_RULES = 47`, `menuFocusIndex = 0`, `setInterval`/`clearInterval` no-ops, and `Math` = `Math` with `random` replaced by `mulberry32(seed)`.

Wiring in `updateGame(dt)` (replacing today's code paths):
- `playTime += dt`; `level = levelForTime(playTime)`; on increase: `levelBanner = { text: 'POZIOM ' + level + '!', life: 1.6 }` and `audio.playLevelUp()`.
- `baseSpeed = levelParams(level).speed` (replaces the distance formula); tuck and smoothing as today.
- Clamp with `EDGE_MARGIN` (also clamps after a resize).
- Camping: `let campX`, `let campTime` — when `|player.x − campX| > CAMP_RADIUS` set `campX = player.x`, `campTime = 0`, else `campTime += dt`; pass `camping: campTime >= CAMP_SECONDS` to `spawnRow`. Reset in `startGame()`.
- Spawn with `spawnRow({ width, level, playerX: player.x, y: height + 60, rng: Math.random })` whenever `spawnAccumulator >= levelParams(level).rowGap`; `startGame()` seeds the slope with `spawnRow` at level 1 (no in-lane).
- Skiers: `x += vx × dt`; removed when off either side.
- Obstacles hit via `overlapsRider` with the obstacle's `y` before and after this frame's move, and `player.z < CLEAR_HEIGHT` (replaces `< 34`).
- `triggerJumpOrTrick()`: `canHop` → hop (`vz = HOP_VZ`, `launch = 'hop'`); else `canTrick` → `trickPoints(player.launch, ...)`. Ramp launch sets `launch = 'ramp'`, `vz = RAMP_VZ`. On landing: `combo = comboAfterLanding(...)`, `sinceLanding = 0`; the `CZYSTE LĄDOWANIE!` text only when the combo rose.

- [ ] **Step 1: Write the failing tests** in `tests/game.test.js` (`SEEDS = [1, 2, 3, 4, 5]`):

```js
test('a rider pressed to the left or right edge loses all lives within 15 s', () => {
    for (const key of ['ArrowLeft', 'ArrowRight']) for (const seed of SEEDS) {
        const g = createGameSandbox({ seed }); g.start();
        const run = g.runBot((c) => { c.keysDown[key] = true; }, 60);
        assert.equal(run.lives, 0, `${key} seed ${seed}`);
        assert.ok(run.seconds < 15, `${key} seed ${seed}: ${run.seconds}s`);
    }
});
test('a rider with no input loses all lives within 25 s', () => { /* bot: () => {} ; seconds < 25 */ });
test('jump-mashing loses all lives within 25 s and earns under 120 points per second', () => {
    // bot: (c) => c.triggerJumpOrTrick()  — called every frame
    // assert run.lives === 0, run.seconds < 25, run.score / run.seconds < 120
});
test('levels advance every 20 s and the slope speeds up', () => {
    // god mode: bot sets g.set('invulnTimer', 1e9) every frame; runBot(..., 65)
    // assert run.level === 4; g.get('baseSpeed') === g.get('levelParams(4).speed')
});
test('no run beats the score ceiling', () => {
    // god mode + jump every frame + tuck (keysDown.ArrowDown), 120 s, every seed:
    // run.score <= g.get('maxScoreForSeconds(' + run.seconds + ')')
});
test('the rider stays on the slope after the screen narrows mid-run', () => {
    // start at 1280 wide, ride right for 2 s, then set width = 390 (call resizeCanvas after changing window.innerWidth),
    // one updateGame(1/60): EDGE_MARGIN <= player.x <= 390 - EDGE_MARGIN
});
```

- [ ] **Step 2: Run** `node --test tests/game.test.js` — Expected: FAIL (helpers missing, then acceptance times not met by today's rules).
- [ ] **Step 3: Write `tests/helpers/fake-dom.js` and `tests/helpers/game-sandbox.js`** per the interfaces above.
- [ ] **Step 4: Wire `js/game.js`** as described; add `playLevelUp()` to `js/audio.js` (short rising arpeggio in the style of `playGate`).
- [ ] **Step 5: Run** `node --test "tests/*.test.js"` — Expected: PASS. If an acceptance time fails, tune the `LEVELS` values or `EDGE_TREE_BAND`/`JUMP_COOLDOWN` within their Task 1–3 test bounds, not the tests.
- [ ] **Step 6: Draw** the edge tree line (trees with `edge: true`, replacing the blue/orange edge stripes), the skier, `POZIOM N` in the HUD and the `levelBanner` (large centred text fading with `life`) in `js/render.js`.
- [ ] **Step 7: Browser check:** `preview_start` with name `game`, play two runs (keyboard): banner appears at 20 s, skiers from level 3, hugging an edge crashes, no console errors.
- [ ] **Step 8: Update** `INSTRUKCJA.html` and `README.md` lines named above; run the smoke test.
- [ ] **Step 9: Commit** — `feat: levels every 20 s, no safe lane, no jump-mashing`

---

### Task 5: Polish mobile number required

**Files:**
- Modify: `js/scores.js`, `js/game.js` (`attemptStartGame`), `tests/scores.test.js`, `INSTRUKCJA.html` (test step: `numer komórkowy, np. 600 100 200`; menu description; troubleshooting row for the two new messages, replacing the `MIN. 9 CYFR` / `MAKS. 15 CYFR` row and "numer nie jest obowiązkowy"), `README.md` (intro: phone required; step 5 test step)

**Interfaces:**
- Produces (globals in `js/scores.js`):
  - `POLISH_MOBILE_PREFIXES = ['45', '50', '51', '53', '57', '60', '66', '69', '72', '73', '78', '79', '88']`
  - `polishMobileDigits(raw) -> string` — the 9 digits, or `''` when not a Polish mobile. Ignores every character except digits and a leading `+`; strips a leading `+48`, `0048`, or `48` when 11 digits remain with it.
  - `formatPhone(digits) -> string` — `'600123456'` → `'600 123 456'`
  - `phoneError(raw) -> string` — `''`, `'PODAJ NUMER TELEFONU'` (empty/blank), or `'PODAJ POLSKI NUMER KOMÓRKOWY (9 CYFR)'`
  - `PHONE_MAX_DIGITS = 13` (on-screen keyboard limit: `0048` + 9)
- Removed: `isPhoneValid`, `PHONE_MIN_DIGITS` (update their callers and tests).
- `createResult(...)` stores `phone` as `formatPhone(polishMobileDigits(phone))` (the sheet then shows `600 123 456` with no `Code.gs` change; player keys still compare digits).
- Consumed by Task 6: `attemptStartGame` order is name → phone → tick box.

- [ ] **Step 1: Write the failing tests** (replace the `isPhoneValid` test; adjust `appendToPhone`'s 15-digit case to 13; adjust `createResult` expectations):

```js
test('polishMobileDigits accepts Polish mobiles in common formats', () => {
    for (const raw of ['600123456', '600 123 456', '+48 600 123 456', '+48600123456', '48600123456',
                       '0048 600 123 456', '+48 (600) 123-456', '600 123 456', ' 600 123 456 ',
                       '450000000', '880000000']) {
        assert.match(c.polishMobileDigits(raw), /^\d{9}$/, raw);
    }
    assert.equal(c.polishMobileDigits('+48 600 123 456'), '600123456');
});
test('polishMobileDigits refuses everything else', () => {
    for (const raw of ['', '60012345', '6001234567', '123456789', '712345678', '481234567',
                       '+49 600 123 456', '+48 600 123 45', '48 712 345 678', 'abc']) {
        assert.equal(c.polishMobileDigits(raw), '', raw);
    }
});
test('phoneError messages', () => {
    assert.equal(c.phoneError('  '), 'PODAJ NUMER TELEFONU');
    assert.equal(c.phoneError('712345678'), 'PODAJ POLSKI NUMER KOMÓRKOWY (9 CYFR)');
    assert.equal(c.phoneError('+48 600 123 456'), '');
});
test('createResult stores the phone as 600 123 456', () => {
    assert.equal(c.createResult('kasia', '+48600123456', 10, 1).phone, '600 123 456');
});
```

- [ ] **Step 2: Run** `node --test tests/scores.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** in `js/scores.js`; in `attemptStartGame` use `phoneError` for the check and toast, and `currentPlayerPhone = formatPhone(polishMobileDigits(rawPhone))`.
- [ ] **Step 4: Run** `node --test "tests/*.test.js"` — Expected: PASS.
- [ ] **Step 5: Update** the guide and README lines named above.
- [ ] **Step 6: Commit** — `feat: require a Polish mobile number`

---

### Task 6: "Akceptuję regulamin" tick box

**Files:**
- Create: `tests/menu.test.js`
- Modify: `index.html` (under the consent line: `<label id="rulesBox" class="rules-box"><input type="checkbox" id="rules-checkbox"> <span>AKCEPTUJĘ REGULAMIN</span></label>`), `css/style.css` (`.rules-box`, `.rules-box.focused` like `.vkey.focused`), `js/keyboard.js`, `js/input.js`, `js/game.js`, `tests/helpers/game-sandbox.js` (if a stub is missing), `INSTRUKCJA.html` (menu description; troubleshooting row: `ZAAKCEPTUJ REGULAMIN, ABY ZAGRAĆ` → gracz zaznacza pole; padem: najedź na pole i naciśnij [A]), `README.md`

**Interfaces:**
- Consumes: `phoneError` (Task 5), `createGameSandbox`, `fakeDocument` (Task 4).
- Produces in `js/keyboard.js`:
  - `MENU_FOCUS_RULES = KB_KEYS.length`, `MENU_FOCUS_START = KB_KEYS.length + 1`
  - `rulesCheckbox` (the `#rules-checkbox` element)
  - `nextMenuFocus(index, dx, dy) -> number` (pure; 10-column key grid, then the tick box, then START)
  - `toggleRules() -> void` (flips `rulesCheckbox.checked`, plays `audio.playUiSelect()`)
  - `navigateMenuGrid(dx, dy)` keeps its name and uses `nextMenuFocus`; `updateMenuFocusVisuals()` also toggles `focused` on `#rulesBox`.
- `js/input.js`: pad `[A]` in the menu → `MENU_FOCUS_START` starts, `MENU_FOCUS_RULES` toggles, otherwise a key press (replace `menuFocusIndex === KB_KEYS.length`).
- `js/game.js` `attemptStartGame`: after the phone check, if `!rulesCheckbox.checked` → toast `ZAAKCEPTUJ REGULAMIN, ABY ZAGRAĆ`, `menuFocusIndex = MENU_FOCUS_RULES`, `updateMenuFocusVisuals()`, play the crash sound, return. `returnToMainMenu()` sets `rulesCheckbox.checked = false`.

- [ ] **Step 1: Write the failing tests** in `tests/menu.test.js` (load `js/keyboard.js` with `fakeDocument()` and an `audio` no-op stub; `R = 47`, `S = 48` for the current 47 keys):

```js
test('pad navigation reaches the tick box between the keys and START', () => {
    assert.equal(c.nextMenuFocus(46, 0, 1), R);   // last row, down → tick box
    assert.equal(c.nextMenuFocus(35, 0, 1), 45);  // middle row, down → row below
    assert.equal(c.nextMenuFocus(46, 1, 0), R);   // last key, right → tick box
    assert.equal(c.nextMenuFocus(R, 0, 1), S);
    assert.equal(c.nextMenuFocus(R, 1, 0), S);
    assert.equal(c.nextMenuFocus(R, 0, -1), 46);
    assert.equal(c.nextMenuFocus(R, -1, 0), 46);
    assert.equal(c.nextMenuFocus(S, 0, -1), R);
    assert.equal(c.nextMenuFocus(S, -1, 0), R);
    assert.equal(c.nextMenuFocus(S, 0, 1), S);
    assert.equal(c.nextMenuFocus(0, 0, -1), 0);
});
test('toggleRules flips the tick box', () => { /* false → true → false */ });
```

and in `tests/game.test.js`:

```js
test('START is refused until the rules are accepted, then the run starts', () => {
    // nameInput.value = 'KASIA', phoneInput.value = '600 123 456', rulesCheckbox.checked = false
    // attemptStartGame() → gameState stays 'MENU', last toast 'ZAAKCEPTUJ REGULAMIN, ABY ZAGRAĆ',
    //                      menuFocusIndex === MENU_FOCUS_RULES
    // rulesCheckbox.checked = true; attemptStartGame() → gameState === 'PLAYING'
});
test('the next player starts with an empty form and an unticked box', () => {
    // after a started run: endGame(); returnToMainMenu() →
    // nameInput.value === '', phoneInput.value === '', rulesCheckbox.checked === false
});
```

- [ ] **Step 2: Run** `node --test tests/menu.test.js tests/game.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** the markup, styles and functions above.
- [ ] **Step 4: Run** `node --test "tests/*.test.js"` — Expected: PASS.
- [ ] **Step 5: Browser check** (`preview_start` name `game`): tick with mouse, with Tab + Space, and with the pad-style keyboard path (arrow keys aren't the pad — use the on-screen keys and confirm the focus ring moves from the last key row to the box and to START).
- [ ] **Step 6: Update** guide and README; commit — `feat: rules tick box required to start`

---

### Task 7: ESKA WINTER PATROL name

**Files:**
- Modify: `index.html` (`<title>ESKA WINTER PATROL</title>`, `<h1>ESKA WINTER PATROL</h1>`, subtitle `★ RADIO ESKA ★`), `css/style.css` (palette), `js/render.js` (colours), `js/scores.js` (CSV name `eska_winter_patrol_wyniki_<date>.csv`), `apps-script/Code.gs` (header line 2: `ESKA WINTER PATROL — zapis wyników do arkusza Google.`), `INSTRUKCJA.html` (title, `<h1>`, menu "see" line, embedded `Code.gs` copy, the "Kod zaczyna się od komentarza…" line, CSV names, suggested sheet name `Wyniki ESKA Winter Patrol`), `README.md` (title, CSV names, suggested sheet name), `tests/smoke.test.js`

**Interfaces:** none new.

- [ ] **Step 1: Write the failing test** in `tests/smoke.test.js`:

```js
test('the game is called ESKA WINTER PATROL', () => {
    const html = read('index.html');
    assert.match(html, /<title>ESKA WINTER PATROL<\/title>/);
    assert.match(html, /<h1>ESKA WINTER PATROL<\/h1>/);
    for (const f of ['index.html', 'INSTRUKCJA.html', 'README.md', 'apps-script/Code.gs', 'js/scores.js']) {
        assert.doesNotMatch(read(f), /retro snowboard arcade/i, f);
    }
    assert.match(read('js/scores.js'), /eska_winter_patrol_wyniki_/);
});
```

- [ ] **Step 2: Run** `node --test tests/smoke.test.js` — Expected: FAIL.
- [ ] **Step 3: Rename** in all files listed; paste the new `Code.gs` into the guide's `<textarea id="code-gs">` (HTML-escaped, as today).
- [ ] **Step 4: DROPPED — colours stay exactly as they are (Wojciech, 2026-12-07).** Was: Restyle: `:root` palette to ESKA yellow `#FFD400` / black `#0A0A0A` (+ white), replacing orange/blue accents in `css/style.css` and `js/render.js` (rider, gates, ramps, stars, HUD, menu panels, buttons, focus rings). Every text drawn over snow (`floatingTexts`, `levelBanner`) gets a black outline (`strokeText`, 4 px) so yellow stays readable on white.
- [ ] **Step 5: Run** `node --test "tests/*.test.js"` — Expected: PASS.
- [ ] **Step 6: Browser check** (`preview_start` name `game`): screenshot the menu and a run at 1280×720 and at 390×844; yellow text readable on snow; no console errors.
- [ ] **Step 7: Commit** — `feat: rename the game to ESKA WINTER PATROL`

---

### Task 8: Tuning playtest and stage check

**Files:**
- Modify (only if tuning changes them): `js/rules.js`; `docs/superpowers/specs/2026-12-07-eska-winter-patrol-design.md` is not changed.

- [ ] **Step 1:** Play at least 5 runs yourself in the browser at 1280×720 and 3 at 390×844 with touch emulation. Target from the spec: an average run ~60–90 s, a good one 3 min+. Adjust `LEVELS` values only; rerun `node --test "tests/*.test.js"` after each change.
- [ ] **Step 2:** Play one normal run (steering, gates, ramps) and one jump-mashing run of similar length: the normal run must score more. Note both scores in the commit message.
- [ ] **Step 3:** Record the final `maxPointsPerSecond(1..8)` values in a comment above the function (stage 3 copies them into `Ustawienia`).
- [ ] **Step 4:** Full run: `node --test "tests/*.test.js"` — Expected: all PASS. Open `INSTRUKCJA.html` in the browser and read the changed steps once.
- [ ] **Step 5: Commit** — `chore: tune levels after playtest`
