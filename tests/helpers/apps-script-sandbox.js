// Uruchamia apps-script/Code.gs w Node z udawanym arkuszem Google
// (SpreadsheetApp, LockService, ContentService). Używane przez testy
// i przez tests/fake-sheet-server.js.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const CODE_GS = path.join(__dirname, '..', '..', 'apps-script', 'Code.gs');

// Jak prawdziwy arkusz traktuje wartości z appendRow (jak wpisane ręcznie):
// apostrof na początku wymusza tekst (i nie jest zapisywany), a tekst, który
// wygląda na liczbę, datę, wartość logiczną albo formułę, zostaje zamieniony.
function asTypedIntoSheet(value) {
    if (typeof value !== 'string') return value;
    if (value.startsWith("'")) return value.slice(1);
    if (value.startsWith('=')) return '#FORMUŁA ' + value;
    if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
    if (/^(TRUE|FALSE|PRAWDA|FAŁSZ)$/i.test(value)) return /^(TRUE|PRAWDA)$/i.test(value);
    const date = value.match(/^(\d{1,2})-(\d{1,2})$/);
    if (date) return new Date(2026, Number(date[2]) - 1, Number(date[1]));
    return value;
}

function createAppsScriptSandbox() {
    const tabs = new Map(); // nazwa zakładki -> { sheet, rows }
    const events = []; // kolejność zapisów, flush i blokady — do testów

    function makeSheet(name) {
        const rows = [];
        const sheet = {
            getName: () => name,
            appendRow: (row) => { rows.push(row.map(asTypedIntoSheet)); events.push('appendRow'); return sheet; },
            getLastRow: () => rows.length,
            getRange: (row, col, numRows = 1, numCols = 1) => {
                if (numRows < 1 || numCols < 1) {
                    throw new Error('The number of rows in the range must be at least 1.');
                }
                return {
                    getValues: () => rows.slice(row - 1, row - 1 + numRows).map((r) => {
                        const out = [];
                        for (let j = 0; j < numCols; j++) out.push(r[col - 1 + j] ?? '');
                        return out;
                    }),
                    getValue: () => (rows[row - 1] ? rows[row - 1][col - 1] ?? '' : ''),
                    setValue: (value) => {
                        while (rows.length < row) rows.push([]);
                        rows[row - 1][col - 1] = asTypedIntoSheet(value);
                        events.push('setValue');
                    },
                };
            },
            getDataRange: () => ({ getValues: () => rows.map((r) => r.slice()) }),
            setFrozenRows: () => sheet,
        };
        tabs.set(name, { sheet, rows });
        return sheet;
    }

    const spreadsheet = {
        getSheetByName: (name) => (tabs.has(name) ? tabs.get(name).sheet : null),
        insertSheet: (name) => makeSheet(name),
    };

    const context = {
        JSON, Date, Math, Number, String, Array, Object, isNaN,
        SpreadsheetApp: {
            getActiveSpreadsheet: () => spreadsheet,
            flush: () => events.push('flush'),
        },
        LockService: {
            getScriptLock: () => ({
                waitLock: () => events.push('waitLock'),
                releaseLock: () => events.push('releaseLock'),
            }),
        },
        ContentService: {
            MimeType: { JSON: 'application/json' },
            createTextOutput: (content) => {
                const output = { getContent: () => content, setMimeType: () => output };
                return output;
            },
        },
    };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(CODE_GS, 'utf8'), context, { filename: 'apps-script/Code.gs' });

    return {
        context,
        events,
        rows: (name = 'Wyniki') => (tabs.has(name) ? tabs.get(name).rows : null),
        // Tworzy zakładkę Wyniki z nagłówkiem i podanymi wierszami.
        seed: (dataRows) => {
            const sheet = makeSheet('Wyniki');
            sheet.appendRow(context.HEADERS);
            dataRows.forEach((r) => sheet.appendRow(r));
        },
        post: (payload) => JSON.parse(context.doPost({
            postData: { contents: typeof payload === 'string' ? payload : JSON.stringify(payload) },
        }).getContent()),
        get: () => JSON.parse(context.doGet({}).getContent()),
    };
}

module.exports = { createAppsScriptSandbox };
