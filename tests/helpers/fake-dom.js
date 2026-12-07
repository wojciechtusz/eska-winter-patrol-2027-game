// Minimalny „udawany” DOM do testów w Node: elementy pamiętają wartości,
// klasy i style, a metody rysowania na canvas nic nie robią.
function fakeClassList() {
    const set = new Set();
    return {
        add: (...names) => names.forEach((n) => set.add(n)),
        remove: (...names) => names.forEach((n) => set.delete(n)),
        toggle: (name, force) => {
            const on = force === undefined ? !set.has(name) : Boolean(force);
            if (on) set.add(name); else set.delete(name);
            return on;
        },
        contains: (name) => set.has(name),
    };
}

const noopObject = () => new Proxy({}, { get: (target, key) => (key in target ? target[key] : () => {}), set: (target, key, value) => { target[key] = value; return true; } });

function fakeElement(init = {}) {
    const listeners = {};
    return {
        value: '',
        checked: false,
        textContent: '',
        innerHTML: '',
        style: {},
        dataset: {},
        children: [],
        classList: fakeClassList(),
        listeners,
        addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
        appendChild(child) { this.children.push(child); return child; },
        querySelectorAll: () => [],
        querySelector: () => null,
        focus() {},
        click() { (listeners.click || []).forEach((fn) => fn({ preventDefault() {} })); },
        getContext: () => noopObject(),
        ...init,
    };
}

function fakeDocument() {
    const byId = new Map();
    return {
        activeElement: null,
        getElementById(id) {
            if (!byId.has(id)) byId.set(id, fakeElement({ id }));
            return byId.get(id);
        },
        createElement: (tag) => fakeElement({ tagName: String(tag).toUpperCase() }),
    };
}

module.exports = { fakeElement, fakeDocument };
