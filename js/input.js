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

function pollGamepad(dt) {
    if (padNavCooldown > 0) padNavCooldown -= dt;

    inputState.padLeft = false;
    inputState.padRight = false;
    inputState.padDown = false;

    if (!navigator.getGamepads) return;
    const gamepads = navigator.getGamepads();
    let activePad = null;
    for (let i = 0; i < gamepads.length; i++) {
        if (gamepads[i] && gamepads[i].connected) {
            activePad = gamepads[i];
            break;
        }
    }

    if (!activePad) {
        prevPadButtons = [];
        return;
    }

    const badge = document.getElementById('gamepadBadge');
    if (!badge.classList.contains('connected')) {
        badge.classList.add('connected');
        document.getElementById('gamepadText').textContent = 'PAD AKTYWNY (GOTOWY)';
    }

    const justPressed = (idx) => {
        const curr = activePad.buttons[idx] && activePad.buttons[idx].pressed;
        const prev = prevPadButtons[idx];
        return curr && !prev;
    };

    const deadzone = 0.25;
    const axisX = activePad.axes[0] || 0;
    const axisY = activePad.axes[1] || 0;

    const dpadUp = activePad.buttons[12] && activePad.buttons[12].pressed;
    const dpadDown = activePad.buttons[13] && activePad.buttons[13].pressed;
    const dpadLeft = activePad.buttons[14] && activePad.buttons[14].pressed;
    const dpadRight = activePad.buttons[15] && activePad.buttons[15].pressed;
    const btnRT = activePad.buttons[7] && activePad.buttons[7].pressed;

    // Regulamin w okienku (rules-viewer.js): ↑↓ przewija tekst, [A] lub [B] zamyka; menu pod spodem czeka.
    if (isRulesViewerOpen()) {
        // Krzyżak przewija pełną prędkością, drążek — tym szybciej, im mocniej wychylony.
        let scroll = (dpadDown ? 1 : 0) - (dpadUp ? 1 : 0);
        if (Math.abs(axisY) > deadzone) scroll += axisY;
        scroll = Math.max(-1, Math.min(1, scroll));
        if (scroll) scrollRulesViewer(scroll * RULES_PAD_SCROLL_SPEED * dt);
        if (justPressed(0) || justPressed(1)) closeRulesViewer();
        prevPadButtons = activePad.buttons.map(b => b.pressed);
        return;
    }

    if (gameState === 'MENU') {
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
        if (justPressed(1) || justPressed(2)) {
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
        if (justPressed(0) || justPressed(9)) {
            returnToMainMenu();
        }
    }

    prevPadButtons = activePad.buttons.map(b => b.pressed);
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
