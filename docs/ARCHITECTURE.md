# Architecture

## Overview

The app is a single-page web app bundled by esbuild into `www/app.js` and packaged by Capacitor 8 as an Android app. There is no backend. Everything the person does is stored on the device; the only network call is the optional request to the Anthropic Messages API when the person has saved their own API key.

```
main.js ─┬─ store.js ── platform.storageAdapter (Preferences / localStorage)
         ├─ claude.js ─ platform.httpTransport (CapacitorHttp / fetch)
         ├─ router.js ─ views/*.js ─┬─ scoring.js
         │                          ├─ exercises.js
         │                          ├─ speech.js (plugin / Web Speech API)
         │                          └─ ui.js, views/shared.js
         └─ i18n.js
```

Modules that hold logic (`scoring`, `exercises`, `store`, `claude`, `i18n`, `router`) import nothing from Capacitor, so the unit tests run them directly in Node. Platform code lives only in `platform.js` and `speech.js`.

## Screens and navigation

`router.js` keeps a stack. The four tabs (Home, Practice, Progress, Settings) are roots; the player, free practice and onboarding are pushed on top. The hardware back button (`@capacitor/app` `backButton`) and the on-screen back arrow both call `handleBack()` in `main.js`:

1. close an open dialog, else
2. let the current screen handle it (the player asks before leaving a session), else
3. pop one screen, else go to Home, else
4. on Home, a second press within two seconds exits the app.

## Offline scoring (`scoring.js`)

A request is normalised (alef forms, ى/ي, ة/ه, Arabic-Indic digits, thousand separators, lower case) and checked for five elements with word lists in Egyptian Arabic and English:

| Element | Signal |
|---|---|
| goal | an action verb or request phrase (عايز، اكتب، لخّص، write, compare…) |
| context | specific facts (numbers, IDs, dates, acronyms) or topic words |
| source | files, statements, sheets, attachments, transcripts |
| format | email, table, bullets, lines, tone, or "N lines/words" |
| limits | ممنوع، من غير، don't, without, only… |

It also finds filler words (يعني، اللي هو، um…), vague phrases (حاجة كده، stuff…) and specifics. The overall score weights structure 35%, clarity 25%, precision 20% and brevity 20%. Each drill type has its own scorer on top of this (`scoreStructure`, `scoreCorrection`, `scoreShorten`, `analyzeSpeech`); numeric facts must match as whole numbers. Every tip is a translation key, so the analysis is language-neutral.

## Data (`store.js`)

One JSON document under `bm.data`:

```json
{
  "v": 1,
  "settings": { "lang": "ar", "speechLang": "ar-EG", "theme": "system", "dailyGoal": 3, "model": "claude-haiku-5-5", "onboarded": true },
  "progress": { "xp": 0, "streak": 0, "lastDay": null, "days": {}, "skills": {}, "byType": {}, "history": [] }
}
```

`migrate()` repairs any stored document (unknown values fall back to defaults), so an old or damaged file never stops the app from opening. The API key is stored separately under `bm.apiKey` and is never part of an export. History keeps the last 60 attempts; `days` keeps 60 days.

## Claude (`claude.js`)

- `POST https://api.anthropic.com/v1/messages` with `anthropic-version: 2026-10-21`, `x-api-key`, and no `temperature`/`top_p`/`top_k` (that API version rejects them).
- On the phone the call goes through `CapacitorHttp`, so it leaves from Android itself and browser CORS rules do not apply. In a browser it uses `fetch`.
- The coaching prompt asks for JSON (`score`, `strengths`, `missing`, `improved`, `tip`) in the interface language; the reply is parsed defensively and shown raw if it is not JSON.
- Every failure maps to a code (`auth`, `cors`, `billing`, `rate`, `overloaded`, `timeout`, `network`…) with a message telling the person what to do. Requests time out after 30 seconds.

## Speech (`speech.js`)

On Android, `@capgo/capacitor-speech-recognition` with partial results and `keepListeningMs`; the manifest declares `android.speech.RecognitionService` in `<queries>` so Android 11+ can see the recognizer. Recognizers stop on a pause, so while the person has not pressed stop the session restarts and keeps the text so far. In a browser the Web Speech API is used the same way. Without either, the drill falls back to typing.

## Error handling

- Global `error` and `unhandledrejection` handlers log to an in-memory list (shown in Settings, with a copy button) and show a short message.
- A failed start shows a bilingual message instead of a blank screen.
- Storage falls back to memory if the platform storage throws.
- Every Claude and speech failure has its own message; nothing fails silently.

## Web version

The same `www/` folder is published on GitHub Pages. `web/manifest.webmanifest` and the icons in `web/icons/` make it installable from the browser menu. `src/sw.js` is a cache-first service worker: `make-www.mjs` stamps it with the version and the list of every built file, so each release gets its own cache and the old one is deleted on activation. It only handles GET requests to the site's own origin; calls to the Anthropic API pass through. It is registered only on HTTPS outside the Android app, and when a new version takes over, the page reloads once.

In a browser the API key sits in that browser's localStorage and the API call goes out with `anthropic-dangerous-direct-browser-access: true`. An organisation that blocks browser calls gets the `cors` message.

## Android build

`npx cap add android` generates the project in CI, then `scripts/patch-android.mjs` sets the name, icons, splash screen, keyboard resize, recognizer visibility, version and release signing. It stops the build with a clear message if Capacitor's template changes so much that an edit no longer applies.
