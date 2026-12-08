// Jeden odczyt pada dla całej strony (js/pad.js) i przycisk [B] w menu gry.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createPageSandbox } = require('./helpers/page-sandbox');

function loadPad(browserPads) {
    const c = {
        navigator: { getGamepads: () => browserPads },
    };
    c.window = c;
    vm.createContext(c);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'pad.js'), 'utf8'), c, { filename: 'js/pad.js' });
    return c;
}

const c = loadPad([]);

test('the first connected browser pad is used', () => {
    const gone = { id: 'gone', connected: false, buttons: [], axes: [] };
    const pad = { id: 'X', connected: true, buttons: [], axes: [] };
    assert.equal(c.activePad([null, gone, pad]).id, 'X');
});

test('no pad at all gives null', () => {
    assert.equal(c.activePad([]), null);
    assert.equal(c.activePad(null), null);
    assert.equal(c.activePad([{ id: 'gone', connected: false, buttons: [], axes: [] }]), null);
});

test('readPad reads the browser pads', () => {
    const pad = { id: 'X', connected: true, buttons: [{ pressed: false }], axes: [0, 0] };
    assert.equal(loadPad([pad]).readPad().id, 'X');
    assert.equal(loadPad(null).readPad(), null);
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

test('the pad badge goes back to "connect a pad" when the pad is gone', () => {
    const g = loadInput();
    g.run("gameState = 'MENU';");
    const badge = g.document.getElementById('gamepadBadge');
    const text = g.document.getElementById('gamepadText');
    const pad = { id: 'Pad', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0, 0, 0] };
    g.ctx.navigator.getGamepads = () => [pad];
    g.run('pollGamepad(0.016)');
    assert.ok(badge.classList.contains('connected'));
    g.ctx.navigator.getGamepads = () => [];
    g.run('pollGamepad(0.016)');
    assert.ok(!badge.classList.contains('connected'));
    assert.equal(text.textContent, 'PODŁĄCZ PAD LUB UŻYJ KLAWIATURY');
});

// ---------- [B] w menu gry ----------

// Gra (gra.html) z padem z przeglądarki: kolejne odczyty pada.
function padGame(options) {
    const g = createPageSandbox(options);
    g.c.onload();
    const pad = { id: 'Pad', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0, 0, 0] };
    g.c.navigator.getGamepads = () => [pad];
    g.get('pollGamepad(0.016)');
    const press = (index) => {
        pad.buttons[index] = { pressed: true };
        g.get('pollGamepad(0.016)');
        pad.buttons[index] = { pressed: false };
        g.get('pollGamepad(0.016)');
    };
    return { g, press };
}

test('pad B in an empty game menu goes back to the start screen', () => {
    const { g, press } = padGame();
    const before = g.c.location.href;
    press(2); // [X] tylko kasuje
    assert.equal(g.c.location.href, before);
    press(1);
    assert.equal(g.c.location.href, 'index.html');
});

test('pad B deletes a letter while the name or phone has text', () => {
    const { g, press } = padGame();
    const before = g.c.location.href;
    g.get("nameInput.value = 'AB'");
    press(1);
    assert.equal(g.get('nameInput.value'), 'A');
    assert.equal(g.c.location.href, before);

    g.get("nameInput.value = ''; phoneInput.value = '600'");
    press(1);
    assert.equal(g.c.location.href, before, 'left the menu while the phone field had digits');
});

test('pad B never leaves a game embedded on a website', () => {
    const { g, press } = padGame({ search: '?embed=1', screen: { width: 1920, height: 1080 } });
    g.document.getElementById('btnEmbedPlay').click();
    const before = g.c.location.href;
    press(1);
    assert.equal(g.c.location.href, before);
});

test('pad B on the game-over screen goes to the menu, like [A]', () => {
    const { g, press } = padGame();
    g.get("gameState = 'GAMEOVER'");
    press(1);
    assert.equal(g.get('gameState'), 'MENU');
});
