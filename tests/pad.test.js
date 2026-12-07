// Jeden odczyt pada dla przeglądarki i aplikacji na tablet (js/pad.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadPad(browserPads, nativePad) {
    const c = {
        navigator: { getGamepads: () => browserPads },
    };
    c.window = c;
    if (nativePad !== undefined) c.nativePad = nativePad;
    vm.createContext(c);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'pad.js'), 'utf8'), c, { filename: 'js/pad.js' });
    return c;
}

const c = loadPad([], undefined);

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

test('readPad reads the page: the app pad when there is one, else the browser pads', () => {
    const browser = { id: 'X', connected: true, buttons: [{ pressed: false }], axes: [0, 0] };
    assert.equal(loadPad([browser], undefined).readPad().id, 'X');
    const native = { connected: true, id: 'Tablet pad', buttons: [true], axes: [0, 0, 0, 0] };
    assert.equal(loadPad([browser], native).readPad().id, 'Tablet pad');
    assert.equal(loadPad(null, undefined).readPad(), null);
});

// ---------- Przyciski dotykowe tylko bez pada ----------

test('touch buttons show only on a touch screen, with no pad, during a run', () => {
    for (const coarsePointer of [false, true]) for (const padConnected of [false, true]) for (const playing of [false, true]) {
        const expected = coarsePointer && !padConnected && playing;
        assert.equal(c.touchButtonsVisible({ coarsePointer, padConnected, playing }), expected,
            JSON.stringify({ coarsePointer, padConnected, playing }));
    }
});

test('touch mode (system keyboard, no on-screen keyboard) is a touch screen without a pad', () => {
    assert.equal(c.touchMode({ coarsePointer: true, padConnected: false }), true);
    assert.equal(c.touchMode({ coarsePointer: true, padConnected: true }), false);
    assert.equal(c.touchMode({ coarsePointer: false, padConnected: false }), false);
    assert.equal(c.touchMode({ coarsePointer: false, padConnected: true }), false);
});

function loadInput() {
    const { fakeDocument, fakeElement } = require('./helpers/fake-dom');
    const document = fakeDocument();
    document.body = fakeElement({ id: 'body' });
    const ctx = {
        document, console, Math, JSON,
        navigator: { getGamepads: () => [] },
        addEventListener: () => {},
        showToast: () => {},
        isRulesViewerOpen: () => false,
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
    vm.runInContext("let gameState = 'PLAYING'; let touchButtonsShown = false;", ctx);
    vm.runInContext(read('pad.js'), ctx, { filename: 'js/pad.js' });
    vm.runInContext(read('input.js'), ctx, { filename: 'js/input.js' });
    return { ctx, document, run: (code) => vm.runInContext(code, ctx) };
}

test('a pad connecting mid-run hides the touch buttons and clears held touch directions', () => {
    const g = loadInput();
    const buttons = g.document.getElementById('touchControls');
    g.run('applyPadState({ padConnected: false, coarsePointer: true })');
    assert.equal(g.run('touchButtonsShown'), true);
    assert.ok(buttons.classList.contains('visible'));
    assert.ok(g.document.body.classList.contains('touch-mode'));

    g.run('inputState.touchLeft = true; inputState.touchRight = true; inputState.touchDown = true;');
    g.run('applyPadState({ padConnected: true, coarsePointer: true })');
    assert.equal(g.run('touchButtonsShown'), false);
    assert.ok(!buttons.classList.contains('visible'));
    assert.ok(!g.document.body.classList.contains('touch-mode'));
    assert.equal(g.run('JSON.stringify([inputState.touchLeft, inputState.touchRight, inputState.touchDown])'), '[false,false,false]');
});

test('the touch buttons leave with the end of the run', () => {
    const g = loadInput();
    g.run('applyPadState({ padConnected: false, coarsePointer: true })');
    g.run("gameState = 'GAMEOVER'; inputState.touchLeft = true;");
    g.run('applyPadState({ padConnected: false, coarsePointer: true })');
    assert.equal(g.run('touchButtonsShown'), false);
    assert.equal(g.run('inputState.touchLeft'), false);
    assert.ok(g.document.body.classList.contains('touch-mode'), 'still a touch screen');
});

test('the pad badge goes back to "connect a pad" when the app pad disconnects', () => {
    const g = loadInput();
    g.run("gameState = 'MENU';");
    const badge = g.document.getElementById('gamepadBadge');
    const text = g.document.getElementById('gamepadText');
    g.ctx.nativePad = { connected: true, id: 'Tablet pad', buttons: Array(17).fill(false), axes: [0, 0, 0, 0] };
    g.run('pollGamepad(0.016)');
    assert.ok(badge.classList.contains('connected'));
    g.ctx.nativePad = { connected: false, id: '', buttons: Array(17).fill(false), axes: [0, 0, 0, 0] };
    g.run('pollGamepad(0.016)');
    assert.ok(!badge.classList.contains('connected'));
    assert.equal(text.textContent, 'PODŁĄCZ PAD LUB UŻYJ KLAWIATURY');
});
