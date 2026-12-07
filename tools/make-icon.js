// Rysuje ikonę aplikacji w kolorach gry (niebieski skraj stoku, śnieg,
// pomarańczowy pas) i zapisuje ją dla każdej gęstości ekranu Androida.
// Uruchom: node tools/make-icon.js
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const BLUE = [0x02, 0x84, 0xc7];
const SNOW = [0xf8, 0xfb, 0xff];
const ORANGE = [0xff, 0x6b, 0x00];
const SIZES = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };

// Kolor punktu (u, v) w kwadracie 0..1: niebo niebieskie, stok śnieżny
// opadający w prawo, wzdłuż krawędzi stoku pomarańczowy pas.
function colourAt(u, v) {
    const edge = 0.38 + 0.32 * u; // wysokość krawędzi stoku
    if (v < edge) return BLUE;
    if (v < edge + 0.09) return ORANGE;
    return SNOW;
}

function crc32(buf) {
    let c, crc = 0xffffffff;
    for (let n = 0; n < buf.length; n++) {
        c = (crc ^ buf[n]) & 0xff;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crc = (crc >>> 8) ^ c;
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
}

function png(size) {
    const S = 4; // 4×4 próbek na piksel, żeby krawędzie były gładkie
    const rows = [];
    for (let y = 0; y < size; y++) {
        const row = Buffer.alloc(1 + size * 3);
        for (let x = 0; x < size; x++) {
            const sum = [0, 0, 0];
            for (let sy = 0; sy < S; sy++) {
                for (let sx = 0; sx < S; sx++) {
                    const c = colourAt((x + (sx + 0.5) / S) / size, (y + (sy + 0.5) / S) / size);
                    sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2];
                }
            }
            for (let i = 0; i < 3; i++) row[1 + x * 3 + i] = Math.round(sum[i] / (S * S));
        }
        rows.push(row);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(size, 0);
    ihdr.writeUInt32BE(size, 4);
    ihdr[8] = 8; // 8 bitów na kanał
    ihdr[9] = 2; // RGB
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', ihdr),
        chunk('IDAT', zlib.deflateSync(Buffer.concat(rows), { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
for (const [density, size] of Object.entries(SIZES)) {
    const dir = path.join(res, `mipmap-${density}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), png(size));
}
console.log('Ikona zapisana.');
