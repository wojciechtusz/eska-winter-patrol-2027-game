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
document.getElementById('btnExportCsv').addEventListener('click', exportPlayersToCsv);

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

window.onload = function () {
    initVirtualKeyboard();
    initSheetsModal();
    renderLeaderboard();
    fetchTop5FromGoogleSheets();
    requestAnimationFrame(mainLoop);
};
