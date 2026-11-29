# بالمختصر

تطبيق أندرويد بيدرّبك تطلب من الذكاء الاصطناعي، وخصوصًا Claude، بوضوح واختصار: تقول الهدف والتفاصيل والمصدر والشكل والممنوع من أول رسالة، فتوصل للنتيجة من غير رسايل رايحة جاية.

<p align="center"><img src="docs/icon-preview.png" width="120" alt="أيقونة بالمختصر"></p>

## فيه إيه

- **5 أنواع تمارين:** «إيه الناقص؟»، «رتّبها»، «صحّح صح»، «اختصر»، و«اتكلم» بالصوت.
- **طلب حقيقي:** تكتب أو تقول طلبك، يتحلّل من غير نت، وبعدها تبعته لتطبيق Claude بدوسة.
- **رأي Claude (اختياري):** لو حطيت مفتاح Anthropic API في الإعدادات، Claude نفسه يقيّم طلبك ويكتبلك نسخة أوضح.
- **تقدّم:** نقط ومستويات، أيام ورا بعض، 5 مهارات، وآخر 7 أيام.
- **عربي وإنجليزي:** الواجهة والتمارين باللغتين، من اليمين للشمال ومن الشمال لليمين.
- **خصوصية:** مفيش حسابات ولا قواعد بيانات أونلاين. كل حاجة على موبايلك.

## التثبيت

1. افتح صفحة [آخر إصدار](https://github.com/TechnicalTeam774/bel-mokhtasar/releases/latest) من الموبايل.
2. نزّل ملف `bel-mokhtasar-X.Y.Z.apk` من **Assets**.
3. افتحه، واسمح بتثبيت التطبيقات من المصدر ده لو الموبايل طلب.

التحديثات بتتثبت فوق القديم، وتقدّمك بيفضل زي ما هو.

## التقنية

نفس طريقة لمّة وميزان وميعاد: صفحة ويب بـ JavaScript عادي جوه **Capacitor 8**، والـAPK بيتبني على GitHub Actions.

| الجزء | المستخدم |
|---|---|
| الواجهة | HTML و CSS و JavaScript (ES modules) من غير إطار |
| التجميع | esbuild |
| أندرويد | Capacitor 8، و`@capacitor/app` و`share` و`preferences`، و`@capgo/capacitor-speech-recognition` |
| الاختبارات | `node:test` للوحدات، و Playwright للواجهة |
| البناء والنشر | `.github/workflows/build.yml` |

## هيكل المشروع

```
src/
  index.html            الصفحة
  styles/app.css        التصميم (فاتح وغامق)
  js/
    main.js             التشغيل، التنقل، زرار الرجوع، الأخطاء العامة
    router.js           التنقل بين الشاشات
    scoring.js          تحليل الطلب من غير نت (دوال نقية)
    exercises.js        بنك التمارين والقوالب
    store.js            الإعدادات والتقدّم
    claude.js           رأي Claude عن طريق Messages API
    speech.js           تحويل الكلام لنص
    platform.js         الفرق بين الموبايل والمتصفح
    i18n.js             نصوص الواجهة بالعربي والإنجليزي
    ui.js               أدوات صغيرة للواجهة
    views/              الشاشات
tests/unit/             اختبارات الوحدات
tests/ui/               اختبارات الواجهة
scripts/                البناء، وتعديل مشروع أندرويد، والأيقونات
android-res/            أيقونات وألوان وشاشة الفتح
docs/                   التوثيق
```

## التطوير

```bash
npm ci
npm test                 # اختبارات الوحدات
npm run build            # يجهّز www/
npm run serve            # http://localhost:4173
npm run test:ui          # اختبارات الواجهة (Playwright)
```

لو Playwright مش لاقي متصفح على جهازك: `PW_CHROME_PATH=/path/to/chrome npm run test:ui`.

## النشر

1. غيّر رقم النسخة والملاحظات في `version.json`.
2. ارفع على `main`.
3. الـworkflow بيشغّل الاختبارات، ولو نجحت بيبني الـAPK ويحطه في Releases.

التفاصيل في [docs/RELEASING.md](docs/RELEASING.md).

---

## English

**Bel Mokhtasar** ("in short") is an Android app that trains you to ask AI assistants, Claude in particular, for things clearly and briefly. Five drill types, a free practice mode with offline analysis, optional feedback from Claude with your own Anthropic API key, and progress tracking. Arabic and English UI, no accounts, all data on the device.

Built with plain JavaScript inside Capacitor 8, tested with `node:test` and Playwright, and built into a signed APK by GitHub Actions on every push to `main`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/TESTING.md](docs/TESTING.md) and [docs/RELEASING.md](docs/RELEASING.md).
