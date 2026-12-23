/* ونس — core: state, storage, router, UI helpers */
'use strict';

const KEY = 'wanas.v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- state ---------- */
const DEFAULTS = {
  settings: {
    theme: 'auto',
    fontScale: 1,
    city: { name: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
    method: 'egypt',
    asr: 'shafi',
    reciter: 'Minshawy_Murattal_128kbps',
    adhanOn: true,
    notify: false,
    tafsirOffline: false,
  },
  bookmarks: [],
  lastRead: null,
  khatma: { done: [], started: null },
  tasbeeh: { count: 0, total: 0, target: 33 },
  prayers: {},
  azkarDone: {},
  hadithFavs: [],
};

let state = loadState();
/* ترحيل: اسم مجلد القارئ الافتراضي كان مكتوبًا خطأً في النسخ السابقة (404) */
if (state.settings.reciter === 'Minshawi_Murattal_128kbps') state.settings.reciter = 'Minshawy_Murattal_128kbps';

function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULTS);
    const s = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULTS),
      ...s,
      settings: { ...DEFAULTS.settings, ...(s.settings || {}), city: { ...DEFAULTS.settings.city, ...((s.settings || {}).city || {}) } },
      khatma: { ...DEFAULTS.khatma, ...(s.khatma || {}) },
      tasbeeh: { ...DEFAULTS.tasbeeh, ...(s.tasbeeh || {}) },
    };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

let saveTimer = null;
function save(now) {
  clearTimeout(saveTimer);
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  };
  if (now) write(); else saveTimer = setTimeout(write, 220);
}

function applyTheme() {
  const t = state.settings.theme;
  document.documentElement.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light') : t;
  document.documentElement.style.setProperty('--quran-scale', String(state.settings.fontScale || 1));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--green').trim() || '#0e3b2e');
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (state.settings.theme === 'auto') applyTheme(); });

/* ---------- dates ---------- */
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function hijri(d = new Date()) {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch { return ''; }
}
function longDate(d = new Date()) {
  return `${DAYS[d.getDay()]} ${AR(d.getDate())} ${MONTHS[d.getMonth()]}`;
}
function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'ليلة طيبة';
  if (h < 12) return 'صباح الخير';
  if (h < 16) return 'طاب نهارك';
  if (h < 19) return 'مساء الخير';
  return 'مساء الخير';
}

/* ---------- ui helpers ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}

function closeSheet() {
  const r = $('#sheet-root');
  r.innerHTML = '';
}
function openSheet(html) {
  const root = $('#sheet-root');
  root.innerHTML = `<div class="sheet-backdrop" data-close="1"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
  root.querySelector('.sheet-backdrop').addEventListener('click', (e) => {
    if (e.target.dataset.close) closeSheet();
  });
  return root;
}

function icons() {
  const s = (p, extra = '') => `<svg viewBox="0 0 24 24" ${extra}>${p}</svg>`;
  return {
    home: s('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>'),
    book: s('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 5.5v15"/><path d="M8 7.5h8"/>'),
    beads: s('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="4.5" r="1.2"/><circle cx="19.5" cy="12" r="1.2"/><circle cx="12" cy="19.5" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/>'),
    clock: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    grid: s('<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>'),
    search: s('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'),
    back: s('<path d="M9 6l6 6-6 6"/>'),
    chev: s('<path d="M15 6l-6 6 6 6"/>'),
    play: s('<path class="f" d="M7 5.5 19 12 7 18.5z"/>'),
    pause: s('<rect class="f" x="7" y="5.5" width="3.6" height="13" rx="1.2"/><rect class="f" x="13.4" y="5.5" width="3.6" height="13" rx="1.2"/>'),
    next: s('<path class="f" d="M6 6l8 6-8 6z"/><path d="M18 6v12"/>'),
    prev: s('<path class="f" d="M18 6l-8 6 8 6z"/><path d="M6 6v12"/>'),
    star: s('<path d="m12 4 2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z"/>'),
    bookmark: s('<path d="M6.5 4h11v16l-5.5-4-5.5 4z"/>'),
    compass: s('<circle cx="12" cy="12" r="8.5"/><path d="m15 9-2 4.2-4.2 2 2-4.2z"/>'),
    bell: s('<path d="M6.5 16V11a5.5 5.5 0 0 1 11 0v5l1.5 2.5h-14z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>'),
    gear: s('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2M12 18.5v2M4.9 7.5l1.7 1M17.4 15.5l1.7 1M4.9 16.5l1.7-1M17.4 8.5l1.7-1"/>'),
    check: s('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    download: s('<path d="M12 4v10"/><path d="m8 11 4 4 4-4"/><path d="M5 19h14"/>'),
    share: s('<path d="M12 4v10"/><path d="m8 8 4-4 4 4"/><path d="M6 13v6h12v-6"/>'),
    moon: s('<path d="M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>'),
    sun: s('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4"/>'),
    plus: s('<path d="M12 5v14M5 12h14"/>'),
    trash: s('<path d="M5 7h14"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/>'),
    copy: s('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M6 15H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v1"/>'),
    info: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8h.01"/>'),
    pin: s('<path d="M12 21s6-5.6 6-10a6 6 0 1 0-12 0c0 4.4 6 10 6 10z"/><circle cx="12" cy="11" r="2.2"/>'),
    bed: s('<path d="M3 18v-7h18v7"/><path d="M3 18v2"/><path d="M21 18v2"/><path d="M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/>'),
    stories: s('<path d="M12 6.5C10.5 5 8 4.5 5 4.5v13c3 0 5.5.5 7 2"/><path d="M12 6.5C13.5 5 16 4.5 19 4.5v13c-3 0-5.5.5-7 2"/>'),
    tap: s('<circle cx="12" cy="12" r="4"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/>'),
  };
}
const ICON = icons();

/* ---------- navigation ---------- */
const TABS = [
  { id: 'home', label: 'الرئيسية', icon: 'home', href: '#/' },
  { id: 'quran', label: 'القرآن', icon: 'book', href: '#/quran' },
  { id: 'azkar', label: 'الأذكار', icon: 'beads', href: '#/azkar' },
  { id: 'hadith', label: 'الأحاديث', icon: 'stories', href: '#/hadith' },
  { id: 'more', label: 'المزيد', icon: 'grid', href: '#/more' },
];
/* على الشاشات الكبيرة تظهر كل الأقسام في القائمة الجانبية (مثل التطبيق) */
const RAIL_TABS = [
  TABS[0], TABS[1], TABS[2], TABS[3],
  { id: 'prayer', label: 'الصلاة والقبلة', icon: 'compass', href: '#/prayer' },
  { id: 'tasbeeh', label: 'التسبيح', icon: 'tap', href: '#/tasbeeh' },
  TABS[4],
];

function renderNav(active) {
  const items = TABS.map(
    (t) => `<a href="${t.href}" data-tab="${t.id}" ${active === t.id ? 'aria-current="page"' : ''}>${ICON[t.icon]}<span>${t.label}</span></a>`
  ).join('');
  const railItems = RAIL_TABS.map(
    (t) => `<a href="${t.href}" data-tab="${t.id}" ${active === t.id ? 'aria-current="page"' : ''}>${ICON[t.icon]}<span>${t.label}</span></a>`
  ).join('');
  $('#tabbar').innerHTML = items;
  $('#rail').innerHTML = `<div class="brand"><div class="brand-mark"><img src="icon-192.png" alt="ونس" width="40" height="40"></div><div class="brand-text"><b>ونس</b><span>القرآن والأذكار والصلاة</span></div></div>
    <nav>${railItems}</nav>
    <div class="rail-foot">مجاني · بلا إعلانات · بلا حسابات</div>`;
}

function route() {
  const h = (location.hash || '#/').replace(/^#/, '');
  const parts = h.split('/').filter(Boolean);
  const seg = parts[0] || 'home';
  const arg = parts[1] ? decodeURIComponent(parts[1]) : null;
  const view = $('#view');
  closeSheet();
  view.scrollTop = 0;
  window.scrollTo({ top: 0 });
  const map = { home: 'home', quran: 'quran', sura: 'quran', azkar: 'azkar', prayer: 'prayer', hadith: 'hadith', more: 'more', bookmarks: 'more', khatma: 'more', tasbeeh: 'tasbeeh', settings: 'more', qibla: 'prayer', duas: 'more', names: 'more', nawawi: 'more', install: 'more' };
  renderNav(map[seg] || 'home');
  const render = window.ROUTES && window.ROUTES[seg];
  if (render) render(view, arg);
  else view.innerHTML = `<div class="card">الصفحة غير موجودة. <a href="#/">الرجوع للرئيسية</a></div>`;
  view.focus({ preventScroll: true });
  if (typeof gaScreen === 'function') gaScreen(seg, arg);
}
window.addEventListener('hashchange', route);

/* small helpers used across views */
function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
function haptic(ms = 12) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch {}
}
function suraByNum(n) {
  return window.QURAN && window.QURAN.suras[n - 1];
}
function ayahLabel(s, a) {
  const su = suraByNum(s);
  return su ? `${su.name} · ${AR(a)}` : `${s}:${a}`;
}
