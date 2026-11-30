# Testing

```bash
npm test          # unit tests (node:test)
npm run test:ui   # builds www/ and runs Playwright at phone size
```

| File | What it checks |
|---|---|
| `tests/unit/launcher.test.js` | the tool link, the fallback link in the page, the plugins shipped (no microphone permission), versions in step, the in-app view options (email sign-in steps, cookies kept, back button, Chrome full screen) |
| `tests/unit/web.test.js` | manifest, icons and service worker template |
| `tests/ui/app.spec.js` | the screen, the phone-only steps and Chrome button hidden on the web, the button going to the tool (claude.ai is stubbed), copying the link, layout at 320 px, manifest and service worker |

If Playwright's own browser is not installed: `PW_CHROME_PATH=/usr/bin/google-chrome npm run test:ui`.

`.github/workflows/build.yml` runs both on every push and pull request; the web and APK jobs run only after they pass.

The in-app view itself runs only on a phone. To check it there: install the APK, open the app, sign in with «Continue with email» and the code, close the view with «رجوع», and reopen the app: it should open the page still signed in.
