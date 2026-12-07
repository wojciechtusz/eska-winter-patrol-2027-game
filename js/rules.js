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
