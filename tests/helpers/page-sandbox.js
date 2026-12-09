// Uruchamia wszystkie skrypty gra.html (w tej samej kolejności) w Node,
// na udawanym DOM-ie: start strony (window.onload), pętla gry i zapis wyników
// bez przeglądarki. fetch i localStorage są podmienione, żeby sprawdzić,
// kiedy strona łączy się z arkuszem i czy działa bez dostępu do pamięci.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { fakeDocument, fakeElement } = require('./fake-dom');
const { mulberry32 } = require('./rng');

const ROOT = path.join(__dirname, '..', '..');

function pageScripts() {
    const html = fs.readFileSync(path.join(ROOT, 'gra.html'), 'utf8');
    return [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => m[1]);
}

// Kontekst canvas: każda metoda nic nie robi, measureText zwraca szerokość 0.
function fakeCanvasContext() {
    return new Proxy({}, {
        get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 0 }) : () => {}),
        set: (t, k, v) => { t[k] = v; return true; },
    });
}

function createPageSandbox({
    search = '',
    screen = { width: 1280, height: 720 },
    inner = { width: 1280, height: 720 },
    blockedStorage = false,
    seed = 1,
} = {}) {
    const document = fakeDocument();
    // Klasy z kodu strony (np. „hidden”) — jak po wczytaniu gra.html.
    const html = fs.readFileSync(path.join(ROOT, 'gra.html'), 'utf8');
    for (const [tag] of html.matchAll(/<[a-z]+\b[^>]*>/g)) {
        const id = (tag.match(/\sid="([^"]+)"/) || [])[1];
        const cls = (tag.match(/\sclass="([^"]+)"/) || [])[1];
        if (id && cls) document.getElementById(id).classList.add(...cls.split(/\s+/));
    }
    document.body = fakeElement({ id: 'body', removeChild() {} });
    document.documentElement = fakeElement({ requestFullscreen: async () => {} });
    document.fullscreenElement = null;
    document.visibilityState = 'visible';
    const documentListeners = {};
    document.addEventListener = (type, fn) => { (documentListeners[type] ||= []).push(fn); };
    document.dispatch = (type) => (documentListeners[type] || []).forEach((fn) => fn({ type }));
    document.getElementById('gameCanvas').getContext = fakeCanvasContext;

    const fetches = [];
    const opened = [];
    const store = new Map();
    const seededMath = Object.create(Math);
    seededMath.random = mulberry32(seed);

    const context = {
        console, Date, JSON, Promise, Number, String, Array, Object, Map, Set, Proxy,
        Math: seededMath,
        document,
        location: { search, href: `https://example.test/gra.html${search}` },
        screen,
        innerWidth: inner.width,
        innerHeight: inner.height,
        navigator: { getGamepads: () => [] },
        addEventListener: () => {},
        requestAnimationFrame: () => 0,
        setTimeout: () => 0,
        clearTimeout: () => {},
        setInterval: () => 0,
        clearInterval: () => {},
        open: (...args) => { opened.push(args); return null; },
        fetch: async (url, opts = {}) => {
            const body = opts.body ? JSON.parse(opts.body) : null;
            fetches.push({ url, method: opts.method || 'GET', body });
            // jak arkusz ze skryptem z limitem prób: start → próba nr 1 z 5
            const reply = opts.method !== 'POST' ? []
                : body && body.action === 'start' ? { status: 'ok', used: 1, limit: 5 } : { status: 'ok' };
            return { ok: true, json: async () => reply };
        },
    };
    if (blockedStorage) {
        // Przeglądarka z zablokowaną pamięcią (np. ramka na cudzej stronie): sam dostęp rzuca wyjątek.
        Object.defineProperty(context, 'localStorage', { get() { throw new Error('SecurityError: storage blocked'); } });
    } else {
        context.localStorage = {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k),
        };
    }
    context.window = context;
    vm.createContext(context);
    for (const file of pageScripts()) {
        vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });
        // Arkusz pod lokalnym adresem testowym, żeby strona miała dokąd wysyłać.
        if (file === 'js/config.js') context.GAME_CONFIG = { sheetsUrl: 'http://localhost:8787/exec' };
    }

    const get = (expr) => vm.runInContext(expr, context);
    let clock = 0;
    const frame = () => { clock += 1000 / 60; context.mainLoop(clock); };
    return { c: context, document, fetches, opened, store, get, frame };
}

module.exports = { createPageSandbox };
