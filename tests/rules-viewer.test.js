// Regulamin w okienku nad grą: przycisk „📄 PRZECZYTAJ” i słowo REGULAMIN go otwierają,
// pad i klawiatura przewijają tekst i zamykają okienko, a menu gry w tym czasie czeka.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { fakeDocument, fakeElement } = require('./helpers/fake-dom');

const ROOT = path.join(__dirname, '..');
const run = (file, context) => vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });

function loadViewer() {
    const document = fakeDocument();
    const listeners = {};
    const posted = [];
    const context = {
        console, document,
        audio: new Proxy({}, { get: () => () => {} }),
        normalizePhoneInput: (v) => v,
        appendToPhone: (v, k) => v + k,
        addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
    };
    context.window = context;
    document.getElementById('rulesViewer').classList.add('hidden');
    document.getElementById('rulesFrame').contentWindow = { postMessage: (data, origin) => posted.push({ data, origin }) };
    vm.createContext(context);
    run('js/keyboard.js', context);
    run('js/rules-viewer.js', context);
    const viewer = document.getElementById('rulesViewer');
    const frame = document.getElementById('rulesFrame');
    return { c: context, document, listeners, posted, viewer, frame, get: (expr) => vm.runInContext(expr, context) };
}

test('PRZECZYTAJ opens the regulamin in a window over the game, ✕ closes it', () => {
    const { c, document, viewer, frame } = loadViewer();
    assert.equal(c.isRulesViewerOpen(), false);
    document.getElementById('btnReadRules').click();
    assert.equal(c.isRulesViewerOpen(), true);
    assert.equal(viewer.classList.contains('hidden'), false);
    assert.equal(frame.src, 'regulamin.html#okno');
    document.getElementById('btnCloseRules').click();
    assert.equal(c.isRulesViewerOpen(), false);
    assert.equal(viewer.classList.contains('hidden'), true);
});

test('the word REGULAMIN opens the same window instead of a new tab', () => {
    const { c, document } = loadViewer();
    let prevented = false;
    for (const fn of document.getElementById('rulesLink').listeners.click) fn({ preventDefault: () => { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(c.isRulesViewerOpen(), true);
});

test('reopening starts the regulamin from the top for the next player', () => {
    const { c, posted } = loadViewer();
    c.openRulesViewer();
    c.closeRulesViewer();
    c.openRulesViewer();
    assert.deepEqual(JSON.parse(JSON.stringify(posted.at(-1))), { data: { regulaminScrollTop: true }, origin: '*' });
});

test('scrolling is passed to the regulamin page in the frame', () => {
    const { c, posted } = loadViewer();
    c.openRulesViewer();
    c.scrollRulesViewer(42);
    assert.deepEqual(JSON.parse(JSON.stringify(posted.at(-1))), { data: { regulaminScrollBy: 42 }, origin: '*' });
});

test('Esc inside the regulamin page closes the window; other windows cannot close it', () => {
    const { c, listeners, frame } = loadViewer();
    c.openRulesViewer();
    const send = (source, data) => listeners.message.forEach((fn) => fn({ source, data }));
    send({}, { regulaminClose: true });
    assert.equal(c.isRulesViewerOpen(), true);
    send(frame.contentWindow, { regulaminClose: true });
    assert.equal(c.isRulesViewerOpen(), false);
});

// js/input.js z atrapami: sprawdza, co robi pad i klawiatura, gdy okienko jest otwarte.
function loadInput({ viewerOpen, focus = 0 }) {
    const document = fakeDocument();
    document.body = fakeElement({ id: 'body' });
    const listeners = {};
    const calls = [];
    const record = (name) => (...args) => calls.push([name, ...args]);
    const pad = { connected: true, id: 'Pad', buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] };
    const context = {
        console, document,
        navigator: { getGamepads: () => [pad] },
        addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
        gameState: 'MENU',
        KB_KEYS: Array.from({ length: 47 }, (_, i) => String(i)),
        MENU_FOCUS_RULES: 47, MENU_FOCUS_START: 48, MENU_FOCUS_READ_RULES: 49,
        menuFocusIndex: focus,
        nameInput: document.getElementById('player-name-input'),
        phoneInput: document.getElementById('player-phone-input'),
        isRulesViewerOpen: () => viewerOpen,
    };
    for (const name of ['navigateMenuGrid', 'attemptStartGame', 'toggleRules', 'handleVirtualKeyPress',
        'triggerJumpOrTrick', 'returnToMainMenu', 'exportBackupCsv', 'showToast',
        'openRulesViewer', 'closeRulesViewer', 'scrollRulesViewer']) {
        context[name] = record(name);
    }
    context.window = context;
    vm.createContext(context);
    run('js/pad.js', context); // jeden odczyt pada (przeglądarka albo aplikacja na tablet)
    run('js/input.js', context);
    const press = (idx, on = true) => { pad.buttons[idx] = { pressed: on }; };
    const key = (code) => listeners.keydown.forEach((fn) => fn({ code, preventDefault() {}, repeat: false }));
    return { c: context, calls, press, key, names: () => calls.map((x) => x[0]) };
}

test('pad with the window open: the d-pad scrolls, the menu does not move', () => {
    const down = loadInput({ viewerOpen: true });
    down.press(13);
    down.c.pollGamepad(0.1);
    assert.deepEqual(down.names(), ['scrollRulesViewer']);
    assert.ok(down.calls[0][1] > 0, 'down scrolls the text down');

    const up = loadInput({ viewerOpen: true });
    up.press(12);
    up.c.pollGamepad(0.1);
    assert.ok(up.calls[0][1] < 0, 'up scrolls the text up');
});

test('pad with the window open: [A] or [B] closes it and types nothing', () => {
    for (const button of [0, 1]) {
        const p = loadInput({ viewerOpen: true });
        p.press(button);
        p.c.pollGamepad(1 / 60);
        assert.deepEqual(p.names(), ['closeRulesViewer'], `button ${button}`);
    }
});

test('pad on the PRZECZYTAJ button: [A] opens the window', () => {
    const p = loadInput({ viewerOpen: false, focus: 49 });
    p.press(0);
    p.c.pollGamepad(1 / 60);
    assert.deepEqual(p.names(), ['openRulesViewer']);
});

test('keyboard with the window open: Esc closes, arrows scroll, Enter does not start the run', () => {
    const k = loadInput({ viewerOpen: true });
    k.key('Enter');
    k.key('ArrowDown');
    k.key('ArrowUp');
    k.key('Escape');
    assert.deepEqual(k.names(), ['scrollRulesViewer', 'scrollRulesViewer', 'closeRulesViewer']);
    assert.ok(k.calls[0][1] > 0 && k.calls[1][1] < 0);
});
