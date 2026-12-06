// Drobne elementy interfejsu wspólne dla całej gry.

function showToast(msg) {
    const toast = document.getElementById('toast-msg');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        toast.classList.add('hidden');
    }, 2600);
}

// Tabela TOP 5: zawsze 5 miejsc, puste pokazują „---”.
function renderLeaderboard(entries) {
    const listEl = document.getElementById('leaderboardList');
    if (!listEl) return;
    listEl.innerHTML = '';

    for (let i = 0; i < 5; i++) {
        const entry = entries[i];
        const li = document.createElement('li');
        li.className = `leaderboard-item rank-${i + 1}` +
            (entry && entry.isNew ? ' highlight-new' : '') +
            (entry ? '' : ' empty-slot');

        const rankSpan = document.createElement('span');
        rankSpan.className = 'rank-badge';
        rankSpan.textContent = `#${i + 1}`;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'player-col';
        nameSpan.textContent = entry ? entry.name : '---';

        const scoreSpan = document.createElement('span');
        scoreSpan.className = 'score-col';
        scoreSpan.textContent = entry ? Math.floor(entry.score).toLocaleString('pl-PL') : '';

        li.appendChild(rankSpan);
        li.appendChild(nameSpan);
        li.appendChild(scoreSpan);
        listEl.appendChild(li);
    }
}

// Linia statusu Google Sheets pod przyciskiem START.
// kind: 'ok' (zielony), 'warn' (pomarańczowy), 'local' (szary/niebieski)
function setSheetsStatus(text, kind) {
    const statusEl = document.getElementById('syncStatusText');
    const dotEl = document.getElementById('sheetsStatusDot');
    if (!statusEl || !dotEl) return;
    statusEl.textContent = text;
    dotEl.classList.toggle('connected', kind === 'ok');
    statusEl.style.color = kind === 'ok' ? '#86efac' : kind === 'warn' ? '#fdba74' : '#93c5fd';
}
