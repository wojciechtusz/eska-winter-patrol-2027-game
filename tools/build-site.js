// Składa stronę z plików publicznych: node tools/build-site.js <folder>
// Folder jest najpierw czyszczony. Używa tego budowa strony internetowej i aplikacji na tablet.
const fs = require('node:fs');
const path = require('node:path');
const { listPublicFiles } = require('./public-files.js');

const root = path.resolve(__dirname, '..');
const outArg = process.argv[2];
if (!outArg) {
    console.error('Użycie: node tools/build-site.js <folder>');
    process.exit(1);
}
const out = path.resolve(outArg);

// Nigdy nie czyścimy folderu projektu ani folderu nad nim.
const rel = path.relative(out, root);
if (out === root || (rel && !rel.startsWith('..') && !path.isAbsolute(rel))) {
    console.error(`Odmowa: ${out} zawiera projekt.`);
    process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
const files = listPublicFiles(root);
for (const f of files) {
    const target = path.join(out, f);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(root, f), target);
}
console.log(`Skopiowano ${files.length} plików do ${out}`);
