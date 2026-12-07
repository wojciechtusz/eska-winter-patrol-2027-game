// Szybkie testy struktury projektu: czy każdy plik JS da się wczytać
// i czy gra.html ładuje skrypty i style w dobrej kolejności.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const SCRIPT_ORDER = [
    'js/config.js',
    'js/audio.js',
    'js/ui.js',
    'js/scores.js',
    'js/keyboard.js',
    'js/rules.js',
    'js/game.js',
    'js/render.js',
    'js/app.js',
    'js/pad.js',
    'js/input.js',
    'js/main.js',
];

test('every js file parses', () => {
    const files = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'));
    assert.ok(files.length > 0, 'no files in js/');
    for (const f of files) {
        const rel = `js/${f}`;
        assert.doesNotThrow(() => new vm.Script(read(rel), { filename: rel }), rel);
    }
});

test('gra.html loads scripts in order', () => {
    const html = read('gra.html');
    const srcs = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(srcs, SCRIPT_ORDER);
});

test('gra.html links the stylesheet', () => {
    assert.match(read('gra.html'), /<link rel="stylesheet" href="css\/style\.css">/);
});

test('guide embeds the current Code.gs', () => {
    const html = read('INSTRUKCJA.html');
    const match = html.match(/<textarea id="code-gs"[^>]*>([\s\S]*?)<\/textarea>/);
    assert.ok(match, 'no <textarea id="code-gs"> in INSTRUKCJA.html');
    const unescaped = match[1]
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
    assert.equal(unescaped.trim(), read('apps-script/Code.gs').trim());
});

test('Code.gs asks only for access to its own spreadsheet', () => {
    assert.match(read('apps-script/Code.gs'), /@OnlyCurrentDoc/);
});

test('the game is called ESKA WINTER PATROL', () => {
    const html = read('gra.html');
    assert.match(html, /<title>ESKA WINTER PATROL<\/title>/);
    assert.match(html, /<h1>ESKA WINTER PATROL<\/h1>/);
    for (const f of ['index.html', 'gra.html', 'INSTRUKCJA.html', 'README.md', 'apps-script/Code.gs', 'js/scores.js']) {
        assert.doesNotMatch(read(f), /retro snowboard arcade/i, f);
    }
    assert.match(read('js/scores.js'), /eska_winter_patrol_wyniki_/);
});
