// Które pliki trafiają na stronę (GitHub Pages) i do aplikacji na tablet.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const { PUBLIC_PATHS, listPublicFiles } = require('../tools/public-files.js');

test('the public list names the pages, styles and scripts', () => {
    assert.deepEqual(PUBLIC_PATHS, ['index.html', 'gra.html', 'regulamin.html', 'osadz.html', 'css', 'js', 'fonts', 'quiz']);
    const files = listPublicFiles(ROOT);
    for (const f of ['index.html', 'gra.html', 'regulamin.html', 'js/game.js', 'css/style.css']) {
        assert.ok(files.includes(f), `${f} is missing from the public list`);
    }
    assert.deepEqual(files, [...files].sort());
});

test('tests, docs, the Sheet script, the app source and the guides stay off the site', () => {
    const files = listPublicFiles(ROOT);
    const privateDirs = ['tests/', 'docs/', 'apps-script/', 'android/', 'tools/', 'static-files-info/', '.claude/', '.github/'];
    for (const f of files) {
        for (const dir of privateDirs) assert.ok(!f.startsWith(dir), `${f} should not be public`);
        assert.ok(!path.basename(f).startsWith('.'), `${f} is a hidden file`);
    }
    assert.ok(!files.includes('README.md'));
    assert.ok(!files.includes('INSTRUKCJA.html'));
});

test('everything the pages load from the site is on the public list', () => {
    const files = listPublicFiles(ROOT);
    for (const page of ['gra.html', 'index.html']) {
        const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
        const refs = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1])
            .filter((ref) => !/^(?:[a-z]+:|\/\/|#)/i.test(ref))
            .map((ref) => ref.split(/[?#]/)[0]);
        assert.ok(refs.length > 0, `${page} loads nothing?`);
        for (const ref of refs) {
            const rel = path.posix.normalize(path.posix.join(path.posix.dirname(page), ref));
            assert.ok(files.includes(rel), `${page} loads ${ref}, which is not public`);
        }
    }
});

test('build-site copies exactly the public files', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'eska-site-'));
    fs.writeFileSync(path.join(out, 'stale.txt'), 'from an older build');
    try {
        execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build-site.js'), out], { stdio: 'pipe' });
        const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
            const full = path.join(dir, e.name);
            return e.isDirectory() ? walk(full) : [path.relative(out, full).split(path.sep).join('/')];
        });
        assert.deepEqual(walk(out).sort(), listPublicFiles(ROOT));
        assert.equal(fs.readFileSync(path.join(out, 'gra.html'), 'utf8'), fs.readFileSync(path.join(ROOT, 'gra.html'), 'utf8'));
    } finally {
        fs.rmSync(out, { recursive: true, force: true });
    }
});

test('build-site refuses to empty the project folder or a folder above it', () => {
    for (const target of [ROOT, path.dirname(ROOT)]) {
        assert.throws(() => execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build-site.js'), target], { stdio: 'pipe' }));
    }
    assert.ok(fs.existsSync(path.join(ROOT, 'gra.html')));
});

test('the Pages workflow publishes only the public files, from main', () => {
    const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8');
    assert.match(wf, /push:\s*\n\s*branches:\s*\[\s*main\s*\]/);
    assert.match(wf, /workflow_dispatch/);
    assert.match(wf, /pages:\s*write/);
    assert.match(wf, /id-token:\s*write/);
    assert.match(wf, /contents:\s*read/);
    assert.match(wf, /concurrency:[\s\S]*?group:\s*pages/);
    assert.match(wf, /node tools\/build-site\.js _site/);
    assert.match(wf, /actions\/upload-pages-artifact@v3[\s\S]*?path:\s*_site/);
    assert.match(wf, /actions\/deploy-pages@v4/);
    assert.ok(!/path:\s*\.\s*$/m.test(wf), 'the whole repository must never be uploaded');
});
