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

    // Narciarz przecinający stok (od poziomu 3).
    if (rng() < params.movingChance) {
        const fromLeft = rng() < 0.5;
        const speed = randomBetween(rng, 80, 140);
        row.obstacles.push({
            x: fromLeft ? EDGE_MARGIN : width - EDGE_MARGIN,
            y: y + 60,
            type: 'skier',
            hit: false,
            vx: fromLeft ? speed : -speed,
        });
    }
    return row;
}
