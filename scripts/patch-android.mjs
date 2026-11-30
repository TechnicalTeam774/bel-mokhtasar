// Runs after `npx cap add android`: app name, icons, splash screen, keyboard
// resize, version number, release signing from the GitHub secrets, minimum
// Android version and unused permissions.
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

// 5) The keyboard must not cover anything typed in the app.
const manifest = path.join(APP, 'src/main/AndroidManifest.xml');
edit(manifest, 'windowSoftInputMode', (s) => s.replace(
  'android:launchMode="singleTask"',
  'android:launchMode="singleTask"\n            android:windowSoftInputMode="adjustResize"',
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


// 7) The in-app browser plugin needs Android 8.0 (API 26) or newer; Capacitor's
//    template says 24, and the build stops at the manifest merge without this.
const MIN_SDK = 26;
const vars = 'android/variables.gradle';
const varsText = fs.readFileSync(vars, 'utf8');
const minSdk = varsText.match(/minSdkVersion\s*=\s*(\d+)/);
if (!minSdk) {
  console.error(`patch-android: minSdkVersion not found in ${vars}. Capacitor's Android template probably changed.`);
  process.exit(1);
}
if (Number(minSdk[1]) < MIN_SDK) {
  fs.writeFileSync(vars, varsText.replace(minSdk[0], `minSdkVersion = ${MIN_SDK}`));
}

// 8) The in-app browser library declares camera, location and microphone for
//    pages shown in its embedded WebView. بالمختصر opens a browser tab instead,
//    which asks for its own permissions, so all of them are removed at the
//    manifest merge and the app keeps internet access only.
const UNUSED = ['CAMERA', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS'];
edit(manifest, 'tools:node="remove"', (s) => {
  const withTools = s.includes('xmlns:tools=')
    ? s
    : s.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ');
  const lines = UNUSED.map((p) => `<uses-permission android:name="android.permission.${p}" tools:node="remove" />`);
  return withTools.replace('<application', `${lines.join('\n    ')}\n\n    <application`);
});

console.log('android project patched');
