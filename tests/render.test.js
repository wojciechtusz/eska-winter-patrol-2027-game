// Rysowanie: kolory stoku mają zostać takie jak przed etapem 1.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function recordingContext() {
    const calls = [];
    const ctx = { calls };
    ctx.fillRect = (...args) => calls.push({ fill: ctx.fillStyle, rect: args });
    return ctx;
}

function loadRender(globals) {
    const context = vm.createContext({ ...globals });
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'render.js'), 'utf8');
    vm.runInContext(src, context, { filename: 'js/render.js' });
    return context;
}

test('the slope keeps its blue and orange edge stripes on both sides', () => {
    const ctx = recordingContext();
    const c = loadRender({ ctx, width: 1280, height: 720, distanceTraveled: 0, EDGE_TREE_BAND: [26, 52] });
    c.drawRetroBackground();
    const has = (fill, rect) => ctx.calls.some((k) => k.fill === fill && JSON.stringify(k.rect) === JSON.stringify(rect));
    assert.ok(has('#0284c7', [0, 0, 20, 720]), 'left blue stripe');
    assert.ok(has('#0284c7', [1260, 0, 20, 720]), 'right blue stripe');
    assert.ok(has('#ff6b00', [20, 0, 5, 720]), 'left orange stripe');
    assert.ok(has('#ff6b00', [1255, 0, 5, 720]), 'right orange stripe');
    const colours = new Set(ctx.calls.map((k) => k.fill));
    assert.deepEqual([...colours].sort(), ['#0284c7', '#f8fbff', '#ff6b00', 'rgba(186, 230, 253, 0.35)'].sort());
});

// Kontekst, który zapisuje każde wywołanie rysowania.
function proxyContext() {
    const calls = [];
    const state = { calls, measureText: (t) => ({ width: String(t).length * 10 }) };
    const ctx = new Proxy(state, {
        get: (s, k) => (k in s ? s[k] : (...args) => calls.push({ name: k, args, fill: s.fillStyle })),
        set: (s, k, v) => { s[k] = v; return true; },
    });
    return { ctx, calls };
}

function renderAt(screenW, screenH, touch) {
    const { ctx, calls } = proxyContext();
    const context = vm.createContext({
        ctx, Math, screenW, screenH, width: 720, height: 720,
        distanceTraveled: 300, screenShake: 0, gameState: 'PLAYING',
        snowTracks: [], ramps: [], gates: [], pickups: [], particles: [], floatingTexts: [],
        obstacles: [{ x: 360, y: 400, type: 'rock' }],
        bgSnowflakes: [{ x: 10, y: 10, size: 3 }],
        player: { x: 360, y: 201.6, z: 0, angle: 0, spinAngle: 0 },
        levelBanner: null, currentPlayerName: 'KASIA', score: 1234, combo: 2, lives: 3, level: 1, invulnTimer: 0,
    });
    const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
    vm.runInContext(read('rules.js'), context);
    vm.runInContext(`view = slopeViewport(${screenW}, ${screenH}, ${touch}); function updateView() {}`, context);
    vm.runInContext(read('render.js'), context);
    context.renderGame();
    return { calls, view: context.view };
}

test('the slope is drawn scaled into its place on screen, and the scores across the screen', () => {
    for (const [w, h, touch] of [[390, 844, true], [1920, 1080, false]]) {
        const { calls, view: v } = renderAt(w, h, touch);
        const at = (name, args) => calls.findIndex((k) => k.name === name && JSON.stringify(k.args) === JSON.stringify(args));
        const clip = at('rect', [v.x, v.y, v.w, v.h]);
        const transform = at('setTransform', [v.scale, 0, 0, v.scale, v.x, v.y]);
        assert.ok(clip >= 0 && calls[clip + 1].name === 'clip', `${w}×${h}: slope not clipped to its place`);
        assert.ok(transform > clip, `${w}×${h}: slope not scaled into its place`);
        const hudBar = calls.findIndex((k) => k.name === 'fillRect' && k.args[0] === 16 && k.args[1] === 56 && k.args[2] === w - 32);
        assert.ok(hudBar > transform, `${w}×${h}: no score bar across the screen`);
        assert.ok(calls.slice(transform, hudBar).some((k) => k.name === 'restore'), `${w}×${h}: scores drawn in slope scale`);
    }
});
