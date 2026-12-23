/* ونس — routes & boot */
'use strict';

const AYAT_OF_DAY_REFS = [
  { s: 2, a: 286 }, { s: 94, a: 5 }, { s: 13, a: 28 }, { s: 65, a: 3 }, { s: 39, a: 53 },
  { s: 3, a: 139 }, { s: 2, a: 152 }, { s: 40, a: 60 }, { s: 17, a: 82 }, { s: 29, a: 69 },
];

async function ayahOfDay() {
  const dayIdx = Math.floor(Date.now() / 86400000);
  const ref = AYAT_OF_DAY_REFS[dayIdx % AYAT_OF_DAY_REFS.length];
  const data = await getQuran().catch(() => null);
  const sura = data && data.suras[ref.s - 1];
  const text = sura ? sura.ayahs[ref.a - 1] : '';
  return { s: ref.s, a: ref.a, text, label: sura ? `${sura.name} · ${AR(ref.a)}` : '' };
}

window.ROUTES = {
  home: viewHome,
  quran: viewQuran,
  sura: viewSura,
  azkar: viewAzkar,
  duas: viewDuas,
  names: viewNames,
  nawawi: viewNawawi,
  prayer: viewPrayer,
  qibla: viewQibla,
  hadith: viewHadith,
  more: viewMore,
  bookmarks: viewBookmarks,
  khatma: viewKhatma,
  tasbeeh: viewTasbeeh,
  settings: viewSettings,
  install: viewInstall,
};

/* boot */
applyTheme();
if (!location.hash) location.hash = '#/';
route();

// keep the prayer watch alive while the app is open
setInterval(prayerWatch, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) prayerWatch(); });

// service worker — نسخة في رابط التسجيل حتى يُحدَّث أي متصفح عالق على نسخة قديمة
const SW_URL = 'sw.js?v=6';
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(SW_URL).then((reg) => reg.update().catch(() => {})).catch(() => {});
  });
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || !hadController) return; // first install: no reload needed
    reloaded = true;
    location.reload();
  });
}
