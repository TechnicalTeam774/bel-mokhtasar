# Architecture

## Overview

The app turns a rough request into a structured prompt. It is a single page of plain JavaScript (ES modules, no framework) bundled by esbuild into `www/app.js`, wrapped by Capacitor 8 for Android and published as-is on GitHub Pages.

```
main.js ── router.js ── views/ (home, prompt, library, memories, settings, onboarding)
   │                       │
   ├── store.js            ├── actions.js ── engine/index.js ─┬─ engine/prompts.js ── claude.js ── platform.js (HTTP)
   ├── i18n.js             │                                   └─ engine/offline.js ── engine/types.js
   └── platform.js         └── markdown.js, discover.js, ui.js
```

Everything that touches Android or the browser lives in `platform.js` and `speech.js`; the rest is pure and tested in Node.

## Screens and navigation

`router.js` keeps a stack. The four tabs (New, Library, Memory, Settings) are roots; the prompt page is pushed on top. Each screen is mounted into a fresh container, so its listeners go away with it. The hardware back button (and Escape in a browser) closes an open sheet or dialog first, then lets the screen handle it (the prompt page closes its editors), then pops the stack, then goes to New, and only then exits after a second press. From 900 px wide the tab bar becomes a side rail and the prompt page puts its panel (Improve, Context, Versions, Settings) beside the prompt.

## Writing prompts (`engine/`)

- `index.js` picks the writer: Claude when an API key is saved and a Claude model is chosen, otherwise the offline writer; any call can be forced offline (used by "Make it offline" after an error). Every result names the engine that wrote it.
- `prompts.js` holds what Claude is told: never carry out the request, keep every fact, use [placeholders] for missing ones, markdown sections, length to fit the task, the person's memory where relevant, guidance per type, `{{variables}}` in template mode, and up to three clarifying questions and two next ideas. Replies come back in simple tags (`<title>`, `<type>`, `<prompt>`, `<questions>`, `<next>`, `<wild>`), which survive long markdown far better than JSON and can still be read when a reply is cut off.
- `offline.js` keeps the request word for word as the goal and adds the context from answers, the role, steps, constraints and format for the type, and the memory. It guesses the type from task words (weighted above topic words, with a bonus for whichever comes first) and the language from the script. Answers given later are merged into the existing text, so hand edits survive.
- `types.js` is the data behind both: types, keywords, per-type content in Arabic (Modern Standard Arabic for the prompt, Egyptian Arabic for questions) and English.

`actions.js` runs each operation as a job keyed by prompt id: the screen can be left while Claude writes, and the result is saved and shown when the prompt is opened again. A failed job is kept with a retry (optionally offline) for the screen to offer.

## Data (`store.js`)

One JSON document (`bm.data`, schema 2): settings, up to 150 prompts (each with its request, type, form, language, up to 15 versions, questions, answers, ideas, memories used, copy count and template values), saved ideas and memories. The API key is stored apart (`bm.apiKey`) so it never appears in an export. Anything loaded or imported is sanitised field by field; data from the 1.x practice app keeps its settings and shows the new intro once. On the phone the document lives in Capacitor Preferences, in a browser in localStorage, with an in-memory fallback.

## Claude (`claude.js`)

- `POST https://api.anthropic.com/v1/messages` with `x-api-key`, `anthropic-version: 2026-10-21` and `content-type`. No `temperature`, `top_p` or `top_k` (that API version rejects them).
- Models: `claude-haiku-5-5` (default), `claude-sonnet-5-5`, `claude-opus-5-5`.
- On Android the call goes through Capacitor's native HTTP, so browser CORS rules do not apply. In a browser it uses `fetch` with `anthropic-dangerous-direct-browser-access: true`.
- Every failure maps to a code (`auth`, `cors`, `billing`, `rate`, `overloaded`, `timeout`, `network`…) with a message telling the person what to do. Requests time out after 120 seconds.

## Speech (`speech.js`)

On Android, `@capgo/capacitor-speech-recognition` with partial results and `keepListeningMs`; the manifest declares `android.speech.RecognitionService` in `<queries>` so Android 11+ can see the recognizer. Recognizers stop on a pause, so while the person has not pressed stop the session restarts and keeps the text so far. In a browser the Web Speech API is used the same way. Without either, the person types instead.

## Error handling

- Global `error` and `unhandledrejection` handlers log to an in-memory list (shown in Settings, with a copy button) and show a short message.
- A failed start shows a bilingual message instead of a blank screen.
- Storage falls back to memory if the platform storage throws.
- Every Claude and speech failure has its own message; nothing fails silently.

## Web version

The same `www/` folder is published on GitHub Pages. `web/manifest.webmanifest` and the icons in `web/icons/` make it installable from the browser menu. `src/sw.js` is a cache-first service worker: `make-www.mjs` stamps it with the version and the list of every built file, so each release gets its own cache and the old one is deleted on activation. It only handles GET requests to the site's own origin; calls to the Anthropic API pass through. It is registered only on HTTPS outside the Android app, and when a new version takes over, the page reloads once.

In a browser the API key sits in that browser's localStorage and the API call goes out with `anthropic-dangerous-direct-browser-access: true`. An organisation that blocks browser calls gets the `cors` message. The library can be exported to a file and imported in another browser or on the phone.

## Android build

`npx cap add android` generates the project in CI, then `scripts/patch-android.mjs` sets the name, icons, splash screen, keyboard resize, recognizer visibility, version and release signing. It stops the build with a clear message if Capacitor's template changes so much that an edit no longer applies.
