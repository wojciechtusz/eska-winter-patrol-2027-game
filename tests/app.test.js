// Aplikacja na tablet: wersja z nazwy przeglądarki aplikacji, ekran startowy
// w aplikacji (bez kafelka quizu do etapu 4) i przycisk [B] na padzie,
// który z pustego menu gry wraca do ekranu startowego.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { fakeDocument, fakeElement } = require('./helpers/fake-dom');
const { createPageSandbox } = require('./helpers/page-sandbox');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const CHROME_UA = 'Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const APP_UA = 'Mozilla/5.0 (Linux; Android 14; SM-X200; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Safari/537.36 EskaWinterPatrolApp/1.2.0';

function loadAppJs(userAgent) {
    const ctx = { navigator: { userAgent } };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(read('js/app.js'), ctx, { filename: 'js/app.js' });
    return ctx;
}

test('the app version comes from the app user agent; browsers have none', () => {
    const c = loadAppJs(CHROME_UA);
    assert.equal(c.appVersionFromUserAgent(APP_UA), '1.2.0');
    assert.equal(c.appVersionFromUserAgent('Mozilla/5.0 (wv) EskaWinterPatrolApp/0.0.17-test'), '0.0.17-test');
    assert.equal(c.appVersionFromUserAgent(CHROME_UA), null);
    assert.equal(c.appVersionFromUserAgent(''), null);
    assert.equal(c.appVersionFromUserAgent(undefined), null);
});

test('isApp reads the page user agent', () => {
    assert.equal(loadAppJs(APP_UA).isApp(), true);
    assert.equal(loadAppJs(CHROME_UA).isApp(), false);
});

// Ekran startowy (index.html) na udawanym DOM-ie, z klawiaturą.
function loadStartScreen(userAgent) {
    const html = read('index.html');
    const document = fakeDocument();
    const tilesBox = fakeElement();
    document.querySelector = (sel) => (sel === '.tiles' ? tilesBox : null);
    document.getElementById('tileGame').getAttribute = () => 'gra.html';
    document.getElementById('tileQuiz').getAttribute = () => 'quiz/index.html';
    const listeners = {};
    const ctx = {
        console, document,
        navigator: { userAgent, getGamepads: () => [] },
        location: { href: 'index.html' },
        addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
        requestAnimationFrame: () => 0,
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
        vm.runInContext(read(src), ctx, { filename: src });
    }
    vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], ctx, { filename: 'index.html' });
    const key = (code) => (listeners.keydown || []).forEach((fn) => fn({ code, preventDefault() {} }));
    return { ctx, document, tilesBox, key };
}

test('index.html loads js/app.js before js/pad.js', () => {
    const srcs = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(srcs, ['js/app.js', 'js/pad.js']);
});

test('in the app the start screen shows the version and only the game tile', () => {
    const s = loadStartScreen(APP_UA);
    const label = s.document.getElementById('appVersion');
    assert.equal(label.textContent, 'v1.2.0');
    assert.equal(label.hidden, false);
    assert.equal(s.document.getElementById('tileQuiz').style.display, 'none');
    assert.ok(s.tilesBox.classList.contains('single'), 'the game tile does not fill the row');

    s.key('KeyB');
    assert.equal(s.ctx.location.href, 'index.html', 'B opened the hidden quiz');
    s.key('ArrowRight');
    s.key('Enter');
    assert.equal(s.ctx.location.href, 'gra.html');
});

test('in a browser the start screen keeps both tiles and shows no version', () => {
    const s = loadStartScreen(CHROME_UA);
    assert.equal(s.document.getElementById('appVersion').textContent, '');
    assert.notEqual(s.document.getElementById('tileQuiz').style.display, 'none');
    assert.ok(!s.tilesBox.classList.contains('single'));
    s.key('KeyB');
    assert.equal(s.ctx.location.href, 'quiz/index.html');
});

// Gra (gra.html) z padem z aplikacji: kolejne odczyty pada.
function padGame(options) {
    const g = createPageSandbox(options);
    g.c.onload();
    const buttons = Array(17).fill(false);
    g.c.nativePad = { connected: true, id: 'Tablet pad', buttons, axes: [0, 0, 0, 0] };
    g.get('pollGamepad(0.016)');
    const press = (index) => {
        buttons[index] = true;
        g.get('pollGamepad(0.016)');
        buttons[index] = false;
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
