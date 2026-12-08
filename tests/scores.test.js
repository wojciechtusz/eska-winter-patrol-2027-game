const test = require('node:test');
const assert = require('node:assert/strict');
const { createBrowserSandbox, plain, fakeFetch } = require('./helpers/browser-sandbox');

const OK_URL = 'http://localhost:8787/exec';
const BACKUP_KEY = 'retro_snowboard_players_registry_pl';
const OUTBOX_KEY = 'retro_snowboard_outbox_pl';

const sample = (id, score = 100) => ({
    id, timestamp: '2026-12-06T18:00:00.000Z', name: 'KASIA', phone: '600100200', score, maxCombo: 2,
});
const lastStatus = (calls) => calls.setSheetsStatus.at(-1)[0];

test('config status', () => {
    const { context: c } = createBrowserSandbox();
    const state = (cfg) => c.getSheetsConfigStatus(cfg).state;
    assert.equal(state(undefined), 'broken');
    assert.equal(state({ sheetsUrl: '' }), 'missing');
    assert.equal(state({ sheetsUrl: 'WKLEJ_TUTAJ_ADRES_KONCZACY_SIE_NA_/exec' }), 'missing');
    assert.equal(state({ sheetsUrl: 'https://script.google.com/macros/s/AKfy_x-1/exec' }), 'ok');
    assert.equal(state({ sheetsUrl: 'https://script.google.com/a/macros/firma.pl/s/AKfy/exec' }), 'ok');
    assert.equal(state({ sheetsUrl: 'https://docs.google.com/spreadsheets/d/x' }), 'invalid');
    assert.equal(state({ sheetsUrl: OK_URL }), 'ok');
    const spaced = c.getSheetsConfigStatus({ sheetsUrl: '  https://script.google.com/macros/s/AKfy/exec \n' });
    assert.equal(spaced.state, 'ok');
    assert.equal(spaced.url, 'https://script.google.com/macros/s/AKfy/exec');
});

test('normalizePhoneInput keeps digits, plus and single spaces', () => {
    const { context: c } = createBrowserSandbox();
    assert.equal(c.normalizePhoneInput('600-100-200abc'), '600100200');
    assert.equal(c.normalizePhoneInput('+48 600 100 200'), '+48 600 100 200');
    assert.equal(c.normalizePhoneInput('+48 (600) 100-200'), '+48 600 100200');
    assert.equal(c.normalizePhoneInput('  600   100 '), '600 100 ');
});

test('normalizePhoneInput never cuts digits off', () => {
    const { context: c } = createBrowserSandbox();
    assert.equal(c.normalizePhoneInput('0048 600 100 200'), '0048 600 100 200');
    assert.equal(c.normalizePhoneInput('12345678901234567890'), '12345678901234567890');
});

test('appendToPhone: on-screen keyboard adds only what the phone field allows', () => {
    const { context: c } = createBrowserSandbox();
    assert.equal(c.appendToPhone('600', 'A'), '600');
    assert.equal(c.appendToPhone('600', 'Ż'), '600');
    assert.equal(c.appendToPhone('600', '-'), '600');
    assert.equal(c.appendToPhone('', '+'), '+');
    assert.equal(c.appendToPhone('600', ' '), '600 ');
    assert.equal(c.appendToPhone('600 ', ' '), '600 ');
    assert.equal(c.appendToPhone('', ' '), '');
    assert.equal(c.appendToPhone('0048 600 100 20', '0'), '0048 600 100 200');
    assert.equal(c.appendToPhone('0048 600 100 200', '1'), '0048 600 100 200'); // 13 cyfr = limit (0048 + 9)
});

test('phoneNumberDigits accepts any 9-digit number in common formats', () => {
    const { context: c } = createBrowserSandbox();
    for (const raw of ['600123456', '600 123 456', '+48 600 123 456', '+48600123456', '48600123456',
        '0048 600 123 456', '+48 (600) 123-456', '600\u00a0123\u00a0456', ' 600 123 456 ',
        '712345678', '71 234 56 78', '123456789', '481234567']) {
        assert.match(c.phoneNumberDigits(raw), /^\d{9}$/, raw);
    }
    assert.equal(c.phoneNumberDigits('+48 600 123 456'), '600123456');
    assert.equal(c.phoneNumberDigits('0048 600 123 456'), '600123456');
    assert.equal(c.phoneNumberDigits('712345678'), '712345678');
});

test('phoneNumberDigits refuses anything that is not 9 digits', () => {
    const { context: c } = createBrowserSandbox();
    for (const raw of ['', '60012345', '6001234567', '+49 600 123 456', '+48 600 123 45', 'abc', null, undefined]) {
        assert.equal(c.phoneNumberDigits(raw), '', String(raw));
    }
});

test('phoneError messages', () => {
    const { context: c } = createBrowserSandbox();
    assert.equal(c.phoneError(''), 'PODAJ NUMER TELEFONU');
    assert.equal(c.phoneError('  '), 'PODAJ NUMER TELEFONU');
    assert.equal(c.phoneError('60012345'), 'PODAJ NUMER TELEFONU (9 CYFR)');
    assert.equal(c.phoneError('712345678'), '');
    assert.equal(c.phoneError('+48 600 123 456'), '');
});

test('formatPhone groups the 9 digits by three', () => {
    const { context: c } = createBrowserSandbox();
    assert.equal(c.formatPhone('600123456'), '600 123 456');
    assert.equal(c.formatPhone(''), '');
});

test('playerKey ignores case, spaces and phone formatting', () => {
    const { context: c } = createBrowserSandbox();
    assert.equal(c.playerKey('kasia ', '600 100 200'), c.playerKey('KASIA', '600100200'));
    assert.notEqual(c.playerKey('KASIA', '600100200'), c.playerKey('KASIA', ''));
});

test('topFivePerPlayer keeps best score per player', () => {
    const { context: c } = createBrowserSandbox();
    const results = [
        { name: 'KASIA', phone: '600100200', score: 100 },
        { name: 'OLA', phone: '', score: 200 },
        { name: 'kasia', phone: '600 100 200', score: 300 },
        { name: 'ADAM', phone: '', score: 50 },
        { name: 'EWA', phone: '', score: 250 },
        { name: 'JAN', phone: '', score: 150 },
        { name: 'PIOTR', phone: '', score: 10 },
    ];
    assert.deepEqual(plain(c.topFivePerPlayer(results)), [
        { name: 'KASIA', score: 300 },
        { name: 'EWA', score: 250 },
        { name: 'OLA', score: 200 },
        { name: 'JAN', score: 150 },
        { name: 'ADAM', score: 50 },
    ]);
});

test('createResult cleans the values', () => {
    const { context: c } = createBrowserSandbox();
    const r = c.createResult(' kasia ', '600-100-200', 1234.9, 3, new Date('2026-12-06T18:00:00Z'));
    assert.equal(r.name, 'KASIA');
    assert.equal(r.phone, '600 100 200');
    assert.equal(c.createResult('kasia', '+48600123456', 10, 1).phone, '600 123 456');
    assert.equal(r.score, 1234);
    assert.equal(r.maxCombo, 3);
    assert.equal(r.timestamp, '2026-12-06T18:00:00.000Z');
    assert.match(r.id, /^[a-z0-9]+-[a-z0-9]+$/);
    assert.notEqual(c.createResult('A', '', 1, 1).id, c.createResult('A', '', 1, 1).id);
});

test('loadList treats broken storage as empty', () => {
    const { context: c, store } = createBrowserSandbox();
    store.set(OUTBOX_KEY, '{broken');
    assert.deepEqual(plain(c.loadList(OUTBOX_KEY)), []);
});

test('sendResult is true only for a confirmed ok reply', async () => {
    const send = async (reply) => {
        const { context: c } = createBrowserSandbox({ fetch: fakeFetch({ postReplies: [reply] }) });
        return c.sendResult(OK_URL, sample('a'));
    };
    assert.equal(await send({ status: 'ok' }), true);
    assert.equal(await send({ status: 'error' }), false);
    assert.equal(await send('not-json'), false);
    assert.equal(await send(new Error('offline')), false);
});

test('flushOutbox sends everything in order and empties the outbox', async () => {
    const fetch = fakeFetch({ postReplies: [{ status: 'ok' }, { status: 'ok' }] });
    const { context: c, calls } = createBrowserSandbox({ config: { sheetsUrl: OK_URL }, fetch });
    c.saveList(OUTBOX_KEY, [sample('a'), sample('b')]);
    await c.flushOutbox();
    assert.deepEqual(fetch.posts().map((p) => p.body.id), ['a', 'b']);
    assert.deepEqual(plain(c.loadList(OUTBOX_KEY)), []);
    assert.equal(lastStatus(calls), 'SHEETS: POŁĄCZONO ✓');
});

test('flushOutbox keeps results when sending fails', async () => {
    const fetch = fakeFetch({ postReplies: [new Error('offline')] });
    const { context: c, calls } = createBrowserSandbox({ config: { sheetsUrl: OK_URL }, fetch });
    c.saveList(OUTBOX_KEY, [sample('a'), sample('b')]);
    await c.flushOutbox();
    assert.equal(fetch.posts().length, 1);
    assert.equal(c.loadList(OUTBOX_KEY).length, 2);
    assert.equal(lastStatus(calls), 'SHEETS: NIEWYSŁANE: 2 (PONOWIĘ AUTOMATYCZNIE)');
});

test('flushOutbox does not run twice concurrently', async () => {
    const fetch = fakeFetch({ postReplies: [{ status: 'ok' }, { status: 'ok' }] });
    const { context: c } = createBrowserSandbox({ config: { sheetsUrl: OK_URL }, fetch });
    c.saveList(OUTBOX_KEY, [sample('a')]);
    await Promise.all([c.flushOutbox(), c.flushOutbox()]);
    assert.equal(fetch.posts().length, 1);
});

test('flushOutbox does nothing without a sheet address', async () => {
    const fetch = fakeFetch({ postReplies: [{ status: 'ok' }] });
    const { context: c, calls } = createBrowserSandbox({ config: { sheetsUrl: '' }, fetch });
    c.saveList(OUTBOX_KEY, [sample('a')]);
    await c.flushOutbox();
    assert.equal(fetch.requests.length, 0);
    assert.equal(c.loadList(OUTBOX_KEY).length, 1);
    assert.equal(lastStatus(calls), 'SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)');
});

test('status texts for a bad config', async () => {
    const run = async (config) => {
        const { context: c, calls } = createBrowserSandbox({ config });
        await c.flushOutbox();
        return lastStatus(calls);
    };
    assert.equal(await run(undefined), 'SHEETS: BŁĄD W PLIKU config.js');
    assert.equal(await run({ sheetsUrl: 'https://docs.google.com/x' }), 'SHEETS: BŁĘDNY ADRES W config.js');
});

test('recordGameResult saves locally, queues and shows the score', () => {
    const { context: c, calls } = createBrowserSandbox({ config: { sheetsUrl: '' } });
    const { isNewRecord } = c.recordGameResult('KASIA', '600100200', 500, 2);
    assert.equal(isNewRecord, true);
    assert.equal(c.loadList(BACKUP_KEY).length, 1);
    assert.equal(c.loadList(OUTBOX_KEY).length, 1);
    const board = plain(calls.renderLeaderboard.at(-1)[0]);
    assert.deepEqual(board, [{ name: 'KASIA', score: 500, isNew: true }]);
});

test('recordGameResult: score 0 is never a record', () => {
    const { context: c } = createBrowserSandbox({ config: { sheetsUrl: '' } });
    assert.equal(c.recordGameResult('KASIA', '', 0, 1).isNewRecord, false);
});

test('refreshLeaderboard uses the sheet TOP 5 when reachable', async () => {
    const top = [{ name: 'OLA', score: 900 }];
    const { context: c, calls } = createBrowserSandbox({
        config: { sheetsUrl: OK_URL }, fetch: fakeFetch({ getReply: top }),
    });
    await c.refreshLeaderboard();
    assert.deepEqual(plain(calls.renderLeaderboard.at(-1)[0]), top);
});

test('refreshLeaderboard falls back to local results when the sheet is unreachable', async () => {
    const { context: c, calls } = createBrowserSandbox({
        config: { sheetsUrl: OK_URL }, fetch: fakeFetch({ getReply: () => new Error('offline') }),
    });
    c.saveList(BACKUP_KEY, [sample('a', 100), sample('b', 400)]);
    await c.refreshLeaderboard();
    assert.deepEqual(plain(calls.renderLeaderboard.at(-1)[0]), [{ name: 'KASIA', score: 400 }]);
});
