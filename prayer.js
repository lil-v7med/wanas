/* ونس — prayer times, qibla, adhan, notifications */
'use strict';

const METHODS = {
  egypt: { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5, ishaInterval: 0, maghribMinutes: 0 },
  mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17, ishaInterval: 0, maghribMinutes: 0 },
  umm: { name: 'أم القرى (مكة)', fajr: 18.5, isha: 0, ishaInterval: 90, maghribMinutes: 0 },
  karachi: { name: 'جامعة العلوم الإسلامية بكراتشي', fajr: 18, isha: 18, ishaInterval: 0, maghribMinutes: 0 },
  isna: { name: 'أمريكا الشمالية (ISNA)', fajr: 15, isha: 15, ishaInterval: 0, maghribMinutes: 0 },
  dubai: { name: 'الإمارات (دبي)', fajr: 18.2, isha: 18.2, ishaInterval: 0, maghribMinutes: 3 },
};

const CITIES = [
  { name: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
  { name: 'الجيزة', country: 'مصر', lat: 30.0131, lng: 31.2089, tz: 'Africa/Cairo' },
  { name: 'الإسكندرية', country: 'مصر', lat: 31.2001, lng: 29.9187, tz: 'Africa/Cairo' },
  { name: 'المنصورة', country: 'مصر', lat: 31.0409, lng: 31.3785, tz: 'Africa/Cairo' },
  { name: 'طنطا', country: 'مصر', lat: 30.7865, lng: 31.0004, tz: 'Africa/Cairo' },
  { name: 'أسيوط', country: 'مصر', lat: 27.1809, lng: 31.1837, tz: 'Africa/Cairo' },
  { name: 'أسوان', country: 'مصر', lat: 24.0889, lng: 32.8998, tz: 'Africa/Cairo' },
  { name: 'دمياط', country: 'مصر', lat: 31.4165, lng: 31.8133, tz: 'Africa/Cairo' },
  { name: 'بورسعيد', country: 'مصر', lat: 31.2653, lng: 32.3019, tz: 'Africa/Cairo' },
  { name: 'الأقصر', country: 'مصر', lat: 25.6872, lng: 32.6396, tz: 'Africa/Cairo' },
  { name: 'الغردقة', country: 'مصر', lat: 27.2579, lng: 33.8116, tz: 'Africa/Cairo' },
  { name: 'مكة المكرمة', country: 'السعودية', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh' },
  { name: 'المدينة المنورة', country: 'السعودية', lat: 24.4686, lng: 39.6142, tz: 'Asia/Riyadh' },
  { name: 'الرياض', country: 'السعودية', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh' },
  { name: 'جدة', country: 'السعودية', lat: 21.4858, lng: 39.1925, tz: 'Asia/Riyadh' },
  { name: 'دبي', country: 'الإمارات', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai' },
  { name: 'أبوظبي', country: 'الإمارات', lat: 24.4539, lng: 54.3773, tz: 'Asia/Dubai' },
  { name: 'الدوحة', country: 'قطر', lat: 25.2854, lng: 51.531, tz: 'Asia/Qatar' },
  { name: 'الكويت', country: 'الكويت', lat: 29.3759, lng: 47.9774, tz: 'Asia/Kuwait' },
  { name: 'المنامة', country: 'البحرين', lat: 26.2285, lng: 50.586, tz: 'Asia/Bahrain' },
  { name: 'مسقط', country: 'عُمان', lat: 23.588, lng: 58.3829, tz: 'Asia/Muscat' },
  { name: 'عمّان', country: 'الأردن', lat: 31.9539, lng: 35.9106, tz: 'Asia/Amman' },
  { name: 'بيروت', country: 'لبنان', lat: 33.8938, lng: 35.5018, tz: 'Asia/Beirut' },
  { name: 'دمشق', country: 'سوريا', lat: 33.5138, lng: 36.2765, tz: 'Asia/Damascus' },
  { name: 'بغداد', country: 'العراق', lat: 33.3152, lng: 44.3661, tz: 'Asia/Baghdad' },
  { name: 'صنعاء', country: 'اليمن', lat: 15.3694, lng: 44.191, tz: 'Asia/Aden' },
  { name: 'الخرطوم', country: 'السودان', lat: 15.5007, lng: 32.5599, tz: 'Africa/Khartoum' },
  { name: 'طرابلس', country: 'ليبيا', lat: 32.8872, lng: 13.1913, tz: 'Africa/Tripoli' },
  { name: 'تونس', country: 'تونس', lat: 36.8065, lng: 10.1815, tz: 'Africa/Tunis' },
  { name: 'الجزائر', country: 'الجزائر', lat: 36.7538, lng: 3.0588, tz: 'Africa/Algiers' },
  { name: 'الدار البيضاء', country: 'المغرب', lat: 33.5731, lng: -7.5898, tz: 'Africa/Casablanca' },
  { name: 'نواكشوط', country: 'موريتانيا', lat: 18.0735, lng: -15.9582, tz: 'Africa/Nouakchott' },
  { name: 'إستانبول', country: 'تركيا', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
  { name: 'لندن', country: 'بريطانيا', lat: 51.5074, lng: -0.1278, tz: 'Europe/London' },
  { name: 'باريس', country: 'فرنسا', lat: 48.8566, lng: 2.3522, tz: 'Europe/Paris' },
  { name: 'برلين', country: 'ألمانيا', lat: 52.52, lng: 13.405, tz: 'Europe/Berlin' },
  { name: 'أمستردام', country: 'هولندا', lat: 52.3676, lng: 4.9041, tz: 'Europe/Amsterdam' },
  { name: 'ستوكهولم', country: 'السويد', lat: 59.3293, lng: 18.0686, tz: 'Europe/Stockholm' },
  { name: 'نيويورك', country: 'أمريكا', lat: 40.7128, lng: -74.006, tz: 'America/New_York' },
  { name: 'شيكاغو', country: 'أمريكا', lat: 41.8781, lng: -87.6298, tz: 'America/Chicago' },
  { name: 'ديترويت', country: 'أمريكا', lat: 42.3314, lng: -83.0458, tz: 'America/Detroit' },
  { name: 'تورونتو', country: 'كندا', lat: 43.6532, lng: -79.3832, tz: 'America/Toronto' },
  { name: 'كوالالمبور', country: 'ماليزيا', lat: 3.139, lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
  { name: 'جاكرتا', country: 'إندونيسيا', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta' },
  { name: 'كراتشي', country: 'باكستان', lat: 24.8607, lng: 67.0011, tz: 'Asia/Karachi' },
  { name: 'دكا', country: 'بنغلاديش', lat: 23.8103, lng: 90.4125, tz: 'Asia/Dhaka' },
  { name: 'دلهي', country: 'الهند', lat: 28.6139, lng: 77.209, tz: 'Asia/Kolkata' },
  { name: 'لاغوس', country: 'نيجيريا', lat: 6.5244, lng: 3.3792, tz: 'Africa/Lagos' },
  { name: 'نيروبي', country: 'كينيا', lat: -1.2921, lng: 36.8219, tz: 'Africa/Nairobi' },
  { name: 'سيدني', country: 'أستراليا', lat: -33.8688, lng: 151.2093, tz: 'Australia/Sydney' },
  { name: 'طوكيو', country: 'اليابان', lat: 35.6762, lng: 139.6503, tz: 'Asia/Tokyo' },
];

const PRAYERS = [
  { id: 'fajr', name: 'الفجر', icon: 'moon' },
  { id: 'sunrise', name: 'الشروق', icon: 'sun' },
  { id: 'dhuhr', name: 'الظهر', icon: 'sun' },
  { id: 'asr', name: 'العصر', icon: 'sun' },
  { id: 'maghrib', name: 'المغرب', icon: 'moon' },
  { id: 'isha', name: 'العشاء', icon: 'moon' },
];

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

function tzOffsetMinutes(tz, date) {
  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    const p = {};
    for (const part of dtf.formatToParts(date)) p[part.type] = part.value;
    const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return Math.round((asUTC - date.getTime()) / 60000);
  } catch {
    return -date.getTimezoneOffset();
  }
}

/* solar position: declination (deg) and equation of time (minutes) */
function sunPosition(date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const g = rad((357.529 + 0.98560028 * d) % 360);
  const q = (280.459 + 0.98564736 * d) % 360;
  const L = rad((q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360);
  const e = rad(23.439 - 0.00000036 * d);
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  let ra = deg(Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))) / 15;
  ra = (ra + 24) % 24;
  let eqt = q / 15 - ra;
  eqt = ((eqt + 12) % 24) - 12;
  return { dec: deg(dec), eqt: eqt * 60 };
}

function computeTimes(date, city, methodId, asrId) {
  const m = METHODS[methodId] || METHODS.egypt;
  const lat = city.lat;
  const lng = city.lng;
  const tzMin = tzOffsetMinutes(city.tz, date);
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const { dec, eqt } = sunPosition(noon);
  const dhuhr = 12 * 60 + tzMin - 4 * lng - eqt;

  const hourAngle = (alt) => {
    const cosH = (Math.sin(rad(alt)) - Math.sin(rad(lat)) * Math.sin(rad(dec))) / (Math.cos(rad(lat)) * Math.cos(rad(dec)));
    if (cosH > 1 || cosH < -1) return null;
    return deg(Math.acos(cosH)) / 15;
  };
  const hRise = hourAngle(-0.833);
  const hFajr = hourAngle(-m.fajr);
  const asrFactor = asrId === 'hanafi' ? 2 : 1;
  const asrAlt = deg(Math.atan(1 / (asrFactor + Math.tan(rad(Math.abs(lat - dec))))));
  const hAsr = hourAngle(asrAlt);
  const hIsha = m.ishaInterval ? null : hourAngle(-m.isha);

  const safe = (v, fallback) => (v == null || !isFinite(v) ? fallback : v);
  const sunrise = dhuhr - safe(hRise, 6) * 60;
  const maghrib = dhuhr + safe(hRise, 6) * 60 + (m.maghribMinutes || 0);
  const out = {
    fajr: dhuhr - safe(hFajr, 7.5) * 60,
    sunrise,
    dhuhr,
    asr: dhuhr + safe(hAsr, 3.5) * 60,
    maghrib,
    isha: m.ishaInterval ? maghrib + m.ishaInterval : dhuhr + safe(hIsha, 7.5) * 60,
  };
  return out;
}

function fmtMinutes(min) {
  let v = Math.round(min);
  v = ((v % 1440) + 1440) % 1440;
  const h = Math.floor(v / 60);
  const mm = v % 60;
  const ampm = h < 12 ? 'ص' : 'م';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  // Latin digits for times: Arabic-Indic ٥ and ٠ are hard to tell apart at a glance
  return `${h12}:${String(mm).padStart(2, '0')} ${ampm}`;
}

function timesFor(date, cityOverride) {
  const city = cityOverride || state.settings.city;
  const t = computeTimes(date, city, state.settings.method, state.settings.asr);
  return t;
}

function prayerDate(date, minutes) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
  const offset = tzOffsetMinutes(state.settings.city.tz, date);
  const localOffset = -d.getTimezoneOffset();
  // minutes are already local-to-city; convert to this device's clock
  return new Date(d.getTime() + (minutes - (offset - localOffset)) * 60000);
}

function nextPrayer(now = new Date()) {
  const today = new Date(now);
  const t = timesFor(today);
  const order = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  for (const id of order) {
    if (t[id] > nowMin) {
      return { id, name: PRAYERS.find((p) => p.id === id).name, minutes: t[id], at: prayerDate(today, t[id]), times: t, tomorrow: false };
    }
  }
  const tmr = new Date(today.getTime() + 86400000);
  const t2 = timesFor(tmr);
  return { id: 'fajr', name: 'الفجر', minutes: t2.fajr, at: prayerDate(tmr, t2.fajr), times: t2, tomorrow: true };
}

function humanDuration(ms) {
  const total = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h <= 0) return `بعد ${AR(m)} دقيقة`;
  if (m === 0) return `بعد ${AR(h)} ساعة`;
  return `بعد ${AR(h)} ساعة و${AR(m)} دقيقة`;
}

/* ---------- qibla ---------- */
const KAABA = { lat: 21.4225, lng: 39.8262 };
function qiblaBearing(lat, lng) {
  const dLng = rad(KAABA.lng - lng);
  const y = Math.sin(dLng);
  const x = Math.cos(rad(lat)) * Math.tan(rad(KAABA.lat)) - Math.sin(rad(lat)) * Math.cos(dLng);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/* ---------- adhan ---------- */
let adhanAudio = null;
function playAdhan() {
  try {
    if (!adhanAudio) adhanAudio = new Audio('adhan.mp3');
    adhanAudio.currentTime = 0;
    adhanAudio.play().then(() => toast('الأذان يعمل داخل التطبيق فقط')).catch(() => toast('تعذّر تشغيل الأذان'));
  } catch {
    toast('تعذّر تشغيل الأذان');
  }
}

/* ---------- notifications ---------- */
function isStandalone() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
async function enableNotifications() {
  if (!('Notification' in window)) {
    toast('متصفحك لا يدعم التنبيهات');
    return false;
  }
  if (isIOS() && !isStandalone()) {
    toast('أضف «ونس» إلى الشاشة الرئيسية أولاً');
    return false;
  }
  let perm = Notification.permission;
  if (perm === 'default') {
    try { perm = await Notification.requestPermission(); } catch { perm = 'denied'; }
  }
  if (perm === 'granted') {
    state.settings.notify = true;
    save(true);
    toast('تم تفعيل تنبيهات الصلاة');
    return true;
  }
  toast('لم يتم السماح بالتنبيهات');
  return false;
}

let lastNotified = null;
function prayerWatch() {
  if (!state.settings.notify) return;
  const now = new Date();
  const np = nextPrayer(now);
  const diff = np.at - now;
  // fires within the minute the prayer begins
  if (diff <= 30000 && diff > -120000) {
    const stamp = `${todayKey(now)}-${np.id}`;
    if (lastNotified !== stamp) {
      lastNotified = stamp;
      const body = `حان الآن وقت صلاة ${np.name} — ${fmtMinutes(np.minutes)}`;
      try {
        if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
          navigator.serviceWorker.ready.then((reg) => reg.showNotification('ونس — مواقيت الصلاة', { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: stamp }));
        }
      } catch {}
      if (state.settings.adhanOn) playAdhan();
      toast(body);
    }
  }
}
