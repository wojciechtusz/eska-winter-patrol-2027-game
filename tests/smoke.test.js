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
    'js/rules-viewer.js',
    'js/rules.js',
    'js/game.js',
    'js/render.js',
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
    assert.match(html, /<h1 class="visually-hidden">ESKA WINTER PATROL<\/h1>/);
    // Na ekranie zamiast napisu jest logo; nazwa zostaje w <h1> dla czytników ekranu.
    assert.match(html, /<img class="game-logo" src="img\/logo-eska-winter-patrol\.png" alt="Logo ESKA Winter Patrol">/);
    for (const f of ['index.html', 'gra.html', 'INSTRUKCJA.html', 'README.md', 'apps-script/Code.gs', 'js/scores.js']) {
        assert.doesNotMatch(read(f), /retro snowboard arcade/i, f);
    }
    assert.match(read('js/scores.js'), /eska_winter_patrol_wyniki_/);
});

// Sekcja przewodnika od nagłówka do następnego nagłówka tego samego poziomu.
const htmlSection = (html, id) => (html.match(new RegExp(`<h2 id="${id}"[\\s\\S]*?(?=<h2 |</main>|$)`)) || [''])[0];
const mdSection = (md, re) => (md.match(new RegExp(`^## [^\\n]*${re.source}[\\s\\S]*?(?=^## |(?![\\s\\S]))`, 'm')) || [''])[0];

test('both guides cover the website, the tablet app and embedding', () => {
    const guide = read('INSTRUKCJA.html');
    const readme = read('README.md');
    for (const id of ['strona', 'tablet', 'osadzanie']) {
        assert.ok(htmlSection(guide, id), `INSTRUKCJA.html has no #${id} section`);
        assert.match(guide, new RegExp(`<a href="#${id}">`), `INSTRUKCJA.html contents do not link #${id}`);
    }
    for (const re of [/Strona internetowa/, /Tablet/, /Osadzanie/]) {
        assert.ok(mdSection(readme, re), `README.md has no "## …${re.source}…" section`);
    }
});

test('the tablet guides use the website in Chrome and keep unsent results safe', () => {
    const sections = {
        'INSTRUKCJA.html #tablet': htmlSection(read('INSTRUKCJA.html'), 'tablet'),
        'README.md ## Tablet': mdSection(read('README.md'), /Tablet/),
    };
    for (const [name, text] of Object.entries(sections)) {
        assert.ok(text.includes('https://wojciechtusz.github.io/eska-winter-patrol-2027-game/'), `${name}: no website address`);
        assert.ok(text.includes('NIEWYSŁANE'), `${name}: no word about unsent results`);
        assert.ok(text.includes('SHEETS: POŁĄCZONO ✓'), `${name}: no "SHEETS: POŁĄCZONO ✓" check`);
        assert.match(text, /nie czyść danych/i, `${name}: no warning against clearing Chrome data`);
    }
});

test('the tablet guides keep the screen on between players', () => {
    assert.match(htmlSection(read('INSTRUKCJA.html'), 'tablet'), /Wygaszanie ekranu/);
    assert.match(mdSection(read('README.md'), /Tablet przy stoisku/), /Wygaszanie ekranu/);
});

test('no guide sends anyone to install an app any more', () => {
    for (const page of ['INSTRUKCJA.html', 'README.md', 'PRZEKAZANIE.html']) {
        assert.ok(!/\bAPK\b|\.apk\b|aplikacj\w* na tablet/i.test(read(page)), `${page} still mentions the tablet app`);
    }
});

test('no guide says pad B leaves the game for the start screen', () => {
    for (const page of ['INSTRUKCJA.html', 'README.md']) {
        assert.ok(!/\[B\][^.]*ekranu startowego/.test(read(page)), `${page} still says [B] goes back to the start screen`);
    }
});

test('the folder and the website keep their waiting results apart: the guides check both before clearing data', () => {
    const guide = read('INSTRUKCJA.html');
    const readme = read('README.md');
    assert.match(htmlSection(guide, 'strona'), /osobn/);
    assert.match(mdSection(readme, /Strona internetowa/), /osobn/);
    assert.match(htmlSection(guide, 'krok6'), /i z folderu, i ze strony/);
    assert.match(mdSection(readme, /Krok 6/), /i z folderu, i ze strony/);
});

test('the embed guides warn that the osadz.html preview is the real game, writing to the sheet', () => {
    assert.match(htmlSection(read('INSTRUKCJA.html'), 'osadzanie'), /prawdziwa gra/);
    assert.match(mdSection(read('README.md'), /Osadzanie/), /prawdziwa gra/);
});

test('the website guides replace the folder without copying an old config.js, and the embed waits for stage 3', () => {
    const guide = read('INSTRUKCJA.html');
    const readme = read('README.md');
    assert.ok(!/ze starego folderu/.test(htmlSection(guide, 'strona')), 'INSTRUKCJA still copies config.js from the old folder');
    assert.ok(!/ze starego folderu/.test(mdSection(readme, /Strona internetowa/)), 'README still copies config.js from the old folder');
    assert.ok(htmlSection(guide, 'strona').includes('https://wojciechtusz.github.io/eska-winter-patrol-2027-game/'));
    assert.ok(mdSection(readme, /Strona internetowa/).includes('https://wojciechtusz.github.io/eska-winter-patrol-2027-game/'));
    assert.match(htmlSection(guide, 'osadzanie'), /etap(u|ie) 3/);
    assert.match(mdSection(readme, /Osadzanie/), /etap(u|ie) 3/);
    assert.match(htmlSection(guide, 'osadzanie'), /osadz\.html/);
});

test('pages use the bundled fonts, not Google Fonts', () => {
    for (const page of ['gra.html', 'index.html', 'regulamin.html', 'osadz.html']) {
        const html = read(page);
        assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html), `${page} still loads Google Fonts`);
        assert.match(html, /<link rel="stylesheet" href="css\/fonts\.css">/, `${page} does not link css/fonts.css`);
    }
});

test('every font file named in css/fonts.css exists in fonts/', () => {
    const css = read('css/fonts.css');
    const urls = [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
    assert.ok(urls.length >= 3, 'expected @font-face rules for the three fonts');
    for (const u of urls) {
        assert.match(u, /^\.\.\/fonts\//, `${u} is not in fonts/`);
        assert.ok(fs.existsSync(path.join(ROOT, 'css', u)), `${u} is missing`);
    }
    for (const family of ["'Press Start 2P'", "'VT323'", "'Inter'"]) {
        assert.ok(css.includes(`font-family: ${family}`), `no @font-face for ${family}`);
    }
});
