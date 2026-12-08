// Jeden odczyt pada dla całej strony: pierwszy podłączony pad z przeglądarki
// (Gamepad API), w standardowej kolejności przycisków (0 A, 1 B, 2 X, 3 Y,
// 4 LB, 5 RB, 6 LT, 7 RT, 8 SELECT, 9 START, 12 góra, 13 dół, 14 lewo, 15 prawo).

function activePad(browserPads) {
    const pads = browserPads || [];
    for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) return pads[i];
    }
    return null;
}

function readPad() {
    return activePad(navigator.getGamepads ? navigator.getGamepads() : []);
}

// ---------- Ekran dotykowy czy pad ----------

// Ekran dotykowy bez pada: imię i telefon wpisuje się klawiaturą telefonu
// (klawiatura ekranowa gry się chowa), a w trakcie zjazdu są przyciski dotykowe.
function touchMode({ coarsePointer, padConnected }) {
    return Boolean(coarsePointer) && !padConnected;
}

function touchButtonsVisible({ coarsePointer, padConnected, playing }) {
    return touchMode({ coarsePointer, padConnected }) && Boolean(playing);
}

// Czy główne „wskazywanie” to palec (telefon, tablet), a nie mysz.
function isCoarsePointer() {
    return Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
}
