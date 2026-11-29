// Runs after `npx cap add android`: app name, icons, splash screen, microphone
// visibility, version number and release signing from the GitHub secrets.
// Safe to run twice. Stops the build with a clear message if Capacitor's
// template changed so much that an edit no longer applies.
import fs from 'node:fs';
import path from 'node:path';

const APP = 'android/app';
const RES = `${APP}/src/main/res`;
const NAME = 'بالمختصر';

if (!fs.existsSync(APP)) {
  console.error('android/ not found: run `npx cap add android` first');
  process.exit(1);
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f);
    const d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// marker: text that proves the edit is in place (so a second run changes nothing).
function edit(file, marker, fn) {
  const before = fs.readFileSync(file, 'utf8');
  if (before.includes(marker)) return;
  const after = fn(before);
  if (!after.includes(marker)) {
    console.error(`patch-android: could not apply the edit that adds "${marker}" to ${file}. Capacitor's Android template probably changed.`);
    process.exit(1);
  }
  fs.writeFileSync(file, after);
}

// 1) Capacitor's own splash images go; ours is an XML layer list.
for (const dir of fs.readdirSync(RES)) {
  const f = path.join(RES, dir, 'splash.png');
  if (dir.startsWith('drawable') && fs.existsSync(f)) fs.unlinkSync(f);
}

// 2) Icons, colours and splash for بالمختصر.
copyDir('android-res', RES);
for (const dir of fs.readdirSync(RES)) {
  const f = path.join(RES, dir, 'ic_launcher_foreground.png');
  if (dir.startsWith('mipmap') && fs.existsSync(f)) fs.unlinkSync(f);
}
for (const f of [path.join(RES, 'drawable-v24', 'ic_launcher_foreground.xml'), path.join(RES, 'drawable', 'ic_launcher_background.xml')]) {
  if (fs.existsSync(f)) fs.unlinkSync(f);
}

// 3) Android 12+ splash screen.
edit(path.join(RES, 'values', 'styles.xml'), 'windowSplashScreenBackground', (s) => s.replace(
  '<item name="android:background">@drawable/splash</item>',
  '<item name="android:background">@drawable/splash</item>\n'
  + '        <item name="windowSplashScreenBackground">@color/bm_splash_bg</item>\n'
  + '        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_fg</item>\n'
  + '        <item name="windowSplashScreenIconBackgroundColor">@color/ic_launcher_background</item>',
));

// 4) The name under the icon.
edit(path.join(RES, 'values', 'strings.xml'), `>${NAME}</string>`, (s) => s
  .replace(/<string name="app_name">[^<]*<\/string>/, `<string name="app_name">${NAME}</string>`)
  .replace(/<string name="title_activity_main">[^<]*<\/string>/, `<string name="title_activity_main">${NAME}</string>`));

// 5) The keyboard must not cover the answer box, and Android 11+ only lets the
//    app see the speech recognizer if it is declared here.
const manifest = path.join(APP, 'src/main/AndroidManifest.xml');
edit(manifest, 'windowSoftInputMode', (s) => s.replace(
  'android:launchMode="singleTask"',
  'android:launchMode="singleTask"\n            android:windowSoftInputMode="adjustResize"',
));
edit(manifest, 'android.speech.RecognitionService', (s) => s.replace(
  '<!-- Permissions -->',
  '<queries>\n        <intent>\n            <action android:name="android.speech.RecognitionService" />\n        </intent>\n    </queries>\n\n    <!-- Permissions -->',
));

// 6) Version from version.json (via BM_VERSION) and the run number, plus release signing.
edit(path.join(APP, 'build.gradle'), 'BM_KEYSTORE', (s) => s
  .replace(/versionCode \d+/, 'versionCode((System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInteger())')
  .replace(/versionName "[^"]*"/, 'versionName((System.getenv("BM_VERSION") ?: "1.0.0"))')
  .replace(
    /buildTypes \{\s*release \{/,
    `lint {
        checkReleaseBuilds = false
    }
    signingConfigs {
        release {
            if (System.getenv("BM_KEYSTORE")) {
                storeFile file(System.getenv("BM_KEYSTORE"))
                storePassword System.getenv("BM_STORE_PASSWORD")
                keyAlias "belmokhtasar"
                keyPassword System.getenv("BM_STORE_PASSWORD")
                storeType "pkcs12"
            }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release`,
  ));

console.log('android project patched');
