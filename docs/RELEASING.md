# Releasing

## One-time setup

The APK is signed with the key `belmokhtasar` (PKCS12). Two repository secrets hold it, in **Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `KEYSTORE_B64` | the `.p12` file, base64 encoded on one line |
| `KEYSTORE_PASSWORD` | the store and key password |

Keep a copy of both somewhere safe. Android only installs an update over the old app when it is signed with the same key; with a new key the old app must be removed first, and its progress goes with it.

## Each release

1. Change `version` in `version.json` (for example `1.0.0` → `1.1.0`) and replace `notes` with what changed.
2. Add the same notes to `CHANGELOG.md`.
3. Push to `main`.

The workflow then:

1. runs the unit and UI tests,
2. publishes `www/` on GitHub Pages (Settings → Pages → Source must be **GitHub Actions**),
3. builds `www/`, generates the Android project and patches it,
4. builds and signs `app-release.apk`, and checks it is signed with the `belmokhtasar` key,
5. publishes `bel-mokhtasar-<version>.apk` in the release `v<version>`, marked as latest.

`versionCode` is the workflow run number, so every build installs over the previous one even when `version.json` did not change. Pushing again without changing the version replaces the APK in the same release.

## When a build fails

Open **Actions → Build APK**, then the failed run. The first red step says what went wrong:

- **Secrets missing** or **Signing key not readable:** add or re-paste the two secrets, then **Re-run jobs**.
- **Unit tests** or **UI tests:** download the `playwright-report` artifact for the UI trace.
- **patch-android:** Capacitor's template changed; update the anchor text in `scripts/patch-android.mjs`.
- A dependency download error is usually temporary: **Re-run failed jobs**.
