// Ekranowa klawiatura do wpisywania imienia i telefonu padem.

// ==========================================
// 3. WIRTUALNA KLAWIATURA EKRANOWA DLA PADA TV
// ==========================================
const KB_KEYS = [
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
    'A', 'Ą', 'B', 'C', 'Ć', 'D', 'E', 'Ę', 'F', 'G',
    'H', 'I', 'J', 'K', 'L', 'Ł', 'M', 'N', 'Ń', 'O',
    'Ó', 'P', 'R', 'S', 'Ś', 'T', 'U', 'W', 'Y', 'Z',
    'Ź', 'Ż', '-', '+', 'SPACJA', 'USUŃ', 'ZMIEŃ POLE'
];

const nameInput = document.getElementById('player-name-input');
const phoneInput = document.getElementById('player-phone-input');
const btnStartGame = document.getElementById('btnStartGame');
const virtualKeyboardEl = document.getElementById('virtualKeyboard');

let activeInputField = 'name'; // 'name' | 'phone'
let menuFocusIndex = 0; // 0..KB_KEYS.length - 1 to klawiatura, KB_KEYS.length to przycisk START

function setActiveInputField(field) {
    activeInputField = field;
    const tagName = document.getElementById('tagFieldName');
    const tagPhone = document.getElementById('tagFieldPhone');

    if (field === 'name') {
        nameInput.classList.add('active-field');
        phoneInput.classList.remove('active-field');
        if (tagName) tagName.style.visibility = 'visible';
        if (tagPhone) tagPhone.style.visibility = 'hidden';
    } else {
        phoneInput.classList.add('active-field');
        nameInput.classList.remove('active-field');
        if (tagPhone) tagPhone.style.visibility = 'visible';
        if (tagName) tagName.style.visibility = 'hidden';
    }
}

nameInput.addEventListener('focus', () => setActiveInputField('name'));
nameInput.addEventListener('click', () => setActiveInputField('name'));
phoneInput.addEventListener('focus', () => setActiveInputField('phone'));
phoneInput.addEventListener('click', () => setActiveInputField('phone'));
// Wpisywanie i wklejanie z prawdziwej klawiatury: zostają tylko cyfry, „+” i spacje.
phoneInput.addEventListener('input', () => {
    const clean = normalizePhoneInput(phoneInput.value);
    if (clean !== phoneInput.value) phoneInput.value = clean;
});

function initVirtualKeyboard() {
    virtualKeyboardEl.innerHTML = '';
    KB_KEYS.forEach((keyVal, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'vkey';
        if (keyVal === 'SPACJA' || keyVal === 'USUŃ') btn.classList.add('action-key');
        if (keyVal === 'ZMIEŃ POLE') btn.classList.add('switch-key');
        btn.textContent = keyVal;
        btn.dataset.index = idx;

        btn.addEventListener('click', () => {
            menuFocusIndex = idx;
            updateMenuFocusVisuals();
            handleVirtualKeyPress(keyVal);
        });

        virtualKeyboardEl.appendChild(btn);
    });
    updateMenuFocusVisuals();
}

function updateMenuFocusVisuals() {
    const keyButtons = virtualKeyboardEl.querySelectorAll('.vkey');
    keyButtons.forEach((btn, idx) => {
        btn.classList.toggle('focused', idx === menuFocusIndex);
    });
    btnStartGame.classList.toggle('focused', menuFocusIndex === KB_KEYS.length);
}

function handleVirtualKeyPress(keyVal) {
    audio.playUiSelect();
    if (keyVal === 'ZMIEŃ POLE') {
        setActiveInputField(activeInputField === 'name' ? 'phone' : 'name');
        return;
    }

    if (activeInputField === 'phone') {
        if (keyVal === 'USUŃ') {
            phoneInput.value = phoneInput.value.slice(0, -1);
        } else {
            // Litery są pomijane, a numer nie przekroczy 15 cyfr (patrz scores.js).
            phoneInput.value = appendToPhone(phoneInput.value, keyVal === 'SPACJA' ? ' ' : keyVal);
        }
        return;
    }

    const targetInput = nameInput;
    const maxLen = 12;

    if (keyVal === 'USUŃ') {
        targetInput.value = targetInput.value.slice(0, -1);
    } else if (keyVal === 'SPACJA') {
        if (targetInput.value.length < maxLen && targetInput.value.length > 0) {
            targetInput.value += ' ';
        }
    } else {
        if (targetInput.value.length < maxLen) {
            targetInput.value += keyVal;
        }
    }
}

function navigateMenuGrid(dx, dy) {
    const totalKeys = KB_KEYS.length;
    const cols = 10;

    if (menuFocusIndex === totalKeys) {
        if (dy < 0) {
            menuFocusIndex = totalKeys - 1;
            audio.playUiMove();
            updateMenuFocusVisuals();
        }
        return;
    }

    if (dx !== 0) {
        menuFocusIndex = Math.max(0, Math.min(totalKeys, menuFocusIndex + dx));
        audio.playUiMove();
    } else if (dy > 0) {
        if (menuFocusIndex + cols < totalKeys) {
            menuFocusIndex += cols;
        } else {
            menuFocusIndex = totalKeys;
        }
        audio.playUiMove();
    } else if (dy < 0) {
        if (menuFocusIndex - cols >= 0) {
            menuFocusIndex -= cols;
            audio.playUiMove();
        }
    }
    updateMenuFocusVisuals();
}
