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

// 9 cyfr numeru albo '' (gdy cyfr nie jest 9). Nie sprawdza, czy to komórka ani czy
// numer jest polski — błędny numer to problem gracza (nikt się z nim nie skontaktuje).
// Przyjmuje dowolne odstępy, kreski i nawiasy oraz początek +48, 0048 lub 48.
function phoneNumberDigits(raw) {
    let digits = String(raw == null ? '' : raw).replace(/\D/g, '');
    if (digits.length === 13 && digits.startsWith('0048')) digits = digits.slice(4);
    else if (digits.length === 11 && digits.startsWith('48')) digits = digits.slice(2);
    return /^\d{9}$/.test(digits) ? digits : '';
}

// '600123456' → '600 123 456' (tak numer trafia do arkusza i kopii zapasowej).
function formatPhone(digits) {
    const d = String(digits == null ? '' : digits);
    return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
}

// Komunikat dla gracza albo '' gdy numer jest dobry.
function phoneError(raw) {
    if (String(raw == null ? '' : raw).trim() === '') return 'PODAJ NUMER TELEFONU';
    return phoneNumberDigits(raw) ? '' : 'PODAJ NUMER TELEFONU (9 CYFR)';
}

function cleanName(name) {
    return String(name == null ? '' : name).trim().toUpperCase().slice(0, NAME_MAX);
}

function playerKey(name, phone) {
    return cleanName(name) + '|' + phoneDigits(phone);
}

function newId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function createResult(name, phone, score, maxCombo, now = new Date()) {
    return {
        id: newId(),
        timestamp: now.toISOString(),
        name: cleanName(name) || 'GRACZ',
        phone: formatPhone(phoneNumberDigits(phone)),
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

// ---------- Limit prób (regulamin, rozdział C, pkt 2) ----------
//
// Przed każdym zjazdem gra pyta arkusz, czy numer ma jeszcze próbę. Arkusz liczy
// próby w zakładce „Próby” i to jego odpowiedź się liczy. Bez połączenia z arkuszem
// gra liczy próby na tym urządzeniu; wynik takiego zjazdu arkusz policzy, gdy dotrze
// (ponad limit dostanie „PONAD LIMIT” i nie wejdzie do TOP 5).

const TRIES_KEY = 'retro_snowboard_tries_pl'; // { '600123456': ile prób }
const TRY_LIMIT = 5;
const TRY_TIMEOUT_MS = 8000;

let sheetCountsTries = true; // false, gdy arkusz ma starszy skrypt, który nie liczy prób
let unsavedTries = null;     // gdy przeglądarka nie pozwala zapisać

// Prośba do arkusza o próbę: {state: 'ok' | 'limit', used, limit},
// {state: 'old-script'} albo {state: 'offline'} (brak odpowiedzi, błąd, za długo).
async function requestTry(url, phone, tryId, timeoutMs = TRY_TIMEOUT_MS) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'start', phone, tryId }),
            signal: controller ? controller.signal : undefined,
        });
        const data = await response.json();
        const used = Math.floor(Number(data && data.used));
        const limit = Math.floor(Number(data && data.limit));
        const counted = Number.isFinite(used) && used >= 0 && Number.isFinite(limit) && limit >= 1;
        if (data && (data.status === 'ok' || data.status === 'limit') && counted) {
            return { state: data.status, used, limit };
        }
        if (data && data.status === 'ok') return { state: 'old-script' };
        return { state: 'offline' };
    } catch (e) {
        return { state: 'offline' };
    } finally {
        if (timer) clearTimeout(timer);
    }
}

function loadTries() {
    if (unsavedTries) return { ...unsavedTries };
    try {
        const value = JSON.parse(localStorage.getItem(TRIES_KEY) || '{}');
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (e) {
        return {};
    }
}

function localTriesUsed(digits) {
    return Math.max(0, Math.floor(Number(loadTries()[digits]) || 0));
}

function setLocalTriesUsed(digits, used) {
    const tries = loadTries();
    tries[digits] = used;
    try {
        localStorage.setItem(TRIES_KEY, JSON.stringify(tries));
        unsavedTries = null;
    } catch (e) {
        unsavedTries = tries;
    }
}

// Czy ten numer może zacząć zjazd. {ok: true, tryId, used, limit} — to próba nr used;
// {ok: false, used, limit} — numer wykorzystał już wszystkie próby.
async function beginTry(phone) {
    const digits = phoneNumberDigits(phone);
    const tryId = newId();
    const cfg = currentSheetsConfig();
    if (cfg.state === 'ok' && sheetCountsTries) {
        const reply = await requestTry(cfg.url, formatPhone(digits), tryId);
        if (reply.state === 'ok' || reply.state === 'limit') {
            sheetsReachable = true;
            updateSheetsStatus();
            setLocalTriesUsed(digits, reply.used); // arkusz wie lepiej (np. po zwolnieniu prób)
            if (reply.state === 'limit') return { ok: false, used: reply.used, limit: reply.limit };
            return { ok: true, tryId, used: reply.used, limit: reply.limit };
        }
        if (reply.state === 'old-script') {
            sheetCountsTries = false;
        } else {
            sheetsReachable = false;
            updateSheetsStatus();
        }
    }
    const used = localTriesUsed(digits);
    if (used >= TRY_LIMIT) return { ok: false, used, limit: TRY_LIMIT };
    setLocalTriesUsed(digits, used + 1);
    return { ok: true, tryId, used: used + 1, limit: TRY_LIMIT };
}

// ---------- Koniec gry ----------

function recordGameResult(name, phone, score, maxCombo, tryId) {
    const result = createResult(name, phone, score, maxCombo);
    if (tryId) result.tryId = tryId;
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
