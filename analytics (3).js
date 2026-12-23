/* ونس — analytics: GA4 page views + feature events */
'use strict';

const GA_ID = 'G-E6PS40GLJS';

/* كل حدث بيتبعت من هنا */
function gaEvent(name, params) {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  } catch (e) {}
}

/* أسماء الشاشات كما تظهر في تقارير جوجل */
const GA_SCREENS = {
  home: 'الرئيسية',
  quran: 'المصحف',
  sura: 'قراءة سورة',
  azkar: 'الأذكار',
  duas: 'الأدعية',
  names: 'أسماء الله الحسنى',
  nawawi: 'الأربعون النووية',
  prayer: 'مواقيت الصلاة',
  qibla: 'اتجاه القبلة',
  hadith: 'الأحاديث',
  more: 'المزيد',
  bookmarks: 'العلامات المرجعية',
  khatma: 'الختمة',
  tasbeeh: 'التسبيح',
  settings: 'الإعدادات',
  install: 'التثبيت',
};

/* حدث فتح الميزة المرتبط بكل شاشة */
const GA_FEATURE_EVENTS = {
  quran: 'open_mushaf',
  azkar: 'open_azkar',
  duas: 'open_duas',
  names: 'open_names',
  hadith: 'open_hadith',
  prayer: 'open_prayer_times',
  qibla: 'open_qibla',
  nawawi: 'open_nawawi',
  khatma: 'open_khatma',
  tasbeeh: 'open_tasbeeh',
};

/* منصة الزائر — لتقسيم أحداث التحميل */
function gaPlatform() {
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  return 'desktop';
}

/* كل تنقّل بين الشاشات = page_view + حدث الميزة */
function gaScreen(seg, arg) {
  const screen = GA_SCREENS[seg] || seg;
  gaEvent('page_view', {
    page_title: screen,
    page_location: location.origin + location.pathname + '#/' + (seg === 'home' ? '' : seg) + (arg ? '/' + arg : ''),
    screen_name: seg,
  });
  if (GA_FEATURE_EVENTS[seg]) gaEvent(GA_FEATURE_EVENTS[seg], { screen: seg });
  if (seg === 'sura' && arg) {
    let name = '';
    try {
      const sura = typeof suraByNum === 'function' ? suraByNum(Number(arg)) : null;
      if (sura) name = sura.name;
    } catch (e) {}
    gaEvent('open_surah', { surah: Number(arg) || 0, surah_name: name });
  }
}

/* التثبيت على الشاشة الرئيسية */
window.addEventListener('appinstalled', () => gaEvent('install_pwa', { platform: gaPlatform() }));

/* زر تحميل نسخة أندرويد (APK) */
document.addEventListener('click', (e) => {
  const link = e.target && e.target.closest ? e.target.closest('[data-ga="download_apk"]') : null;
  if (link) gaEvent('download_apk', { platform: gaPlatform() });
}, true);
