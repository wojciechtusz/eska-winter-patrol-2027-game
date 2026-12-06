// Uruchamia js/scores.js w Node, w udawanej przeglądarce (vm).
// localStorage jest w pamięci, a funkcje z js/ui.js są zastąpione
// atrapami, które tylko zapisują, z czym je wywołano.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..');

function createBrowserSandbox({ config, fetch } = {}) {
    const store = new Map();
    const calls = { renderLeaderboard: [], setSheetsStatus: [], showToast: [] };
    const listeners = {};
    const context = {
        console, Date, Math, JSON, Promise, Number, String, Array, Object,
        setTimeout, clearTimeout,
        setInterval: () => 0,
        clearInterval: () => {},
        localStorage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k),
        },
        fetch: fetch || (async () => { throw new Error('offline'); }),
        addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
        renderLeaderboard: (...args) => calls.renderLeaderboard.push(args),
        setSheetsStatus: (...args) => calls.setSheetsStatus.push(args),
        showToast: (...args) => calls.showToast.push(args),
        gameState: 'MENU',
    };
    if (config !== undefined) context.GAME_CONFIG = config;
    context.window = context;
    vm.createContext(context);
    const file = path.join(ROOT, 'js', 'scores.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: 'js/scores.js' });
    return { context, store, calls, listeners };
}

// Obiekty z vm mają inne prototypy niż w testach — porównujemy ich kopie JSON.
const plain = (value) => JSON.parse(JSON.stringify(value));

// Udawany fetch: kolejne odpowiedzi POST z listy; GET zwraca getReply.
function fakeFetch({ postReplies = [], getReply = [] } = {}) {
    const requests = [];
    const fn = async (url, opts = {}) => {
        const method = (opts.method || 'GET').toUpperCase();
        requests.push({ url, method, body: opts.body ? JSON.parse(opts.body) : null });
        let reply = method === 'POST' ? postReplies.shift() : getReply;
        if (typeof reply === 'function') reply = await reply();
        if (reply instanceof Error) throw reply;
        if (reply === 'not-json') {
            return { ok: true, json: async () => { throw new SyntaxError('Unexpected token <'); } };
        }
        return { ok: true, json: async () => reply };
    };
    fn.requests = requests;
    fn.posts = () => requests.filter((r) => r.method === 'POST');
    return fn;
}

module.exports = { createBrowserSandbox, plain, fakeFetch };
