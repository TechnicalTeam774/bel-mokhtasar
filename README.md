# بالمختصر

بتكتب طلبك زي ما بتتكلم، وClaude يحوّله لبرومبت قصير ودقيق تبعته في الشات، فتوصل للنتيجة من أول مرة برسايل وتوكنز أقل.

<p align="center"><img src="docs/icon-preview.png" width="120" alt="أيقونة بالمختصر"></p>

## بيشتغل إزاي

الأداة نفسها صفحة جوه Claude: https://claude.ai/artifact/CqusVeVU3CEVRzSfKLqykj (خاصة بصاحبها). التطبيق ونسخة الويب بيفتحوها:

- **على الموبايل:** التطبيق بيفتح الصفحة جوه التطبيق نفسه. أول مرة سجّل دخول بـ «Continue with email»: افتح اللينك اللي في الإيميل، هيظهرلك كود، اكتبه في التطبيق. زرار Google مش بيشتغل جوه التطبيقات.
- **لو حبيت Chrome:** زرار «افتحه في Chrome بدل كده» بيفتحها في Chrome بتسجيل دخولك اللي هناك.
- **على الويب:** https://technicalteam774.github.io/bel-mokhtasar/ فيها نفس الزرار.

## التثبيت

1. افتح صفحة [آخر إصدار](https://github.com/TechnicalTeam774/bel-mokhtasar/releases/latest) من الموبايل.
2. نزّل ملف `bel-mokhtasar-X.Y.Z.apk` من **Assets**.
3. افتحه، واسمح بتثبيت التطبيقات من المصدر ده لو الموبايل طلب.

التحديثات بتتثبت فوق القديم.

## التقنية

| الجزء | المستخدم |
|---|---|
| التطبيق | شاشة واحدة بـ JavaScript جوه Capacitor 8، و`@capacitor/inappbrowser` لفتح الصفحة جوه التطبيق |
| الأداة | صفحة artifact جوه Claude بتستخدم Claude للكتابة ومكتبة خاصة على الحساب |
| الاختبارات | `node:test` و Playwright |
| البناء والنشر | `.github/workflows/build.yml`: اختبارات، نسخة الويب على GitHub Pages، وAPK موقّع في Releases |

## التطوير

```bash
npm ci
npm test
npm run build
npm run test:ui
```

## English

**Bel Mokhtasar** ("in short") turns a rough request into a short, precise prompt for Claude. The tool is a page inside Claude (private to its owner); this repository holds the Android app and the web page that open it. On Android the page opens inside the app (an in-app WebView, signed in by email), with a button to open it in Chrome instead. Built with Capacitor 8 and published by GitHub Actions. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/TESTING.md](docs/TESTING.md) and [docs/RELEASING.md](docs/RELEASING.md).
