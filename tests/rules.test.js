// Zasady gry z js/rules.js: poziomy, rozmieszczanie przeszkód, skoki.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { mulberry32 } = require('./helpers/rng');

const ROOT = path.join(__dirname, '..');
const plain = (value) => JSON.parse(JSON.stringify(value));

function loadRules() {
    const context = { console, Math, JSON, Number, String, Array, Object };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'rules.js'), 'utf8'), context, { filename: 'js/rules.js' });
    const get = (expr) => vm.runInContext(expr, context);
    return { r: context, get };
}

const { r, get } = loadRules();
const LEVELS = get('LEVELS');

test('levelForTime: a new level every 20 s, capped at the last level', () => {
    assert.equal(get('LEVEL_SECONDS'), 20);
    assert.equal(r.levelForTime(0), 1);
    assert.equal(r.levelForTime(19.99), 1);
    assert.equal(r.levelForTime(20), 2);
    assert.equal(r.levelForTime(65), 4);
    assert.equal(r.levelForTime(10000), 8);
});

test('levels get harder and stop getting harder at the cap', () => {
    assert.equal(LEVELS.length, 8);
    for (let i = 1; i < LEVELS.length; i++) {
        assert.ok(LEVELS[i].speed > LEVELS[i - 1].speed, `speed ${i + 1}`);
        assert.ok(LEVELS[i].rowGap <= LEVELS[i - 1].rowGap, `rowGap ${i + 1}`);
        assert.ok(LEVELS[i].gateWidth <= LEVELS[i - 1].gateWidth, `gateWidth ${i + 1}`);
        assert.ok(LEVELS[i].inLaneShare >= LEVELS[i - 1].inLaneShare, `inLaneShare ${i + 1}`);
    }
    assert.deepEqual(plain(r.levelParams(12)), plain(r.levelParams(8)));
    assert.equal(LEVELS[0].inLaneShare, 0);
    assert.equal(LEVELS[1].movingChance, 0);
    assert.ok(LEVELS[2].movingChance > 0);
});

test('obstaclesForWidth: fewer per row on narrow screens, never zero', () => {
    assert.equal(r.obstaclesForWidth(3, 1280), 3);
    assert.equal(r.obstaclesForWidth(3, 2560), 3);
    assert.equal(r.obstaclesForWidth(3, 390), 1);
    assert.equal(r.obstaclesForWidth(1, 320), 1);
});

