# Changelog

## 3.5.0 — 2026-12-22
- New name: Promtar (was «بالمختصر»), on the tool page, the Android app, the web version and the APK file. The app ID, signing key, repository and links stay the same, so it installs over the old app.
- Model and effort are now recommended separately: Haiku, Sonnet, Opus or Fable, each with Low, Medium, High, Extra high or Max. Before, the instructions tied each model to one effort level, and the page turned every answer except Max into Low.
- The page asks Claude's default model tier instead of `quick`, the weakest one. It understands more, takes longer and uses more of the Claude allowance.
- The Egyptian Arabic instructions now cover indirect asks, complaints, rhetorical questions and several asks in one message. The result starts with one line saying what was understood.
- The home-screen guide explains model and effort as two separate choices.

## Tool page 3.4.0 — 2026-12-22
Page only: the app and web version stay at 3.3.0, because they just open the page.

- Requests in Egyptian Arabic, typed or dictated, are read by meaning: misspellings, misheard words, fillers and self-corrections. The extra instructions are sent only when the text has Arabic in it.
- If a key name or number looks misheard, the first question asks about it instead of guessing.
- The mic asks for Egyptian Arabic first, then Arabic, then the browser's language.

## 3.3.0 — 2026-12-05
- The tool now recommends the cheapest model and effort level (Low/Max) for each task, across Claude (Haiku, Sonnet, Opus, Fable), Gemini and ChatGPT, including browser tasks.
- New guide on the home screen: when to use each tier and a suggested share of tasks.
- New mode «افهم رد AI»: paste a reply you don't understand, get a plain Egyptian Arabic explanation, and a ready prompt to answer what the AI asked for.
- The tool's page source is now kept in `tool/index.html`.

## 3.2.0

The page opens in a browser tab inside the app again: in 3.1.0's embedded view, Claude's page stayed blank after signing in.

- On launch the app opens «بالمختصر» in a full-screen browser tab (a Custom Tab of the phone's default browser, usually Chrome) inside the app: the page title in the bar, the bar hides while scrolling, and back returns to the app's screen.
- The tab uses the browser's Claude sign-in, so Google sign-in works.
- The embedded view, its email sign-in steps and the «افتحه في Chrome بدل كده» button are gone.
- The app asks for internet access only; the browser library's camera, location and microphone permissions are removed.

## 3.1.0

«بالمختصر» now opens inside the app instead of Chrome.

- The page opens in a full-screen view inside the app (`@capacitor/inappbrowser`), with a «رجوع» bar; the back button goes back inside the page, then closes it.
- The first screen lists the sign-in steps that work inside an app: «Continue with email», then the code that the email's link shows. Google sign-in is blocked inside apps' embedded browsers.
- The sign-in is kept between opens (the plugin's cookie clearing is switched off).
- «افتحه في Chrome بدل كده» opens the same page in Chrome, with Chrome's sign-in.
- The app opens the page by itself only after the first time, so the sign-in steps are seen first.
- The app now needs Android 8.0 or newer (the in-app browser plugin's minimum).
- Permissions: internet, and the microphone (asked only if the page's mic is tapped). The browser library's camera and location permissions are removed.

## 3.0.0

The app and the web version now open «بالمختصر» inside Claude, where Claude rewrites the request into a short, precise prompt.

- Tapping the app icon opens the page in a Chrome Custom Tab, which shares Chrome's Claude sign-in; the screen behind it has a button to open it again and the link to copy.
- The 2.x offline builder, its settings and its library are gone from the app; prompts now live in the page's own library on the Claude account.
- The app ships only the Capacitor core and browser plugins: no microphone permission any more.

## 2.0.0

The app is now a prompt builder instead of a practice app.

- Write a rough request (or say it) and get a structured prompt: goal, context, role, the task, constraints and output format.
- Prompt types: Auto, Standard, Research, Writing, Planning, Assistant, Image, Video, Code and Automation.
- Three clarifying questions with suggested answers; applying them rewrites the prompt as a new version. "Suggest more questions" asks again.
- A bar at the bottom of every prompt to change it in a sentence; edit by hand; every change is a version you can go back to.
- Change the type, the form (prompt or reusable template) or the prompt language and it is rewritten.
- Template mode: variables in `{{double braces}}` with fields to fill and copy.
- "What's next": two ideas for the following prompt, saved for later or made at once, plus a follow-up prompt to send after the AI replies.
- Library with search, type filter and most-copied sort; Memory for standing instructions; ready-made prompts for finance, emails, code, planning, research, career, image and video.
- With the person's Claude API key, Claude Haiku 5.5, Sonnet 5.5 or Opus 5.5 writes the prompt; without one, an offline writer arranges it into a ready structure.
- Dark theme by default; side rail and two-column prompt page on wide screens.
- Export and import of the library as a file.
- Settings from 1.x carry over; practice history is not kept.

## 1.0.1

- Web version on GitHub Pages: https://technicalteam774.github.io/bel-mokhtasar/
- Installable from the browser menu, with a service worker so it opens offline after the first visit.
- CI checks that the APK is signed with the app's own key.

## 1.0.0

- First release of بالمختصر: a practice app with five drill types, free practice, optional Claude feedback and progress tracking.
