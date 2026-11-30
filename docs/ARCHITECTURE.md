# Architecture

## Overview

The prompt builder is a page inside Claude (`src/js/config.js` holds its link). Claude writes the prompts there, and its library lives on the owner's Claude account. This repository builds the two ways to reach it:

- **Android app:** one screen (`src/index.html`, `src/js/main.js`) wrapped by Capacitor 8. On launch it opens the page with `@capacitor/browser`, which uses a Chrome Custom Tab. A Custom Tab shares Chrome's cookies, so the person's Claude sign-in carries over, and Google sign-in works there (it is blocked in embedded WebViews). Closing the tab shows the screen again, with a button to reopen and the link to copy.
- **Web version:** the same screen on GitHub Pages; the button goes to the page in the same tab.

## Web version

`web/manifest.webmanifest` and the icons make it installable. `src/sw.js` is a cache-first service worker stamped by `scripts/make-www.mjs` with the version and the list of built files; it only handles GET requests to the site's own origin, so the link to claude.ai passes through.

## Android build

`npx cap add android` generates the project in CI, then `scripts/patch-android.mjs` sets the name, icons, splash screen, version and release signing, and stops the build with a clear message if Capacitor's template changes so much that an edit no longer applies. The app asks for no permissions beyond internet access.
