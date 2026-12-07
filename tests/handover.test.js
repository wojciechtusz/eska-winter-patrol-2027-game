// Strona przekazania dla Huberta (PRZEKAZANIE.html): linki działają,
// a lista punktów do potwierdzenia zgadza się z regulaminem.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('the handover page is a Polish page for Hubert', () => {
    const html = read('PRZEKAZANIE.html');
    assert.match(html, /<html lang="pl">/);
    assert.match(html, /<title>[^<]*przekazanie[^<]*<\/title>/i);
    assert.match(html, /Hubert/);
});

test('every local link on the handover page points to a file in the folder', () => {
    const html = read('PRZEKAZANIE.html');
    const refs = [...html.matchAll(/\bhref="([^"]+)"/g)].map((m) => m[1])
        .filter((r) => !/^(https?:|mailto:|#)/.test(r))
        .map((r) => r.split('#')[0]);
    assert.ok(refs.length >= 5, 'expected links to the game, quiz, regulamin and guide');
    for (const ref of refs) {
        assert.ok(fs.existsSync(path.join(ROOT, ref)), `PRZEKAZANIE.html links to missing ${ref}`);
    }
});

test('the handover page lists exactly the regulamin points still to confirm', () => {
    const openInRules = (read('regulamin.html').match(/<mark class="todo">/g) || []).length;
    const listed = (read('PRZEKAZANIE.html').match(/class="todo-point"/g) || []).length;
    assert.equal(listed, openInRules,
        'regulamin.html changed its yellow points — update the list in PRZEKAZANIE.html');
});

test('the handover page holds no sheet address and no phone number', () => {
    const html = read('PRZEKAZANIE.html');
    assert.doesNotMatch(html, /script\.google\.com\/macros\/s\/AKfy[\w-]{20,}/);
    assert.doesNotMatch(html, /(?<!\d)(?:\+?48[ -]?)?[4-8]\d{2}[ -]?\d{3}[ -]?\d{3}(?!\d)/);
});
