# Testing

## Unit tests

```bash
npm test
```

Runs `tests/unit/*.test.js` with Node's built-in test runner. They cover:

| File | What it checks |
|---|---|
| `scoring.test.js` | normalisation, element detection in Arabic and English, fillers, vague phrases, facts, each drill scorer, speech pace |
| `exercises.test.js` | the exercise bank: both languages present, every model answer keeps its facts and scores well, sessions, daily pick, templates |
| `store.test.js` | migration of bad data, XP and levels, streaks across days, skill averages, history cap, save and reload, the API key kept out of exports |
| `claude.test.js` | request headers and body, error mapping (including the CORS 401), reply parsing, JSON extraction, timeouts and network errors |
| `i18n.test.js` | both languages have the same keys and placeholders, and every key the code uses exists |

## UI tests

```bash
npm run test:ui
```

Builds `www/`, serves it on port 4173 and runs `tests/ui/app.spec.js` in Chromium at phone size (390×844). The Anthropic API is replaced with `page.route` and the speech recognizer with a fake, so no network or microphone is needed. They cover onboarding, layout at 360 px, every drill type, leaving a session, free practice, copying, Claude feedback and its error path, settings persistence and resetting progress.

If Playwright's own browser is not installed, point it at any Chrome:

```bash
PW_CHROME_PATH=/usr/bin/google-chrome npm run test:ui
```

## In CI

`.github/workflows/build.yml` runs both suites on every push and pull request. The APK job only runs after they pass. When UI tests fail, the Playwright report and traces are kept as a build artifact for 7 days.
