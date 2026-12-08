// Wyniki: kopia lokalna, wysyłka do Google Sheets z ponawianiem
// oraz tabela TOP 5 (jeden wpis na gracza).
//
// Każdy zakończony zjazd trafia do dwóch list w localStorage:
//  - kopii zapasowej (wszystkie wyniki, do pobrania skrótem Ctrl+Shift+E),
//  - kolejki do wysłania (usuwany dopiero, gdy arkusz potwierdzi zapis).

const BACKUP_KEY = 'retro_snowboard_players_registry_pl';
const OUTBOX_KEY = 'retro_snowboard_outbox_pl';
const SYNC_INTERVAL_MS = 60000;
const NAME_MAX = 12;
const PHONE_MAX_DIGITS = 13; // „0048” + 9 cyfr — więcej klawiatura ekranowa nie dopisze
// Początki polskich numerów komórkowych (numery stacjonarne, np. 71…, gra odrzuca).
const POLISH_MOBILE_PREFIXES = ['45', '50', '51', '53', '57', '60', '66', '69', '72', '73', '78', '79', '88'];
const CSV_HEADERS = ['Data i czas', 'Imię', 'Telefon', 'Wynik', 'Maks. kombo', 'ID'];

const SHEETS_URL_PATTERNS = [
    /^https:\/\/script\.google\.com\/(macros|a\/macros\/[^/]+)\/s\/[\w-]+\/exec$/,
    /^http:\/\/(localhost|127\.0\.0\.1):\d+\//, // lokalny „udawany arkusz” do testów
];

let currentBoard = [];
let flushInProgress = false;
let sheetsSending = false;
let sheetsReachable = null; // null = jeszcze nie wiadomo, true/false = wynik ostatniej próby

// ---------- Konfiguracja (js/config.js) ----------

function getSheetsConfigStatus(config) {
    if (!config || typeof config !== 'object') return { state: 'broken', url: '' };
    const url = String(config.sheetsUrl == null ? '' : config.sheetsUrl).trim();
    if (!url || url.includes('WKLEJ_TUTAJ')) return { state: 'missing', url: '' };
    const valid = SHEETS_URL_PATTERNS.some((pattern) => pattern.test(url));
    return { state: valid ? 'ok' : 'invalid', url };
}

function currentSheetsConfig() {
    return getSheetsConfigStatus(window.GAME_CONFIG);
}

function updateSheetsStatus() {
    const cfg = currentSheetsConfig();
    if (cfg.state === 'broken') return setSheetsStatus('SHEETS: BŁĄD W PLIKU config.js', 'warn');
    if (cfg.state === 'missing') return setSheetsStatus('SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)', 'local');
    if (cfg.state === 'invalid') return setSheetsStatus('SHEETS: BŁĘDNY ADRES W config.js', 'warn');
    if (sheetsSending) return setSheetsStatus('SHEETS: WYSYŁANIE...', 'local');
    const unsent = loadList(OUTBOX_KEY).length;
    if (unsent > 0) return setSheetsStatus(`SHEETS: NIEWYSŁANE: ${unsent} (PONOWIĘ AUTOMATYCZNIE)`, 'warn');
    if (sheetsReachable === true) return setSheetsStatus('SHEETS: POŁĄCZONO ✓', 'ok');
    if (sheetsReachable === false) return setSheetsStatus('SHEETS: BRAK POŁĄCZENIA', 'warn');
    return setSheetsStatus('SHEETS: ŁĄCZENIE...', 'local');
}

// ---------- Dane gracza ----------

// Zostawia cyfry, „+” i pojedyncze spacje. Niczego nie ucina — za długi numer
// zatrzyma phoneError, zamiast po cichu zapisać obcięty (zły) numer.
function normalizePhoneInput(raw) {
    return String(raw == null ? '' : raw)
        .replace(/[^0-9+ ]/g, '')
        .replace(/ {2,}/g, ' ')
        .replace(/^ +/, '');
}

// Klawiatura ekranowa: dopisuje znak tylko, jeśli pasuje do pola telefonu
// i numer nie przekroczy 13 cyfr.
function appendToPhone(current, key) {
    const next = normalizePhoneInput(current + key);
    if (next.length <= current.length) return current;
    if (phoneDigits(next).length > PHONE_MAX_DIGITS) return current;
    return next;
}

function phoneDigits(phone) {
    return String(phone == null ? '' : phone).replace(/\D/g, '');
}

// 9 cyfr polskiej komórki albo '' (gdy to nie jest polski numer komórkowy).
// Przyjmuje dowolne odstępy, kreski i nawiasy oraz początek +48, 0048 lub 48.
function polishMobileDigits(raw) {
    const text = String(raw == null ? '' : raw).trim();
    let digits = text.replace(/\D/g, '');
    if (text.startsWith('+')) {
        if (!digits.startsWith('48')) return '';
        digits = digits.slice(2);
    } else if (digits.startsWith('0048')) {
        digits = digits.slice(4);
    } else if (digits.length === 11 && digits.startsWith('48')) {
        digits = digits.slice(2);
    }
    if (!/^\d{9}$/.test(digits)) return '';
    return POLISH_MOBILE_PREFIXES.includes(digits.slice(0, 2)) ? digits : '';
}

// '600123456' → '600 123 456' (tak numer trafia do arkusza i kopii zapasowej).
function formatPhone(digits) {
    const d = String(digits == null ? '' : digits);
    return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
}

// Komunikat dla gracza albo '' gdy numer jest dobry.
function phoneError(raw) {
    if (String(raw == null ? '' : raw).trim() === '') return 'PODAJ NUMER TELEFONU';
    return polishMobileDigits(raw) ? '' : 'PODAJ POLSKI NUMER KOMÓRKOWY (9 CYFR)';
}

function cleanName(name) {
    return String(name == null ? '' : name).trim().toUpperCase().slice(0, NAME_MAX);
}

function playerKey(name, phone) {
    return cleanName(name) + '|' + phoneDigits(phone);
}

function createResult(name, phone, score, maxCombo, now = new Date()) {
    return {
        id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
        timestamp: now.toISOString(),
        name: cleanName(name) || 'GRACZ',
        phone: formatPhone(polishMobileDigits(phone)),
        score: Math.max(0, Math.floor(Number(score) || 0)),
        maxCombo: Math.max(1, Math.floor(Number(maxCombo) || 1)),
    };
}

// ---------- TOP 5 ----------

// Najlepszy wynik każdego gracza (imię + cyfry telefonu), malejąco, max 5.
function topFivePerPlayer(results) {
    const best = new Map();
    for (const r of results || []) {
        if (!r || !cleanName(r.name)) continue;
        const score = Math.floor(Number(r.score) || 0);
        if (score <= 0) continue;
        const key = playerKey(r.name, r.phone);
        const prev = best.get(key);
        if (!prev || score > prev.score) best.set(key, { name: cleanName(r.name), score });
    }
    return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 5);
}

// Wstawia świeży wynik do tabeli od razu po zjeździe (zanim odpowie arkusz).
// Tu znamy tylko imiona z tabeli, więc tego samego gracza rozpoznajemy po imieniu.
function boardWithResult(board, result) {
    const entry = { name: result.name, score: result.score, isNew: true };
    if (entry.score <= 0) return { board: board.slice(), inserted: false };
    const same = board.find((e) => e.name === entry.name);
    if (same && same.score >= entry.score) return { board: board.slice(), inserted: false };
    const merged = board
        .filter((e) => e !== same)
        .concat(entry)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
    return { board: merged, inserted: merged.includes(entry) };
}

function showBoard(board) {
    currentBoard = board.map(({ name, score }) => ({ name, score }));
    renderLeaderboard(board);
}

async function refreshLeaderboard() {
    const cfg = currentSheetsConfig();
    let board = null;
    if (cfg.state === 'ok') {
        board = await fetchTopFive(cfg.url);
        sheetsReachable = board !== null;
        updateSheetsStatus();
    }
    showBoard(board || topFivePerPlayer(loadList(BACKUP_KEY)));
}

// ---------- localStorage ----------

// Gdy przeglądarka nie pozwala zapisać listy (gra osadzona na obcej stronie
// w karcie incognito, pełna pamięć), lista zostaje w pamięci otwartej strony —
// wynik i tak trafi do arkusza, dopóki strona jest otwarta.
const unsavedLists = {};

function loadList(key) {
    if (unsavedLists[key]) return unsavedLists[key].slice();
    try {
        const value = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(value) ? value : [];
    } catch (e) {
        return [];
    }
}

function saveList(key, list) {
    try {
        localStorage.setItem(key, JSON.stringify(list));
        delete unsavedLists[key];
    } catch (e) {
        // pełna lub zablokowana pamięć przeglądarki — gra działa dalej
        unsavedLists[key] = list.slice();
    }
}

// ---------- Komunikacja z arkuszem ----------

// Zwraca true tylko wtedy, gdy arkusz odpowiedział {status: "ok"}.
async function sendResult(url, result) {
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(result),
        });
        const data = await response.json();
        return !!data && data.status === 'ok';
    } catch (e) {
        return false;
    }
}

async function fetchTopFive(url) {
    try {
        const response = await fetch(url, { method: 'GET' });
        if (!response.ok) return null;
        const data = await response.json();
        if (!Array.isArray(data)) return null;
        return data
            .filter((e) => e && cleanName(e.name) && Number.isFinite(Number(e.score)))
            .slice(0, 5)
            .map((e) => ({ name: cleanName(e.name), score: Math.floor(Number(e.score)) }));
    } catch (e) {
        return null;
    }
}

// Wysyła kolejkę po jednym wyniku, od najstarszego. Przy pierwszym błędzie
// przerywa — reszta poczeka na następną próbę (co minutę lub po powrocie sieci).
async function flushOutbox() {
    if (flushInProgress) return;
    const cfg = currentSheetsConfig();
    if (cfg.state !== 'ok') {
        updateSheetsStatus();
        return;
    }
    flushInProgress = true;
    const sentIds = new Set();
    try {
        for (;;) {
            const next = loadList(OUTBOX_KEY)[0];
            if (!next || sentIds.has(next.id)) break; // pusto albo pamięć nie daje się zapisać
            sheetsSending = true;
            updateSheetsStatus();
            const ok = await sendResult(cfg.url, next);
            sheetsSending = false;
            sheetsReachable = ok;
            if (!ok) break;
            sentIds.add(next.id);
            saveList(OUTBOX_KEY, loadList(OUTBOX_KEY).filter((r) => r.id !== next.id));
        }
    } finally {
        flushInProgress = false;
        sheetsSending = false;
        updateSheetsStatus();
    }
    if (sentIds.size > 0) await refreshLeaderboard();
}

// ---------- Koniec gry ----------

function recordGameResult(name, phone, score, maxCombo) {
    const result = createResult(name, phone, score, maxCombo);
    saveList(BACKUP_KEY, loadList(BACKUP_KEY).concat(result));
    saveList(OUTBOX_KEY, loadList(OUTBOX_KEY).concat(result));

    const { board, inserted } = boardWithResult(currentBoard, result);
    showBoard(board);
    updateSheetsStatus();
    flushOutbox();
    return { isNewRecord: result.score > 0 && inserted };
}

// ---------- Kopia zapasowa CSV (Ctrl+Shift+E) ----------

function exportBackupCsv() {
    const rows = loadList(BACKUP_KEY);
    if (rows.length === 0) {
        showToast('BRAK ZAPISANYCH WYNIKÓW DO POBRANIA');
        return;
    }
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const when = (iso) => {
        const d = new Date(iso);
        return isNaN(d) ? '' : d.toLocaleString('pl-PL');
    };
    const lines = [CSV_HEADERS.map(cell).join(';')].concat(rows.map((r) => [
        when(r.timestamp),
        r.name,
        r.phone === 'BRAK' ? '' : r.phone,
        r.score == null ? 0 : r.score,
        r.maxCombo,
        r.id,
    ].map(cell).join(';')));

    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eska_winter_patrol_wyniki_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`POBRANO KOPIĘ: ${rows.length} WYNIKÓW`);
}

// ---------- Start ----------

function initScores() {
    showBoard(topFivePerPlayer(loadList(BACKUP_KEY)));
    updateSheetsStatus();
    refreshLeaderboard().then(flushOutbox);
    setInterval(flushOutbox, SYNC_INTERVAL_MS);
    setInterval(() => {
        if (gameState === 'MENU') refreshLeaderboard();
    }, SYNC_INTERVAL_MS);
    window.addEventListener('online', () => flushOutbox());
}
