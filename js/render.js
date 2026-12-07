// Rysowanie grafiki na płótnie (canvas).

// ==========================================
// 7. RENDEROWANIE GRAFIKI RETRO 16-BIT
// ==========================================
function drawRetroBackground() {
    ctx.fillStyle = '#f8fbff';
    ctx.fillRect(0, 0, width, height);

    const stripeHeight = 120;
    const offset = (distanceTraveled * 0.5) % (stripeHeight * 2);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    for (let y = -stripeHeight * 2 + offset; y < height; y += stripeHeight * 2) {
        ctx.fillRect(0, y, width, stripeHeight);
    }

    // Skraj stoku: niebieski i pomarańczowy pas (0–25 px). Drzewa z js/rules.js
    // (EDGE_TREE_BAND, 26–52 px) stoją tuż za nimi.
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 20, height);
    ctx.fillRect(width - 20, 0, 20, height);
    ctx.fillStyle = '#ff6b00';
    ctx.fillRect(20, 0, 5, height);
    ctx.fillRect(width - 25, 0, 5, height);
}

function drawTree(x, y) {
    ctx.fillStyle = 'rgba(10, 25, 47, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 6, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(x - 5, y - 8, 10, 14);

    const tiers = [
        { w: 44, h: 24, dy: -8, color: '#0a2540' },
        { w: 34, h: 22, dy: -22, color: '#0369a1' },
        { w: 22, h: 20, dy: -36, color: '#0284c7' }
    ];

    tiers.forEach(t => {
        ctx.fillStyle = t.color;
        ctx.beginPath();
        ctx.moveTo(x - t.w / 2, y + t.dy);
        ctx.lineTo(x + t.w / 2, y + t.dy);
        ctx.lineTo(x, y + t.dy - t.h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(x - t.w * 0.22, y + t.dy - t.h * 0.55);
        ctx.lineTo(x + t.w * 0.22, y + t.dy - t.h * 0.55);
        ctx.lineTo(x, y + t.dy - t.h);
        ctx.closePath();
        ctx.fill();
    });
}

function drawRock(x, y) {
    ctx.fillStyle = 'rgba(10, 25, 47, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 5, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#102a43';
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 4);
    ctx.lineTo(x - 14, y - 14);
    ctx.lineTo(x + 4, y - 18);
    ctx.lineTo(x + 20, y - 6);
    ctx.lineTo(x + 18, y + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 14);
    ctx.lineTo(x + 4, y - 18);
    ctx.lineTo(x, y - 6);
    ctx.lineTo(x - 12, y - 4);
    ctx.closePath();
    ctx.fill();
}

function drawSnowman(x, y) {
    ctx.fillStyle = 'rgba(10, 25, 47, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 5, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y - 24, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0077b6';
    ctx.fillRect(x - 8, y - 17, 16, 4);
    ctx.fillStyle = '#ff6b00';
    ctx.fillRect(x, y - 25, 9, 3);
}

// Narciarz przecinający stok (od poziomu 3); patrzy w stronę, w którą jedzie.
function drawSkier(ob) {
    const dir = ob.vx >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(ob.x, ob.y);
    ctx.scale(dir, 1);

    ctx.fillStyle = 'rgba(10, 25, 47, 0.2)';
    ctx.beginPath();
    ctx.ellipse(2, 6, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0a192f';
    ctx.fillRect(-20, 2, 40, 3);          // narty
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-7, -18, 14, 18);        // kurtka
    ctx.fillStyle = '#0a192f';
    ctx.fillRect(-6, 0, 4, 4);
    ctx.fillRect(2, 0, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -24, 6, 0, Math.PI * 2);   // głowa
    ctx.fill();
    ctx.fillStyle = '#0a192f';
    ctx.fillRect(-6, -30, 12, 4);         // czapka
    ctx.strokeStyle = '#0a192f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -12);
    ctx.lineTo(16, 4);                    // kijek
    ctx.stroke();
    ctx.restore();
}

function drawRamp(r) {
    ctx.fillStyle = '#0077b6';
    ctx.fillRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h);

    ctx.fillStyle = '#ff6b00';
    ctx.fillRect(r.x - r.w / 2, r.y + r.h / 2 - 9, r.w, 9);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▲▲', r.x, r.y + 3);
}

function drawGate(g) {
    const drawFlag = (fx) => {
        ctx.fillStyle = '#0a192f';
        ctx.fillRect(fx - 2, g.y - 34, 4, 38);
        ctx.fillStyle = g.color;
        ctx.fillRect(fx + 2, g.y - 34, 18, 12);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(fx + 2, g.y - 34, 18, 12);
    };
    drawFlag(g.x);
    drawFlag(g.x + g.width);

    ctx.strokeStyle = g.passed ? 'rgba(2, 132, 199, 0.55)' : 'rgba(255, 107, 0, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + g.width, g.y);
    ctx.stroke();
    ctx.setLineDash([]);
}

function drawStar(p) {
    const py = p.y + Math.sin(p.bob) * 5;
    ctx.save();
    ctx.translate(p.x, py);
    ctx.fillStyle = '#ff6b00';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;

    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
        const outerAng = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const innerAng = outerAng + (2 * Math.PI) / 10;
        if (i === 0) ctx.moveTo(Math.cos(outerAng) * 14, Math.sin(outerAng) * 14);
        else ctx.lineTo(Math.cos(outerAng) * 14, Math.sin(outerAng) * 14);
        ctx.lineTo(Math.cos(innerAng) * 6, Math.sin(innerAng) * 6);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

function drawPlayer() {
    if (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0) {
        return;
    }

    const shadowScale = Math.max(0.45, 1 - player.z / 260);
    ctx.fillStyle = 'rgba(10, 25, 47, 0.25)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 12, 20 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(player.x, player.y - player.z);
    ctx.rotate(player.angle * 0.45 + player.spinAngle);

    ctx.fillStyle = '#ff6b00';
    ctx.strokeStyle = '#0a192f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-10, -20, 20, 42, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7, -6, 14, 14);

    ctx.fillStyle = '#0077b6';
    ctx.fillRect(-9, -8, 18, 12);

    ctx.fillStyle = '#ff8c00';
    ctx.strokeStyle = '#0a192f';
    ctx.lineWidth = 2;
    ctx.fillRect(-11, -22, 22, 16);
    ctx.strokeRect(-11, -22, 22, 16);

    ctx.fillStyle = '#ff8c00';
    if (player.grabActive) {
        ctx.fillRect(-13, -12, 6, 12);
        ctx.fillRect(7, -12, 6, 12);
    } else {
        ctx.fillRect(-18, -20, 7, 6);
        ctx.fillRect(11, -20, 7, 6);
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -28, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-7, -30, 14, 5);

    ctx.restore();
}

// Wyniki rysujemy na ekranie (nie na stoku), żeby zawsze były czytelne.
function heartsText() {
    let hearts = '';
    for (let i = 0; i < 3; i++) hearts += i < lives ? '♥ ' : '♡ ';
    return hearts.trim();
}

function drawHUD(v) {
    if (gameState !== 'PLAYING') return;
    if (v.hudSide) {
        drawSideHUD(v);
        return;
    }

    // Pasek na całą szerokość ekranu: na górze stoku albo w pasie nad nim (ekran pionowy).
    // Na wąskim ekranie (poniżej 600 px) w dwóch wierszach.
    const narrow = screenW < 600;
    const barY = 56;
    const barH = narrow ? 64 : 54;
    ctx.fillStyle = 'rgba(10, 25, 47, 0.9)';
    ctx.fillRect(16, barY, screenW - 32, barH);
    ctx.strokeStyle = '#ff6b00';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, barY, screenW - 32, barH);
    ctx.textBaseline = 'middle';

    const scoreText = `WYNIK: ${Math.floor(score).toLocaleString('pl-PL')}`;
    if (narrow) {
        ctx.font = '12px "Press Start 2P", monospace';
        const row1 = barY + 20;
        const row2 = barY + 44;
        const hearts = heartsText();
        const room = screenW - 64 - ctx.measureText(hearts).width - 12;
        const withLabel = `GRACZ: ${currentPlayerName}`;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(ctx.measureText(withLabel).width <= room ? withLabel : currentPlayerName, 32, row1);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ff6b00';
        ctx.fillText(hearts, screenW - 32, row1);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(scoreText, 32, row2);
        if (combo > 1) {
            ctx.textAlign = 'right';
            ctx.fillStyle = '#ff8c00';
            ctx.fillText(`KOMBO x${combo}`, screenW - 32, row2);
        }
    } else {
        ctx.font = '14px "Press Start 2P", monospace';
        const hudY = barY + 27;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`GRACZ: ${currentPlayerName}`, 32, hudY);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(scoreText, screenW * 0.5, hudY);
        if (combo > 1) {
            ctx.fillStyle = '#ff8c00';
            ctx.fillText(`KOMBO x${combo}`, screenW * 0.72, hudY);
        }
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ff6b00';
        ctx.fillText(heartsText(), screenW - 32, hudY);
    }

    // Poziom: osobna plakietka pod paskiem, żeby nie nachodziła na imię na węższych ekranach.
    ctx.font = '11px "Press Start 2P", monospace';
    const levelText = `POZIOM ${level}`;
    const tagW = ctx.measureText(levelText).width + 20;
    const tagY = barY + barH + 2;
    ctx.fillStyle = 'rgba(10, 25, 47, 0.9)';
    ctx.fillRect(16, tagY, tagW, 24);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(levelText, 26, tagY + 12);
}

// Ekran poziomy z małym stokiem (np. telefon bokiem): wyniki po bokach stoku.
function drawSideHUD(v) {
    const panelW = Math.min(260, v.x - 24);
    const panel = (x, lines) => {
        const h = lines.length * 24 + 16;
        ctx.fillStyle = 'rgba(10, 25, 47, 0.9)';
        ctx.fillRect(x, 56, panelW, h);
        ctx.strokeStyle = '#ff6b00';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 56, panelW, h);
        ctx.font = '12px "Press Start 2P", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        lines.forEach(([text, color], i) => {
            ctx.fillStyle = color;
            ctx.fillText(text, x + 12, 56 + 20 + i * 24);
        });
    };
    panel(12, [
        ['GRACZ', '#ffffff'],
        [currentPlayerName, '#ffffff'],
        [heartsText(), '#ff6b00'],
        [`POZIOM ${level}`, '#ffffff'],
    ]);
    const right = [
        ['WYNIK', '#38bdf8'],
        [Math.floor(score).toLocaleString('pl-PL'), '#38bdf8'],
    ];
    if (combo > 1) right.push([`KOMBO x${combo}`, '#ff8c00']);
    panel(screenW - 12 - panelW, right);
}

// Las po bokach stoku — tylko wygląd; poza stokiem nic nie ma znaczenia dla gry.
function drawSideForest(v) {
    const side = v.x;
    if (side < 40) return;
    const spacing = 140;
    const offset = (distanceTraveled * v.scale) % spacing;
    const columns = [[0.3, 0], [0.72, spacing / 2]]; // [część pasa, przesunięcie w pionie]
    for (const [part, stagger] of columns) {
        const xs = [side * part, v.x + v.w + side * (1 - part)];
        for (const cx of xs) {
            for (let y = -spacing + stagger - offset; y < screenH + spacing; y += spacing) {
                ctx.save();
                ctx.translate(cx, y);
                ctx.scale(v.scale, v.scale);
                drawTree(0, 0);
                ctx.restore();
            }
        }
    }
}

// Napisy nad zawodnikiem: na ekranie, w czytelnym rozmiarze, nie wychodzą poza ekran.
function drawFloatingTexts(v) {
    const size = Math.max(11, Math.round(13 * v.scale));
    ctx.font = `${size}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const ft of floatingTexts) {
        const half = ctx.measureText(ft.text).width / 2;
        const sx = Math.min(screenW - half - 4, Math.max(half + 4, v.x + ft.x * v.scale));
        const sy = v.y + ft.y * v.scale;
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = '#0a192f';
        ctx.fillText(ft.text, sx + 2, sy + 2);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sx, sy);
        ctx.restore();
    }
}

// Płatki śniegu padają na cały ekran (ich ruch liczy js/game.js w skali stoku).
function drawSnowflakes(v) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const flake of bgSnowflakes) {
        const size = flake.size * Math.max(0.6, v.scale);
        ctx.fillRect(flake.x / width * screenW, flake.y / height * screenH, size, size);
    }
}

function renderGame() {
    updateView();
    const v = view;

    // Cały ekran: śnieg, a po bokach stoku las.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#f8fbff';
    ctx.fillRect(0, 0, screenW, screenH);
    drawSideForest(v);

    // Stok: zawsze te same współrzędne (SLOPE), tylko przeskalowane i wyśrodkowane.
    ctx.save();
    ctx.beginPath();
    ctx.rect(v.x, v.y, v.w, v.h);
    ctx.clip();
    let shakeX = 0;
    let shakeY = 0;
    if (screenShake > 0) {
        const mag = screenShake * 22 * v.scale;
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
    }
    ctx.setTransform(v.scale, 0, 0, v.scale, v.x + shakeX, v.y + shakeY);

    drawRetroBackground();

    for (let tr of snowTracks) {
        ctx.save();
        ctx.translate(tr.x, tr.y);
        ctx.rotate(tr.angle * 0.45);
        ctx.fillStyle = `rgba(56, 189, 248, ${tr.alpha})`;
        ctx.fillRect(-8, -4, 16, 8);
        ctx.restore();
    }

    ramps.forEach(drawRamp);
    gates.forEach(drawGate);
    pickups.forEach(drawStar);

    const renderQueue = obstacles.map(o => ({ kind: 'ob', y: o.y, obj: o }));
    if (gameState === 'PLAYING') {
        renderQueue.push({ kind: 'player', y: player.y });
    }
    renderQueue.sort((a, b) => a.y - b.y);

    renderQueue.forEach(item => {
        if (item.kind === 'player') {
            drawPlayer();
        } else {
            const ob = item.obj;
            if (ob.type === 'tree') drawTree(ob.x, ob.y);
            else if (ob.type === 'rock') drawRock(ob.x, ob.y);
            else if (ob.type === 'snowman') drawSnowman(ob.x, ob.y);
            else if (ob.type === 'skier') drawSkier(ob);
        }
    });

    for (let pt of particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.restore();

    // Na ekranie, poza skalą stoku.
    drawSnowflakes(v);
    drawFloatingTexts(v);
    drawHUD(v);
    drawLevelBanner(v);
}

// Duży napis „POZIOM N!” na środku, znika po chwili.
function drawLevelBanner(v) {
    if (!levelBanner || gameState !== 'PLAYING') return;
    const cx = v.x + v.w / 2;
    const cy = v.y + v.h * 0.42;
    ctx.save();
    ctx.globalAlpha = Math.min(1, levelBanner.life);
    ctx.font = `${Math.max(18, Math.min(40, v.w / 18))}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#0a192f';
    ctx.strokeText(levelBanner.text, cx, cy);
    ctx.fillStyle = '#ff8c00';
    ctx.fillText(levelBanner.text, cx, cy);
    ctx.restore();
}
