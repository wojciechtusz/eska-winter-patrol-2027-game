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

test('jump-mashing loses all lives within 25 s and scores less than a steering run of the same length', () => {
    for (const seed of SEEDS) {
        const g = createGameSandbox({ seed });
        g.start();
        const mash = g.runBot((c) => c.triggerJumpOrTrick(), 60);
        assert.equal(mash.lives, 0, `seed ${seed}`);
        assert.ok(mash.seconds < 25, `seed ${seed}: ${mash.seconds.toFixed(1)} s`);

        const s = createGameSandbox({ seed });
        s.start();
        const steer = s.runBot(steeringBot(s), mash.seconds);
        assert.ok(mash.score < steer.score, `seed ${seed}: mashing ${Math.round(mash.score)} vs steering ${Math.round(steer.score)}`);
    }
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

test('the rider stays on the slope after the screen narrows mid-run', () => {
    const g = createGameSandbox({ seed: 2 });
    g.start();
    g.runBot((c) => { godMode(g); c.keysDown.ArrowRight = true; }, 2);
    g.c.innerWidth = 390;
    g.c.resizeCanvas();
    g.step();
    const x = g.get('player.x');
    const margin = g.get('EDGE_MARGIN');
    assert.ok(x >= margin && x <= 390 - margin, `x = ${x}`);
});
