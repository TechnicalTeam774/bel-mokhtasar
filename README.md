# بالمختصر

تكتب طلبك للذكاء الاصطناعي زي ما يجي في دماغك، والتطبيق يحوّله لبرومبت واضح ومقسّم (الهدف، السياق، الدور، المطلوب، القيود، شكل الرد) تبعته لـClaude أو أي AI.

<p align="center"><img src="docs/icon-preview.png" width="120" alt="أيقونة بالمختصر"></p>

## فيه إيه

- **من كلام مكلفت لبرومبت محترف:** تكتب أو تتكلم، تختار النوع (كود، كتابة، بحث، تخطيط، مساعد، صورة، فيديو، أتمتة) أو تسيبه «تلقائي».
- **أسئلة توضيحية:** بعد أول نسخة بيسألك 3 أسئلة بإجابات جاهزة، ولما تجاوب البرومبت يتكتب من جديد.
- **عدّل بجملة:** سطر تحت تكتب فيه «خليه أقصر» أو أي تعديل، أو تعدّل بإيدك. كل تعديل نسخة جديدة وتقدر ترجع لأي نسخة.
- **الخطوة الجاية:** فكرتين للبرومبت اللي بعده، وبرومبت متابعة تبعته بعد ما الـAI يرد.
- **قالب:** برومبت فيه متغيرات `{{زي كده}}` تملاها كل مرة وتنسخه.
- **مكتبة وذاكرة:** كل برومبتاتك محفوظة بالبحث والفلترة، وتعليمات ثابتة بتتطبق على أي برومبت جديد.
- **برومبتات جاهزة:** في المالية والتسويات والإيميلات والكود والتخطيط والبحث والشغل والصور.
- **Claude يكتب:** لو حطيت مفتاح Anthropic API في الإعدادات، Claude (Haiku أو Sonnet أو Opus) هو اللي بيكتب البرومبت. من غير مفتاح التطبيق بيرتّب طلبك في قالب جاهز ومن غير نت.
- **خصوصية:** مفيش حسابات ولا سيرفرات. كل حاجة على جهازك، والطلبات بتروح لـAnthropic مباشرة.

## التثبيت

1. افتح صفحة [آخر إصدار](https://github.com/TechnicalTeam774/bel-mokhtasar/releases/latest) من الموبايل.
2. نزّل ملف `bel-mokhtasar-X.Y.Z.apk` من **Assets**.
3. افتحه، واسمح بتثبيت التطبيقات من المصدر ده لو الموبايل طلب.

التحديثات بتتثبت فوق القديم.

### نسخة الويب

افتح **https://technicalteam774.github.io/bel-mokhtasar/** من أي متصفح. من قايمة المتصفح اختار «إضافة إلى الشاشة الرئيسية» عشان يفتح زي التطبيق، وبعد أول مرة بيفتح من غير نت. على الكمبيوتر الشاشة بتتقسم: الأسئلة والنسخ على جنب، والبرومبت في النص.

الفرق عن نسخة أندرويد: المكتبة بتتحفظ في المتصفح ده بس (تقدر تصدّرها وتستوردها من الإعدادات)، والمايك شغال في Chrome، ولو حطيت مفتاح API بيتحفظ في المتصفح.

## التقنية

نفس طريقة لمّة وميزان وميعاد: صفحة ويب بـ JavaScript عادي جوه **Capacitor 8**، والـAPK بيتبني على GitHub Actions.

| الجزء | المستخدم |
|---|---|
| الواجهة | HTML و CSS و JavaScript (ES modules) من غير إطار |
| التجميع | esbuild |
| أندرويد | Capacitor 8، و`@capacitor/app` و`share` و`preferences`، و`@capgo/capacitor-speech-recognition` |
| كتابة البرومبت | Anthropic Messages API بمفتاح المستخدم، أو كاتب من غير نت |
| الاختبارات | `node:test` للوحدات، و Playwright للواجهة |
| نسخة الويب | GitHub Pages، مع manifest و service worker |
| البناء والنشر | `.github/workflows/build.yml` |

## هيكل المشروع

```
src/
  index.html            الصفحة
  styles/app.css        التصميم (غامق وفاتح، موبايل وشاشة عريضة)
  js/
    main.js             التشغيل، التنقل، زرار الرجوع، الأخطاء العامة
    router.js           التنقل بين الشاشات
    engine/
      types.js          أنواع البرومبت ومحتوى الكاتب اللي من غير نت
      offline.js        الكاتب اللي من غير نت (دوال نقية)
      prompts.js        التعليمات اللي بتروح لـClaude وقراءة رده
      index.js          بيختار Claude أو من غير نت
    actions.js          إنشاء البرومبت وتعديله كشغلانات في الخلفية
    store.js            الإعدادات والمكتبة والذاكرة
    claude.js           الاتصال بـ Messages API
    markdown.js         عرض البرومبت بأمان
    discover.js         البرومبتات الجاهزة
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
3. الـworkflow بيشغّل الاختبارات، ولو نجحت بيحدّث نسخة الويب، ويبني الـAPK ويحطه في Releases.

التفاصيل في [docs/RELEASING.md](docs/RELEASING.md).

---

## English

**Bel Mokhtasar** ("in short") turns a rough request into a clear, structured prompt for Claude or any AI. Pick a type or let it choose, answer three clarifying questions, change the prompt in a sentence or by hand, go back to any version, make reusable templates, keep a library and standing "memory" instructions, and start from ready-made prompts. With your own Anthropic API key Claude writes the prompt; without one, an offline writer arranges it. Arabic and English UI, dark by default, no accounts, all data on the device.

Built with plain JavaScript inside Capacitor 8, tested with `node:test` and Playwright, built into a signed APK by GitHub Actions on every push to `main`, and published as an installable web app at https://technicalteam774.github.io/bel-mokhtasar/. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/TESTING.md](docs/TESTING.md) and [docs/RELEASING.md](docs/RELEASING.md).
