// Repozytorium będzie publiczne: żadnych kluczy, kopii wyników, prawdziwych
// numerów telefonów ani adresu arkusza poza js/config.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' })
    .split('\0').filter(Boolean)
    .filter((f) => fs.existsSync(path.join(ROOT, f)));

// Te same przedrostki co w js/scores.js.
const POLISH_MOBILE_PREFIXES = ['45', '50', '51', '53', '57', '60', '66', '69', '72', '73', '78', '79', '88'];
// Przykłady z instrukcji i testów. Przedrostek z siedmioma zerami (np. do
// sprawdzenia listy przedrostków) też jest zmyślony.
const FAKE_NUMBERS = ['600100200', '600123456'];
const isFake = (digits) => FAKE_NUMBERS.includes(digits) || /^\d{2}0{7}$/.test(digits);

function textFiles() {
    return tracked.map((f) => ({ f, buf: fs.readFileSync(path.join(ROOT, f)) }))
        .filter(({ buf }) => !buf.includes(0))
        .map(({ f, buf }) => ({ f, text: buf.toString('utf8') }));
}

function mobileNumbersIn(text) {
    const found = [];
    const re = /(?<![\w+])(?:(?:\+|00)48[ -]?)?(\d{3})[ -]?(\d{3})[ -]?(\d{3})(?![\w])/g;
    for (const m of text.matchAll(re)) {
        const digits = m[1] + m[2] + m[3];
        if (POLISH_MOBILE_PREFIXES.includes(digits.slice(0, 2)) && !isFake(digits)) {
            found.push({ index: m.index, digits });
        }
    }
    return found;
}

test('the number check finds real-looking numbers and lets the fake examples through', () => {
    // Próbka składana w locie, żeby sam ten plik nie zawierał numeru.
    const [a, b, c] = ['5' + '12', '3' + '45', '6' + '78'];
    assert.equal(mobileNumbersIn(`tel. ${a} ${b} ${c}`).length, 1);
    assert.equal(mobileNumbersIn(`+48 ${a}${b}${c}`).length, 1);
    assert.equal(mobileNumbersIn(`0048${a}${b}${c}`).length, 1);
    assert.equal(mobileNumbersIn('600 100 200, 600 123 456, 600100200, +48 600 100 200').length, 0);
    assert.equal(mobileNumbersIn("'450000000', '880000000'").length, 0);
    assert.equal(mobileNumbersIn(`abc${a}${b}${c}def 1${a}${b}${c}`).length, 0);
});

test('no score copies or signing keys are tracked', () => {
    const bad = tracked.filter((f) => /\.(csv|p12|jks|keystore|pem)$/i.test(f));
    assert.deepEqual(bad, []);
});

test('.gitignore keeps signing keys out', () => {
    const lines = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split('\n').map((l) => l.trim());
    for (const pattern of ['*.csv', '*.p12', '*.jks', '*.keystore', '*.pem']) {
        assert.ok(lines.includes(pattern), `.gitignore lacks ${pattern}`);
    }
});

test('no tracked file holds a Polish mobile number other than the fake examples', () => {
    const hits = [];
    for (const { f, text } of textFiles()) {
        for (const hit of mobileNumbersIn(text)) {
            const line = text.slice(0, hit.index).split('\n').length;
            hits.push(`${f}:${line}`); // tylko plik i wiersz — nigdy sam numer
        }
    }
    assert.deepEqual(hits, []);
});

// Prawdziwy adres wdrożenia ma długi identyfikator (ok. 70 znaków). Skrócone
// przykłady w instrukcji i testach („AKfycb…”, „AKfy_x-1”) są w porządku.
function sheetAddressesIn(text) {
    const re = new RegExp('https://script\\.google\\.com' + '/macros/s/([A-Za-z0-9_-]{20,})', 'g');
    return [...text.matchAll(re)];
}

test('the address check spots a full deployment address but not the shortened examples', () => {
    const host = 'https://script.google.com' + '/macros/s/';
    assert.equal(sheetAddressesIn(host + 'AKfycbx' + 'Q'.repeat(60) + '/exec').length, 1);
    assert.equal(sheetAddressesIn(host + 'AKfycb…/exec ' + host + 'AKfy_x-1/exec ' + host + '…/exec').length, 0);
});

test('a real Sheet address appears only in js/config.js', () => {
    const files = textFiles().filter(({ text }) => sheetAddressesIn(text).length > 0).map(({ f }) => f);
    assert.deepEqual(files.filter((f) => f !== 'js/config.js'), []);
});
