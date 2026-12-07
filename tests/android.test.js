// Aplikacja na tablet (android/). Prawdziwa budowa działa w GitHub Actions;
// tu sprawdzamy ustawienia, których pomyłka wyszłaby dopiero na tablecie.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const JAVA = 'android/app/src/main/java/io/github/wojciechtusz/eskawinterpatrol';

test('the app turns with the tablet but stays landscape, and asks only for the internet', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml');
    assert.match(manifest, /android:screenOrientation="sensorLandscape"/);
    const permissions = [...manifest.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(permissions, ['android.permission.INTERNET']);
});

test('pairing a pad does not restart the app (and wipe a run in progress)', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml');
    const changes = (manifest.match(/android:configChanges="([^"]+)"/) || [])[1] || '';
    for (const c of ['orientation', 'screenSize', 'keyboard', 'keyboardHidden', 'navigation']) {
        assert.ok(changes.split('|').includes(c), `configChanges lacks ${c}`);
    }
});

test('the app id, Android version floor, signing and version numbers come from the right places', () => {
    const gradle = read('android/app/build.gradle');
    assert.match(gradle, /minSdk 28\b/);
    assert.match(gradle, /applicationId "io\.github\.wojciechtusz\.eskawinterpatrol"/);
    assert.match(gradle, /signingConfigs\s*\{[\s\S]*release\s*\{/);
    for (const env of ['ANDROID_KEYSTORE_PATH', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS']) {
        assert.match(gradle, new RegExp(`System\\.getenv\\('${env}'\\)`), env);
    }
    assert.match(gradle, /storeType "pkcs12"/);
    assert.match(gradle, /versionCode .*appVersionCode/);
    assert.match(gradle, /versionName .*appVersionName/);
});

test('every pad button reaches the page in the standard order', () => {
    const bridge = read(`${JAVA}/PadBridge.java`);
    const order = [
        'BUTTON_A', 'BUTTON_B', 'BUTTON_X', 'BUTTON_Y', 'BUTTON_L1', 'BUTTON_R1', 'BUTTON_L2', 'BUTTON_R2',
        'BUTTON_SELECT', 'BUTTON_START', 'BUTTON_THUMBL', 'BUTTON_THUMBR',
        'DPAD_UP', 'DPAD_DOWN', 'DPAD_LEFT', 'DPAD_RIGHT', 'BUTTON_MODE',
    ];
    order.forEach((key, index) => {
        assert.match(bridge, new RegExp(`case KeyEvent\\.KEYCODE_${key}:\\s*return ${index};`), `${key} → ${index}`);
    });
    assert.match(bridge, /window\.nativePad=/);
});

test('the app loads the bundled start screen and tells the page it is the app', () => {
    const activity = read(`${JAVA}/MainActivity.java`);
    assert.match(activity, /"https:\/\/" \+ HOST \+ "\/assets\/www\/index\.html"/);
    assert.match(activity, /HOST = "appassets\.androidplatform\.net"/);
    assert.match(activity, /" EskaWinterPatrolApp\/" \+ BuildConfig\.VERSION_NAME/);
    assert.match(activity, /FLAG_KEEP_SCREEN_ON/);
    assert.match(read('android/app/build.gradle'), /buildConfig true/);
});

test('the APK workflow bundles the site, signs with the secrets and names the file by version', () => {
    const wf = read('.github/workflows/android.yml');
    assert.match(wf, /tags:\s*\[\s*'v\*'\s*\]/);
    assert.match(wf, /workflow_dispatch/);
    assert.match(wf, /node tools\/build-site\.js android\/app\/src\/main\/assets\/www/);
    assert.match(wf, /java-version: 17/);
    assert.match(wf, /gradle-version: 8\.10\.2/);
    assert.match(wf, /-PappVersionCode=\$\{\{ github\.run_number \}\}/);
    assert.match(wf, /-PappVersionName=/);
    assert.match(wf, /\$\{GITHUB_REF_NAME#v\}/);
    assert.match(wf, /0\.0\.\$\{\{ github\.run_number \}\}-test/);
    assert.match(wf, /eska-winter-patrol-\$\{?VERSION\}?\.apk/);
    for (const s of ['ANDROID_KEYSTORE_BASE64', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS']) {
        assert.match(wf, new RegExp(`secrets\\.${s}`), s);
    }
    assert.match(wf, /keytool -list -storetype pkcs12/);
});

test('the bundled site and build output are never committed', () => {
    const ignore = read('.gitignore').split('\n').map((l) => l.trim());
    for (const p of ['android/app/src/main/assets/www/', 'android/**/build/', 'android/.gradle/']) {
        assert.ok(ignore.includes(p), `.gitignore lacks ${p}`);
    }
});

test('the launcher icon exists at every screen density', () => {
    const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
    for (const [density, size] of Object.entries(sizes)) {
        const png = fs.readFileSync(path.join(ROOT, `android/app/src/main/res/mipmap-${density}/ic_launcher.png`));
        assert.equal(png.toString('latin1', 1, 4), 'PNG', density);
        assert.equal(png.readUInt32BE(16), size, `${density} width`);
        assert.equal(png.readUInt32BE(20), size, `${density} height`);
    }
});
