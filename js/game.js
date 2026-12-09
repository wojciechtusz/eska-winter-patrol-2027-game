// Logika gry: stan rozgrywki, obiekty na stoku, start i koniec gry.

// ==========================================
// 5. SILNIK GRY SNOWBOARDOWEJ (CANVAS 2D)
// ==========================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let gameState = 'MENU'; // 'MENU' | 'PLAYING' | 'GAMEOVER'

// Stok ma zawsze ten sam rozmiar (SLOPE, js/rules.js): cała logika gry liczy
// w jego współrzędnych. Ekran (screenW × screenH) tylko go skaluje — view mówi,
// gdzie i w jakiej skali go narysować (js/render.js).
const width = SLOPE.width;
const height = SLOPE.height;
let screenW = window.innerWidth;
let screenH = window.innerHeight;
let touchButtonsShown = false; // czy na ekranie są przyciski dotykowe (js/input.js)
let view = slopeViewport(screenW, screenH, touchButtonsShown);

function updateView() {
    view = slopeViewport(screenW, screenH, touchButtonsShown);
}

// Obrót lub zmiana okna zmienia tylko obraz — zawodnik i przeszkody zostają na miejscu.
function resizeCanvas() {
    screenW = window.innerWidth;
    screenH = window.innerHeight;
    canvas.width = screenW;
    canvas.height = screenH;
    updateView();
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Dane rozgrywki
let currentPlayerName = '';
let currentPlayerPhone = '';
let score = 0;
let combo = 1;
let maxCombo = 1;
let lives = 3;
let baseSpeed = 250;
let currentSpeed = 250;
let distanceTraveled = 0;
let screenShake = 0;
let invulnTimer = 0;
let goTimerInterval = null;
let emptyNameAttempts = 0;
let currentTry = null;      // { tryId, used, limit } — próba bieżącego zjazdu (js/scores.js, beginTry)
let startPending = false;   // czekamy na arkusz w sprawie limitu prób
let startButtonLabel = '';

// Poziomy i pilnowanie, żeby nie dało się jechać bez wysiłku (zasady: js/rules.js)
let playTime = 0;        // sekundy bieżącego zjazdu
let level = 1;
let sinceLanding = 99;   // sekundy od ostatniego lądowania
let campX = 0;           // gdzie zawodnik „stoi”, jeśli prawie się nie rusza
let campTime = 0;
let levelBanner = null;  // { text, life } — napis „POZIOM N!”

// Obiekt snowboardzisty
const player = {
    x: width / 2,
    y: height * 0.28,
    vx: 0,
    z: 0,
    vz: 0,
    angle: 0,
    spinAngle: 0,
    isAirborne: false,
    trickCount: 0,
    grabActive: false,
    launch: 'hop' // 'hop' = podskok z płaskiego, 'ramp' = wybicie ze skoczni
};

// Tablice obiektów na stoku
let obstacles = [];
let ramps = [];
let gates = [];
let pickups = [];
let snowTracks = [];
let particles = [];
let floatingTexts = [];
let bgSnowflakes = [];

for (let i = 0; i < 65; i++) {
    bgSnowflakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 3 + 2,
        speedY: Math.random() * 90 + 60,
        drift: Math.random() * 40 - 20
    });
}

function addFloatingText(x, y, text, color = '#ff6b00') {
    floatingTexts.push({
        x,
        y,
        text,
        color,
        vy: -55,
        life: 1.25
    });
}

function spawnSnowBurst(x, y, count = 12, color = '#ffffff') {
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = Math.random() * 140 + 40;
        particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 30,
            size: Math.random() * 4 + 2,
            color,
            life: Math.random() * 0.35 + 0.2
        });
    }
}

// Dokłada na dół stoku nowy rząd obiektów (zasady w js/rules.js).
function spawnRowObjects(spawnY) {
    const row = spawnRow({
        width,
        level,
        playerX: player.x,
        y: spawnY,
        rng: Math.random,
        camping: campTime >= CAMP_SECONDS,
    });
    obstacles.push(...row.obstacles);
    ramps.push(...row.ramps);
    gates.push(...row.gates);
    pickups.push(...row.pickups);
}

function triggerJumpOrTrick() {
    if (gameState !== 'PLAYING') return;

    if (canHop({ isAirborne: player.isAirborne, sinceLanding })) {
        player.isAirborne = true;
        player.launch = 'hop';
        player.trickCount = 0;
        player.vz = HOP_VZ;
        audio.playJump();
        spawnSnowBurst(player.x, player.y + 8, 10, '#ffffff');
    } else if (canTrick({ isAirborne: player.isAirborne, z: player.z, launch: player.launch, trickCount: player.trickCount })) {
        player.trickCount++;
        player.spinAngle = Math.PI * 2;
        player.grabActive = true;
        const trickPts = trickPoints(player.launch, player.trickCount, combo);
        score += trickPts;
        audio.playTrick();
        addFloatingText(player.x, player.y - player.z - 22, `TRIK 360°! +${trickPts}`, '#ff6b00');
        spawnSnowBurst(player.x, player.y - player.z, 10, '#38bdf8');
    }
}

function handlePlayerCrash() {
    if (invulnTimer > 0) return;

    lives--;
    combo = 1;
    invulnTimer = 1.6;
    screenShake = 0.35;
    currentSpeed = Math.max(180, currentSpeed * 0.65);
    audio.playCrash();
    spawnSnowBurst(player.x, player.y, 22, '#ffffff');
    addFloatingText(player.x, player.y - 25, 'ZDERZENIE! -1 ♥', '#ff6b00');

    if (lives <= 0) {
        endGame();
    }
}

// Czeka na odpowiedź arkusza o próbę — przycisk START jest wtedy wyłączony.
function setStartWaiting(waiting) {
    startPending = waiting;
    const btn = document.getElementById('btnStartGame');
    if (!btn) return;
    if (waiting) startButtonLabel = btn.textContent;
    btn.textContent = waiting ? '⏳ SPRAWDZAM PRÓBY...' : startButtonLabel;
    btn.disabled = waiting;
}

// Zwraca obietnicę (zjazd rusza po odpowiedzi arkusza w sprawie limitu prób).
async function attemptStartGame() {
    if (startPending) return;
    let rawName = nameInput.value.trim().toUpperCase();
    const rawPhone = phoneInput.value.trim();

    if (!rawName) {
        emptyNameAttempts++;
        setActiveInputField('name');
        nameInput.focus();
        nameInput.style.borderColor = '#ff6b00';
        nameInput.style.boxShadow = '0 0 22px #ff6b00';
        audio.playCrash();

        if (emptyNameAttempts >= 2) {
            rawName = 'GRACZ 1';
            nameInput.value = rawName;
            showToast('NADANO DOMYŚLNE IMIĘ: GRACZ 1');
        } else {
            showToast('WPISZ IMIĘ GRACZA! (LUB KLIKNIJ START PONOWNIE)');
            return;
        }
    }

    const phoneProblem = phoneError(rawPhone);
    if (phoneProblem) {
        setActiveInputField('phone');
        phoneInput.focus();
        audio.playCrash();
        showToast(phoneProblem);
        return;
    }

    if (!rulesCheckbox.checked) {
        menuFocusIndex = MENU_FOCUS_RULES;
        updateMenuFocusVisuals();
        scrollMenuFocusIntoView();
        audio.playCrash();
        showToast('ZAAKCEPTUJ REGULAMIN, ABY ZAGRAĆ');
        return;
    }

    emptyNameAttempts = 0;
    nameInput.style.borderColor = '';
    nameInput.style.boxShadow = '';

    const name = rawName.slice(0, 12);
    const phone = formatPhone(phoneNumberDigits(rawPhone));

    audio.init(); // jeszcze w kliknięciu gracza — inaczej przeglądarka zablokuje dźwięk
    setStartWaiting(true);
    let attempt;
    try {
        attempt = await beginTry(phone);
    } finally {
        setStartWaiting(false);
    }
    if (gameState !== 'MENU') return;

    if (!attempt.ok) {
        audio.playCrash();
        showToast(`TEN NUMER WYKORZYSTAŁ JUŻ ${attempt.limit} Z ${attempt.limit} PRÓB`);
        return;
    }

    currentPlayerName = name;
    currentPlayerPhone = phone;
    currentTry = attempt;
    audio.playUiSelect();
    showToast(`PRÓBA ${attempt.used} Z ${attempt.limit}`);
    startGame();
}

function startGame() {
    gameState = 'PLAYING';
    score = 0;
    combo = 1;
    maxCombo = 1;
    lives = 3;
    baseSpeed = 250;
    currentSpeed = 250;
    distanceTraveled = 0;
    screenShake = 0;
    invulnTimer = 1.0;
    spawnAccumulator = 0;
    playTime = 0;
    level = 1;
    sinceLanding = 99;
    campTime = 0;
    levelBanner = null;

    player.x = width / 2;
    player.y = height * 0.28;
    player.vx = 0;
    player.z = 0;
    player.vz = 0;
    player.angle = 0;
    player.spinAngle = 0;
    player.isAirborne = false;
    player.trickCount = 0;
    player.grabActive = false;
    player.launch = 'hop';
    campX = player.x;

    obstacles = [];
    ramps = [];
    gates = [];
    pickups = [];
    snowTracks = [];
    particles = [];
    floatingTexts = [];

    // Wstępne obiekty niżej na stoku
    for (let y = height * 0.65; y < height + 300; y += 220) {
        spawnRowObjects(y);
    }

    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
}

function endGame() {
    gameState = 'GAMEOVER';
    audio.playGameOver();

    // Zapis wyniku: kopia lokalna + wysyłka do Google Sheets (z ponawianiem).
    // TOP 5 pokazuje tylko imię i wynik — bez numeru telefonu.
    const tryId = currentTry ? currentTry.tryId : '';
    const { isNewRecord } = recordGameResult(currentPlayerName, currentPlayerPhone, score, maxCombo, tryId);

    document.getElementById('goPlayerName').textContent = currentPlayerName;
    document.getElementById('goFinalScore').textContent = Math.floor(score).toLocaleString('pl-PL');
    document.getElementById('goMaxCombo').textContent = `x${maxCombo}`;
    const triesRow = document.getElementById('goTriesRow');
    if (triesRow) triesRow.classList.toggle('hidden', !currentTry);
    if (currentTry) {
        document.getElementById('goTries').textContent = `${currentTry.used} Z ${currentTry.limit}`;
    }

    const banner = document.getElementById('newRecordBanner');
    if (isNewRecord) {
        banner.classList.remove('hidden');
    } else {
        banner.classList.add('hidden');
    }

    document.getElementById('gameOverScreen').classList.remove('hidden');

    // Automatyczne odliczanie powrotu do menu głównego (2 sekundy)
    let secondsLeft = 2;
    const cdEl = document.getElementById('goCountdown');
    cdEl.textContent = secondsLeft;

    clearInterval(goTimerInterval);
    goTimerInterval = setInterval(() => {
        secondsLeft--;
        cdEl.textContent = Math.max(0, secondsLeft);
        if (secondsLeft <= 0) {
            returnToMainMenu();
        }
    }, 1000);
}

function returnToMainMenu() {
    clearInterval(goTimerInterval);
    gameState = 'MENU';

    // Resetujemy pola imienia i nr telefonu dla kolejnego gracza
    nameInput.value = '';
    phoneInput.value = '';
    rulesCheckbox.checked = false;
    currentPlayerName = '';
    currentPlayerPhone = '';
    currentTry = null;
    emptyNameAttempts = 0;
    setActiveInputField('name');

    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('mainMenu').classList.remove('hidden');
    menuFocusIndex = 0;
    updateMenuFocusVisuals();
}

// ==========================================
// 6. GŁÓWNA PĘTLA AKTUALIZACJI I RYSOWANIA
// ==========================================
let spawnAccumulator = 0;

function updateGame(dt) {
    for (let flake of bgSnowflakes) {
        flake.y += flake.speedY * dt;
        flake.x += flake.drift * dt;
        if (flake.y > height) {
            flake.y = -5;
            flake.x = Math.random() * width;
        }
        if (flake.x < 0) flake.x = width;
        if (flake.x > width) flake.x = 0;
    }

    if (gameState !== 'PLAYING') return;

    if (screenShake > 0) screenShake -= dt;
    if (invulnTimer > 0) invulnTimer -= dt;
    if (levelBanner) {
        levelBanner.life -= dt;
        if (levelBanner.life <= 0) levelBanner = null;
    }

    playTime += dt;
    const newLevel = levelForTime(playTime);
    if (newLevel > level) {
        level = newLevel;
        levelBanner = { text: `POZIOM ${level}!`, life: 1.6 };
        audio.playLevelUp();
    }

    const moveLeft = keysDown['ArrowLeft'] || keysDown['KeyA'] || inputState.padLeft || inputState.touchLeft;
    const moveRight = keysDown['ArrowRight'] || keysDown['KeyD'] || inputState.padRight || inputState.touchRight;
    const tuckDown = keysDown['ArrowDown'] || keysDown['KeyS'] || inputState.padDown || inputState.touchDown;

    baseSpeed = levelParams(level).speed;
    const targetSpeed = tuckDown ? baseSpeed * 1.28 : baseSpeed;
    currentSpeed += (targetSpeed - currentSpeed) * 4.5 * dt;

    const steerAccel = player.isAirborne ? 920 : 1550;
    const maxVx = 390;

    if (moveLeft && !moveRight) {
        player.vx -= steerAccel * dt;
        player.angle = Math.max(-1, player.angle - 5.5 * dt);
    } else if (moveRight && !moveLeft) {
        player.vx += steerAccel * dt;
        player.angle = Math.min(1, player.angle + 5.5 * dt);
    } else {
        player.vx *= Math.pow(0.05, dt);
        player.angle *= Math.pow(0.04, dt);
    }

    player.vx = Math.max(-maxVx, Math.min(maxVx, player.vx));
    player.x += player.vx * dt;

    if (player.x < EDGE_MARGIN) {
        player.x = EDGE_MARGIN;
        player.vx = 0;
    } else if (player.x > width - EDGE_MARGIN) {
        player.x = width - EDGE_MARGIN;
        player.vx = 0;
    }

    // Kto prawie się nie rusza, dostaje przeszkody prosto w swój tor (js/rules.js).
    if (Math.abs(player.x - campX) > CAMP_RADIUS) {
        campX = player.x;
        campTime = 0;
    } else {
        campTime += dt;
    }

    if (player.isAirborne) {
        player.z += player.vz * dt;
        player.vz -= 1150 * dt;
        if (player.spinAngle > 0) {
            player.spinAngle = Math.max(0, player.spinAngle - 11 * dt);
        }

        if (player.z <= 0) {
            player.z = 0;
            player.vz = 0;
            player.isAirborne = false;
            player.spinAngle = 0;
            player.grabActive = false;
            sinceLanding = 0;

            const newCombo = comboAfterLanding(combo, player.launch, player.trickCount);
            if (newCombo > combo) {
                combo = newCombo;
                maxCombo = Math.max(maxCombo, combo);
                addFloatingText(player.x, player.y - 20, `CZYSTE LĄDOWANIE! KOMBO x${combo}`, '#0077b6');
            }
            player.trickCount = 0;
            spawnSnowBurst(player.x, player.y, 10, '#ffffff');
        }
    } else {
        sinceLanding += dt;
        snowTracks.push({
            x: player.x,
            y: player.y + 10,
            angle: player.angle,
            alpha: 0.55
        });
        if (Math.abs(player.angle) > 0.65 && Math.random() < 0.45) {
            particles.push({
                x: player.x + (player.angle > 0 ? -12 : 12),
                y: player.y + 8,
                vx: -player.angle * 90 + (Math.random() * 40 - 20),
                vy: -40,
                size: 3,
                color: '#ffffff',
                life: 0.25
            });
        }
    }

    const dy = currentSpeed * dt;
    distanceTraveled += dy;
    score += (dy * 0.11) * (tuckDown ? 1.5 : 1) * (1 + (combo - 1) * 0.2);

    spawnAccumulator += dy;
    if (spawnAccumulator >= levelParams(level).rowGap) {
        spawnAccumulator = 0;
        spawnRowObjects(height + 60);
    }

    for (let i = snowTracks.length - 1; i >= 0; i--) {
        snowTracks[i].y -= dy;
        snowTracks[i].alpha -= 0.28 * dt;
        if (snowTracks[i].y < -20 || snowTracks[i].alpha <= 0) {
            snowTracks.splice(i, 1);
        }
    }

    for (let i = ramps.length - 1; i >= 0; i--) {
        const r = ramps[i];
        r.y -= dy;

        if (!r.used && !player.isAirborne &&
            Math.abs(player.x - r.x) < r.w * 0.55 &&
            Math.abs(player.y - r.y) < r.h * 0.65) {
            r.used = true;
            player.isAirborne = true;
            player.launch = 'ramp';
            player.trickCount = 0;
            player.vz = RAMP_VZ;
            score += 150 * combo;
            audio.playJump();
            addFloatingText(player.x, player.y - 25, `WYBICIE! +${150 * combo}`, '#ff6b00');
            spawnSnowBurst(player.x, player.y, 16, '#0077b6');
        }

        if (r.y < -80) ramps.splice(i, 1);
    }

    for (let i = gates.length - 1; i >= 0; i--) {
        const g = gates[i];
        g.y -= dy;

        if (!g.passed && g.y <= player.y) {
            g.passed = true;
            if (player.x >= g.x && player.x <= g.x + g.width) {
                combo = Math.min(10, combo + 1);
                maxCombo = Math.max(maxCombo, combo);
                const bonus = 300 * combo;
                score += bonus;
                audio.playGate();
                addFloatingText(player.x, player.y - 30, `BRAMKA! +${bonus} (x${combo})`, '#0077b6');
            } else {
                if (combo > 1) {
                    combo = 1;
                    addFloatingText(player.x, player.y - 20, 'OMINIĘTA BRAMKA!', '#0284c7');
                }
            }
        }

        if (g.y < -80) gates.splice(i, 1);
    }

    for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.y -= dy;
        p.bob += 6 * dt;

        if (!p.collected &&
            Math.abs(player.x - p.x) < 34 &&
            Math.abs(player.y - p.y) < 34 &&
            player.z < 65) {
            p.collected = true;
            const pts = 200 * combo;
            score += pts;
            audio.playStar();
            addFloatingText(p.x, p.y - 20, `GWIAZDKA +${pts}`, '#ff6b00');
            spawnSnowBurst(p.x, p.y, 12, '#ff8c00');
        }

        if (p.collected || p.y < -60) pickups.splice(i, 1);
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const ob = obstacles[i];
        const yBefore = ob.y;
        ob.y -= dy;
        if (ob.vx) ob.x += ob.vx * dt; // narciarz przecina stok

        if (!ob.hit && player.z < CLEAR_HEIGHT &&
            overlapsRider({ obX: ob.x, obYBefore: yBefore, obYAfter: ob.y, riderX: player.x, riderY: player.y, radius: HIT_RADIUS[ob.type] })) {
            ob.hit = true;
            handlePlayerCrash();
        }

        if (ob.y < -100 || ob.x < -60 || ob.x > width + 60) obstacles.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
}
