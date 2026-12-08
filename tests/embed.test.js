// Gra osadzona na stronie ESKI (gra.html?embed=1): karta startowa, brak
// zapytań do arkusza przed ZAGRAJ, działanie bez dostępu do pamięci przeglądarki.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createPageSandbox } = require('./helpers/page-sandbox');
const { steeringBot } = require('./helpers/game-sandbox');

const ROOT = path.join(__dirname, '..');
const flush = () => new Promise((resolve) => setImmediate(resolve));

test('pageStart: the menu normally, a start card when embedded, a new tab on phones', () => {
    const { c } = createPageSandbox();
    assert.equal(c.pageStart('', 1280, 720), 'menu');
    assert.equal(c.pageStart('?embed=1', 1920, 1080), 'card-inline');
    assert.equal(c.pageStart('?embed=1', 390, 844), 'card-newtab');
    assert.equal(c.pageStart('?embed=0', 390, 844), 'menu');
});

test('an embedded game asks the sheet for nothing until the player presses ZAGRAJ', async () => {
    const g = createPageSandbox({ search: '?embed=1', screen: { width: 1920, height: 1080 } });
    g.c.onload();
    await flush();
    assert.deepEqual(g.fetches, [], 'requests before ZAGRAJ');
    const card = g.document.getElementById('embedCard');
    assert.ok(!card.classList.contains('hidden'), 'start card not shown');
    assert.ok(g.document.getElementById('mainMenu').classList.contains('hidden'), 'menu shown behind the card');

    g.document.getElementById('btnEmbedPlay').click();
    await flush();
    assert.ok(card.classList.contains('hidden'), 'card still shown after ZAGRAJ');
    assert.ok(!g.document.getElementById('mainMenu').classList.contains('hidden'), 'menu not shown after ZAGRAJ');
    assert.ok(g.fetches.length > 0, 'TOP 5 not loaded after ZAGRAJ');
    assert.deepEqual(g.opened, []);
});

test('an embed on a phone opens the game in a new tab and never loads scores in the frame', async () => {
    const g = createPageSandbox({ search: '?embed=1', screen: { width: 390, height: 844 }, inner: { width: 390, height: 600 } });
    g.c.onload();
    g.document.getElementById('btnEmbedPlay').click();
    await flush();
    assert.equal(g.opened.length, 1);
    const [url, target, features] = g.opened[0];
    assert.equal(url, 'gra.html');
    assert.equal(target, '_blank');
    assert.match(features, /noopener/);
    assert.deepEqual(g.fetches, []);
    assert.ok(!g.document.getElementById('embedCard').classList.contains('hidden'), 'the frame keeps the card');
});

test('the normal page loads the TOP 5 straight away', async () => {
    const g = createPageSandbox();
    g.c.onload();
    await flush();
    assert.ok(g.fetches.length > 0);
    assert.ok(g.document.getElementById('embedCard').classList.contains('hidden'));
});

test('with browser storage blocked the page starts, a whole run plays and the result is still sent to the sheet', async () => {
    const g = createPageSandbox({ blockedStorage: true, seed: 4 });
    assert.throws(() => g.c.localStorage);
    g.c.onload();
    await flush();
    g.get('nameInput').value = 'KASIA';
    g.get('phoneInput').value = '600 123 456';
    g.get('rulesCheckbox').checked = true;
    g.c.attemptStartGame();
    assert.equal(g.get('gameState'), 'PLAYING');
    const bot = steeringBot(g);
    const player = { keysDown: g.get('keysDown'), triggerJumpOrTrick: g.c.triggerJumpOrTrick };
    for (let i = 0; i < 60 * 400 && g.get('gameState') === 'PLAYING'; i++) {
        bot(player);
        g.frame();
    }
    assert.equal(g.get('gameState'), 'GAMEOVER');
    for (let i = 0; i < 5; i++) await flush();
    const posts = g.fetches.filter((f) => f.method === 'POST');
    assert.equal(posts.length, 1, 'the run result is sent once even though nothing could be saved');
});

test('the embed help page gives the exact game snippet', () => {
    const snippet = '<div style="max-width:1100px;margin:0 auto"><iframe src="https://wojciechtusz.github.io/eska-winter-patrol-2027-game/gra.html?embed=1" style="width:100%;aspect-ratio:16/10;min-height:520px;border:0" allow="fullscreen; gamepad; autoplay" allowfullscreen title="ESKA WINTER PATROL"></iframe></div>';
    const page = fs.readFileSync(path.join(ROOT, 'osadz.html'), 'utf8');
    const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    assert.ok(unescape(page).includes(snippet), 'snippet missing or changed');
    assert.match(page, /Nie przekazuj tego kodu ESCE przed uruchomieniem etapu 3/);
});
