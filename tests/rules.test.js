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

// ---------- Jeden stok na każdym ekranie ----------

test('slopeViewport fits the same slope on every screen', () => {
    assert.deepEqual(plain(get('SLOPE')), { width: 720, height: 720 });
    const pick = ({ scale, x, y, hudTop }) => ({ scale, x, y, hudTop });
    const v = (w, h, t) => r.slopeViewport(w, h, t);
    assert.deepEqual(pick(v(1280, 720, false)), { scale: 1, x: 280, y: 0, hudTop: 0 });
    assert.deepEqual(pick(v(1920, 1080, false)), { scale: 1.5, x: 420, y: 0, hudTop: 0 });
    assert.deepEqual(pick(v(1280, 800, true)), { scale: 800 / 720, x: 240, y: 0, hudTop: 0 });
    const phone = v(390, 844, true); // pionowo: wyniki nad stokiem, przyciski pod nim
    assert.equal(phone.hudTop, 150);
    assert.equal(phone.w, 390);
    assert.equal(phone.y, 150 + (844 - 150 - 120 - 390) / 2);
});

test('obstaclesForWidth: fewer per row on narrow screens, never zero', () => {
    assert.equal(r.obstaclesForWidth(3, 1280), 3);
    assert.equal(r.obstaclesForWidth(3, 2560), 3);
    assert.equal(r.obstaclesForWidth(3, 390), 1);
    assert.equal(r.obstaclesForWidth(1, 320), 1);
});


// ---------- Rozmieszczanie przeszkód ----------

const WIDTHS = [320, 390, 768, 1280, 1920, 2560];

function rows({ width, level, count = 300, seed = 7, playerX = width / 2, camping = false }) {
    const rng = mulberry32(seed + width + level * 1000);
    const out = [];
    for (let i = 0; i < count; i++) {
        out.push(r.spawnRow({ width, level, playerX, y: 800, rng, camping }));
    }
    return out;
}
const isMiddle = (o) => !o.edge;

test('every row has a tree on each edge that hits a rider pressed to that edge', () => {
    const EDGE_MARGIN = get('EDGE_MARGIN');
    const HIT = get('HIT_RADIUS');
    const [bandMin, bandMax] = get('EDGE_TREE_BAND');
    for (const width of WIDTHS) for (let level = 1; level <= 8; level++) {
        for (const row of rows({ width, level })) {
            const edges = row.obstacles.filter((o) => o.edge);
            assert.equal(edges.length, 2, `width ${width} level ${level}`);
            const left = edges.find((o) => o.x >= bandMin && o.x <= bandMax);
            const right = edges.find((o) => width - o.x >= bandMin && width - o.x <= bandMax);
            assert.ok(left && right, `width ${width} level ${level}`);
            assert.equal(left.type, 'tree');
            assert.ok(Math.abs(left.x - EDGE_MARGIN) < HIT.tree);
            assert.ok(Math.abs(right.x - (width - EDGE_MARGIN)) < HIT.tree);
        }
    }
});

test('every row leaves a gap the rider can steer through', () => {
    const MIN_GAP = get('MIN_GAP');
    for (const width of WIDTHS) for (let level = 1; level <= 8; level++) {
        for (const camping of [false, true]) {
            for (const row of rows({ width, level, camping, playerX: width * 0.37 })) {
                const gap = r.largestRowGap(row, width);
                assert.ok(gap >= MIN_GAP, `width ${width} level ${level} camping ${camping}: gap ${gap}`);
            }
        }
    }
});

test('largestRowGap measures the widest free span between hit zones', () => {
    // playable 34..966; edge trees cover 0..64 and 936..1000; rock covers 478..522
    const row = { obstacles: [
        { x: 40, y: 0, type: 'tree', edge: true }, { x: 960, y: 0, type: 'tree', edge: true },
        { x: 500, y: 0, type: 'rock' },
    ], ramps: [], gates: [], pickups: [] };
    assert.equal(r.largestRowGap(row, 1000), 936 - 522);
});

test('nothing spawns where the rider cannot reach', () => {
    const EDGE_MARGIN = get('EDGE_MARGIN');
    const bandMax = get('EDGE_TREE_BAND')[1];
    for (const width of WIDTHS) for (let level = 1; level <= 8; level++) {
        for (const row of rows({ width, level })) {
            for (const o of row.obstacles.filter(isMiddle)) {
                assert.ok(o.x >= EDGE_MARGIN && o.x <= width - EDGE_MARGIN, `${o.type} at ${o.x}/${width}`);
            }
            for (const g of row.gates) {
                assert.ok(g.x >= bandMax && g.x + g.width <= width - bandMax, `gate ${g.x}+${g.width}/${width}`);
            }
            for (const p of [...row.ramps, ...row.pickups]) {
                assert.ok(p.x >= bandMax && p.x <= width - bandMax, `${p.x}/${width}`);
            }
        }
    }
});

test('obstacles reach the whole slope, edges included', () => {
    const middle = rows({ width: 1280, level: 1, count: 2000 }).flatMap((row) => row.obstacles.filter(isMiddle));
    assert.ok(middle.some((o) => o.x < 80), 'nothing near the left edge');
    assert.ok(middle.some((o) => o.x > 1200), 'nothing near the right edge');
});

test('in-lane obstacles appear from level 2 and grow with level', () => {
    const share = (level) => {
        const all = rows({ width: 1280, level, count: 2000, playerX: 640 });
        return all.filter((row) => row.obstacles.some((o) => isMiddle(o) && o.type !== 'skier' && Math.abs(o.x - 640) <= 20)).length / all.length;
    };
    const [s1, s2, s8] = [share(1), share(2), share(8)];
    assert.ok(s1 < s2, `level 1 ${s1} vs level 2 ${s2}`);
    assert.ok(s2 < s8, `level 2 ${s2} vs level 8 ${s8}`);
});

test('a camping rider gets an obstacle in their lane in every obstacle row, even at level 1', () => {
    for (const width of [320, 1280]) {
        const playerX = Math.round(width * 0.6);
        for (const row of rows({ width, level: 1, camping: true, playerX })) {
            if (row.gates.length || row.ramps.length) continue;
            assert.ok(row.obstacles.some((o) => isMiddle(o) && o.type !== 'skier' && Math.abs(o.x - playerX) <= 20),
                `width ${width}`);
        }
    }
});

test('moving skiers appear only from level 3', () => {
    const skiers = (level) => rows({ width: 1280, level, count: 1000 }).flatMap((row) => row.obstacles.filter((o) => o.type === 'skier'));
    assert.equal(skiers(1).length, 0);
    assert.equal(skiers(2).length, 0);
    const s3 = skiers(3);
    assert.ok(s3.length > 0);
    for (const s of s3) assert.ok(Math.abs(s.vx) >= 80 && Math.abs(s.vx) <= 140, `vx ${s.vx}`);
});

test('moving skiers start somewhere inside the slope, not in the edge trees', () => {
    const width = get('SLOPE.width');
    const band = get('EDGE_TREE_BAND');
    const skiers = rows({ width, level: 5, count: 1000 }).flatMap((row) => row.obstacles.filter((o) => o.type === 'skier'));
    assert.ok(skiers.length > 50);
    for (const s of skiers) assert.ok(s.x >= band[1] && s.x <= width - band[1], `x ${s.x}`);
    const middle = skiers.filter((s) => s.x > width * 0.3 && s.x < width * 0.7);
    assert.ok(middle.length > skiers.length * 0.25, `${middle.length} of ${skiers.length} start mid-slope`);
});

// ---------- Skoki, triki, zderzenia ----------

test('a hop needs 0.6 s on the ground after landing', () => {
    assert.equal(get('JUMP_COOLDOWN'), 0.6);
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
    assert.equal(r.canTrick({ isAirborne: false, z: 30, launch: 'ramp', trickCount: 0 }), false);
});

test('trick points and combo', () => {
    assert.equal(r.trickPoints('hop', 1, 1), 100);
    assert.equal(r.trickPoints('ramp', 3, 2), 1500);
    assert.equal(r.comboAfterLanding(4, 'hop', 1), 4);
    assert.equal(r.comboAfterLanding(4, 'ramp', 3), 7);
    assert.equal(r.comboAfterLanding(9, 'ramp', 3), 10);
});

test('a hop clears obstacles with room to spare, a ramp jump by far', () => {
    const [HOP_VZ, RAMP_VZ, GRAVITY, CLEAR_HEIGHT] = ['HOP_VZ', 'RAMP_VZ', 'GRAVITY', 'CLEAR_HEIGHT'].map(get);
    assert.ok(HOP_VZ ** 2 / (2 * GRAVITY) > CLEAR_HEIGHT * 1.5);
    assert.ok(RAMP_VZ ** 2 / (2 * GRAVITY) > CLEAR_HEIGHT * 3);
});

test('overlapsRider catches an obstacle that jumps past the rider in one slow frame', () => {
    assert.equal(r.overlapsRider({ obX: 100, obYBefore: 230, obYAfter: 190, riderX: 100, riderY: 210, radius: 24 }), true);
    assert.equal(r.overlapsRider({ obX: 100, obYBefore: 300, obYAfter: 260, riderX: 100, riderY: 210, radius: 24 }), false);
    assert.equal(r.overlapsRider({ obX: 130, obYBefore: 230, obYAfter: 190, riderX: 100, riderY: 210, radius: 24 }), false);
    // przeszkoda przeskoczyła cały pas zawodnika (z dołu nad niego) w jednej klatce
    assert.equal(r.overlapsRider({ obX: 100, obYBefore: 240, obYAfter: 180, riderX: 100, riderY: 210, radius: 24 }), true);
});

test('score ceiling grows with time and level', () => {
    assert.ok(r.maxPointsPerSecond(8) > r.maxPointsPerSecond(1));
    assert.ok(r.maxScoreForSeconds(60) > r.maxScoreForSeconds(30));
    assert.equal(r.maxScoreForSeconds(0), 0);
    // 30 s = 20 s na poziomie 1 + 10 s na poziomie 2
    const expected = 20 * r.maxPointsPerSecond(1) + 10 * r.maxPointsPerSecond(2);
    assert.ok(Math.abs(r.maxScoreForSeconds(30) - expected) < 1e-6);
});
