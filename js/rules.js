// Zasady gry, które da się sprawdzić bez przeglądarki: poziomy trudności,
// rozmieszczanie przeszkód, skoki i triki. Tylko czyste funkcje i stałe —
// stan zjazdu trzyma js/game.js.

// ---------- Poziomy ----------

// Nowy poziom co 20 sekund jazdy. Wartości dobrane na próbnych zjazdach;
// zmieniaj je tylko tutaj.
const LEVEL_SECONDS = 20;
const LEVELS = [
    { speed: 260, rowGap: 165, obstaclesPerRow: 1, gateWidth: 180, inLaneShare: 0, movingChance: 0 },
    { speed: 300, rowGap: 155, obstaclesPerRow: 1, gateWidth: 165, inLaneShare: 0.15, movingChance: 0 },
    { speed: 340, rowGap: 145, obstaclesPerRow: 2, gateWidth: 150, inLaneShare: 0.2, movingChance: 0.15 },
    { speed: 380, rowGap: 135, obstaclesPerRow: 2, gateWidth: 140, inLaneShare: 0.25, movingChance: 0.2 },
    { speed: 420, rowGap: 125, obstaclesPerRow: 2, gateWidth: 130, inLaneShare: 0.3, movingChance: 0.25 },
    { speed: 460, rowGap: 118, obstaclesPerRow: 3, gateWidth: 120, inLaneShare: 0.35, movingChance: 0.3 },
    { speed: 500, rowGap: 112, obstaclesPerRow: 3, gateWidth: 115, inLaneShare: 0.4, movingChance: 0.3 },
    { speed: 540, rowGap: 105, obstaclesPerRow: 3, gateWidth: 110, inLaneShare: 0.45, movingChance: 0.35 },
];

function levelForTime(seconds) {
    const level = Math.floor(Math.max(0, Number(seconds) || 0) / LEVEL_SECONDS) + 1;
    return Math.min(LEVELS.length, level);
}

function levelParams(level) {
    const index = Math.min(LEVELS.length, Math.max(1, Math.floor(level) || 1)) - 1;
    return LEVELS[index];
}

// Na wąskim ekranie (telefon) mniej przeszkód w rzędzie, ale zawsze co najmniej jedna.
function obstaclesForWidth(perRow, width) {
    const scale = Math.min(1, Math.max(0.4, width / 1280));
    return Math.max(1, Math.round(perRow * scale));
}

// ---------- Jeden stok na każdym ekranie ----------

// Stok ma zawsze ten sam rozmiar, więc na telefonie, laptopie i tablecie gra
// jest taka sama (te same przeszkody, te same szanse). Ekran go tylko skaluje.
const SLOPE = { width: 720, height: 720 };
const HUD_BAND = 150;      // pasek wyników nad stokiem (ekran pionowy)
const TOUCH_BAND = 120;    // przyciski dotykowe pod stokiem (ekran pionowy)
const SIDE_HUD_MIN = 180;  // tyle px po bokach stoku wystarczy na wyniki

function fitSlope(screenW, screenH, top, bottom) {
    const availH = Math.max(1, screenH - top - bottom);
    const scale = Math.min(screenW / SLOPE.width, availH / SLOPE.height);
    const w = Math.round(SLOPE.width * scale);
    const h = Math.round(SLOPE.height * scale);
    return {
        scale,
        x: Math.round((screenW - w) / 2),
        y: Math.round(top + (availH - h) / 2),
        w,
        h,
        hudTop: top,
        hudSide: false,
    };
}

// Gdzie i w jakiej skali narysować stok. Na ekranie poziomym wyniki leżą na
// górze stoku, a gdy stok wychodzi mały — po bokach, jeśli jest tam miejsce.
// Na ekranie pionowym (telefon) wyniki mają pas nad stokiem, a przyciski
// dotykowe pas pod nim.
function slopeViewport(screenW, screenH, touchButtons) {
    const whole = fitSlope(screenW, screenH, 0, 0);
    const landscape = screenH <= screenW;
    if (landscape && whole.scale >= 0.9) return whole;
    if (landscape && whole.x >= SIDE_HUD_MIN) return Object.assign(whole, { hudSide: true });
    return fitSlope(screenW, screenH, HUD_BAND, touchButtons ? TOUCH_BAND : 0);
}

// ---------- Rozmieszczanie przeszkód ----------

const EDGE_MARGIN = 34;              // bliżej krawędzi zawodnik nie podjedzie
const EDGE_TREE_BAND = [26, 52];     // drzewa na skraju stoku stoją tyle px od krawędzi
const HIT_RADIUS = { tree: 24, rock: 22, snowman: 24, skier: 20 };
const MIN_GAP = 60;                  // w każdym rzędzie zostaje przejazd co najmniej tej szerokości
const CAMP_SECONDS = 3;              // kto stoi w jednym miejscu (±40 px) przez 3 s, „kempinguje”
const CAMP_RADIUS = 40;
const GATE_COLORS = ['#ff6b00', '#0284c7'];

const randomBetween = (rng, min, max) => min + rng() * (max - min);

// Najszersza wolna przestrzeń w rzędzie (między strefami trafienia przeszkód),
// w obszarze, do którego zawodnik może dojechać. Jadący narciarze się nie liczą.
function largestRowGap(row, width) {
    const lo = EDGE_MARGIN;
    const hi = width - EDGE_MARGIN;
    const spans = row.obstacles
        .filter((o) => o.type !== 'skier')
        .map((o) => [o.x - HIT_RADIUS[o.type], o.x + HIT_RADIUS[o.type]])
        .sort((a, b) => a[0] - b[0]);
    let best = 0;
    let cursor = lo;
    for (const [start, end] of spans) {
        if (start > cursor) best = Math.max(best, Math.min(start, hi) - cursor);
        cursor = Math.max(cursor, end);
        if (cursor >= hi) break;
    }
    if (cursor < hi) best = Math.max(best, hi - cursor);
    return best;
}

// Jeden rząd obiektów na stoku. rng() to jedyne źródło losowości (w grze Math.random).
// camping = zawodnik od kilku sekund stoi w jednym miejscu → przeszkoda trafia w jego tor.
function spawnRow({ width, level, playerX, y, rng, camping = false }) {
    const params = levelParams(level);
    const row = { obstacles: [], ramps: [], gates: [], pickups: [] };
    const innerMin = EDGE_TREE_BAND[1];
    const innerMax = width - EDGE_TREE_BAND[1];

    // Szpaler drzew po obu stronach: jazda przy krawędzi kończy się zderzeniem.
    row.obstacles.push({ x: randomBetween(rng, EDGE_TREE_BAND[0], EDGE_TREE_BAND[1]), y, type: 'tree', hit: false, edge: true });
    row.obstacles.push({ x: width - randomBetween(rng, EDGE_TREE_BAND[0], EDGE_TREE_BAND[1]), y, type: 'tree', hit: false, edge: true });

    const roll = rng();
    if (roll < 0.22) {
        const gateWidth = Math.min(params.gateWidth, width * 0.3);
        row.gates.push({
            x: randomBetween(rng, innerMin, Math.max(innerMin, innerMax - gateWidth)),
            y,
            width: gateWidth,
            color: GATE_COLORS[rng() < 0.5 ? 0 : 1],
            passed: false,
        });
    } else if (roll < 0.38) {
        const rx = randomBetween(rng, innerMin, innerMax);
        row.ramps.push({ x: rx, y, w: 76, h: 34, used: false });
        if (rng() < 0.7) row.pickups.push({ x: rx, y: y - 95, bob: rng() * Math.PI * 2, collected: false });
    } else {
        const types = ['tree', 'tree', 'rock', 'snowman'];
        const count = obstaclesForWidth(params.obstaclesPerRow, width);
        const inLane = camping || rng() < params.inLaneShare;
        const placed = [];
        for (let i = 0; i < count; i++) {
            const lane = inLane && i === 0;
            const rawX = lane ? playerX + randomBetween(rng, -20, 20) : randomBetween(rng, EDGE_MARGIN, width - EDGE_MARGIN);
            const ob = {
                x: Math.min(width - EDGE_MARGIN, Math.max(EDGE_MARGIN, rawX)),
                y: y + i * 25,
                type: types[Math.floor(rng() * types.length)],
                hit: false,
            };
            row.obstacles.push(ob);
            placed.push({ ob, lane });
        }
        // Zawsze zostaw przejazd: najpierw usuwaj przeszkody losowe, przeszkodę w torze zawodnika na końcu.
        const removable = placed.filter((p) => !p.lane).concat(placed.filter((p) => p.lane)).map((p) => p.ob);
        while (largestRowGap(row, width) < MIN_GAP && removable.length) {
            const drop = removable.shift();
            row.obstacles.splice(row.obstacles.indexOf(drop), 1);
        }
        if (rng() < 0.32) {
            row.pickups.push({ x: randomBetween(rng, innerMin, innerMax), y: y - 40, bob: rng() * Math.PI * 2, collected: false });
        }
    }

    // Narciarz przecinający stok (od poziomu 3), startuje gdzieś na stoku.
    if (rng() < params.movingChance) {
        const fromLeft = rng() < 0.5;
        const speed = randomBetween(rng, 80, 140);
        row.obstacles.push({
            x: randomBetween(rng, innerMin, innerMax),
            y: y + 60,
            type: 'skier',
            hit: false,
            vx: fromLeft ? speed : -speed,
        });
    }
    return row;
}

// ---------- Skoki, triki, zderzenia ----------

const GRAVITY = 1150;
const HOP_VZ = 380;          // podskok z płaskiego (najwyżej ok. 63 px — w dobrym momencie mija przeszkodę)
const RAMP_VZ = 580;         // wybicie ze skoczni
const JUMP_COOLDOWN = 0.6;   // tyle sekund po lądowaniu, zanim znów da się podskoczyć
const CLEAR_HEIGHT = 34;     // przeszkody mijają tylko zawodnika wyżej niż to
const MAX_TRICKS = { hop: 1, ramp: 3 };
const TRICK_POINTS = { hop: 100, ramp: 250 };
const RIDER_HALF_DEPTH = 18; // pionowy zasięg trafienia wokół zawodnika

function canHop({ isAirborne, sinceLanding }) {
    return !isAirborne && sinceLanding >= JUMP_COOLDOWN;
}

function canTrick({ isAirborne, z, launch, trickCount }) {
    return Boolean(isAirborne) && z > 18 && trickCount < (MAX_TRICKS[launch] || 0);
}

function trickPoints(launch, trickNumber, combo) {
    return (TRICK_POINTS[launch] || 0) * trickNumber * combo;
}

// Kombo rośnie tylko po trikach ze skoczni (podskoki z płaskiego go nie nabijają).
function comboAfterLanding(combo, launch, tricks) {
    return launch === 'ramp' ? Math.min(10, combo + tricks) : combo;
}

// Czy przeszkoda w tej klatce przejechała przez zawodnika? Sprawdzamy cały odcinek
// jej ruchu (od yBefore do yAfter), więc przy dużej prędkości nie „przeskoczy” go.
function overlapsRider({ obX, obYBefore, obYAfter, riderX, riderY, radius }) {
    if (Math.abs(obX - riderX) >= radius) return false;
    const top = Math.min(obYBefore, obYAfter);
    const bottom = Math.max(obYBefore, obYAfter);
    return top < riderY + RIDER_HALF_DEPTH && bottom > riderY - RIDER_HALF_DEPTH;
}

// ---------- Górna granica wyniku (do sprawdzania wyników w arkuszu, etap 3) ----------

// Teoretycznie najlepszy gracz na danym poziomie, na sekundę jazdy, przy kombo x10:
//   jazda w przysiadzie:  prędkość × 1,28 × 0,11 pkt/px × 1,5 × 2,8
//   skocznie (16% rzędów, najwyżej jedna na czas lotu): 150×10 + 250×(1+2+3)×10 każda
//   bramki (22% rzędów): 300×10 każda
//   gwiazdki (70% skoczni + 32% rzędów z przeszkodami): 200×10 każda
//   podskoki z płaskiego: 100×10 co (czas lotu + przerwa)
// Suma to granica z zapasem — prawdziwy zjazd nie zbierze wszystkiego naraz.
// Wartości po strojeniu (2026-12-07), pkt/s dla poziomów 1–8:
//   8855, 10684, 12762, 15144, 17904, 20629, 23493, 25902 (po zmianie podskoku: HOP_VZ 380)
// Etap 3 kopiuje je do zakładki Ustawienia w arkuszu.
function maxPointsPerSecond(level) {
    const p = levelParams(level);
    const speed = p.speed * 1.28;
    const rowsPerSecond = speed / p.rowGap;
    const rampAirtime = (2 * RAMP_VZ) / GRAVITY;
    const hopCycle = (2 * HOP_VZ) / GRAVITY + JUMP_COOLDOWN;
    const distance = speed * 0.11 * 1.5 * 2.8;
    const ramps = Math.min(rowsPerSecond * 0.16, 1 / rampAirtime) * (150 * 10 + trickPoints('ramp', 1 + 2 + 3, 10));
    const gates = rowsPerSecond * 0.22 * 300 * 10;
    const stars = rowsPerSecond * (0.16 * 0.7 + 0.62 * 0.32) * 200 * 10;
    const hops = (1 / hopCycle) * trickPoints('hop', 1, 10);
    return distance + ramps + gates + stars + hops;
}

function maxScoreForSeconds(seconds) {
    let left = Math.max(0, Number(seconds) || 0);
    let total = 0;
    for (let level = 1; left > 0; level++) {
        const span = level < LEVELS.length ? Math.min(left, LEVEL_SECONDS) : left;
        total += span * maxPointsPerSecond(level);
        left -= span;
    }
    return total;
}
