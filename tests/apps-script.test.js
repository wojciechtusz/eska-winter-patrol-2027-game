const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppsScriptSandbox } = require('./helpers/apps-script-sandbox');

const HEADERS = ['Data i czas', 'Imię', 'Telefon', 'Wynik', 'Maks. kombo', 'ID'];
const result = (overrides = {}) => ({
    id: 'a1', timestamp: '2026-12-06T18:00:00.000Z', name: 'kasia', phone: '600100200',
    score: 1234.7, maxCombo: 3, ...overrides,
});
const plain = (v) => JSON.parse(JSON.stringify(v));

test('doPost creates the Wyniki tab with headers', () => {
    const s = createAppsScriptSandbox();
    s.post(result());
    assert.deepEqual(plain(s.rows()[0]), HEADERS);
});

test('doPost stores one row', () => {
    const s = createAppsScriptSandbox();
    assert.deepEqual(s.post(result()), { status: 'ok' });
    const row = s.rows()[1];
    assert.equal(row[0].toISOString(), '2026-12-06T18:00:00.000Z');
    assert.deepEqual(plain(row.slice(1)), ['KASIA', '600100200', 1234, 3, 'a1']);
});

test('doPost ignores a repeated ID', () => {
    const s = createAppsScriptSandbox();
    assert.equal(s.post(result()).status, 'ok');
    assert.equal(s.post(result()).status, 'ok');
    assert.equal(s.rows().length, 2);
});

test('doPost with empty phone stores an empty cell', () => {
    const s = createAppsScriptSandbox();
    s.post(result({ phone: '' }));
    assert.equal(s.rows()[1][2], '');
});

test('doPost with invalid JSON replies status error and adds no row', () => {
    const s = createAppsScriptSandbox();
    assert.equal(s.post('{not json').status, 'error');
    assert.ok(s.rows() === null || s.rows().length <= 1);
});

test('doPost stores a name that looks like a formula as text', () => {
    const s = createAppsScriptSandbox();
    s.post(result({ name: '=1+1', id: 'x=SUM(A1)' }));
    const row = s.rows()[1];
    assert.equal(row[1], '=1+1');
    assert.equal(row[5], 'xSUMA1');
});

test('doGet returns best score per player', () => {
    const s = createAppsScriptSandbox();
    const d = new Date('2026-12-06T18:00:00Z');
    s.seed([
        [d, 'KASIA', "'600100200", 100, 1, 'a'],
        [d, 'KASIA', "'600100200", 900, 1, 'b'],
        [d, 'kasia', "'600 100 200", 500, 1, 'c'],
        [d, 'OLA', '', 700, 1, 'd'],
        [d, 'ADAM', '', 300, 1, 'e'],
        [d, 'EWA', '', 650, 1, 'f'],
        [d, 'JAN', '', 200, 1, 'g'],
        [d, 'PIOTR', '', 100, 1, 'h'],
    ]);
    const top = s.get();
    assert.deepEqual(top, [
        { name: 'KASIA', score: 900 },
        { name: 'OLA', score: 700 },
        { name: 'EWA', score: 650 },
        { name: 'ADAM', score: 300 },
        { name: 'JAN', score: 200 },
    ]);
    assert.ok(top.every((e) => !('phone' in e)));
});

test('doGet without the tab returns []', () => {
    const s = createAppsScriptSandbox();
    assert.deepEqual(s.get(), []);
});

test('doPost commits the row before releasing the lock', () => {
    const s = createAppsScriptSandbox();
    s.post(result());
    const appended = s.events.lastIndexOf('appendRow');
    const flushed = s.events.lastIndexOf('flush');
    const released = s.events.lastIndexOf('releaseLock');
    assert.ok(appended >= 0 && flushed > appended && released > flushed, s.events.join(' '));
});

test('doPost keeps names that look like numbers or dates as text', () => {
    const s = createAppsScriptSandbox();
    s.post(result({ id: 'n1', name: '007', score: 300 }));
    s.post(result({ id: 'n2', name: '1-2', phone: '', score: 200 }));
    assert.equal(s.rows()[1][1], '007');
    assert.equal(s.rows()[2][1], '1-2');
    assert.deepEqual(s.get(), [{ name: '007', score: 300 }, { name: '1-2', score: 200 }]);
});

test('doPost keeps a long formatted phone number whole', () => {
    const s = createAppsScriptSandbox();
    s.post(result({ phone: '0048 600 100 200' }));
    assert.equal(s.rows()[1][2], '0048 600 100 200');
});
