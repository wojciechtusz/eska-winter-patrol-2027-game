// Menu: poruszanie się padem po klawiaturze ekranowej, polu regulaminu i przycisku START.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { fakeDocument } = require('./helpers/fake-dom');

const ROOT = path.join(__dirname, '..');

function loadKeyboard() {
    const document = fakeDocument();
    const sounds = [];
    const context = {
        console, document,
        audio: new Proxy({}, { get: (t, name) => () => sounds.push(name) }),
        normalizePhoneInput: (v) => v,
        appendToPhone: (v, k) => v + k,
    };
    context.window = context;
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'keyboard.js'), 'utf8'), context, { filename: 'js/keyboard.js' });
    return { c: context, document, sounds, get: (expr) => vm.runInContext(expr, context) };
}

test('pad navigation follows the screen: tick box above the keys, START below them', () => {
    const { c, get } = loadKeyboard();
    const R = get('MENU_FOCUS_RULES');
    const S = get('MENU_FOCUS_START');
    assert.equal(R, 47);
    assert.equal(S, 48);
    // Pole regulaminu jest nad klawiaturą: w górę z pierwszego rzędu → regulamin.
    assert.equal(c.nextMenuFocus(0, 0, -1), R);
    assert.equal(c.nextMenuFocus(7, 0, -1), R);
    assert.equal(c.nextMenuFocus(0, -1, 0), R);   // pierwszy klawisz, w lewo → regulamin
    // Z regulaminu w dół → pierwszy klawisz; w prawo → przycisk PRZECZYTAJ obok; wyżej nic nie ma.
    assert.equal(c.nextMenuFocus(R, 0, 1), 0);
    assert.equal(c.nextMenuFocus(R, 1, 0), get('MENU_FOCUS_READ_RULES'));
    assert.equal(c.nextMenuFocus(R, 0, -1), R);
    assert.equal(c.nextMenuFocus(R, -1, 0), R);
    // START jest pod klawiaturą: w dół z ostatniego rzędu → START.
    assert.equal(c.nextMenuFocus(40, 0, 1), S);
    assert.equal(c.nextMenuFocus(46, 0, 1), S);
    assert.equal(c.nextMenuFocus(46, 1, 0), S);   // ostatni klawisz, w prawo → START
    assert.equal(c.nextMenuFocus(37, 0, 1), 46);  // pod nim nie ma klawisza → ostatni klawisz
    assert.equal(c.nextMenuFocus(35, 0, 1), 45);  // środkowy rząd, w dół → rząd niżej
    assert.equal(c.nextMenuFocus(12, 0, -1), 2);
    // Z START w górę lub w lewo → ostatni klawisz; dalej nic nie ma.
    assert.equal(c.nextMenuFocus(S, 0, -1), 46);
    assert.equal(c.nextMenuFocus(S, -1, 0), 46);
    assert.equal(c.nextMenuFocus(S, 0, 1), S);
    assert.equal(c.nextMenuFocus(S, 1, 0), S);
});

test('pad reaches the PRZECZYTAJ button to the right of the tick box', () => {
    const { c, get } = loadKeyboard();
    const R = get('MENU_FOCUS_RULES');
    const P = get('MENU_FOCUS_READ_RULES');
    assert.equal(P, 49);                          // START (48) i pole regulaminu (47) bez zmian
    assert.equal(c.nextMenuFocus(P, -1, 0), R);   // w lewo → pole regulaminu
    assert.equal(c.nextMenuFocus(P, 0, 1), 9);    // w dół → klawisz pod nim (prawy koniec 1. rzędu)
    assert.equal(c.nextMenuFocus(P, 0, -1), P);   // wyżej i dalej w prawo nic nie ma
    assert.equal(c.nextMenuFocus(P, 1, 0), P);
});

test('the focus ring shows on the PRZECZYTAJ button when it is selected', () => {
    const { c, document } = loadKeyboard();
    vm.runInContext('menuFocusIndex = MENU_FOCUS_READ_RULES', c);
    c.updateMenuFocusVisuals();
    assert.equal(document.getElementById('btnReadRules').classList.contains('focused'), true);
    assert.equal(document.getElementById('rulesBox').classList.contains('focused'), false);
});

test('toggleRules flips the tick box and clicks', () => {
    const { c, document, sounds } = loadKeyboard();
    const box = document.getElementById('rules-checkbox');
    assert.equal(box.checked, false);
    c.toggleRules();
    assert.equal(box.checked, true);
    c.toggleRules();
    assert.equal(box.checked, false);
    assert.ok(sounds.includes('playUiSelect'));
});

test('the focus ring shows on the tick box when it is selected', () => {
    const { c, document, get } = loadKeyboard();
    vm.runInContext('menuFocusIndex = MENU_FOCUS_RULES', c);
    c.updateMenuFocusVisuals();
    assert.equal(document.getElementById('rulesBox').classList.contains('focused'), true);
    assert.equal(document.getElementById('btnStartGame').classList.contains('focused'), false);
    vm.runInContext('menuFocusIndex = MENU_FOCUS_START', c);
    c.updateMenuFocusVisuals();
    assert.equal(document.getElementById('rulesBox').classList.contains('focused'), false);
    assert.equal(document.getElementById('btnStartGame').classList.contains('focused'), true);
    assert.equal(get('menuFocusIndex'), 48);
});

test('moving the pad focus brings START or the tick box into view on a small screen', () => {
    const { document, get } = loadKeyboard();
    const scrolled = [];
    const start = document.getElementById('btnStartGame');
    const rules = document.getElementById('rulesBox');
    start.scrollIntoView = (opts) => scrolled.push(['START', opts && opts.block]);
    rules.scrollIntoView = (opts) => scrolled.push(['RULES', opts && opts.block]);
    get('menuFocusIndex = MENU_FOCUS_START; updateMenuFocusVisuals()');
    get('menuFocusIndex = MENU_FOCUS_RULES; updateMenuFocusVisuals()');
    assert.deepEqual(scrolled, [['START', 'nearest'], ['RULES', 'nearest']]);
});
