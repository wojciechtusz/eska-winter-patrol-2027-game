// Rysowanie: kolory stoku mają zostać takie jak przed etapem 1.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function recordingContext() {
    const calls = [];
    const ctx = { calls };
    ctx.fillRect = (...args) => calls.push({ fill: ctx.fillStyle, rect: args });
    return ctx;
}

function loadRender(globals) {
    const context = vm.createContext({ ...globals });
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'render.js'), 'utf8');
    vm.runInContext(src, context, { filename: 'js/render.js' });
    return context;
}

test('the slope keeps its blue and orange edge stripes on both sides', () => {
    const ctx = recordingContext();
    const c = loadRender({ ctx, width: 1280, height: 720, distanceTraveled: 0, EDGE_TREE_BAND: [26, 52] });
    c.drawRetroBackground();
    const has = (fill, rect) => ctx.calls.some((k) => k.fill === fill && JSON.stringify(k.rect) === JSON.stringify(rect));
    assert.ok(has('#0284c7', [0, 0, 20, 720]), 'left blue stripe');
    assert.ok(has('#0284c7', [1260, 0, 20, 720]), 'right blue stripe');
    assert.ok(has('#ff6b00', [20, 0, 5, 720]), 'left orange stripe');
    assert.ok(has('#ff6b00', [1255, 0, 5, 720]), 'right orange stripe');
    const colours = new Set(ctx.calls.map((k) => k.fill));
    assert.deepEqual([...colours].sort(), ['#0284c7', '#f8fbff', '#ff6b00', 'rgba(186, 230, 253, 0.35)'].sort());
});
