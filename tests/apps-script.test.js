const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppsScriptSandbox } = require('./helpers/apps-script-sandbox');

const HEADERS = ['Data i czas', 'Imię', 'Telefon', 'Wynik', 'Maks. kombo', 'ID', 'Sprawdzenie'];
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
    assert.deepEqual(plain(row.slice(1)), ['KASIA', '600100200', 1234, 3, 'a1', '']);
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
    s.post(result({ id: 'n2', name: '1-2', phone: '700 000 000', score: 200 }));
    assert.equal(s.rows()[1][1], '007');
    assert.equal(s.rows()[2][1], '1-2');
    assert.deepEqual(s.get(), [{ name: '007', score: 300 }, { name: '1-2', score: 200 }]);
});

test('doPost keeps a long formatted phone number whole', () => {
    const s = createAppsScriptSandbox();
    s.post(result({ phone: '0048 600 100 200' }));
    assert.equal(s.rows()[1][2], '0048 600 100 200');
});

// ---------- Limit prób (regulamin: 5 prób na numer telefonu) ----------

const start = (s, phone, tryId) => s.post({ action: 'start', phone, tryId });

test('start counts tries per phone number and refuses the sixth', () => {
    const s = createAppsScriptSandbox();
    for (let i = 1; i <= 5; i++) {
        assert.deepEqual(plain(start(s, '600 100 200', 't' + i)), { status: 'ok', used: i, limit: 5 });
    }
    assert.deepEqual(plain(start(s, '600100200', 't6')), { status: 'limit', used: 5, limit: 5 });
    assert.deepEqual(plain(start(s, '+48 600-100-200', 't7')), { status: 'limit', used: 5, limit: 5 });
    // inny numer ma swoje próby
    assert.deepEqual(plain(start(s, '700 000 000', 'u1')), { status: 'ok', used: 1, limit: 5 });
    assert.equal(s.rows('Próby').length, 1 + 6);
    assert.equal(s.rows('Wyniki'), null, 'a start writes no result');
});

test('the Próby tab gets headers and one row per try', () => {
    const s = createAppsScriptSandbox();
    start(s, '0048600100200', 'abc-1');
    const rows = s.rows('Próby');
    assert.deepEqual(plain(rows[0]), ['Data i czas', 'Telefon', 'Nr próby', 'ID próby', 'Zapisana przy']);
    assert.ok(rows[1][0] instanceof Date);
    assert.deepEqual(plain(rows[1].slice(1)), ['600 100 200', 1, 'abc-1', 'STARCIE']);
});

test('the same start sent twice uses one try', () => {
    const s = createAppsScriptSandbox();
    start(s, '600100200', 't1');
    assert.deepEqual(plain(start(s, '600100200', 't1')), { status: 'ok', used: 1, limit: 5 });
    assert.equal(s.rows('Próby').length, 2);
});

test('start without a 9-digit phone or a try ID is refused and writes nothing', () => {
    const s = createAppsScriptSandbox();
    assert.equal(start(s, '600 100', 't1').status, 'error');
    assert.equal(start(s, '', 't1').status, 'error');
    assert.equal(start(s, '600100200', '').status, 'error');
    assert.ok(s.rows('Próby') === null || s.rows('Próby').length <= 1);
});

test('deleting a number\'s rows in Próby gives it its tries back', () => {
    const s = createAppsScriptSandbox();
    for (let i = 1; i <= 5; i++) start(s, '600100200', 't' + i);
    const rows = s.rows('Próby');
    rows.splice(1, rows.length - 1);
    assert.deepEqual(plain(start(s, '600100200', 't6')), { status: 'ok', used: 1, limit: 5 });
});

test('a result of a try started online counts and is not registered twice', () => {
    const s = createAppsScriptSandbox();
    start(s, '600100200', 't1');
    s.post(result({ id: 'r1', tryId: 't1' }));
    assert.equal(s.rows('Próby').length, 2);
    assert.equal(s.rows()[1][6], '');
    assert.deepEqual(s.get(), [{ name: 'KASIA', score: 1234 }]);
});

test('a result played offline registers its try; over the limit it is marked and left out of TOP 5', () => {
    const s = createAppsScriptSandbox();
    for (let i = 1; i <= 4; i++) start(s, '600100200', 't' + i);
    s.post(result({ id: 'r5', tryId: 'off5', score: 100 }));
    s.post(result({ id: 'r6', tryId: 'off6', score: 9999 }));
    const tries = s.rows('Próby');
    assert.deepEqual(plain(tries.slice(-2).map((r) => r.slice(2))), [[5, 'off5', 'WYNIKU'], [6, 'off6', 'WYNIKU']]);
    assert.equal(s.rows()[1][6], '');
    assert.equal(s.rows()[2][6], 'PONAD LIMIT');
    assert.deepEqual(s.get(), [{ name: 'KASIA', score: 100 }]);
    // po wyniku ponad limit start dalej odmawia
    assert.equal(start(s, '600100200', 't7').status, 'limit');
});

test('a result without a try ID (older game version) still uses up a try', () => {
    const s = createAppsScriptSandbox();
    for (let i = 1; i <= 5; i++) s.post(result({ id: 'old' + i, score: i * 100 }));
    s.post(result({ id: 'old6', score: 5000 }));
    assert.equal(s.rows('Próby').length, 1 + 6);
    assert.equal(s.rows()[6][6], 'PONAD LIMIT');
    assert.deepEqual(s.get(), [{ name: 'KASIA', score: 500 }]);
});

test('a result without a valid phone number never reaches TOP 5', () => {
    const s = createAppsScriptSandbox();
    s.post(result({ id: 'x1', phone: '', score: 99999 }));
    s.post(result({ id: 'x2', phone: '123', score: 88888 }));
    assert.equal(s.rows()[1][6], 'BEZ NUMERU');
    assert.equal(s.rows()[2][6], 'BEZ NUMERU');
    assert.deepEqual(s.get(), []);
});

test('anything typed in the Sprawdzenie column hides the result from TOP 5', () => {
    const s = createAppsScriptSandbox();
    const d = new Date('2026-12-06T18:00:00Z');
    s.seed([
        [d, 'KASIA', "'600100200", 900, 1, 'a', 'UKRYTY'],
        [d, 'KASIA', "'600100200", 300, 1, 'b', ''],
        [d, 'OLA', "'700000000", 700, 1, 'c', 'x'],
    ]);
    assert.deepEqual(s.get(), [{ name: 'KASIA', score: 300 }]);
});

test('a Wyniki tab from before the limit gets the Sprawdzenie header', () => {
    const s = createAppsScriptSandbox();
    s.seed([]);
    s.rows()[0].length = 6; // stara zakładka: nagłówki A–F
    s.post(result());
    assert.deepEqual(plain(s.rows()[0]), HEADERS);
});

test('start commits its row before releasing the lock', () => {
    const s = createAppsScriptSandbox();
    start(s, '600100200', 't1');
    const appended = s.events.lastIndexOf('appendRow');
    const flushed = s.events.lastIndexOf('flush');
    const released = s.events.lastIndexOf('releaseLock');
    assert.ok(appended >= 0 && flushed > appended && released > flushed, s.events.join(' '));
});
