// Start gry: pętla animacji i przyciski w prawym górnym rogu.

// ==========================================
// 8. PĘTLA GŁÓWNA ANIMACJI I OBSŁUGA UI
// ==========================================
let lastTimestamp = 0;

function mainLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    pollGamepad(dt);
    updateGame(dt);
    renderGame();

    requestAnimationFrame(mainLoop);
}

btnStartGame.addEventListener('click', attemptStartGame);
document.getElementById('btnReturnMenu').addEventListener('click', returnToMainMenu);

document.getElementById('btnAudio').addEventListener('click', function () {
    const isOn = audio.toggleMute();
    this.textContent = isOn ? 'DŹWIĘK: WŁ' : 'DŹWIĘK: WYŁ';
});

document.getElementById('btnCrt').addEventListener('click', function () {
    const crt = document.getElementById('crtOverlay');
    const hidden = crt.classList.toggle('crt-hidden');
    this.textContent = hidden ? 'CRT: WYŁ' : 'CRT: WŁ';
});

document.getElementById('btnFullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {
            showToast('PEŁNY EKRAN ZABLOKOWANY PRZEZ PRZEGLĄDARKĘ');
        });
    } else {
        document.exitFullscreen();
    }
});

// ---------- Gra osadzona na stronie (gra.html?embed=1) ----------

// Jak zaczyna się strona: zwykłe menu, albo — w ramce na stronie ESKI — karta
// z przyciskiem ZAGRAJ. Na urządzeniu wielkości telefonu ZAGRAJ otwiera grę
// w nowej karcie (w małej ramce źle się pisze, a iPhone nie da jej pełnego ekranu).
function pageStart(search, screenW, screenH) {
    if (!/[?&]embed=1(&|$)/.test(String(search || ''))) return 'menu';
    return Math.min(screenW, screenH) < 600 ? 'card-newtab' : 'card-inline';
}

let embedStart = null; // 'card-inline' | 'card-newtab', dopóki widać kartę

function showEmbedCard(mode) {
    embedStart = mode;
    document.body.classList.add('embed');
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('embedCard').classList.remove('hidden');
}

// ZAGRAJ: dopiero teraz strona łączy się z arkuszem (TOP 5, wysyłka wyników).
function embedPlay() {
    if (embedStart === 'card-newtab') {
        window.open('gra.html', '_blank', 'noopener');
        return;
    }
    embedStart = null;
    document.getElementById('embedCard').classList.add('hidden');
    document.getElementById('mainMenu').classList.remove('hidden');
    initScores();
}

document.getElementById('btnEmbedPlay').addEventListener('click', embedPlay);

// Ekran tabletu przy stoisku nie gaśnie między graczami, dopóki gra jest na wierzchu.
// Przeglądarka zwalnia blokadę, gdy karta znika z ekranu — po powrocie prosimy znowu.
// Gdzie się nie da (stara przeglądarka, ramka na cudzej stronie), gra działa jak dotąd.
function keepScreenOn() {
    if (!navigator.wakeLock || document.visibilityState === 'hidden') return;
    try {
        navigator.wakeLock.request('screen').catch(() => {});
    } catch (e) {
        // blokada niedostępna — ekran gaśnie jak zwykle
    }
}

document.addEventListener('visibilitychange', keepScreenOn);

window.onload = function () {
    keepScreenOn();
    initVirtualKeyboard();
    const start = pageStart(location.search, screen.width, screen.height);
    if (start === 'menu') {
        initScores();
    } else {
        showEmbedCard(start);
    }
    requestAnimationFrame(mainLoop);
};
