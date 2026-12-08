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
const rulesCheckbox = document.getElementById('rules-checkbox');
const rulesBox = document.getElementById('rulesBox');
const btnReadRules = document.getElementById('btnReadRules');

// Kolejność „ostrości” padem: klawisze (0..KB_KEYS.length - 1), pole regulaminu, przycisk START,
// przycisk „📄 PRZECZYTAJ” (na prawo od pola regulaminu; otwiera regulamin w okienku — rules-viewer.js).
const KB_COLS = 10;
const MENU_FOCUS_RULES = KB_KEYS.length;
const MENU_FOCUS_START = KB_KEYS.length + 1;
const MENU_FOCUS_READ_RULES = KB_KEYS.length + 2;

let activeInputField = 'name'; // 'name' | 'phone'
let menuFocusIndex = 0;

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
    rulesBox.classList.toggle('focused', menuFocusIndex === MENU_FOCUS_RULES);
    btnReadRules.classList.toggle('focused', menuFocusIndex === MENU_FOCUS_READ_RULES);
    btnStartGame.classList.toggle('focused', menuFocusIndex === MENU_FOCUS_START);
}

// Na małym ekranie menu się przewija: zaznaczony padem element ma być widać.
// Przewija tylko pola menu gry, aż do .screen-overlay — nigdy samej strony
// ani strony ESKI, w której gra jest osadzona (scrollIntoView przewija też ją).
function scrollMenuFocusIntoView() {
    const focused = menuFocusIndex === MENU_FOCUS_START ? btnStartGame
        : menuFocusIndex === MENU_FOCUS_RULES ? rulesBox
        : menuFocusIndex === MENU_FOCUS_READ_RULES ? btnReadRules
        : virtualKeyboardEl.querySelectorAll('.vkey')[menuFocusIndex];
    if (!focused || !focused.getBoundingClientRect) return;
    for (let box = focused.parentElement; box; box = box.parentElement) {
        if (box.scrollHeight > box.clientHeight) {
            const item = focused.getBoundingClientRect();
            const view = box.getBoundingClientRect();
            if (item.top < view.top) box.scrollTop -= view.top - item.top;
            else if (item.bottom > view.bottom) box.scrollTop += item.bottom - view.bottom;
        }
        if (box.classList && box.classList.contains('screen-overlay')) break;
    }
}

// Zaznacza / odznacza „AKCEPTUJĘ REGULAMIN” (pad: najedź i [A]).
function toggleRules() {
    rulesCheckbox.checked = !rulesCheckbox.checked;
    audio.playUiSelect();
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

// Dokąd przejdzie ostrość po ruchu krzyżakiem (dx, dy = -1, 0 lub 1).
// Kolejność jak na ekranie: pole regulaminu i obok „PRZECZYTAJ” → klawiatura → START.
function nextMenuFocus(index, dx, dy) {
    const lastKey = KB_KEYS.length - 1;
    const lastRow = Math.floor(lastKey / KB_COLS);
    if (index === MENU_FOCUS_RULES) {
        if (dx > 0) return MENU_FOCUS_READ_RULES;
        return dy > 0 ? 0 : index;
    }
    if (index === MENU_FOCUS_READ_RULES) {
        if (dx < 0) return MENU_FOCUS_RULES;
        return dy > 0 ? KB_COLS - 1 : index;
    }
    if (index === MENU_FOCUS_START) {
        return dx < 0 || dy < 0 ? lastKey : index;
    }
    if (dx < 0) return index === 0 ? MENU_FOCUS_RULES : index - 1;
    if (dx > 0) return index === lastKey ? MENU_FOCUS_START : index + 1;
    if (dy < 0) return index < KB_COLS ? MENU_FOCUS_RULES : index - KB_COLS;
    if (dy > 0) {
        if (Math.floor(index / KB_COLS) === lastRow) return MENU_FOCUS_START;
        return Math.min(index + KB_COLS, lastKey);
    }
    return index;
}

function navigateMenuGrid(dx, dy) {
    const next = nextMenuFocus(menuFocusIndex, dx, dy);
    if (next !== menuFocusIndex) {
        menuFocusIndex = next;
        audio.playUiMove();
        updateMenuFocusVisuals();
        scrollMenuFocusIntoView();
    }
}
