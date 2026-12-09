// Całe zjazdy „botami”: sprawdzamy, że nie da się grać bez wysiłku
// (krawędź, brak ruchu, ciągłe skakanie) i że poziomy działają.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox, steeringBot } = require('./helpers/game-sandbox');

const SEEDS = [1, 2, 3, 4, 5];
const godMode = (g) => g.set('invulnTimer', 1e9);

test('a rider pressed to the left or right edge loses all lives within 15 s', () => {
    for (const key of ['ArrowLeft', 'ArrowRight']) for (const seed of SEEDS) {
        const g = createGameSandbox({ seed });
        g.start();
        const run = g.runBot((c) => { c.keysDown[key] = true; }, 60);
        assert.equal(run.lives, 0, `${key} seed ${seed}`);
        assert.ok(run.seconds < 15, `${key} seed ${seed}: ${run.seconds.toFixed(1)} s`);
    }
});

test('a rider with no input loses all lives within 25 s', () => {
    for (const seed of SEEDS) {
        const g = createGameSandbox({ seed });
        g.start();
        const run = g.runBot(() => {}, 60);
        assert.equal(run.lives, 0, `seed ${seed}`);
        assert.ok(run.seconds < 25, `seed ${seed}: ${run.seconds.toFixed(1)} s`);
    }
});

test('jump-mashing loses all lives within 25 s and scores well below steering on average', () => {
    // Porównanie średnich z 20 ziaren: pojedyncze ziarno bywa szczęśliwe dla „skakacza”.
    let mashTotal = 0;
    let steerTotal = 0;
    for (let seed = 1; seed <= 20; seed++) {
        const g = createGameSandbox({ seed });
        g.start();
        const mash = g.runBot((c) => c.triggerJumpOrTrick(), 60);
        assert.equal(mash.lives, 0, `seed ${seed}`);
        assert.ok(mash.seconds < 25, `seed ${seed}: ${mash.seconds.toFixed(1)} s`);

        const s = createGameSandbox({ seed });
        s.start();
        const steer = s.runBot(steeringBot(s), mash.seconds);
        mashTotal += mash.score;
        steerTotal += steer.score;
    }
    assert.ok(mashTotal < 0.75 * steerTotal, `mashing ${Math.round(mashTotal / 20)} vs steering ${Math.round(steerTotal / 20)} on average`);
});

test('levels advance every 20 s and the slope speeds up', () => {
    const g = createGameSandbox({ seed: 3 });
    g.start();
    const run = g.runBot(() => godMode(g), 61);
    assert.equal(run.level, 4);
    assert.equal(g.get('baseSpeed'), g.get('levelParams(4).speed'));
    assert.equal(g.get('levelBanner && levelBanner.text'), 'POZIOM 4!');
});

test('no run beats the score ceiling', () => {
    for (const seed of SEEDS) {
        const g = createGameSandbox({ seed });
        g.start();
        const run = g.runBot((c) => { godMode(g); c.keysDown.ArrowDown = true; c.triggerJumpOrTrick(); }, 120);
        assert.ok(run.score <= g.get(`maxScoreForSeconds(${run.seconds})`), `seed ${seed}: ${run.score}`);
    }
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
    const g = createGameSandbox({ screenW: 390, screenH: 844, seed: 2 });
    g.start();
    g.runBot((c) => { godMode(g); c.keysDown.ArrowRight = true; }, 5);
    const snapshot = () => JSON.stringify({
        player: [g.get('player.x'), g.get('player.y')],
        obstacles: g.get('obstacles').map((o) => [o.x, o.y]),
    });
    const before = snapshot();
    const viewBefore = JSON.stringify(g.get('view'));
    g.c.innerWidth = 844;
    g.c.innerHeight = 390;
    g.c.resizeCanvas();
    g.step(0);
    assert.equal(snapshot(), before);
    assert.equal(g.get('screenW'), 844);
    assert.equal(g.get('width'), 720);
    assert.notEqual(JSON.stringify(g.get('view')), viewBefore);
});

function fillForm(g, { name = 'KASIA', phone = '600 123 456', rules = true } = {}) {
    g.c.nameInput.value = name;
    g.c.phoneInput.value = phone;
    g.c.rulesCheckbox.checked = rules;
}

test('START is refused until the rules are accepted, then the run starts', async () => {
    const g = createGameSandbox();
    fillForm(g, { rules: false });
    await g.c.attemptStartGame();
    assert.equal(g.get('gameState'), 'MENU');
    assert.equal(g.toasts.at(-1), 'ZAAKCEPTUJ REGULAMIN, ABY ZAGRAĆ');
    assert.equal(g.c.menuFocusIndex, g.c.MENU_FOCUS_RULES);
    g.c.rulesCheckbox.checked = true;
    await g.c.attemptStartGame();
    assert.equal(g.get('gameState'), 'PLAYING');
    assert.equal(g.get('currentPlayerPhone'), '600 123 456');
});

test('START is refused without a 9-digit phone number', () => {
    const g = createGameSandbox();
    fillForm(g, { phone: '' });
    g.c.attemptStartGame();
    assert.equal(g.get('gameState'), 'MENU');
    assert.equal(g.toasts.at(-1), 'PODAJ NUMER TELEFONU');
    fillForm(g, { phone: '71 123 45' });
    g.c.attemptStartGame();
    assert.equal(g.get('gameState'), 'MENU');
    assert.equal(g.toasts.at(-1), 'PODAJ NUMER TELEFONU (9 CYFR)');
});

test('the next player starts with an empty form and an unticked box', async () => {
    const g = createGameSandbox();
    fillForm(g);
    await g.c.attemptStartGame();
    assert.equal(g.get('gameState'), 'PLAYING');
    g.c.endGame();
    g.c.returnToMainMenu();
    assert.equal(g.c.nameInput.value, '');
    assert.equal(g.c.phoneInput.value, '');
    assert.equal(g.c.rulesCheckbox.checked, false);
});

test('a well-timed hop from flat snow clears a rock in the lane', () => {
    const g = createGameSandbox({ seed: 1 });
    g.start();
    g.set('spawnAccumulator', -1e9); // bez nowych rzędów — tylko jeden kamień
    for (const name of ['obstacles', 'ramps', 'gates', 'pickups']) g.set(name, []);
    for (let i = 0; i < 60; i++) g.step(); // 1 s na ziemi, żeby podskok był dostępny
    const px = g.get('player.x');
    const py = g.get('player.y');
    g.get('obstacles').push({ x: px, y: py + 400, type: 'rock', hit: false });
    let hopped = false;
    for (let i = 0; i < 240; i++) {
        const rock = g.get('obstacles')[0];
        if (!hopped && rock && rock.y - py <= g.get('currentSpeed') * 0.33) {
            g.c.triggerJumpOrTrick();
            hopped = true;
        }
        g.step();
    }
    assert.ok(hopped, 'never hopped');
    assert.equal(g.get('lives'), 3, 'the hop did not clear the rock');
});
