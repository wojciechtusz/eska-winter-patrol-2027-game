// Sterowanie: pad (Gamepad API), klawiatura i przyciski dotykowe.

// ==========================================
// 4. OBSŁUGA KONTROLERA GAMEPAD API ORAZ KLAWIATURY
// ==========================================
const inputState = {
    padLeft: false,
    padRight: false,
    padDown: false,
    touchLeft: false,
    touchRight: false,
    touchDown: false
};

let prevPadButtons = [];
let padNavCooldown = 0;

// Przewijanie regulaminu w okienku: piksele na sekundę przy wciśniętym krzyżaku / na jedno wciśnięcie strzałki.
const RULES_PAD_SCROLL_SPEED = 900;
const RULES_KEY_SCROLL_STEP = 80;

window.addEventListener('gamepadconnected', (e) => {
    const badge = document.getElementById('gamepadBadge');
    const text = document.getElementById('gamepadText');
    badge.classList.add('connected');
    const padName = (e.gamepad.id || 'KONTROLER TV').split('(')[0].trim().slice(0, 22);
    text.textContent = `PAD POŁĄCZONY: ${padName.toUpperCase()}`;
    showToast('WYKRYTO PAD DO GIER!');
});

window.addEventListener('gamepaddisconnected', () => {
    const badge = document.getElementById('gamepadBadge');
    const text = document.getElementById('gamepadText');
    badge.classList.remove('connected');
    text.textContent = 'PODŁĄCZ PAD LUB UŻYJ KLAWIATURY';
});

// Ekran dotykowy bez pada: klawiatura telefonu zamiast ekranowej, a w trakcie
// zjazdu przyciski dotykowe. Pad podłączony w trakcie zjazdu chowa przyciski
// i puszcza wciśnięte nimi kierunki. Wołane co klatkę z pollGamepad.
function applyPadState({ padConnected, coarsePointer }) {
    const show = touchButtonsVisible({ coarsePointer, padConnected, playing: gameState === 'PLAYING' });
    document.body.classList.toggle('touch-mode', touchMode({ coarsePointer, padConnected }));
    document.getElementById('touchControls').classList.toggle('visible', show);
    if (!show) {
        inputState.touchLeft = false;
        inputState.touchRight = false;
        inputState.touchDown = false;
    }
    touchButtonsShown = show;
}

function pollGamepad(dt) {
    if (padNavCooldown > 0) padNavCooldown -= dt;

    inputState.padLeft = false;
    inputState.padRight = false;
    inputState.padDown = false;

    // Pad z przeglądarki albo z aplikacji na tablet (js/pad.js).
    const pad = readPad();
    applyPadState({ padConnected: Boolean(pad), coarsePointer: isCoarsePointer() });

    if (!pad) {
        prevPadButtons = [];
        // Pad z aplikacji na tablet nie wysyła zdarzenia „gamepaddisconnected”.
        const badge = document.getElementById('gamepadBadge');
        if (badge.classList.contains('connected')) {
            badge.classList.remove('connected');
            document.getElementById('gamepadText').textContent = 'PODŁĄCZ PAD LUB UŻYJ KLAWIATURY';
        }
        return;
    }

    const badge = document.getElementById('gamepadBadge');
    if (!badge.classList.contains('connected')) {
        badge.classList.add('connected');
        document.getElementById('gamepadText').textContent = 'PAD AKTYWNY (GOTOWY)';
    }

    const justPressed = (idx) => {
        const curr = pad.buttons[idx] && pad.buttons[idx].pressed;
        const prev = prevPadButtons[idx];
        return curr && !prev;
    };

    const deadzone = 0.25;
    const axisX = pad.axes[0] || 0;
    const axisY = pad.axes[1] || 0;

    const dpadUp = pad.buttons[12] && pad.buttons[12].pressed;
    const dpadDown = pad.buttons[13] && pad.buttons[13].pressed;
    const dpadLeft = pad.buttons[14] && pad.buttons[14].pressed;
    const dpadRight = pad.buttons[15] && pad.buttons[15].pressed;
    const btnRT = pad.buttons[7] && pad.buttons[7].pressed;

    // Regulamin w okienku (rules-viewer.js): ↑↓ przewija tekst, [A] lub [B] zamyka; menu pod spodem czeka.
    if (isRulesViewerOpen()) {
        // Krzyżak przewija pełną prędkością, drążek — tym szybciej, im mocniej wychylony.
        let scroll = (dpadDown ? 1 : 0) - (dpadUp ? 1 : 0);
        if (Math.abs(axisY) > deadzone) scroll += axisY;
        scroll = Math.max(-1, Math.min(1, scroll));
        if (scroll) scrollRulesViewer(scroll * RULES_PAD_SCROLL_SPEED * dt);
        if (justPressed(0) || justPressed(1)) closeRulesViewer();
        prevPadButtons = pad.buttons.map(b => b.pressed);
        return;
    }

    // Karta „ZAGRAJ” gry osadzonej na stronie (js/main.js): [A] albo START ją naciska.
    const embedCard = typeof embedStart !== 'undefined' && embedStart;
    if (embedCard) {
        if (justPressed(0) || justPressed(9)) embedPlay();
    } else if (gameState === 'MENU') {
        if (padNavCooldown <= 0) {
            if (dpadLeft || axisX < -0.5) {
                navigateMenuGrid(-1, 0);
                padNavCooldown = 0.16;
            } else if (dpadRight || axisX > 0.5) {
                navigateMenuGrid(1, 0);
                padNavCooldown = 0.16;
            } else if (dpadUp || axisY < -0.5) {
                navigateMenuGrid(0, -1);
                padNavCooldown = 0.16;
            } else if (dpadDown || axisY > 0.5) {
                navigateMenuGrid(0, 1);
                padNavCooldown = 0.16;
            }
        }

        if (justPressed(0)) {
            if (menuFocusIndex === MENU_FOCUS_START) {
                attemptStartGame();
            } else if (menuFocusIndex === MENU_FOCUS_RULES) {
                toggleRules();
            } else if (menuFocusIndex === MENU_FOCUS_READ_RULES) {
                openRulesViewer();
            } else {
                handleVirtualKeyPress(KB_KEYS[menuFocusIndex]);
            }
        }
        // [B] kasuje znak; przy pustym imieniu i numerze wraca do ekranu startowego
        // (nie w ramce na stronie ESKI — tam ekranu startowego nie ma). [X] tylko kasuje.
        if (justPressed(1)) {
            const empty = !nameInput.value && !phoneInput.value;
            if (empty && !document.body.classList.contains('embed')) {
                window.location.href = 'index.html';
            } else {
                handleVirtualKeyPress('USUŃ');
            }
        }
        if (justPressed(2)) {
            handleVirtualKeyPress('USUŃ');
        }
        if (justPressed(3)) {
            handleVirtualKeyPress('ZMIEŃ POLE');
        }
        if (justPressed(9)) {
            attemptStartGame();
        }
    } else if (gameState === 'PLAYING') {
        inputState.padLeft = dpadLeft || axisX < -deadzone;
        inputState.padRight = dpadRight || axisX > deadzone;
        inputState.padDown = dpadDown || axisY > deadzone || btnRT;

        if (justPressed(0) || justPressed(2) || justPressed(3) || justPressed(12)) {
            triggerJumpOrTrick();
        }
    } else if (gameState === 'GAMEOVER') {
        if (justPressed(0) || justPressed(1) || justPressed(9)) {
            returnToMainMenu();
        }
    }

    prevPadButtons = pad.buttons.map(b => b.pressed);
}

// Obsługa klawiatury
const keysDown = {};
window.addEventListener('keydown', (e) => {
    keysDown[e.code] = true;

    // Ukryty skrót dla obsługi stoiska: Ctrl+Shift+E pobiera kopię wyników (CSV).
    if (e.code === 'KeyE' && e.shiftKey && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        exportBackupCsv();
        return;
    }

    // Regulamin w okienku: Esc zamyka, strzałki przewijają, Enter nie startuje zjazdu.
    if (isRulesViewerOpen()) {
        if (e.code === 'Escape') {
            e.preventDefault();
            closeRulesViewer();
        } else if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
            e.preventDefault();
            scrollRulesViewer(e.code === 'ArrowDown' ? RULES_KEY_SCROLL_STEP : -RULES_KEY_SCROLL_STEP);
        } else if (e.code === 'Enter') {
            e.preventDefault();
        }
        return;
    }

    if (typeof embedStart !== 'undefined' && embedStart) {
        if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            embedPlay();
        }
        return;
    }

    if (gameState === 'MENU') {
        if (document.activeElement === nameInput || document.activeElement === phoneInput) {
            if (e.code === 'Enter') {
                e.preventDefault();
                attemptStartGame();
            }
            return;
        }

        if (e.code === 'Enter') {
            e.preventDefault();
            attemptStartGame();
        }
    } else if (gameState === 'PLAYING') {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
            e.preventDefault();
        }
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
            if (!e.repeat) triggerJumpOrTrick();
        }
    } else if (gameState === 'GAMEOVER') {
        if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            returnToMainMenu();
        }
    }
});

window.addEventListener('keyup', (e) => {
    keysDown[e.code] = false;
});

// Przyciski dotykowe
function bindTouchBtn(id, prop, isJump = false) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (isJump) triggerJumpOrTrick();
        else inputState[prop] = true;
    });
    el.addEventListener('touchend', (e) => {
        e.preventDefault();
        if (!isJump) inputState[prop] = false;
    });
}
bindTouchBtn('touchLeft', 'touchLeft');
bindTouchBtn('touchRight', 'touchRight');
bindTouchBtn('touchTuck', 'touchDown');
bindTouchBtn('touchJump', null, true);
