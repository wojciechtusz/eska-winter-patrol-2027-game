// Jeden odczyt pada dla przeglądarki i aplikacji na tablet (js/pad.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadPad(browserPads, nativePad) {
    const c = {
        navigator: { getGamepads: () => browserPads },
    };
    c.window = c;
    if (nativePad !== undefined) c.nativePad = nativePad;
    vm.createContext(c);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'pad.js'), 'utf8'), c, { filename: 'js/pad.js' });
    return c;
}

const c = loadPad([], undefined);

test('the native pad wins over a browser pad, so the game is never driven twice', () => {
    const browser = { id: 'X', connected: true, buttons: [{ pressed: true }], axes: [0, 0] };
    const native = { connected: true, id: 'Tablet pad', buttons: [false, true], axes: [0.5, 0, 0, 0] };
    const pad = c.activePad([browser], native);
    assert.equal(pad.id, 'Tablet pad');
    assert.equal(pad.buttons[0].pressed, false);
    assert.equal(pad.buttons[1].pressed, true);
    assert.deepEqual(pad.axes, [0.5, 0, 0, 0]);
});

test('a browser pad is used when no native pad is connected', () => {
    const browser = { id: 'X', connected: true, buttons: [], axes: [] };
    assert.equal(c.activePad([null, browser], { connected: false, buttons: [], axes: [] }).id, 'X');
    assert.equal(c.activePad([null, browser], undefined).id, 'X');
});

test('no pad at all gives null', () => {
    assert.equal(c.activePad([], null), null);
    assert.equal(c.activePad([{ id: 'gone', connected: false, buttons: [], axes: [] }], null), null);
});

test('readPad reads the page: the app pad when there is one, else the browser pads', () => {
    const browser = { id: 'X', connected: true, buttons: [{ pressed: false }], axes: [0, 0] };
    assert.equal(loadPad([browser], undefined).readPad().id, 'X');
    const native = { connected: true, id: 'Tablet pad', buttons: [true], axes: [0, 0, 0, 0] };
    assert.equal(loadPad([browser], native).readPad().id, 'Tablet pad');
    assert.equal(loadPad(null, undefined).readPad(), null);
});
