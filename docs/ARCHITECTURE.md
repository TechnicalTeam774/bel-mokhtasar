# Architecture

## Overview

The prompt builder is a page inside Claude (`src/js/config.js` holds its link). Claude writes the prompts there, and its library lives on the owner's Claude account. This repository builds the two ways to reach it:

- **Android app:** one screen (`src/index.html`, `src/js/main.js`) wrapped by Capacitor 8. On launch it opens the page in a browser tab inside the app with `@capacitor/inappbrowser` (`openInSystemBrowser`, a Custom Tab): full screen, the page title in the bar, the bar hiding while scrolling, and a slide in and out. The tab runs in the app's own task, so closing it (or the back button) shows the screen again, with a button to reopen and the link to copy.
  - The tab is the phone's default browser engine (usually Chrome), with that browser's Claude sign-in; Google sign-in works there.
  - The plugin opens the tab only through a bound Custom Tabs session, so the intent names the browser's package and is never handed to another app that claims claude.ai links.
  - 3.1.0 used the plugin's embedded WebView (`openInWebView`) instead. Claude's artifact page stayed blank in it after signing in (and Google sign-in is blocked in embedded WebViews), so 3.2.0 went back to a browser tab.
- **Web version:** the same screen on GitHub Pages; the button goes to the page in the same tab.

## Web version

`web/manifest.webmanifest` and the icons make it installable. `src/sw.js` is a cache-first service worker stamped by `scripts/make-www.mjs` with the version and the list of built files; it only handles GET requests to the site's own origin, so the link to claude.ai passes through.

## Android build

`npx cap add android` generates the project in CI, then `scripts/patch-android.mjs` sets the name, icons, splash screen, minimum Android version (8.0, API 26, which the in-app browser plugin needs), version and release signing, and stops the build with a clear message if Capacitor's template changes so much that an edit no longer applies. The app asks for internet access only: the in-app browser library's camera, location and microphone permissions (for pages in its embedded WebView, which the app does not use) are removed at the manifest merge.
