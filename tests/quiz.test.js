// Pula pytań quizu DOLNY ŚLĄSK (quiz/index.html): 30 pytań od Huberta (2026-12-09).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'quiz', 'index.html'), 'utf8');

function questionsPool() {
    const m = html.match(/const QUESTIONS_POOL = (\[[\s\S]*?\n    \]);/);
    assert.ok(m, 'QUESTIONS_POOL not found');
    return JSON.parse(JSON.stringify(vm.runInNewContext(m[1])));
}

// Klucz odpowiedzi w kolejności z listy Huberta.
const ANSWER_KEY = 'BCBBBABABABBBCABAABBAAABBABAAB';

test('quiz has the 30 questions from Hubert, in his order', () => {
    const pool = questionsPool();
    assert.equal(pool.length, 30);
    assert.deepEqual(pool.map((q) => q.id), Array.from({ length: 30 }, (_, i) => i + 1));
    assert.equal(pool.map((q) => q.correct).join(''), ANSWER_KEY);
    assert.match(pool[0].question, /tarasów, palmiarni/);
    assert.match(pool[29].question, /Samotnia/);
});

test('every question has A, B, C, a known picture and an explanation', () => {
    const scenes = new Set([...html.matchAll(/^ {8}(\w+): `/gm)].map((m) => m[1]));
    for (const q of questionsPool()) {
        assert.deepEqual(Object.keys(q.options), ['A', 'B', 'C'], `question ${q.id}`);
        assert.ok(scenes.has(q.theme), `question ${q.id}: no picture "${q.theme}"`);
        assert.ok(q.explanation.length > 20, `question ${q.id}: no explanation`);
        assert.ok(q.badge.length <= 24, `question ${q.id}: badge too long for the picture`);
    }
});

test('the picture label never gives the answer away', () => {
    for (const q of questionsPool()) {
        const wordsOf = (letter) => q.options[letter].toUpperCase().split(/[^A-ZĄĆĘŁŃÓŚŹŻ]+/);
        const others = new Set(['A', 'B', 'C'].filter((l) => l !== q.correct).flatMap(wordsOf));
        // słowa tylko z dobrej odpowiedzi (wspólne „ZAMEK”, „PARK” niczego nie zdradzają)
        const words = wordsOf(q.correct).filter((w) => w.length >= 5 && !others.has(w));
        for (const w of words) {
            assert.ok(!q.badge.includes(w), `question ${q.id}: badge "${q.badge}" contains "${w}"`);
        }
    }
});

test('the start screen and messages speak of 30 questions, not 40', () => {
    assert.match(html, /30 PYTAŃ W PULI/);
    assert.doesNotMatch(html, /\b40 (PYTAŃ|pytań|z 40)|40-pytaniowej/);
    // nowa pula — stara historia (numery 1–40 innych pytań) nie może jej zablokować
    assert.match(html, /dolny_slask_eska_used_question_ids_v2/);
});
