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

test('regulamin exists and is linked from the start screen and the quiz', () => {
    assert.ok(exists('regulamin.html'), 'regulamin.html is missing');
    assert.match(read('regulamin.html'), /<h1>[^<]*Regulamin/i);
    assert.ok(hrefs(read('index.html')).includes('regulamin.html'));
    assert.ok(hrefs(read('quiz/index.html')).includes('../regulamin.html'));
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

test('regulamin carries the organiser details from Hubert and the quiz rules', () => {
    const text = read('regulamin.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const needle of [
        'Time S.A.', 'Jubilerskiej 10', '0000295857', '526-10-04-620',   // organizator
        'eskawinter.eska.pl', '11.01.2027', '21.02.2027',                 // gdzie i kiedy
        '1000 zł brutto', 'imię i nazwisko', '5 prób',                     // nagroda, dane, próby
        'konkursy@eska.pl', 'iod@grupazpr.pl',                            // reklamacje, IOD
        'Załącznik nr 1', 'Załącznik nr 2',                               // informacje RODO
        'DOLNY ŚLĄSK QUIZ', '8 z 10', '40 pytań',                         // quiz
    ]) {
        assert.ok(text.includes(needle), `regulamin.html is missing: ${needle}`);
    }
    assert.doesNotMatch(text, /Flash/, 'no Flash requirement — the game does not use it');
});

test('quiz card scales to the window on laptops, TVs and tablets instead of overflowing', () => {
    const html = read('quiz/index.html');
    const card = html.match(/<div id="app" class="[^"]*\bsm:w-\[(\d+)px\][^"]*\bsm:h-\[(\d+)px\]/);
    assert.ok(card, 'quiz card has no fixed size on wider screens (sm:w-[…px] sm:h-[…px])');
    assert.match(html, /function fitQuizToScreen\(\)/);
    assert.match(html, new RegExp(`CARD_WIDTH = ${card[1]};`), 'fitQuizToScreen width differs from the card');
    assert.match(html, new RegExp(`CARD_HEIGHT = ${card[2]};`), 'fitQuizToScreen height differs from the card');
    assert.doesNotMatch(html, /sm:min-h-\[\d+px\]/, 'a fixed minimum height overflows laptop screens');
});
