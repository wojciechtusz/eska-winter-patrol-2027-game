// Uruchamia js/rules.js + js/scores.js + js/game.js w Node, bez przeglądarki,
// z powtarzalnym losowaniem. Pozwala „botom” przejechać cały zjazd klatka po klatce.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { fakeDocument } = require('./fake-dom');
const { mulberry32 } = require('./rng');

const ROOT = path.join(__dirname, '..', '..');
const FILES = ['js/rules.js', 'js/scores.js', 'js/game.js'];
const FRAME = 1 / 60;

// screenW/screenH to rozmiar okna; stok ma zawsze ten sam rozmiar (SLOPE w js/rules.js).
function createGameSandbox({ screenW = 1280, screenH = 720, seed = 1 } = {}) {
    const document = fakeDocument();
    const store = new Map();
    const toasts = [];
    const seededMath = Object.create(Math);
    seededMath.random = mulberry32(seed);
    const audio = new Proxy({}, { get: () => () => {} });

    const context = {
        console, Date, JSON, Promise, Number, String, Array, Object, Map, Set,
        Math: seededMath,
        innerWidth: screenW,
        innerHeight: screenH,
        addEventListener: () => {},
        document,
        localStorage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k),
        },
        fetch: async () => { throw new Error('offline'); },
        setTimeout, clearTimeout,
        setInterval: () => 0,
        clearInterval: () => {},
        audio,
        showToast: (msg) => toasts.push(msg),
        renderLeaderboard: () => {},
        setSheetsStatus: () => {},
        keysDown: {},
        inputState: {},
        nameInput: document.getElementById('player-name-input'),
        phoneInput: document.getElementById('player-phone-input'),
        rulesCheckbox: document.getElementById('rules-checkbox'),
        setActiveInputField: () => {},
        updateMenuFocusVisuals: () => {},
        scrollMenuFocusIntoView: () => {},
        MENU_FOCUS_RULES: 47,
        menuFocusIndex: 0,
    };
    context.window = context;
    vm.createContext(context);
    for (const file of FILES) {
        vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });
    }

    const get = (expr) => vm.runInContext(expr, context);
    const set = (name, value) => vm.runInContext(`${name} = ${JSON.stringify(value)}`, context);
    const step = (dt = FRAME) => context.updateGame(dt);
    const start = () => context.startGame();

    function runBot(bot, maxSeconds) {
        while (get('gameState') === 'PLAYING' && get('playTime') < maxSeconds) {
            bot(context);
            step(FRAME);
        }
        return { seconds: get('playTime'), score: get('score'), lives: get('lives'), level: get('level') };
    }

    return { c: context, document, toasts, get, set, step, start, runBot };
}

// Prosty „zwykły gracz” do porównań: jedzie do najbliższej bramki,
// omija przeszkody przed sobą, a po wybiciu ze skoczni robi triki.
function steeringBot(g) {
    return (c) => {
        const px = g.get('player.x');
        const py = g.get('player.y');
        const w = g.get('width');
        const hit = g.get('HIT_RADIUS');
        const gates = g.get('gates').filter((gate) => !gate.passed && gate.y > py && gate.y < py + 450);
        const ahead = g.get('obstacles').filter((o) => o.y > py - 10 && o.y < py + 200);
        const blocked = (x) => ahead.some((o) => Math.abs(o.x - x) < hit[o.type] + 22);
        let target = gates.length ? gates[0].x + gates[0].width / 2 : px;
        if (blocked(target)) {
            let best = null;
            for (let x = 80; x <= w - 80; x += 10) {
                if (!blocked(x) && (best === null || Math.abs(x - px) < Math.abs(best - px))) best = x;
            }
            if (best !== null) target = best;
        }
        c.keysDown.ArrowLeft = target < px - 6;
        c.keysDown.ArrowRight = target > px + 6;
        if (g.get('player.isAirborne') && g.get('player.launch') === 'ramp') c.triggerJumpOrTrick();
    };
}

module.exports = { createGameSandbox, steeringBot };
