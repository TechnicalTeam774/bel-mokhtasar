# Testing

## Unit tests

```bash
npm test
```

Runs `tests/unit/*.test.js` with Node's built-in test runner. They cover:

| File | What it checks |
|---|---|
| `offline.test.js` | Arabic normalisation, type and language guessing, the offline prompt (sections, answers, memories, template variables, media prompts), questions per type, merging answers into an edited prompt, changes, filling templates |
| `prompts.test.js` | the instructions sent to Claude for each type, mode and language, the user message, and reading replies (full, in a code fence, cut short, without tags) |
| `engine.test.js` | when Claude or the offline writer is used, how Claude's reply is used, errors passing through |
| `actions.test.js` | first generation, answers, changes, type and form switches, manual edits, failed jobs with an offline retry, one job at a time, follow-ups |
| `store.test.js` | defaults, migration from the 1.x practice app, damaged data, limits, versions, memories, saved ideas, the API key kept out of the data and exports, import and export, clearing |
| `claude.test.js` | request headers and body, error mapping (CORS, credit balance), reply parsing, timeouts and network errors |
| `markdown.test.js` | escaping, headings, lists, code, quotes, tables, placeholders and variables, previews |
| `discover.test.js` | every ready-made prompt is complete in both languages |
| `i18n.test.js` | both languages have the same keys and placeholders, and every key the code uses exists |
| `web.test.js` | manifest, icons and service worker template |

## UI tests

```bash
npm run test:ui
```

Builds `www/`, serves it on port 4173 and runs `tests/ui/app.spec.js` in Chromium at phone size (390×844). The Anthropic API is replaced with `page.route` and the speech recognizer with a fake, so no network or microphone is needed. They cover the intro, the offline flow, answering questions and restoring versions, copying, changing by sentence and by hand, the back button closing the editor first, type changes, templates, memory, ready-made prompts, the library (search, filter, sort, delete, saved ideas), follow-ups, Claude writing the prompt (and the exact request it gets), Claude errors with the offline fallback, a prompt still being written after leaving the screen, the microphone, the English interface, layout at 320 px and the wide-screen layout.

If Playwright's own browser is not installed, point it at any Chrome:

```bash
PW_CHROME_PATH=/usr/bin/google-chrome npm run test:ui
```

## In CI

`.github/workflows/build.yml` runs both suites on every push and pull request. The web and APK jobs only run after they pass. When UI tests fail, the Playwright report and traces are kept as a build artifact for 7 days.
