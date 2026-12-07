// Regulamin w okienku nad grą. Otwiera go przycisk „📄 PRZECZYTAJ” obok pola AKCEPTUJĘ REGULAMIN
// (pad: z pola regulaminu w prawo i [A]) albo słowo REGULAMIN. Wpisane imię i numer zostają w menu pod spodem.
// Pad: krzyżak / drążek ↑↓ przewija, [A] lub [B] zamyka (js/input.js). Klawiatura: strzałki, Esc.
// Tekst to regulamin.html w ramce; „#okno” mówi mu, że jest w okienku (ukrywa swój pasek „◀ Wróć”).
// Ramka i gra rozmawiają wiadomościami (postMessage) — działa też po otwarciu gry z dysku (file://).

const rulesViewer = document.getElementById('rulesViewer');
const rulesFrame = document.getElementById('rulesFrame');
const RULES_IN_WINDOW_URL = 'regulamin.html#okno';

let rulesViewerOpen = false;
let rulesFrameLoaded = false;

function isRulesViewerOpen() {
    return rulesViewerOpen;
}

function postToRulesFrame(message) {
    // Wiadomość nie zawiera żadnych danych gracza, więc może iść do ramki o dowolnym pochodzeniu
    // (strona otwarta z dysku ma pochodzenie „null”).
    if (rulesFrame.contentWindow) rulesFrame.contentWindow.postMessage(message, '*');
}

function openRulesViewer() {
    if (rulesViewerOpen) return;
    if (!rulesFrameLoaded) {
        rulesFrame.src = RULES_IN_WINDOW_URL;
        rulesFrameLoaded = true;
    } else {
        postToRulesFrame({ regulaminScrollTop: true }); // następny gracz czyta od początku
    }
    rulesViewerOpen = true;
    rulesViewer.classList.remove('hidden');
    document.getElementById('btnCloseRules').focus();
    audio.playUiSelect();
}

function closeRulesViewer() {
    if (!rulesViewerOpen) return;
    rulesViewerOpen = false;
    rulesViewer.classList.add('hidden');
    btnReadRules.focus();
    audio.playUiMove();
}

// dy > 0 przewija tekst w dół, dy < 0 w górę (w pikselach).
function scrollRulesViewer(dy) {
    postToRulesFrame({ regulaminScrollBy: dy });
}

btnReadRules.addEventListener('click', () => {
    menuFocusIndex = MENU_FOCUS_READ_RULES;
    updateMenuFocusVisuals();
    openRulesViewer();
});

// Słowo REGULAMIN przy polu: to samo okienko zamiast nowej karty (bez skryptów link dalej działa).
document.getElementById('rulesLink').addEventListener('click', (e) => {
    e.preventDefault();
    openRulesViewer();
});

document.getElementById('btnCloseRules').addEventListener('click', closeRulesViewer);

// Kliknięcie w przyciemnione tło wokół okienka też zamyka.
rulesViewer.addEventListener('click', (e) => {
    if (e.target === rulesViewer) closeRulesViewer();
});

// Esc wciśnięty w samym tekście regulaminu (ramka ma wtedy klawiaturę) — ramka prosi grę o zamknięcie.
window.addEventListener('message', (e) => {
    if (e.source === rulesFrame.contentWindow && e.data && e.data.regulaminClose) closeRulesViewer();
});
