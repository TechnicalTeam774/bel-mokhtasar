# Changelog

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
