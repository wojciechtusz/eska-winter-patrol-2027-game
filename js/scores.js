// Wyniki: tabela TOP 5 i zapis do Google Sheets.

// ==========================================
// 2. ZARZĄDZANIE WYNIKAMI TOP 5 ORAZ ZAPIS DO GOOGLE SHEETS
// ==========================================
const GOOGLE_SHEETS_WEBHOOK_URL = "";
const SHEETS_URL_STORAGE_KEY = 'retro_snowboard_sheets_webhook_url';
const STORAGE_KEY = 'retro_snowboard_top5_pl';
const PLAYERS_REGISTRY_KEY = 'retro_snowboard_players_registry_pl';

const APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Data i czas", "Imię gracza", "Nr telefonu", "Wynik", "Zdarzenie"]);
  }
  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    new Date().toLocaleString("pl-PL"),
    data.name || "GRACZ",
    "'" + (data.phone || "BRAK"),
    Number(data.score) || 0,
    data.event || "KONIEC_GRY"
  ]);
  return ContentService.createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var rows = sheet.getDataRange().getValues();
  var scores = [];
  for (var i = 1; i < rows.length; i++) {
    var name = String(rows[i][1] || "").trim();
    var score = Number(rows[i][3]) || 0;
    if (name && score > 0) {
      scores.push({ name: name.toUpperCase(), score: score });
    }
  }
  scores.sort(function(a, b) { return b.score - a.score; });
  return ContentService.createTextOutput(JSON.stringify(scores.slice(0, 5)))
    .setMimeType(ContentService.MimeType.JSON);
}`;

function getActiveSheetsUrl() {
    try {
        const saved = localStorage.getItem(SHEETS_URL_STORAGE_KEY);
        if (saved && saved.trim().startsWith('http')) {
            return saved.trim();
        }
    } catch (e) {}
    return (GOOGLE_SHEETS_WEBHOOK_URL || '').trim();
}

function updateSheetsStatusUI(customMsg = null) {
    const url = getActiveSheetsUrl();
    const statusEl = document.getElementById('syncStatusText');
    const dotEl = document.getElementById('sheetsStatusDot');
    if (!statusEl || !dotEl) return;

    if (url) {
        dotEl.classList.add('connected');
        statusEl.textContent = customMsg || 'SHEETS: POŁĄCZONO ✓';
        statusEl.style.color = '#86efac';
    } else {
        dotEl.classList.remove('connected');
        statusEl.textContent = customMsg || 'SHEETS: TRYB LOKALNY (KLIKNIJ ⚙)';
        statusEl.style.color = '#93c5fd';
    }
}

const DEFAULT_SCORES = [
    { name: 'KACPER', score: 12500 },
    { name: 'ANIA', score: 9800 },
    { name: 'MISTRZ', score: 7400 },
    { name: 'ORZEŁ', score: 5100 },
    { name: 'ŚNIEŻEK', score: 2500 }
];

function getTopScores() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SCORES));
            return [...DEFAULT_SCORES];
        }
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_SCORES];
    } catch (e) {
        return [...DEFAULT_SCORES];
    }
}

function renderLeaderboard(scoresList = null) {
    const scores = scoresList || getTopScores();
    const listEl = document.getElementById('leaderboardList');
    if (!listEl) return;
    listEl.innerHTML = '';

    scores.slice(0, 5).forEach((entry, idx) => {
        const li = document.createElement('li');
        li.className = `leaderboard-item rank-${idx + 1}` + (entry.isNew ? ' highlight-new' : '');

        const rankSpan = document.createElement('span');
        rankSpan.className = 'rank-badge';
        rankSpan.textContent = `#${idx + 1}`;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'player-col';
        nameSpan.textContent = entry.name || 'GRACZ';

        const scoreSpan = document.createElement('span');
        scoreSpan.className = 'score-col';
        scoreSpan.textContent = Math.floor(entry.score).toLocaleString('pl-PL');

        li.appendChild(rankSpan);
        li.appendChild(nameSpan);
        li.appendChild(scoreSpan);
        listEl.appendChild(li);
    });
}

// Zapisuje TYLKO imię gracza i wynik w publicznej tabeli TOP 5 (bez numeru telefonu)
function saveNewScore(playerName, score) {
    const cleanName = (playerName || 'GRACZ').trim().toUpperCase().slice(0, 12) || 'GRACZ';
    const finalScore = Math.floor(score);
    let scores = getTopScores();

    const minTopScore = scores.length < 5 ? 0 : scores[scores.length - 1].score;
    const isTop5 = finalScore > minTopScore || scores.length < 5;

    const newEntry = { name: cleanName, score: finalScore, isNew: true };
    scores.push(newEntry);
    scores.sort((a, b) => b.score - a.score);
    scores = scores.slice(0, 5);

    const toStore = scores.map(({ name, score }) => ({ name, score }));
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch (e) {}

    renderLeaderboard(scores);
    return isTop5 && finalScore > 0;
}

function updateSavedPlayersCounter() {
    const countEl = document.getElementById('savedPlayersCount');
    if (!countEl) return;
    try {
        const rawList = localStorage.getItem(PLAYERS_REGISTRY_KEY);
        const registry = rawList ? JSON.parse(rawList) : [];
        countEl.textContent = Array.isArray(registry) ? registry.length : 0;
    } catch (e) {
        countEl.textContent = '0';
    }
}

function exportPlayersToCsv() {
    try {
        const rawList = localStorage.getItem(PLAYERS_REGISTRY_KEY);
        const registry = rawList ? JSON.parse(rawList) : [];
        if (!Array.isArray(registry) || registry.length === 0) {
            showToast('BRAK ZAPISANYCH GRACZY DO EKSPORTU');
            return;
        }
        const rows = [['Data i czas', 'Imię gracza', 'Nr telefonu', 'Wynik', 'Zdarzenie']];
        registry.forEach(r => {
            rows.push([
                r.timestamp || '',
                `"${String(r.name || '').replace(/"/g, '""')}"`,
                `"${String(r.phone || '').replace(/"/g, '""')}"`,
                r.score ?? 0,
                r.event || ''
            ]);
        });
        const csvContent = '\uFEFF' + rows.map(e => e.join(';')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `snowboard_gracze_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('POBRANO PLIK CSV Z DANYMI GRACZY');
    } catch (e) {
        showToast('BŁĄD EKSPORTU CSV');
    }
}

// Zapisuje imię gracza, nr telefonu i wynik do lokalnej bazy oraz wysyła do Google Sheets
async function syncPlayerRegistration(playerName, playerPhone, finalScore = 0, eventType = 'KONIEC_GRY') {
    const record = {
        name: playerName,
        phone: playerPhone,
        score: Math.floor(finalScore),
        event: eventType,
        timestamp: new Date().toISOString()
    };

    try {
        const rawList = localStorage.getItem(PLAYERS_REGISTRY_KEY);
        const registry = rawList ? JSON.parse(rawList) : [];
        registry.push(record);
        localStorage.setItem(PLAYERS_REGISTRY_KEY, JSON.stringify(registry));
        updateSavedPlayersCounter();
    } catch (e) {}

    const webhookUrl = getActiveSheetsUrl();
    if (!webhookUrl) {
        updateSheetsStatusUI('SHEETS: TRYB LOKALNY (KLIKNIJ ⚙)');
        return;
    }

    try {
        updateSheetsStatusUI('SHEETS: WYSYŁANIE WYNIKU...');
        await fetch(webhookUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(record)
        });
        updateSheetsStatusUI('SHEETS: ZAPISANO WYNIK ✓');

        setTimeout(() => {
            fetchTop5FromGoogleSheets();
        }, 1400);
    } catch (err) {
        updateSheetsStatusUI('SHEETS: BŁĄD SIECI (ZAPIS LOKALNY)');
    }
}

async function fetchTop5FromGoogleSheets() {
    const webhookUrl = getActiveSheetsUrl();
    if (!webhookUrl) return;

    try {
        const response = await fetch(webhookUrl, { method: 'GET' });
        if (!response.ok) return;
        const remoteScores = await response.json();
        if (Array.isArray(remoteScores) && remoteScores.length > 0) {
            const cleaned = remoteScores
                .filter(item => item && item.name && typeof item.score === 'number')
                .slice(0, 5)
                .map(item => ({
                    name: String(item.name).trim().toUpperCase().slice(0, 12),
                    score: Math.floor(item.score)
                }));
            if (cleaned.length > 0) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
                renderLeaderboard(cleaned);
            }
        }
    } catch (e) {}
}

function initSheetsModal() {
    const modal = document.getElementById('sheetsConfigModal');
    const codeArea = document.getElementById('appsScriptCodeArea');
    const urlInput = document.getElementById('sheetsWebhookInput');

    codeArea.value = APPS_SCRIPT_TEMPLATE;
    urlInput.value = getActiveSheetsUrl();
    updateSheetsStatusUI();
    updateSavedPlayersCounter();

    document.getElementById('btnOpenSheetsModal').addEventListener('click', () => {
        urlInput.value = getActiveSheetsUrl();
        modal.classList.remove('hidden');
    });

    document.getElementById('btnCloseSheetsModal').addEventListener('click', () => {
        modal.classList.add('hidden');
    });

    document.getElementById('btnCopyScript').addEventListener('click', () => {
        codeArea.select();
        document.execCommand('copy');
        showToast('SKOPIOWANO KOD GOOGLE APPS SCRIPT!');
    });

    document.getElementById('btnSaveSheetsUrl').addEventListener('click', () => {
        const val = urlInput.value.trim();
        try {
            if (val) {
                localStorage.setItem(SHEETS_URL_STORAGE_KEY, val);
                showToast('ZAPISANO ADRES GOOGLE SHEETS!');
                fetchTop5FromGoogleSheets();
            } else {
                localStorage.removeItem(SHEETS_URL_STORAGE_KEY);
                showToast('WYCZYSZCZONO URL (TRYB LOKALNY)');
            }
        } catch (e) {}
        updateSheetsStatusUI();
        modal.classList.add('hidden');
    });

    document.getElementById('btnTestSheets').addEventListener('click', async () => {
        const val = urlInput.value.trim();
        if (!val || !val.startsWith('http')) {
            showToast('WKLEJ NAJPIERW POPRAWNY URL (.../exec)');
            return;
        }
        try {
            localStorage.setItem(SHEETS_URL_STORAGE_KEY, val);
            updateSheetsStatusUI();
            showToast('WYSYŁANIE WIERSZA TESTOWEGO...');
            await syncPlayerRegistration('TEST_TV', '000-000-000', 100, 'TEST_POLACZENIA');
            showToast('WYSŁANO TEST! SPRAWDŹ SWÓJ ARKUSZ SHEETS');
        } catch (e) {
            showToast('BŁĄD WYSYŁANIA TESTU');
        }
    });
}
