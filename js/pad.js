// Jeden odczyt pada dla całej strony.
//
// W przeglądarce pad przychodzi z Gamepad API (navigator.getGamepads()).
// Aplikacja na tablet (android/) wpisuje stan pada do window.nativePad:
//   { connected, id, buttons: [17 × true/false], axes: [4 liczby] }
// w standardowej kolejności przycisków (0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB,
// 6 LT, 7 RT, 8 SELECT, 9 START, 10 L3, 11 R3, 12 góra, 13 dół, 14 lewo,
// 15 prawo, 16 HOME). Pad z aplikacji ma pierwszeństwo, żeby gry nigdy nie
// sterowały dwa pady naraz.

function activePad(browserPads, nativePad) {
    if (nativePad && nativePad.connected) {
        return {
            id: nativePad.id || 'PAD',
            buttons: (nativePad.buttons || []).map((pressed) => ({ pressed: !!pressed })),
            axes: (nativePad.axes || []).slice(),
        };
    }
    const pads = browserPads || [];
    for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) return pads[i];
    }
    return null;
}

function readPad() {
    const browserPads = navigator.getGamepads ? navigator.getGamepads() : [];
    return activePad(browserPads, window.nativePad);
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
