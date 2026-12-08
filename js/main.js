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

// Telefon (krótszy bok ekranu poniżej 600 px), w pionie i w poziomie. Tablet nim nie jest.
function isPhoneSized(screenW, screenH) {
    return Math.min(screenW, screenH) < 600;
}

// Jak zaczyna się strona: zwykłe menu, albo — w ramce na stronie ESKI — karta
// z przyciskiem ZAGRAJ. Na urządzeniu wielkości telefonu ZAGRAJ otwiera grę
// w nowej karcie (w małej ramce źle się pisze, a iPhone nie da jej pełnego ekranu).
function pageStart(search, screenW, screenH) {
    if (!/[?&]embed=1(&|$)/.test(String(search || ''))) return 'menu';
    return isPhoneSized(screenW, screenH) ? 'card-newtab' : 'card-inline';
}

let embedStart = null; // 'card-inline' | 'card-newtab', dopóki widać kartę

function showEmbedCard(mode) {
    embedStart = mode;
    document.body.classList.add('embed');
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('embedCard').classList.remove('hidden');
}

// ---------- Powrót z gry na telefonie (◀ WRÓĆ) ----------

// Strona, na której wstawiono ramkę z grą. Strona ESKI nie podaje ramce swojego
// adresu (referrer-policy: same-origin), więc zwykle zostaje sam adres serwisu
// z location.ancestorOrigins (Chrome, Safari), np. https://winterpatrol.eska.pl/.
// '' gdy nie wiadomo (np. Firefox).
function hostPageUrl(referrer, ancestorOrigins) {
    if (/^https?:\/\//i.test(String(referrer || ''))) return String(referrer);
    const top = ancestorOrigins && ancestorOrigins.length ? String(ancestorOrigins[0]) : '';
    return /^https?:\/\//i.test(top) ? top + '/' : '';
}

// Gra w nowej karcie dostaje w ?wroc=… adres strony, na którą wraca ◀ WRÓĆ
// (puste ?wroc= też mówi, że kartę otworzyła ramka — wtedy ◀ WRÓĆ ją tylko zamyka).
function newTabGameUrl(hostUrl) {
    return 'gra.html?wroc=' + encodeURIComponent(hostUrl || '');
}

function openedFromFrame(search) {
    return /[?&]wroc=/.test(String(search || ''));
}

// Adres z ?wroc=… — tylko zwykły adres strony (http/https), nic innego.
function returnUrlFrom(search) {
    const m = String(search || '').match(/[?&]wroc=([^&]*)/);
    if (!m) return '';
    let url;
    try {
        url = decodeURIComponent(m[1]);
    } catch (e) {
        return '';
    }
    return /^https?:\/\/[^\s"'<>]+$/i.test(url) ? url : '';
}

// Co robi ◀ WRÓĆ: 'close' — zamyka kartę z grą otwartą z ramki (gracz wraca do karty
// ESKI), a gdy przeglądarka nie pozwoli, przechodzi na stronę z ?wroc=…; 'history' —
// krok wstecz; '' — przycisku nie ma (poza telefonem albo gdy nie ma dokąd wracać).
function backMode(phone, fromFrame, historyLength) {
    if (!phone) return '';
    if (fromFrame) return 'close';
    return historyLength > 1 ? 'history' : '';
}

let backReturnUrl = '';

function setupBackButton(mode, returnUrl) {
    backReturnUrl = returnUrl;
    const btn = document.getElementById('btnBack');
    btn.classList.toggle('hidden', !mode);
    btn.dataset.mode = mode;
}

function goBack() {
    const mode = document.getElementById('btnBack').dataset.mode;
    if (mode === 'close') {
        try {
            window.close();
        } catch (e) {
            // karty nie da się zamknąć — niżej przejście na stronę
        }
        // Wciąż tu? Przeglądarka nie zamknęła karty.
        setTimeout(() => {
            if (backReturnUrl) location.href = backReturnUrl;
            else if (history.length > 1) history.back();
            else showToast('ZAMKNIJ TĘ KARTĘ, ABY WRÓCIĆ');
        }, 300);
    } else if (mode === 'history') {
        history.back();
    }
}

document.getElementById('btnBack').addEventListener('click', goBack);

// ZAGRAJ: dopiero teraz strona łączy się z arkuszem (TOP 5, wysyłka wyników).
function embedPlay() {
    if (embedStart === 'card-newtab') {
        window.open(newTabGameUrl(hostPageUrl(document.referrer, location.ancestorOrigins)), '_blank', 'noopener');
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
    // Na telefonie gra stoi sama: zamiast ◀ MENU (wybór gra/quiz, css/style.css)
    // jest ◀ WRÓĆ na stronę, z której gracz przyszedł.
    const phone = isPhoneSized(screen.width, screen.height);
    document.body.classList.toggle('phone', phone);
    const returnUrl = returnUrlFrom(location.search);
    const historyLength = typeof history !== 'undefined' ? history.length : 1;
    const inFrame = /[?&]embed=1(&|$)/.test(location.search);
    setupBackButton(backMode(phone && !inFrame, openedFromFrame(location.search), historyLength), returnUrl);
    initVirtualKeyboard();
    const start = pageStart(location.search, screen.width, screen.height);
    if (start === 'menu') {
        initScores();
    } else {
        showEmbedCard(start);
    }
    requestAnimationFrame(mainLoop);
};
