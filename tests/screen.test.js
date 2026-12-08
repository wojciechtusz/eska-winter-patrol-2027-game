// Ekran tabletu przy stoisku nie gaśnie między graczami (Screen Wake Lock).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPageSandbox } = require('./helpers/page-sandbox');

const flush = () => new Promise((resolve) => setImmediate(resolve));

test('the game asks the browser to keep the screen on, and asks again when the tab comes back', async () => {
    const g = createPageSandbox();
    const requests = [];
    g.c.navigator.wakeLock = { request: async (type) => { requests.push(type); return {}; } };
    g.c.onload();
    await flush();
    assert.deepEqual(requests, ['screen']);

    g.document.visibilityState = 'hidden';
    g.document.dispatch('visibilitychange');
    assert.deepEqual(requests, ['screen'], 'asked while the tab is hidden');

    g.document.visibilityState = 'visible';
    g.document.dispatch('visibilitychange');
    await flush();
    assert.deepEqual(requests, ['screen', 'screen']);
});

test('a browser that refuses or lacks the screen lock still starts the game', async () => {
    const refusing = createPageSandbox();
    refusing.c.navigator.wakeLock = { request: () => Promise.reject(new Error('NotAllowedError')) };
    refusing.c.onload();
    await flush();
    assert.equal(refusing.get('gameState'), 'MENU');

    const throwing = createPageSandbox();
    throwing.c.navigator.wakeLock = { request: () => { throw new Error('not in this frame'); } };
    throwing.c.onload();
    assert.equal(throwing.get('gameState'), 'MENU');

    const old = createPageSandbox();
    old.c.onload();
    assert.equal(old.get('gameState'), 'MENU');
});
