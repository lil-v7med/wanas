# ونس — نسخة الويب

نسخة ويب (PWA) من تطبيق «ونس»: المصحف كامل بالرسم العثماني، التفسير الميسر لكل آية، الأذكار، الأدعية، أسماء الله الحسنى، الأحاديث والأربعون النووية، مواقيت الصلاة والقبلة. كل ده في المتصفح، من غير تحميل من المتجر، وبلا إعلانات وبلا حسابات.

**جرّبه:** https://lil-v7med.github.io/wanas/

بيشتغل على الآيفون والأندرويد، ويتثبّت على الشاشة الرئيسية من سفاري (آيفون) أو كروم (أندرويد)، وبيفضل شغال من غير إنترنت بعد أول زيارة.

## لقطات من التطبيق

| الرئيسية | المصحف |
| :---: | :---: |
| <img src="screenshots/home.png" width="230" alt="الشاشة الرئيسية"> | <img src="screenshots/reader.png" width="230" alt="المصحف في سورة البقرة"> |

| التفسير الميسر | البسملة أول السورة |
| :---: | :---: |
| <img src="screenshots/tafsir.png" width="230" alt="ورقة التفسير الميسر"> | <img src="screenshots/basmala.png" width="230" alt="بسملة أول سورة يس"> |

## الميزات

- **المصحف:** 114 سورة و6236 آية بالرسم العثماني، كل سورة في تدفق متصل زي صفحة المصحف، وعلامة خاتم عند كل آية.
- **التلاوة:** آية بآية من EveryAyah بخمس قراء (المنشاوي مرتل ومجوّد، الحصري، عبد الباسط، العفاسي)، مع متابعة تلقائية لبقية السورة.
- **التفسير الميسر:** لكل آية من ورقة الآية، مع نسخ الآية ومشاركتها وحفظ علامة عليها.
- **الفهرس:** السور، والأجزاء الثلاثين، والصفحات الـ604.
- **الأذكار:** 21 قسمًا من حصن المسلم و148 ذكرًا، بعدّاد لكل ذكر ومتابعة «أتممت».
- **الأدعية والأسماء والأحاديث:** 24 دعاءً، و99 اسمًا من أسماء الله الحسنى، و54 حديثًا، والأربعون النووية كاملة.
- **مواقيت الصلاة:** تُحسب على الجهاز نفسه، بست طرق حساب (منها الهيئة المصرية العامة للمساحة وأم القرى)، ومذهب العصر (شافعي أو حنفي)، و52 مدينة، أو موقعك من GPS.
- **القبلة:** الزاوية محسوبة من إحداثياتك، مع بوصلة الجهاز.
- **الختمة والتسبيح والعلامات:** كلها محفوظة على جهازك.
- **أوفلاين وتثبيت:** service worker بيكاش كل حاجة بعد أول زيارة، وmanifest بيخلي التطبيق يتثبّت بملء الشاشة.
- **نسخة احتياطية:** تصدير كل بياناتك في ملف JSON واستيرادها على جهاز تاني.
- **المظهر:** ليلي أو نهاري أو تلقائي، وحجم خط للمصحف.

## بنية المشروع

| الملف | الوظيفة |
| --- | --- |
| `index.html` | الصفحة الوحيدة، وفيها كل الشاشات |
| `styles.css` | التنسيقات، RTL ومظهر ليلي ونهاري |
| `app.js` | منطق التطبيق: التنقل والمصحف والأذكار والإعدادات |
| `prayer.js` | حساب المواقيت والقبلة والأذان والتنبيهات |
| `analytics.js` | أحداث Google Analytics 4 |
| `sw.js` | service worker للأوفلاين وتحديث النسخ |
| `manifest.webmanifest` | بيانات تثبيت التطبيق وأيقوناته |
| `quran.json` | نص المصحف وفهرس الأجزاء والصفحات |
| `tafsir.json` | التفسير الميسر لكل الآيات |
| `azkar.json` | أقسام الأذكار |
| `duas.json` | الأدعية |
| `names.json` | أسماء الله الحسنى |
| `hadith.json` | الأحاديث |
| `nawawi.json` | الأربعون النووية |
| `adhan.mp3` | صوت الأذان |
| `amiri-*.woff2` | خط أميري |
| `icon-*.png` | أيقونات التطبيق |

ملاحظة: فيه ثمانية ملفات من نسخة أقدم لسه في الريبو ومش مستخدمة (منها `app.css` و`core.js` و`home.js`). الصفحة بتحمّل `prayer.js` و`analytics.js` و`app.js` بس.

## التشغيل محليًا

لازم تشغّله على سيرفر مش بفتح الملف على طول، لأن البيانات بتتحمّل بـ `fetch` والـ service worker محتاج `http`:

```bash
# من جوه فولدر المشروع
python3 -m http.server 8000
```

وبعدين افتح `http://localhost:8000`. أو لو عندك Node:

```bash
npx serve .
```

## مصادر البيانات والحقوق

| المصدر | الاستخدام |
| --- | --- |
| [Tanzil.net](https://tanzil.net/) | نص القرآن بالرسم العثماني |
| [EveryAyah.com](https://everyayah.com/) | التلاوات، آية بآية، لخمس قراء |
| التفسير الميسر (مجمع الملك فهد لطباعة المصحف الشريف) | تفسير كل آية |
| [خط أميري (Amiri)](https://github.com/aliftype/amiri) | خط المصحف والواجهة، برخصة SIL Open Font License 1.1 |
| بيانات تطبيق «ونس» نفسه | الأذكار والأدعية والأسماء والأحاديث والأربعون النووية وصوت الأذان |

المصحف والتفسير والأذكار بيشتغلوا من غير إنترنت، لكن التلاوات بتتسمع من الشبكة وقت الطلب.

## النشر على GitHub Pages

1. ارفع الملفات على فرع `main`.
2. من **Settings → Pages** اختار **Deploy from a branch**، وبعدين `main` والفولدر `/ (root)`.
3. بعد أي تعديل، غيّر `VERSION` في `sw.js` عشان المتصفحات اللي فاتحة الموقع تسحب النسخة الجديدة.

## ملاحظة

الريبو ده رفيق الويب لتطبيق أندرويد «ونس» (Kotlin + Jetpack Compose، الحزمة `com.wanas.quran`). نسخة الأندرويد: https://github.com/lil-v7med/wanas-releases

## English

Wanas (ونس) is an Arabic RTL Quran PWA: the full mushaf (114 surahs, 6,236 ayahs in Uthmani script) with ayah-by-ayah recitation from EveryAyah in five reciters, the Muyassar tafsir for every ayah, hisn al-muslim azkar with counters, duas, the 99 names of Allah, hadith, Imam al-Nawawi's Forty, prayer times and qibla computed on the device, khatma progress, tasbih and bookmarks. It installs to the home screen from Safari or Chrome and keeps working offline through a service worker.

No accounts, no ads and no server: bookmarks, settings and progress stay in `localStorage` on the device. Anonymous usage events go to Google Analytics 4 (`G-E6PS40GLJS`). Quran text from Tanzil.net, audio from EveryAyah, tafsir from the Muyassar text, and the Amiri font under the SIL Open Font License 1.1.

It is the web companion to the Android app (Kotlin + Jetpack Compose, package `com.wanas.quran`).
