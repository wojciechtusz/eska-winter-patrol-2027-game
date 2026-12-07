// Lista plików, które trafiają na stronę (GitHub Pages) i do aplikacji na tablet.
// Wszystko inne (testy, dokumenty, skrypt arkusza, instrukcje, kod aplikacji)
// zostaje tylko w repozytorium. Ścieżki, których jeszcze nie ma, są pomijane.
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC_PATHS = ['index.html', 'gra.html', 'regulamin.html', 'osadz.html', 'css', 'js', 'fonts', 'quiz'];

function listPublicFiles(root) {
    const files = [];
    const walk = (rel) => {
        const full = path.join(root, rel);
        if (!fs.existsSync(full)) return;
        if (path.basename(rel).startsWith('.')) return; // np. .DS_Store
        if (fs.statSync(full).isDirectory()) {
            for (const name of fs.readdirSync(full)) walk(path.posix.join(rel, name));
        } else {
            files.push(rel);
        }
    };
    for (const p of PUBLIC_PATHS) walk(p);
    return files.sort();
}

module.exports = { PUBLIC_PATHS, listPublicFiles };
