# Architecture

## Overview

The prompt builder is a page inside Claude (`src/js/config.js` holds its link). Claude writes the prompts there, and its library lives on the owner's Claude account. This repository builds the two ways to reach it:

- **Android app:** one screen (`src/index.html`, `src/js/main.js`) wrapped by Capacitor 8. It opens the page inside the app with `@capacitor/inappbrowser` (`openInWebView`): a full-screen WebView with a «رجوع» bar, run by the plugin in its own process with its own cookie store.
  - Sign-in there is by email. Google blocks its sign-in inside embedded WebViews, so the screen lists the steps: «Continue with email», open the link from the email, and type the code it shows back in the app (Claude gives a code when the link is opened in another browser).
  - The plugin's defaults clear cookies on every open; `clearCache` and `clearSessionCache` are set to `false` so the sign-in is kept, and the plugin flushes cookies after each page load.
  - The hardware back button goes back inside the page, then closes the view.
  - A second button, «افتحه في Chrome بدل كده», opens the same page in a full-screen Chrome Custom Tab (`openInSystemBrowser`), which shares Chrome's sign-in, Google included.
  - After the first open, the app opens the page by itself on every launch.
- **Web version:** the same screen on GitHub Pages; the button goes to the page in the same tab.

## Web version

`web/manifest.webmanifest` and the icons make it installable. `src/sw.js` is a cache-first service worker stamped by `scripts/make-www.mjs` with the version and the list of built files; it only handles GET requests to the site's own origin, so the link to claude.ai passes through.

## Android build

`npx cap add android` generates the project in CI, then `scripts/patch-android.mjs` sets the name, icons, splash screen, minimum Android version (8.0, API 26, which the in-app browser plugin needs), version and release signing, and stops the build with a clear message if Capacitor's template changes so much that an edit no longer applies. The app uses internet access, plus the microphone permission that the in-app browser library declares; Android asks for the microphone only if the mic inside the page is tapped. The library's camera and location permissions are removed at the manifest merge.
