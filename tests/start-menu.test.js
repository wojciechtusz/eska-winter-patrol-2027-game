// Ekran startowy (A — gra, B — quiz), quiz i regulamin: czy wszystko jest
// na miejscu i czy linki prowadzą do istniejących plików.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const hrefs = (html) => [...html.matchAll(/href="([^"#]+)"/g)].map((m) => m[1]).filter((h) => !/^https?:/.test(h));

test('start screen offers A — game and B — quiz', () => {
    const html = read('index.html');
    assert.match(html, /<a[^>]+id="tileGame"[^>]+href="gra\.html"/);
    assert.match(html, /<a[^>]+id="tileQuiz"[^>]+href="quiz\/index\.html"/);
    assert.ok(exists('gra.html'), 'gra.html is missing');
    assert.ok(exists('quiz/index.html'), 'quiz/index.html is missing');
});

test('the game lives in gra.html and still loads its own files', () => {
    const html = read('gra.html');
    assert.match(html, /<canvas id="gameCanvas">/);
    assert.match(html, /<link rel="stylesheet" href="css\/style\.css">/);
});

test('game and quiz lead back to the start screen', () => {
    assert.ok(hrefs(read('gra.html')).includes('index.html'), 'gra.html has no link to index.html');
    assert.ok(hrefs(read('quiz/index.html')).includes('../index.html'), 'quiz has no link to ../index.html');
});

test('regulamin exists and is linked from the start screen and the game, not from the quiz', () => {
    assert.ok(exists('regulamin.html'), 'regulamin.html is missing');
    assert.match(read('regulamin.html'), /<h1>[^<]*Regulamin/i);
    assert.ok(hrefs(read('index.html')).includes('regulamin.html'));
    assert.ok(hrefs(read('gra.html')).includes('regulamin.html'));
    // Quiz nie jest częścią konkursu z regulaminu (decyzja z 7.12.2026).
    assert.ok(!hrefs(read('quiz/index.html')).some((h) => /regulamin/.test(h)), 'quiz still links the regulamin');
});

test('every local link on the new pages points to a file that exists', () => {
    for (const page of ['index.html', 'quiz/index.html', 'regulamin.html']) {
        const dir = path.dirname(page);
        for (const href of hrefs(read(page))) {
            const target = path.normalize(path.join(dir, href.split('?')[0]));
            assert.ok(exists(target), `${page} → ${href} (no ${target})`);
        }
    }
});

test('the tick box in the game links the regulamin in a new tab', () => {
    const box = read('gra.html').match(/<label id="rulesBox"[\s\S]*?<\/label>/);
    assert.ok(box, 'no rules tick box in gra.html');
    assert.match(box[0], /<input type="checkbox" id="rules-checkbox">/);
    assert.match(box[0], /<a[^>]+href="regulamin\.html"[^>]+target="_blank"[^>]*>REGULAMIN<\/a>/);
});

test('regulamin carries the organiser details from Hubert and covers the game only', () => {
    const text = read('regulamin.html').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const needle of [
        'Time S.A.', 'Jubilerskiej 10', '0000295857', '526-10-04-620',   // organizator
        'eskawinter.eska.pl', '11.01.2027', '21.02.2027',                 // gdzie i kiedy
        '1000 zł brutto', 'imię i nazwisko', '5 prób',                     // nagroda, dane, próby
        'konkursy@eska.pl', 'iod@grupazpr.pl',                            // reklamacje, IOD
        'Załącznik nr 1', 'Załącznik nr 2',                               // informacje RODO
    ]) {
        assert.ok(text.includes(needle), `regulamin.html is missing: ${needle}`);
    }
    assert.doesNotMatch(text, /quiz/i, 'the quiz is not part of the regulamin');
    assert.doesNotMatch(text, /Flash/, 'no Flash requirement — the game does not use it');
    // Po usunięciu części o quizie rozdziały idą po kolei: A, B, C…
    const letters = [...read('regulamin.html').matchAll(/<h2>([A-Z])\. /g)].map((m) => m[1]).join('');
    assert.equal(letters, 'ABCDEFGH');
});

test('the game has a PRZECZYTAJ button next to the tick box and a regulamin window', () => {
    const html = read('gra.html');
    const row = html.match(/<div class="rules-row">[\s\S]*?<\/button>\s*<\/div>/);
    assert.ok(row, 'no rules row (tick box + PRZECZYTAJ) in gra.html');
    assert.match(row[0], /<label id="rulesBox"/);
    assert.match(row[0], /<button type="button" id="btnReadRules"[^>]*>[^<]*PRZECZYTAJ/);
    assert.match(html, /<div id="rulesViewer" class="rules-viewer hidden"[\s\S]*?<iframe id="rulesFrame"/);
    assert.match(html, /<button type="button" id="btnCloseRules"/);
    // Skrypt okienka ładuje się po klawiaturze (menu) i przed obsługą pada (input.js).
    const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
    const at = (f) => scripts.indexOf(f);
    assert.ok(at('js/rules-viewer.js') > at('js/keyboard.js') && at('js/rules-viewer.js') < at('js/input.js'));
});

test('regulamin opened in the game window hides its own bar and follows the pad', () => {
    const html = read('regulamin.html');
    assert.match(html, /location\.hash === '#okno'/);
    assert.match(html, /regulaminScrollBy/);
    assert.match(html, /regulaminScrollTop/);
    assert.match(html, /regulaminClose/);
});

test('quiz fills the whole window on laptops, TVs and tablets instead of a narrow card', () => {
    const html = read('quiz/index.html');
    const app = html.match(/<div id="app" class="([^"]*)"/);
    assert.ok(app, 'quiz has no #app container');
    assert.doesNotMatch(app[1], /\bsm:[wh]-\[\d+px\]/, 'a fixed card size leaves black bars on wide screens');
    assert.doesNotMatch(html, /sm:min-h-\[\d+px\]/, 'a fixed minimum height overflows laptop screens');
    assert.match(html, /function fitQuizToScreen\(\)/);
    // Po powiększeniu (zoom) kontener ma mieć dokładnie rozmiar okna
    assert.match(html, /app\.style\.width = `\$\{viewWidth \/ scale\}px`/);
    assert.match(html, /app\.style\.height = `\$\{viewHeight \/ scale\}px`/);
    // W poziomie układ dwukolumnowy
    assert.match(html, /app\.classList\.toggle\('wide', wide\)/);
    for (const screen of ['screen-start', 'screen-quiz']) {
        assert.match(html, new RegExp(`#app\\.wide #${screen}:not\\(\\.hidden\\) \\{\\s*display: grid;`), `${screen} has no wide layout`);
    }
});

