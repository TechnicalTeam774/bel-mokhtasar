# Testing

```bash
npm test          # unit tests (node:test)
npm run test:ui   # builds www/ and runs Playwright at phone size
```

| File | What it checks |
|---|---|
| `tests/unit/launcher.test.js` | the tool link, the fallback link in the page, the plugins shipped (no microphone permission), versions in step, the browser tab options (full screen, title, bar hiding; no embedded WebView), the minimum Android version and the removed permissions |
| `tests/unit/web.test.js` | manifest, icons and service worker template |
| `tests/unit/tool.test.js` | the tool page reads every model and effort level Claude can recommend |
| `tests/ui/app.spec.js` | the screen, the phone-only line hidden on the web, the button going to the tool (claude.ai is stubbed), copying the link, layout at 320 px, manifest and service worker |

If Playwright's own browser is not installed: `PW_CHROME_PATH=/usr/bin/google-chrome npm run test:ui`.

`.github/workflows/build.yml` runs both on every push and pull request; the web and APK jobs run only after they pass.

The browser tab itself runs only on a phone. To check it there: install the APK, open the app (the tab opens by itself), sign in to Claude if asked, then press back: the app's screen shows, and «افتح Promtar» opens the page again still signed in.
