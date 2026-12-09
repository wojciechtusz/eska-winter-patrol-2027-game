// Limit prób w grze (regulamin: 5 prób na numer telefonu): arkusz liczy próby,
// a bez połączenia z nim — samo urządzenie.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createBrowserSandbox, plain, fakeFetch } = require('./helpers/browser-sandbox');
const { createGameSandbox } = require('./helpers/game-sandbox');

const OK_URL = 'http://localhost:8787/exec';
const TRIES_KEY = 'retro_snowboard_tries_pl';

// ---------- js/scores.js ----------

test('requestTry reads the sheet\'s answer', async () => {
    const ask = async (reply) => {
        const { context: c } = createBrowserSandbox({ fetch: fakeFetch({ postReplies: [reply] }) });
        return plain(await c.requestTry(OK_URL, '600 123 456', 't1'));
    };
    assert.deepEqual(await ask({ status: 'ok', used: 2, limit: 5 }), { state: 'ok', used: 2, limit: 5 });
    assert.deepEqual(await ask({ status: 'limit', used: 5, limit: 5 }), { state: 'limit', used: 5, limit: 5 });
    assert.deepEqual(await ask({ status: 'ok' }), { state: 'old-script' });
    assert.deepEqual(await ask({ status: 'error', message: 'x' }), { state: 'offline' });
    assert.deepEqual(await ask(new Error('offline')), { state: 'offline' });
    assert.deepEqual(await ask('not-json'), { state: 'offline' });
});

test('requestTry sends the phone and the try ID, never as part of the address', async () => {
    const fetch = fakeFetch({ postReplies: [{ status: 'ok', used: 1, limit: 5 }] });
    const { context: c } = createBrowserSandbox({ fetch });
    await c.requestTry(OK_URL, '600 123 456', 't1');
    assert.equal(fetch.requests[0].url, OK_URL);
    assert.deepEqual(fetch.requests[0].body, { action: 'start', phone: '600 123 456', tryId: 't1' });
});

test('beginTry: the sheet decides and the device remembers its count', async () => {
    const fetch = fakeFetch({ postReplies: [{ status: 'ok', used: 3, limit: 5 }, { status: 'limit', used: 5, limit: 5 }] });
    const { context: c, store } = createBrowserSandbox({ config: { sheetsUrl: OK_URL }, fetch });
    const first = plain(await c.beginTry('600 123 456'));
    assert.equal(first.ok, true);
    assert.equal(first.used, 3);
    assert.ok(first.tryId);
    assert.equal(fetch.posts()[0].body.tryId, first.tryId);
    assert.deepEqual(JSON.parse(store.get(TRIES_KEY)), { 600123456: 3 });
    assert.deepEqual(plain(await c.beginTry('600123456')), { ok: false, used: 5, limit: 5 });
    assert.deepEqual(JSON.parse(store.get(TRIES_KEY)), { 600123456: 5 });
});

test('beginTry without the sheet counts 5 tries per number on the device', async () => {
    const { context: c } = createBrowserSandbox({ config: { sheetsUrl: OK_URL } }); // fetch: brak sieci
    for (let i = 1; i <= 5; i++) {
        const t = plain(await c.beginTry('600 123 456'));
        assert.equal(t.ok, true);
        assert.equal(t.used, i);
    }
    assert.deepEqual(plain(await c.beginTry('+48 600 123 456')), { ok: false, used: 5, limit: 5 });
    assert.equal(plain(await c.beginTry('700 000 000')).used, 1, 'another number has its own tries');
});

test('beginTry with an older sheet script counts on the device and stops asking the sheet', async () => {
    const fetch = fakeFetch({ postReplies: [{ status: 'ok' }] });
    const { context: c } = createBrowserSandbox({ config: { sheetsUrl: OK_URL }, fetch });
    assert.equal(plain(await c.beginTry('600 123 456')).used, 1);
    assert.equal(plain(await c.beginTry('600 123 456')).used, 2);
    assert.equal(fetch.posts().length, 1, 'only one start request reaches the old script');
});

test('recordGameResult sends the try ID with the result', () => {
    const { context: c } = createBrowserSandbox({ config: { sheetsUrl: '' } });
    c.recordGameResult('KASIA', '600 123 456', 500, 2, 't-9');
    const outbox = JSON.parse(c.localStorage.getItem('retro_snowboard_outbox_pl'));
    assert.equal(outbox[0].tryId, 't-9');
});

// ---------- js/game.js ----------

function fillForm(g, phone = '600 123 456') {
    g.c.nameInput.value = 'KASIA';
    g.c.phoneInput.value = phone;
    g.c.rulesCheckbox.checked = true;
}

async function playOnce(g, phone) {
    fillForm(g, phone);
    await g.c.attemptStartGame();
    if (g.get('gameState') !== 'PLAYING') return false;
    g.c.endGame();
    g.c.returnToMainMenu();
    return true;
}

test('the same phone number plays 5 times, the sixth START is refused', async () => {
    const g = createGameSandbox();
    for (let i = 1; i <= 5; i++) {
        assert.equal(await playOnce(g, '600 123 456'), true, `try ${i}`);
        assert.ok(g.toasts.includes(`PRÓBA ${i} Z 5`));
    }
    assert.equal(await playOnce(g, '600123456'), false);
    assert.equal(g.toasts.at(-1), 'TEN NUMER WYKORZYSTAŁ JUŻ 5 Z 5 PRÓB');
    assert.equal(await playOnce(g, '700 000 000'), true, 'another number still plays');
});

test('the sheet\'s refusal stops the run; its count shows at game over', async () => {
    const g = createGameSandbox();
    const replies = [{ status: 'ok', used: 4, limit: 5 }, { status: 'limit', used: 5, limit: 5 }];
    g.c.GAME_CONFIG = { sheetsUrl: OK_URL };
    g.c.fetch = async (url, opts = {}) => {
        const body = opts.body ? JSON.parse(opts.body) : null;
        const reply = body && body.action === 'start' ? replies.shift() : { status: 'ok' };
        return { ok: true, json: async () => reply };
    };
    fillForm(g);
    await g.c.attemptStartGame();
    assert.equal(g.get('gameState'), 'PLAYING');
    g.c.endGame();
    assert.equal(g.document.getElementById('goTries').textContent, '4 Z 5');
    assert.equal(g.document.getElementById('goTriesRow').classList.contains('hidden'), false);
    g.c.returnToMainMenu();
    fillForm(g);
    await g.c.attemptStartGame();
    assert.equal(g.get('gameState'), 'MENU');
    assert.equal(g.toasts.at(-1), 'TEN NUMER WYKORZYSTAŁ JUŻ 5 Z 5 PRÓB');
});

test('START pressed again while the sheet answers starts only one run', async () => {
    const g = createGameSandbox();
    let answer;
    g.c.GAME_CONFIG = { sheetsUrl: OK_URL };
    g.c.fetch = () => new Promise((resolve) => { answer = resolve; });
    fillForm(g);
    const first = g.c.attemptStartGame();
    await new Promise((r) => setImmediate(r));
    assert.equal(g.document.getElementById('btnStartGame').disabled, true);
    assert.match(g.document.getElementById('btnStartGame').textContent, /SPRAWDZAM/);
    await g.c.attemptStartGame(); // zignorowane
    answer({ ok: true, json: async () => ({ status: 'ok', used: 1, limit: 5 }) });
    await first;
    assert.equal(g.get('gameState'), 'PLAYING');
    assert.equal(g.document.getElementById('btnStartGame').disabled, false);
    assert.equal(g.toasts.filter((t) => t.startsWith('PRÓBA')).length, 1);
});
