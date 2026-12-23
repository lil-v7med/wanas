/* ==========================================================================
   ونس — التطبيق (تصميم Google AI Studio) موصولًا بالمصحف والتلاوة والمواقيت
   ========================================================================== */
'use strict';

/* ---------- الحالة والتخزين المحلي ---------- */
const KEY = 'wanas.v1';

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

/* ---------- أدوات مساعدة ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function longDate(d = new Date()) {
  return `${DAYS[d.getDay()]} ${AR(d.getDate())} ${MONTHS[d.getMonth()]} ${AR(d.getFullYear())}`;
}
function hijri(d = new Date()) {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch { return ''; }
}
function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'ليلة طيبة، بارك الله في سهرك';
  if (h < 12) return 'صباح الخير، طاب يومك بذكر الله';
  if (h < 16) return 'السلام عليكم، طاب نهارك بذكر الله';
  return 'مساء السكينة والطمأنينة';
}

let toastTimer;
function toast(msg) {
  const el = $('#app-toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2300);
}

function haptic(ms = 12) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch {}
}

function applyTheme() {
  const t = state.settings.theme;
  const resolved = t === 'auto'
    ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')
    : t;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.setProperty('--quran-scale', String(state.settings.fontScale || 1));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--header').trim() || '#1B2A4A');
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (state.settings.theme === 'auto') applyTheme(); });

function suraByNum(n) {
  return DATA.quran && DATA.quran.suras[n - 1];
}
function ayahLabel(s, a) {
  const su = suraByNum(s);
  return su ? `${su.name} · ${AR(a)}` : `${s}:${a}`;
}

/* ---------- تحميل ملفات البيانات ---------- */
const DATA = { quran: null, azkar: null, duas: null, hadith: null, names: null, nawawi: null };

async function getData(name) {
  if (DATA[name]) return DATA[name];
  const res = await fetch(`${name}.json`, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  DATA[name] = await res.json();
  return DATA[name];
}

let TAFSIR = null;
let tafsirPromise = null;
async function getTafsir() {
  if (TAFSIR) return TAFSIR;
  if (!tafsirPromise) {
    tafsirPromise = fetch('tafsir.json', { cache: 'force-cache' })
      .then((r) => { if (!r.ok) throw new Error('tafsir ' + r.status); return r.json(); })
      .then((d) => { TAFSIR = d; return d; })
      .catch(() => { tafsirPromise = null; return null; });
  }
  return tafsirPromise;
}

async function loadAllData() {
  const names = ['quran', 'azkar', 'duas', 'hadith', 'names', 'nawawi'];
  await Promise.all(names.map((n) => getData(n).catch(() => null)));
}

/* ---------- المشغّل الصوتي (EveryAyah — آية بآية) ---------- */
const RECITERS = [
  { id: 'Minshawy_Murattal_128kbps', name: 'المنشاوي (مرتل)' },
  { id: 'Husary_128kbps', name: 'الحصري' },
  { id: 'Abdul_Basit_Murattal_192kbps', name: 'عبد الباسط (مرتل)' },
  { id: 'Alafasy_128kbps', name: 'مشاري العفاسي' },
  { id: 'Minshawy_Mujawwad_192kbps', name: 'المنشاوي (مجوّد)' },
];

const AUDIO = { el: null, s: null, a: null, playing: false };

function pad3(x) { return String(x).padStart(3, '0'); }

function ayahUrl(s, a) {
  const known = RECITERS.some((r) => r.id === state.settings.reciter);
  const rec = known ? state.settings.reciter : 'Minshawy_Murattal_128kbps';
  return `https://everyayah.com/data/${rec}/${pad3(s)}${pad3(a)}.mp3`;
}

function ensureAudio() {
  if (AUDIO.el) return AUDIO.el;
  const el = new Audio();
  el.preload = 'none';
  el.addEventListener('ended', () => {
    const max = (suraByNum(AUDIO.s) || { ayahs: [] }).ayahs.length || 0;
    if (AUDIO.a < max) playAyah(AUDIO.s, AUDIO.a + 1);
    else { AUDIO.playing = false; renderPlayer(); }
  });
  el.addEventListener('play', () => { AUDIO.playing = true; renderPlayer(); });
  el.addEventListener('playing', () => { AUDIO.playing = true; renderPlayer(); });
  el.addEventListener('pause', () => { AUDIO.playing = false; renderPlayer(); });
  el.addEventListener('error', () => {
    AUDIO.playing = false;
    renderPlayer();
    const recName = (RECITERS.find((r) => r.id === state.settings.reciter) || RECITERS[0]).name;
    toast(`تعذّر تشغيل تلاوة ${recName} — تحقّق من الاتصال`);
  });
  AUDIO.el = el;
  return el;
}

function playAyah(s, a) {
  const el = ensureAudio();
  AUDIO.s = s;
  AUDIO.a = a;
  el.src = ayahUrl(s, a);
  const p = el.play();
  if (p && typeof p.then === 'function') {
    p.then(() => { AUDIO.playing = true; renderPlayer(); })
     .catch(() => { AUDIO.playing = false; renderPlayer(); toast('تعذّر تشغيل التلاوة'); });
  }
  if (typeof gaEvent === 'function') gaEvent('play_recitation', { surah: Number(s) || 0, ayah: Number(a) || 0 });
  state.lastRead = { s, a, ts: Date.now() };
  save();
  renderPlayer();
}

function renderPlayer() {
  const bar = $('#audio-player');
  if (!bar) return;
  const open = !!AUDIO.s;
  bar.hidden = !open;
  document.body.classList.toggle('has-player', open);
  if (!open) return;

  const sura = suraByNum(AUDIO.s);
  $('#player-title').textContent = `${sura ? 'سورة ' + sura.name : 'سورة'} · آية ${AR(AUDIO.a)}`;
  const rec = RECITERS.find((r) => r.id === state.settings.reciter) || RECITERS[0];
  $('#player-reciter-name').textContent = rec.name;
  $('#player-toggle-icon').innerHTML = AUDIO.playing
    ? '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>'
    : '<polygon points="8 5 19 12 8 19 8 5"/>';
  $('#btn-player-toggle').setAttribute('aria-label', AUDIO.playing ? 'إيقاف مؤقت' : 'تشغيل');

  const tokens = $$('#reader-ayahs .ayah-token');
  tokens.forEach((el) => {
    el.classList.toggle('is-playing', state.currentSura === AUDIO.s && Number(el.dataset.ayahNo) === AUDIO.a);
  });
}

function toggleAudioPlay() {
  const el = ensureAudio();
  if (!AUDIO.s) { playAyah(state.currentSura || 1, 1); return; }
  if (el.paused) {
    el.play().catch(() => toast('تعذّر تشغيل التلاوة'));
  } else {
    el.pause();
  }
}

function closeAudioPlayer() {
  if (AUDIO.el) { try { AUDIO.el.pause(); } catch {} }
  AUDIO.s = null;
  AUDIO.a = null;
  AUDIO.playing = false;
  renderPlayer();
}

/* ---------- التنقل بين الشاشات ---------- */
const SCREENS = ['home', 'quran', 'reader', 'azkar', 'hadith', 'more', 'feature'];
const TAB_OF_SEG = {
  home: 'home', quran: 'quran', sura: 'quran', azkar: 'azkar', hadith: 'hadith',
  more: 'more', duas: 'more', names: 'more', nawawi: 'more', prayer: 'more', qibla: 'more',
  bookmarks: 'more', khatma: 'more', tasbih: 'more', settings: 'more', install: 'more', privacy: 'more',
};

function showScreen(name, tab) {
  state.currentScreen = name;
  SCREENS.forEach((id) => {
    const sec = $(`#screen-${id}`);
    if (sec) sec.hidden = id !== name;
  });
  if (tab) setActiveNav(tab);
  window.scrollTo({ top: 0 });
}

function setActiveNav(tab) {
  $$('[data-nav]').forEach((btn) => {
    const on = btn.dataset.nav === tab;
    btn.classList.toggle('is-active', on);
    if (on) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
}

const ROUTES = {
  home: renderHome,
  quran: renderQuranIndex,
  sura: renderSura,
  azkar: renderAzkar,
  duas: () => renderFeature('duas'),
  names: () => renderFeature('names'),
  nawawi: () => renderFeature('nawawi'),
  prayer: () => renderFeature('prayer'),
  qibla: () => renderFeature('qibla'),
  tasbih: () => renderFeature('tasbih'),
  bookmarks: () => renderFeature('bookmarks'),
  khatma: () => renderFeature('khatma'),
  settings: () => renderFeature('settings'),
  install: () => renderFeature('install'),
  privacy: () => renderFeature('privacy'),
  hadith: renderHadith,
  more: () => showScreen('more', 'more'),
};

function route() {
  const hash = (location.hash || '#/').replace(/^#/, '');
  const [pathPart, queryPart] = hash.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const seg = parts[0] || 'home';
  const arg = parts[1] ? decodeURIComponent(parts[1]) : null;
  const params = new URLSearchParams(queryPart || '');
  closeSheet();
  const handler = ROUTES[seg] || ROUTES.home;
  handler(arg, params);
  setActiveNav(TAB_OF_SEG[seg] || 'home');
  if (typeof gaScreen === 'function') gaScreen(seg, arg);
}

/* ---------- ١) الرئيسية ---------- */
const AYAT_OF_DAY_REFS = [
  { s: 2, a: 286 }, { s: 94, a: 5 }, { s: 13, a: 28 }, { s: 65, a: 3 }, { s: 39, a: 53 },
  { s: 3, a: 139 }, { s: 2, a: 152 }, { s: 40, a: 60 }, { s: 17, a: 82 }, { s: 29, a: 69 },
];

function ayahOfDay() {
  const dayIdx = Math.floor(Date.now() / 86400000);
  const ref = AYAT_OF_DAY_REFS[dayIdx % AYAT_OF_DAY_REFS.length];
  const sura = suraByNum(ref.s);
  const ayah = sura ? sura.ayahs[ref.a - 1] : null;
  return {
    s: ref.s, a: ref.a,
    text: ayah ? ayah.t : '',
    tafsir: ayah ? ayah.f : '',
    label: sura ? `سورة ${sura.name} · ${AR(ref.a)}` : '',
  };
}

function renderHome() {
  showScreen('home', 'home');
  const now = new Date();
  $('#home-dates').textContent = `${longDate(now)} · ${hijri(now)}`;
  $('#home-greeting').textContent = greeting();

  paintNextPrayer();
  paintHomeQuran();
  paintAyahOfDay();

  clearInterval(window.__cdTimer);
  window.__cdTimer = setInterval(paintNextPrayer, 30000);
}

function paintNextPrayer() {
  const np = nextPrayer(new Date());
  const t = np.times;
  $('#next-prayer-name').textContent = np.name + (np.tomorrow ? ' · غدًا' : '');
  $('#next-prayer-time').textContent = fmtMinutes(np.minutes);
  $('#next-prayer-countdown').textContent = humanDuration(np.at - new Date());

  const strip = $('#prayers-strip');
  if (strip) {
    strip.innerHTML = PRAYERS.filter((p) => p.id !== 'sunrise').map((p) => `
      <div class="prayer-slot ${np.id === p.id ? 'is-next' : ''}" role="listitem">
        <span class="prayer-slot__name">${p.name}</span>
        <strong class="prayer-slot__time">${fmtMinutes(t[p.id])}</strong>
      </div>`).join('');
  }
}

function paintHomeQuran() {
  const lr = state.lastRead;
  const su = lr ? suraByNum(lr.s) : null;
  $('#resume-title').textContent = su ? `سورة ${su.name} · الآية ${AR(lr.a)}` : 'ابدأ القراءة من المصحف';
  const done = (state.khatma.done || []).length;
  const pct = Math.round((done / 114) * 100);
  $('#home-khatma-percent').textContent = `${AR(pct)}٪ (${AR(done)} من ١١٤ سورة)`;
  $('#home-khatma-bar').style.width = `${pct}%`;
  $('#home-khatma-bar-wrap').setAttribute('aria-valuenow', String(pct));
}

function paintAyahOfDay() {
  const aod = ayahOfDay();
  if (!aod.text) return;
  $('#ayah-day-ref').textContent = aod.label;
  $('#ayah-day-text').textContent = `﴿${aod.text}﴾`;
  $('#btn-ayah-day-open').onclick = () => { location.hash = `#/sura/${aod.s}?a=${aod.a}`; };
  $('#btn-ayah-day-tafsir').onclick = () => openAyahSheet(aod.s, aod.a, aod.text, aod.tafsir);
}

/* ---------- ٢) فهرس المصحف ---------- */
let quranTab = 'suras';
let quranQuery = '';

function renderQuranIndex() {
  showScreen('quran', 'quran');
  paintQuranIndex();
}

function paintQuranIndex() {
  const box = $('#quran-index-list');
  const q = DATA.quran;
  if (!q || !q.suras) {
    box.innerHTML = '<div class="card empty-state">جارٍ تحميل المصحف… إن لم يظهر فتحقّق من الاتصال ثم أعد المحاولة.</div>';
    return;
  }
  const query = (quranQuery || '').trim();
  const norm = (s) => String(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

  if (quranTab === 'suras') {
    const list = q.suras.filter((s) => !query || norm(s.name).includes(norm(query)) || String(s.n) === query || AR(s.n) === query);
    box.innerHTML = list.length ? list.map((s) => `
      <button type="button" class="card sura-row" data-open-sura="${s.n}">
        <span class="sura-row__start">
          ${khatamMark(AR(s.n))}
          <span>
            <strong class="sura-row__name">سورة ${esc(s.name)}</strong>
            <span class="sura-row__meta">${esc(s.type)} · ${AR(s.ayahs.length)} آية</span>
          </span>
        </span>
        <span class="sura-row__end">${(state.khatma.done || []).includes(s.n) ? 'مقروءة' : 'اقرأ'}</span>
      </button>`).join('')
      : `<div class="card empty-state">لا توجد سورة مطابقة لـ «${esc(query)}»</div>`;
    return;
  }

  const rows = quranTab === 'juz' ? (q.juz || []) : (q.pages || []);
  const label = quranTab === 'juz' ? 'الجزء' : 'صفحة';
  const filtered = rows.map((entry, i) => ({ entry, num: i + 1 }))
    .filter((x) => !query || String(x.num) === query || AR(x.num) === query);
  box.innerHTML = filtered.length ? filtered.map(({ entry, num }) => {
    const suraNum = entry[0];
    const ayahNum = entry[1];
    const su = suraByNum(suraNum);
    return `
      <button type="button" class="card sura-row" data-open-sura="${suraNum}" data-open-ayah="${ayahNum}">
        <span class="sura-row__start">
          ${khatamMark(AR(num))}
          <span>
            <strong class="sura-row__name">${label} ${AR(num)}</strong>
            <span class="sura-row__meta">${su ? 'سورة ' + esc(su.name) : ''} · الآية ${AR(ayahNum)}</span>
          </span>
        </span>
        <span class="sura-row__end">فتح</span>
      </button>`;
  }).join('') : '<div class="card empty-state">لا نتائج مطابقة</div>';
}

function khatamMark(text) {
  return `<span class="khatam-badge" aria-hidden="true">
      <svg viewBox="0 0 40 40" class="khatam-svg">
        <rect x="7" y="7" width="26" height="26" rx="2" />
        <rect x="7" y="7" width="26" height="26" rx="2" transform="rotate(45 20 20)" />
      </svg>
      <span class="khatam-num">${text}</span>
    </span>`;
}

/* ---------- ٣) قارئ السورة ---------- */
function renderSura(arg, params) {
  const n = parseInt(arg || '1', 10) || 1;
  const jump = parseInt((params && params.get('a')) || '0', 10) || 0;
  const q = DATA.quran;
  if (!q || !q.suras) { showScreen('quran', 'quran'); return; }
  const sura = q.suras[n - 1];
  if (!sura) { location.hash = '#/quran'; return; }

  state.currentSura = n;
  const start = jump || (state.lastRead && state.lastRead.s === n ? state.lastRead.a : 1);

  showScreen('reader', 'quran');
  $('#reader-sura-name').textContent = `سورة ${sura.name}`;
  $('#reader-sura-sub').textContent = `${sura.type} · ${AR(sura.ayahs.length)} آية`;
  const basmalaEl = $('#reader-basmala');
  const basmalaText = (q.suras[0].ayahs[0].t || '').trim() || 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
  basmalaEl.textContent = basmalaText;
  basmalaEl.hidden = (n === 1 || n === 9);
  $('#btn-reader-bookmark').classList.toggle('is-bookmarked', state.bookmarks.some((b) => b.s === n));
  $('#btn-prev-sura').disabled = n <= 1;
  $('#btn-next-sura').disabled = n >= q.suras.length;

  $('#reader-ayahs').innerHTML = sura.ayahs.map((ay, i) => `
    <span class="ayah-token" role="button" tabindex="0" data-ayah-no="${i + 1}"><span class="ayah-text">${esc(ay.t)}</span><span class="ayah-marker" aria-label="الآية ${AR(i + 1)}"><svg viewBox="0 0 36 36" class="khatam-svg" aria-hidden="true"><rect x="6" y="6" width="24" height="24" rx="2" /><rect x="6" y="6" width="24" height="24" rx="2" transform="rotate(45 18 18)" /></svg><span class="ayah-num">${AR(i + 1)}</span></span></span>`).join(' ');

  renderPlayer();

  state.lastRead = { s: n, a: start || 1, ts: Date.now() };
  save();

  if (start > 1) {
    const target = $(`#reader-ayahs .ayah-token[data-ayah-no="${start}"]`);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  }
}

function openAyahSheet(s, a, text, fallbackTafsir) {
  const marked = state.bookmarks.some((b) => b.s === s && b.a === a);
  const inline = (fallbackTafsir && fallbackTafsir.trim().length > 10) ? fallbackTafsir : '';
  openSheet(ayahLabel(s, a), `
    <p class="quran-snippet">﴿${esc(text)}﴾</p>
    <div class="prayer-card__actions">
      <button type="button" class="pill-btn" id="sheet-play">استماع</button>
      <button type="button" class="pill-btn" id="sheet-bookmark">${marked ? 'إزالة العلامة' : 'حفظ علامة'}</button>
      <button type="button" class="pill-btn" id="sheet-copy">نسخ</button>
      <button type="button" class="pill-btn" id="sheet-share">مشاركة</button>
    </div>
    <div class="card">
      <strong class="caption-text">التفسير الميسر</strong>
      <p id="sheet-tafsir" style="margin:6px 0 0;font-size:15px;line-height:1.9">${esc(inline || 'جارٍ تحميل التفسير…')}</p>
    </div>`);
  if (!inline) {
    getTafsir().then((t) => {
      const el = $('#sheet-tafsir');
      if (!el) return;
      const fromFile = t && t.suras && t.suras[s - 1] && t.suras[s - 1][a - 1];
      el.textContent = (fromFile && fromFile.trim()) || 'تعذّر تحميل التفسير الآن — يحتاج اتصالًا بالإنترنت أول مرة فقط.';
    });
  }
  $('#sheet-play').onclick = () => { closeSheet(); playAyah(s, a); };
  $('#sheet-bookmark').onclick = () => { toggleBookmark(s, a); closeSheet(); };
  $('#sheet-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(`${text}\n\n[${ayahLabel(s, a)}]`); toast('نُسخت الآية'); }
    catch { toast('تعذّر النسخ'); }
    closeSheet();
  };
  $('#sheet-share').onclick = async () => {
    const payload = `${text}\n\n[${ayahLabel(s, a)} — ونس]`;
    if (navigator.share) { try { await navigator.share({ text: payload }); } catch {} }
    else { try { await navigator.clipboard.writeText(payload); toast('نُسخت للمشاركة'); } catch { toast('تعذّرت المشاركة'); } }
    closeSheet();
  };
}

function toggleBookmark(s, a) {
  const i = state.bookmarks.findIndex((b) => b.s === s && b.a === a);
  if (i >= 0) { state.bookmarks.splice(i, 1); toast('أُزيلت العلامة'); }
  else { state.bookmarks.unshift({ s, a, ts: Date.now() }); toast('حُفظت العلامة'); }
  save(true);
  const btn = $('#btn-reader-bookmark');
  if (btn) btn.classList.toggle('is-bookmarked', state.bookmarks.some((b) => b.s === s));
}

/* ---------- ٤) الأذكار ---------- */
let azkarSession = { catIndex: -1, itemIndex: 0 };

function renderAzkar(arg) {
  const cats = (DATA.azkar && DATA.azkar.cats) || [];
  if (!cats.length) {
    showScreen('azkar', 'azkar');
    $('#azkar-cats-view').innerHTML = '<div class="card empty-state">جارٍ تحميل الأذكار…</div>';
    return;
  }
  const idx = arg ? cats.findIndex((c) => c.id === arg || c.name === arg) : -1;
  if (idx >= 0) { openAzkarCat(idx); return; }

  showScreen('azkar', 'azkar');
  $('#azkar-cats-view').hidden = false;
  $('#azkar-detail-view').hidden = true;
  $('#btn-azkar-back').hidden = true;
  $('#azkar-title').textContent = 'الأذكار اليومية';
  $('#azkar-kicker').textContent = 'حصن المسلم · ٢١ قسمًا';
  $('#azkar-cats-view').innerHTML = cats.map((cat, i) => {
    const items = cat.items || [];
    const done = items.filter((it, k) => (state.azkarDone[`${cat.id}#${k}`] || 0) >= (Number(it.c) || 1)).length;
    return `
      <button type="button" class="card sura-row" data-azkar-cat="${i}">
        <span class="sura-row__start">
          ${khatamMark(AR(i + 1))}
          <span>
            <strong class="sura-row__name">${esc(cat.name)}</strong>
            <span class="sura-row__meta">${AR(items.length)} ذكر${done ? ' · أتممت ' + AR(done) : ''}</span>
          </span>
        </span>
        <span class="sura-row__end">ابدأ</span>
      </button>`;
  }).join('');
}

function openAzkarCat(catIndex) {
  const cat = DATA.azkar && DATA.azkar.cats[catIndex];
  if (!cat) return;
  azkarSession = { catIndex, itemIndex: 0 };
  showScreen('azkar', 'azkar');
  $('#azkar-cats-view').hidden = true;
  $('#azkar-detail-view').hidden = false;
  $('#btn-azkar-back').hidden = false;
  $('#azkar-kicker').textContent = 'حصن المسلم';
  $('#azkar-title').textContent = cat.name;
  paintZikr();
}

function paintZikr() {
  const cat = DATA.azkar.cats[azkarSession.catIndex];
  if (!cat) return;
  const i = azkarSession.itemIndex;
  const item = cat.items[i];
  const total = Number(item.c) || 1;
  const done = state.azkarDone[`${cat.id}#${i}`] || 0;
  const remaining = Math.max(0, total - done);
  const doneCount = cat.items.filter((it, k) => (state.azkarDone[`${cat.id}#${k}`] || 0) >= (Number(it.c) || 1)).length;

  $('#zikr-step-label').textContent = `الذكر ${AR(i + 1)} من ${AR(cat.items.length)}`;
  $('#zikr-done-count').textContent = `المكتمل: ${AR(doneCount)}`;
  $('#zikr-text').textContent = item.t;
  $('#zikr-fadl').textContent = item.f || '';
  $('#zikr-source').textContent = item.s || '';
  $('#zikr-remaining').textContent = AR(remaining);
  $('#zikr-counter-hint').textContent = remaining === 0 ? 'أتممت التكرار' : `المتبقي من ${AR(total)}`;
  $('#btn-zikr-count').classList.toggle('is-done', remaining === 0);
  $('#zikr-done-badge').hidden = remaining > 0;
  $('#btn-zikr-prev').disabled = i === 0;
  $('#btn-zikr-next').disabled = i >= cat.items.length - 1;
}

function tapZikrCounter() {
  const cat = DATA.azkar.cats[azkarSession.catIndex];
  if (!cat) return;
  const i = azkarSession.itemIndex;
  const total = Number(cat.items[i].c) || 1;
  const key = `${cat.id}#${i}`;
  const done = state.azkarDone[key] || 0;
  if (done < total) {
    state.azkarDone[key] = done + 1;
    if (state.azkarDone[key] === total) toast('تمّ الذكر');
    haptic();
    save();
    paintZikr();
  } else if (i < cat.items.length - 1) {
    azkarSession.itemIndex = i + 1;
    paintZikr();
  }
}

/* ---------- ٥) الأحاديث ---------- */
let hadithCat = 'الكل';

function renderHadith() {
  showScreen('hadith', 'hadith');
  const list = DATA.hadith;
  if (!Array.isArray(list)) {
    $('#hadith-list').innerHTML = '<div class="card empty-state">جارٍ تحميل الأحاديث…</div>';
    return;
  }
  const cats = ['الكل'].concat(Array.from(new Set(list.map((h) => h.cat).filter(Boolean))));
  $('#hadith-cats').innerHTML = cats.map((c) => `
    <button type="button" class="chip ${hadithCat === c ? 'is-selected' : ''}" data-hadith-cat="${esc(c)}" aria-pressed="${hadithCat === c}">${esc(c)}</button>`).join('');

  const items = hadithCat === 'الكل' ? list : list.filter((h) => h.cat === hadithCat);
  $('#hadith-list').innerHTML = items.map((h, i) => `
    <button type="button" class="card" data-hadith="${esc(h.id || i)}" style="text-align:start">
      <strong style="display:block;margin-bottom:6px">${esc(h.title || '')}</strong>
      <p class="hadith-card__text">${esc(h.t)}</p>
      <div class="hadith-card__foot">
        <span class="gold-tag">${esc(h.cat || 'حديث')}</span>
        <span class="caption-text">${esc(h.narr || '')}</span>
      </div>
    </button>`).join('') || '<div class="card empty-state">لا أحاديث في هذا التصنيف</div>';
}

/* ---------- الورقة السفلية ---------- */
function openSheet(title, html) {
  const backdrop = $('#sheet-backdrop');
  if (!backdrop) return;
  $('#sheet-title').textContent = title || '';
  $('#sheet-body').innerHTML = html;
  backdrop.hidden = false;
  document.body.classList.add('has-sheet');
}

function closeSheet() {
  const backdrop = $('#sheet-backdrop');
  if (!backdrop) return;
  backdrop.hidden = true;
  $('#sheet-body').innerHTML = '';
  document.body.classList.remove('has-sheet');
}

/* ---------- ٦) الشاشات الفرعية ---------- */
function renderFeature(key) {
  const body = $('#feature-body');
  const titleEl = $('#feature-title');
  const kickerEl = $('#feature-kicker');
  let title = 'أداة';
  let kicker = 'أدوات ونس';
  body.innerHTML = '';
  body.onclick = null;

  if (key === 'prayer') {
    title = 'مواقيت الصلاة اليوم';
    const city = state.settings.city;
    const method = METHODS[state.settings.method] || METHODS.egypt;
    kicker = `${city.name} · ${method.name}`;
    const t = timesFor(new Date());
    const np = nextPrayer(new Date());
    body.innerHTML = `
      <article class="card">
        ${PRAYERS.map((p) => `
          <div class="menu-row" style="padding-inline:0">
            <span class="menu-row__main">
              <strong>${p.name}${np.id === p.id ? ' <span class="gold-tag">القادمة</span>' : ''}</strong>
              <span class="caption-text">${p.id === 'sunrise' ? 'شروق الشمس' : 'موعد الأذان'}</span>
            </span>
            <strong style="font-variant-numeric:tabular-nums">${fmtMinutes(t[p.id])}</strong>
          </div>`).join('')}
      </article>
      <div class="prayer-card__actions">
        <button type="button" class="pill-btn" id="btn-locate">تحديث الموقع (GPS)</button>
        <button type="button" class="pill-btn" id="btn-adhan-test">تشغيل الأذان</button>
        <button type="button" class="pill-btn" id="btn-notify">${state.settings.notify ? 'التنبيهات مفعّلة' : 'تفعيل التنبيهات'}</button>
      </div>
      <div class="card menu-list">
        <button type="button" class="menu-row" id="btn-city">
          <span class="menu-row__main"><strong>المدينة</strong><span class="caption-text">${esc(city.name)} · ${esc(city.country)}</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
        <button type="button" class="menu-row" id="btn-method">
          <span class="menu-row__main"><strong>طريقة الحساب</strong><span class="caption-text">${esc(method.name)}</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
        <button type="button" class="menu-row" id="btn-asr">
          <span class="menu-row__main"><strong>مذهب العصر</strong><span class="caption-text">${state.settings.asr === 'hanafi' ? 'الحنفي' : 'الشافعي/المالكي/الحنبلي'}</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
        <button type="button" class="menu-row" id="btn-adhan-toggle">
          <span class="menu-row__main"><strong>الأذان عند دخول الوقت</strong><span class="caption-text">${state.settings.adhanOn ? 'مفعّل' : 'متوقف'}</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
      </div>`;

    $('#btn-locate').onclick = () => {
      if (!navigator.geolocation) { toast('المتصفح لا يدعم تحديد الموقع'); return; }
      navigator.geolocation.getCurrentPosition((pos) => {
        state.settings.city = {
          name: 'موقعك الحالي',
          country: '',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo',
        };
        save(true);
        toast('تم تحديث المواقيت لموقعك');
        renderFeature('prayer');
      }, () => toast('تعذّر الحصول على إذن الموقع'));
    };
    $('#btn-adhan-test').onclick = playAdhan;
    $('#btn-notify').onclick = async () => {
      const ok = await enableNotifications();
      if (ok) renderFeature('prayer');
    };
    $('#btn-city').onclick = cityPicker;
    $('#btn-method').onclick = methodPicker;
    $('#btn-asr').onclick = () => {
      state.settings.asr = state.settings.asr === 'hanafi' ? 'shafi' : 'hanafi';
      save(true);
      renderFeature('prayer');
      toast('تغيّر حساب العصر');
    };
    $('#btn-adhan-toggle').onclick = () => {
      state.settings.adhanOn = !state.settings.adhanOn;
      save(true);
      renderFeature('prayer');
    };
  } else if (key === 'qibla') {
    title = 'اتجاه القبلة';
    const city = state.settings.city;
    kicker = `انطلاقًا من ${city.name}`;
    const bearing = Math.round(qiblaBearing(city.lat, city.lng));
    body.innerHTML = `
      <article class="card" style="text-align:center">
        <p class="caption-text">زاوية القبلة من الشمال الحقيقي</p>
        <strong style="display:block;font-size:30px;color:var(--primary);margin:4px 0 10px">${AR(bearing)}°</strong>
        <div class="qibla-compass"><div class="qibla-needle" id="qibla-needle" style="transform:rotate(${bearing}deg)"></div></div>
        <button type="button" class="primary-btn" id="btn-compass" style="margin-top:14px">تفعيل بوصلة الجهاز</button>
        <p class="caption-text" id="compass-status" style="margin-top:8px">ضع الهاتف أفقيًا لتحديد الاتجاه بدقة.</p>
      </article>
      <p class="caption-text" style="text-align:center">اتجاه الكعبة محسوب على الجهاز من إحداثيات ${esc(city.name)}.</p>`;
    $('#btn-compass').onclick = async () => {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
          const perm = await DeviceOrientationEvent.requestPermission();
          if (perm !== 'granted') { toast('لم يتم السماح بالبوصلة'); return; }
        } catch { toast('تعذّر تفعيل البوصلة'); return; }
      }
      const handler = (ev) => {
        const heading = ev.webkitCompassHeading != null ? ev.webkitCompassHeading : (ev.alpha != null ? 360 - ev.alpha : null);
        if (heading == null) return;
        const needle = $('#qibla-needle');
        if (needle) needle.style.transform = `rotate(${bearing - heading}deg)`;
      };
      window.addEventListener('deviceorientationabsolute', handler, true);
      window.addEventListener('deviceorientation', handler, true);
      const status = $('#compass-status');
      if (status) status.textContent = 'البوصلة مفعّلة — حرّك الهاتف حتى تستقيم السهم.';
    };
  } else if (key === 'tasbih') {
    title = 'عدّاد التسبيح';
    kicker = 'اذكر الله كثيرًا';
    const phrases = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله'];
    body.innerHTML = `
      <div class="chips-scroll" id="tasbih-phrases">
        ${phrases.map((p) => `<button type="button" class="chip ${state.tasbeeh.phrase === p ? 'is-selected' : ''}" data-tasbih-phrase="${esc(p)}" aria-pressed="${state.tasbeeh.phrase === p}">${esc(p)}</button>`).join('')}
      </div>
      <article class="card zikr-reader-card">
        <p class="zikr-reader-card__text">${esc(state.tasbeeh.phrase || 'سبحان الله')}</p>
        <div class="zikr-counter-area">
          <button type="button" class="zikr-big-counter" id="btn-tasbih-tap" aria-label="اضغط للتسبيح">
            <span class="zikr-big-counter__num" id="tasbih-num">${AR(state.tasbeeh.count || 0)}</span>
            <span class="zikr-big-counter__hint">الهدف ${AR(state.tasbeeh.target || 33)}</span>
          </button>
        </div>
        <div class="zikr-nav-row">
          <button type="button" class="pill-btn" data-tasbih-target="33">٣٣</button>
          <button type="button" class="pill-btn" data-tasbih-target="100">١٠٠</button>
          <button type="button" class="pill-btn" id="btn-tasbih-reset">تصفير</button>
        </div>
      </article>`;
    $('#btn-tasbih-tap').onclick = () => {
      state.tasbeeh.count = (state.tasbeeh.count || 0) + 1;
      state.tasbeeh.total = (state.tasbeeh.total || 0) + 1;
      const target = state.tasbeeh.target || 33;
      if (state.tasbeeh.count % target === 0) toast(`أتممت ${AR(target)} تسبيحة`);
      haptic();
      save();
      $('#tasbih-num').textContent = AR(state.tasbeeh.count);
    };
    $('#btn-tasbih-reset').onclick = () => {
      state.tasbeeh.count = 0;
      save(true);
      $('#tasbih-num').textContent = '٠';
    };
    $$('[data-tasbih-target]', body).forEach((b) => {
      b.onclick = () => {
        state.tasbeeh.target = Number(b.dataset.tasbihTarget);
        save(true);
        renderFeature('tasbih');
      };
    });
    $$('[data-tasbih-phrase]', body).forEach((b) => {
      b.onclick = () => {
        state.tasbeeh.phrase = b.dataset.tasbihPhrase;
        save(true);
        renderFeature('tasbih');
      };
    });
  } else {
    const extra = EXTRA_FEATURES[key];
    if (extra) {
      const meta = extra(body) || {};
      title = meta.title || title;
      kicker = meta.kicker || kicker;
    }
  }

  titleEl.textContent = title;
  kickerEl.textContent = kicker;
  showScreen('feature', TAB_OF_SEG[key] || 'more');
}

/* ---------- اختيار المدينة وطريقة الحساب ---------- */
function cityPicker() {
  openSheet('اختيار المدينة', `
    <div class="search-wrap" style="margin:0 0 10px">
      <input type="search" id="city-q" class="search-input" placeholder="ابحث عن مدينة…" autocomplete="off">
    </div>
    <div class="sheet-list" id="city-list"></div>`);
  const paint = (q) => {
    const query = (q || '').trim();
    const list = CITIES.filter((c) => !query || c.name.includes(query) || c.country.includes(query));
    $('#city-list').innerHTML = list.map((c, i) => `
      <button type="button" class="sheet-row ${c.name === state.settings.city.name ? 'is-selected' : ''}" data-city="${CITIES.indexOf(c)}">
        <span>${esc(c.name)}</span>
        <span class="caption-text">${esc(c.country)}</span>
      </button>`).join('') || '<p class="caption-text">لا نتائج</p>';
  };
  paint('');
  $('#city-q').addEventListener('input', (e) => paint(e.target.value));
  $('#city-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-city]');
    if (!btn) return;
    const city = CITIES[Number(btn.dataset.city)];
    state.settings.city = { ...city };
    save(true);
    closeSheet();
    renderFeature('prayer');
    toast(`المدينة: ${city.name}`);
  });
}

function reciterPicker() {
  openSheet('اختيار القارئ', `
    <div class="sheet-list">
      ${RECITERS.map((r) => `
        <button type="button" class="sheet-row ${r.id === state.settings.reciter ? 'is-selected' : ''}" data-reciter="${r.id}">
          <span>${esc(r.name)}</span>
          <span class="caption-text">${r.id === state.settings.reciter ? 'مختار' : 'اختيار'}</span>
        </button>`).join('')}
    </div>`);
  $('#sheet-body').onclick = (e) => {
    const btn = e.target.closest('[data-reciter]');
    if (!btn) return;
    state.settings.reciter = btn.dataset.reciter;
    save(true);
    closeSheet();
    const name = (RECITERS.find((r) => r.id === state.settings.reciter) || RECITERS[0]).name;
    if (AUDIO.s) playAyah(AUDIO.s, AUDIO.a);
    else { renderPlayer(); toast(`القارئ: ${name}`); }
    if (state.currentScreen === 'feature') renderFeature('settings');
  };
}

function methodPicker() {
  openSheet('طريقة حساب المواقيت', `
    <div class="sheet-list">
      ${Object.entries(METHODS).map(([id, m]) => `
        <button type="button" class="sheet-row ${state.settings.method === id ? 'is-selected' : ''}" data-method="${id}">
          <span>${esc(m.name)}</span>
          <span class="caption-text">${state.settings.method === id ? 'مختارة' : ''}</span>
        </button>`).join('')}
    </div>`);
  $('#sheet-body').onclick = (e) => {
    const btn = e.target.closest('[data-method]');
    if (!btn) return;
    state.settings.method = btn.dataset.method;
    save(true);
    closeSheet();
    renderFeature('prayer');
    toast('تم تغيير طريقة الحساب');
  };
}

/* ---------- بقية الشاشات الفرعية ---------- */
const EXTRA_FEATURES = {
  bookmarks(body) {
    const list = state.bookmarks || [];
    body.innerHTML = list.length ? `
      <div class="list-stack">
        ${list.map((b, i) => `
          <div class="card sura-row" style="cursor:default">
            <button type="button" class="sura-row__start" data-open-sura="${b.s}" data-open-ayah="${b.a}" style="background:none;border:0;padding:0;text-align:start;color:inherit;font:inherit">
              ${khatamMark(AR(b.s))}
              <span>
                <strong class="sura-row__name">${esc(ayahLabel(b.s, b.a))}</strong>
                <span class="sura-row__meta">${esc((suraByNum(b.s) ? suraByNum(b.s).ayahs[b.a - 1].t : '').slice(0, 70))}…</span>
              </span>
            </button>
            <button type="button" class="icon-btn" data-del-bookmark="${i}" aria-label="حذف العلامة">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>
            </button>
          </div>`).join('')}
      </div>`
      : '<div class="card empty-state">لا توجد علامات بعد. افتح المصحف واضغط على أي آية ثم «حفظ علامة».</div>';
    body.onclick = (e) => {
      const del = e.target.closest('[data-del-bookmark]');
      if (del) {
        state.bookmarks.splice(Number(del.dataset.delBookmark), 1);
        save(true);
        renderFeature('bookmarks');
        toast('أُزيلت العلامة');
      }
    };
    return { title: 'العلامات المرجعية', kicker: `${AR(list.length)} علامة محفوظة` };
  },

  khatma(body) {
    const done = new Set(state.khatma.done || []);
    const pct = Math.round((done.size / 114) * 100);
    const suras = (DATA.quran && DATA.quran.suras) || [];
    body.innerHTML = `
      <article class="card">
        <div class="khatma-progress__meta">
          <span>تقدّمك</span>
          <strong>${AR(done.size)} من ١١٤ سورة (${AR(pct)}٪)</strong>
        </div>
        <div class="progress-track" style="margin-top:10px"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="prayer-card__actions" style="margin-top:14px">
          <button type="button" class="pill-btn" id="btn-next-unread">التالي غير المقروء</button>
          <button type="button" class="pill-btn" id="btn-reset-khatma">بدء ختمة جديدة</button>
        </div>
      </article>
      <div class="card" id="khatma-list">
        ${suras.map((s) => `
          <div class="check-row ${done.has(s.n) ? 'is-done' : ''}">
            <button type="button" class="check-row__box" data-khatma="${s.n}" aria-pressed="${done.has(s.n)}" aria-label="تمت قراءة ${esc(s.name)}">${done.has(s.n) ? '✓' : ''}</button>
            <button type="button" class="sura-row__start" data-open-sura="${s.n}" style="background:none;border:0;padding:0;text-align:start;color:inherit;font:inherit">
              <span><strong>سورة ${esc(s.name)}</strong><span class="sura-row__meta">${AR(s.ayahs.length)} آية</span></span>
            </button>
          </div>`).join('')}
      </div>`;
    body.onclick = (e) => {
      const box = e.target.closest('[data-khatma]');
      if (!box) return;
      const n = Number(box.dataset.khatma);
      const set = new Set(state.khatma.done || []);
      if (set.has(n)) set.delete(n); else set.add(n);
      state.khatma.done = Array.from(set).sort((a, b) => a - b);
      save(true);
      renderFeature('khatma');
    };
    const nextBtn = $('#btn-next-unread', body);
    if (nextBtn) nextBtn.onclick = () => {
      const set = new Set(state.khatma.done || []);
      const next = Array.from({ length: 114 }, (_, i) => i + 1).find((n) => !set.has(n));
      location.hash = next ? `#/sura/${next}` : '#/quran';
    };
    const resetBtn = $('#btn-reset-khatma', body);
    if (resetBtn) resetBtn.onclick = () => {
      state.khatma.done = [];
      save(true);
      renderFeature('khatma');
      toast('بدأت ختمة جديدة');
    };
    return { title: 'تقدّم الختمة', kicker: `${AR(done.size)} سورة مكتملة` };
  },

  settings(body) {
    const s = state.settings;
    body.innerHTML = `
      <article class="card">
        <div class="menu-row" style="padding-inline:0">
          <span class="menu-row__main"><strong>المظهر</strong><span class="caption-text">تلقائي حسب النظام، أو نهاري، أو سماء سمرقند الليلية</span></span>
        </div>
        <div class="segmented-chips" style="margin-top:10px">
          ${[['auto', 'تلقائي'], ['light', 'نهاري'], ['dark', 'ليلي']].map(([v, l]) => `
            <button type="button" class="chip ${s.theme === v ? 'is-selected' : ''}" data-theme-opt="${v}" aria-pressed="${s.theme === v}">${l}</button>`).join('')}
        </div>
      </article>

      <article class="card">
        <div class="menu-row" style="padding-inline:0">
          <span class="menu-row__main"><strong>حجم خط المصحف</strong><span class="caption-text">${AR(Math.round(s.fontScale * 100))}%</span></span>
        </div>
        <input type="range" id="font-scale" min="0.8" max="1.6" step="0.05" value="${s.fontScale}" aria-label="حجم خط المصحف">
      </article>

      <article class="card">
        <div class="menu-row" style="padding-inline:0">
          <span class="menu-row__main"><strong>القارئ</strong><span class="caption-text">${esc((RECITERS.find((r) => r.id === s.reciter) || RECITERS[0]).name)}</span></span>
        </div>
        <select id="reciter-select" aria-label="القارئ الافتراضي" style="width:100%;margin-top:10px;padding:10px;border-radius:12px;border:1px solid var(--hairline-gold);background:var(--card);color:var(--ink);font:inherit">
          ${RECITERS.map((r) => `<option value="${r.id}" ${r.id === s.reciter ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
        </select>
      </article>

      <div class="card menu-list">
        <button type="button" class="menu-row" id="settings-city">
          <span class="menu-row__main"><strong>المدينة</strong><span class="caption-text">${esc(s.city.name)}${s.city.country ? ' · ' + esc(s.city.country) : ''}</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
        <button type="button" class="menu-row" id="settings-method">
          <span class="menu-row__main"><strong>طريقة الحساب</strong><span class="caption-text">${esc((METHODS[s.method] || METHODS.egypt).name)}</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
        <button type="button" class="menu-row" id="settings-backup">
          <span class="menu-row__main"><strong>نسخة احتياطية</strong><span class="caption-text">تصدير كل بياناتك في ملف JSON</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
        <button type="button" class="menu-row" id="settings-restore">
          <span class="menu-row__main"><strong>استيراد نسخة</strong><span class="caption-text">استعادة بياناتك على جهاز آخر</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
        <button type="button" class="menu-row" id="settings-wipe">
          <span class="menu-row__main"><strong>مسح كل البيانات</strong><span class="caption-text">العلامات، الختمة، التسبيح، الإعدادات</span></span>
          <span class="menu-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>
        </button>
      </div>
      <input type="file" id="restore-file" accept="application/json,.json" hidden>`;

    body.onclick = (e) => {
      const themeBtn = e.target.closest('[data-theme-opt]');
      if (themeBtn) {
        state.settings.theme = themeBtn.dataset.themeOpt;
        save(true);
        applyTheme();
        renderFeature('settings');
        return;
      }
      const id = e.target.id;
      if (id === 'settings-city') cityPicker();
      if (id === 'settings-method') methodPicker();
      if (id === 'settings-backup') exportBackup();
      if (id === 'settings-restore') { const f = $('#restore-file'); if (f) f.click(); }
      if (id === 'settings-wipe') {
        openSheet('مسح كل البيانات؟', `
          <p class="caption-text">ستُحذف العلامات والختمة والتسبيح والإعدادات من هذا الجهاز. لا يمكن التراجع.</p>
          <div class="prayer-card__actions">
            <button type="button" class="pill-btn" id="wipe-yes">امسح الكل</button>
            <button type="button" class="pill-btn" id="wipe-no">إلغاء</button>
          </div>`);
        $('#wipe-yes').onclick = () => {
          try { localStorage.removeItem(KEY); } catch {}
          state = loadState();
          save(true);
          applyTheme();
          closeSheet();
          toast('مُسحت البيانات');
          location.hash = '#/';
          route();
        };
        $('#wipe-no').onclick = closeSheet;
      }
    };
    const fontScale = $('#font-scale', body);
    if (fontScale) fontScale.oninput = (e) => {
      state.settings.fontScale = Number(e.target.value);
      save();
      applyTheme();
    };
    const reciterSel = $('#reciter-select', body);
    if (reciterSel) reciterSel.onchange = (e) => {
      state.settings.reciter = e.target.value;
      save(true);
      const name = (RECITERS.find((r) => r.id === state.settings.reciter) || RECITERS[0]).name;
      toast(`القارئ: ${name}`);
      if (AUDIO.s) playAyah(AUDIO.s, AUDIO.a);
    };
    const restoreFile = $('#restore-file', body);
    if (restoreFile) restoreFile.onchange = (e) => importBackup(e.target.files[0]);
    return { title: 'الإعدادات', kicker: 'كل شيء يُحفظ على جهازك' };
  },

  duas(body) {
    const list = Array.isArray(DATA.duas) ? DATA.duas : [];
    if (!list.length) {
      body.innerHTML = '<div class="card empty-state">جارٍ تحميل الأدعية…</div>';
      return { title: 'الأدعية المأثورة', kicker: 'من الكتاب والسنة' };
    }
    const cats = Array.from(new Set(list.map((d) => d.cat)));
    body.innerHTML = `
      <div class="search-wrap" style="margin:0">
        <input type="search" id="duas-q" class="search-input" placeholder="ابحث في الأدعية…" autocomplete="off">
      </div>
      <div id="duas-list"></div>`;
    const paint = (q) => {
      const query = (q || '').trim();
      const items = list.filter((d) => !query || d.title.includes(query) || d.t.includes(query) || String(d.cat).includes(query));
      const groups = Array.from(new Set(items.map((d) => d.cat)));
      $('#duas-list').innerHTML = groups.map((c) => `
        <div class="section-head"><h2 class="section-title">${esc(c)}</h2></div>
        <div class="list-stack">
          ${items.filter((d) => d.cat === c).map((d) => `
            <button type="button" class="card sura-row" data-dua="${esc(d.id)}">
              <span class="sura-row__start"><span><strong class="sura-row__name">${esc(d.title)}</strong><span class="sura-row__meta">${esc(d.src || '')}</span></span></span>
              <span class="sura-row__end">اقرأ</span>
            </button>`).join('')}
        </div>`).join('') || '<div class="card empty-state">لا نتائج</div>';
    };
    paint('');
    $('#duas-q').addEventListener('input', (e) => paint(e.target.value));
    body.onclick = (e) => {
      const btn = e.target.closest('[data-dua]');
      if (!btn) return;
      const d = list.find((x) => x.id === btn.dataset.dua);
      if (!d) return;
      openSheet(d.title, `
        <p class="quran-snippet">${esc(d.t)}</p>
        ${d.note ? `<p class="caption-text">${esc(d.note)}</p>` : ''}
        ${d.src ? `<p class="caption-text">${esc(d.src)}</p>` : ''}
        <div class="prayer-card__actions">
          <button type="button" class="pill-btn" id="dua-copy">نسخ الدعاء</button>
        </div>`);
      $('#dua-copy').onclick = async () => {
        try { await navigator.clipboard.writeText(`${d.t}\n\n${d.src || ''}`); toast('نُسخ الدعاء'); }
        catch { toast('تعذّر النسخ'); }
        closeSheet();
      };
    };
    return { title: 'الأدعية المأثورة', kicker: `${AR(list.length)} دعاءً من الكتاب والسنة` };
  },

  names(body) {
    const list = Array.isArray(DATA.names) ? DATA.names : [];
    if (!list.length) {
      body.innerHTML = '<div class="card empty-state">جارٍ تحميل الأسماء…</div>';
      return { title: 'أسماء الله الحسنى', kicker: '٩٩ اسمًا' };
    }
    body.innerHTML = `<div class="names-grid">${list.map((n) => `
      <button type="button" class="card name-card" data-name="${n.n}">
        ${khatamMark(AR(n.n))}
        <strong class="name-card__arabic">${esc(n.name)}</strong>
        <span class="caption-text">${esc((n.m || '').slice(0, 48))}…</span>
      </button>`).join('')}</div>`;
    body.onclick = (e) => {
      const btn = e.target.closest('[data-name]');
      if (!btn) return;
      const n = list.find((x) => String(x.n) === btn.dataset.name);
      if (!n) return;
      openSheet(`${AR(n.n)} · ${n.name}`, `
        <p class="caption-text">${esc(n.m || '')}</p>
        ${n.e ? `<p class="caption-text">${esc(n.e)}</p>` : ''}`);
    };
    return { title: 'أسماء الله الحسنى', kicker: 'ولله الأسماء الحسنى فادعوه بها' };
  },

  nawawi(body) {
    const list = Array.isArray(DATA.nawawi) ? DATA.nawawi : [];
    if (!list.length) {
      body.innerHTML = '<div class="card empty-state">جارٍ تحميل الأحاديث…</div>';
      return { title: 'الأربعون النووية', kicker: 'متن الإمام النووي' };
    }
    body.innerHTML = `<div class="list-stack">${list.map((h) => `
      <article class="card">
        <div class="ayah-day-card__head">
          <strong>${AR(h.n)}. ${esc(h.title || '')}</strong>
          ${h.grade ? `<span class="gold-tag">${esc(h.grade)}</span>` : ''}
        </div>
        <p class="hadith-card__text">${esc(h.sum || h.t || '')}</p>
        <div class="hadith-card__foot">
          <span class="caption-text">${esc(h.narr || '')}</span>
          <span class="caption-text">${esc(h.src || '')}</span>
        </div>
      </article>`).join('')}</div>`;
    return { title: 'الأربعون النووية', kicker: `${AR(list.length)} حديثًا مع التخريج` };
  },

  install(body) {
    const ios = isIOS();
    body.innerHTML = `
      <article class="card">
        <strong>${ios ? 'آيفون / آيباد (سفاري)' : 'أندرويد وويندوز (كروم)'}</strong>
        <ol style="margin:10px 0 0;padding-inline-start:20px;display:flex;flex-direction:column;gap:10px;font-size:var(--fs-body-sm)">
          ${ios ? `
            <li>افتح «ونس» في متصفح <strong>سفاري</strong>.</li>
            <li>اضغط زر <strong>المشاركة</strong> (مربع بسهم للأعلى).</li>
            <li>اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
            <li>اضغط <strong>إضافة</strong>؛ يعمل التطبيق بملء الشاشة ودون إنترنت.</li>` : `
            <li>افتح «ونس» في <strong>كروم</strong>.</li>
            <li>اضغط قائمة المتصفح (⋮) ثم <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
            <li>أكّد التثبيت؛ يفتح التطبيق في نافذة مستقلة.</li>`}
        </ol>
      </article>
      <p class="caption-text" style="text-align:center">${isStandalone() ? 'أنت الآن داخل التطبيق المثبّت 🤍' : 'بعد أول زيارة يعمل المصحف والأذكار دون إنترنت.'}</p>`;
    return { title: 'تثبيت «ونس»', kicker: 'تجربة تطبيق كامل دون إنترنت' };
  },

  privacy(body) {
    body.innerHTML = `
      <article class="card">
        <p style="margin:0 0 10px">«ونس» مجاني بالكامل، بلا إعلانات ولا حسابات. تُحفظ علاماتك وختمتك وإعداداتك على جهازك فقط ولا تُرسل إلى أي خادم.</p>
        <p style="margin:0 0 10px">نص القرآن بالرسم العثماني من <strong>Tanzil.net</strong>، والتفسير الميسر مضمّن مع الآيات. التلاوات آية بآية من <strong>EveryAyah</strong> (المنشاوي، الحصري، عبد الباسط، العفاسي) وتُبثّ عند الطلب فقط.</p>
        <p style="margin:0">نستخدم Google Analytics لمعرفة الشاشات الأكثر استخدامًا بأحداث مجهولة الهوية (اسم الشاشة ورقم السورة) دون أي بيانات شخصية.</p>
      </article>`;
    return { title: 'الخصوصية', kicker: 'بياناتك على جهازك' };
  },
};

/* ---------- النسخ الاحتياطي ---------- */
function exportBackup() {
  const payload = JSON.stringify({ app: 'wanas', version: 1, exportedAt: new Date().toISOString(), state }, null, 1);
  const blob = new Blob([payload], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `wanas-backup-${todayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('صُدّرت النسخة الاحتياطية');
}

function importBackup(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const s = parsed.state || parsed;
      if (!s || typeof s !== 'object') throw new Error('bad');
      state = {
        ...structuredClone(DEFAULTS),
        ...s,
        settings: { ...DEFAULTS.settings, ...(s.settings || {}), city: { ...DEFAULTS.settings.city, ...((s.settings || {}).city || {}) } },
        khatma: { ...DEFAULTS.khatma, ...(s.khatma || {}) },
        tasbeeh: { ...DEFAULTS.tasbeeh, ...(s.tasbeeh || {}) },
      };
      save(true);
      applyTheme();
      toast('استُعيدت النسخة الاحتياطية');
      route();
    } catch {
      toast('ملف غير صالح');
    }
  };
  reader.readAsText(file);
}

/* ---------- المظهر ---------- */
function toggleTheme() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  state.settings.theme = isDark ? 'light' : 'dark';
  save(true);
  applyTheme();
  const label = $('.theme-label-text');
  if (label) label.textContent = state.settings.theme === 'dark' ? 'الوضع النهاري' : 'سماء سمرقند';
  if (typeof gaEvent === 'function') gaEvent('toggle_theme', { theme: state.settings.theme });
}

/* ---------- ربط الأحداث ---------- */
function bindEvents() {
  $$('[data-nav]').forEach((btn) => {
    btn.onclick = () => {
      const target = btn.dataset.nav;
      if (target === 'azkar') { location.hash = '#/azkar'; return; }
      location.hash = target === 'home' ? '#/' : `#/${target}`;
    };
  });

  $$('[data-nav-jump]').forEach((btn) => {
    btn.onclick = () => {
      const target = btn.dataset.navJump;
      location.hash = target === 'home' ? '#/' : `#/${target}`;
    };
  });

  const FEATURE_ROUTE = {
    prayers: '#/prayer', qibla: '#/qibla', tasbih: '#/tasbih', duas: '#/duas',
    names: '#/names', nawawi: '#/nawawi', bookmarks: '#/bookmarks', khatma: '#/khatma',
    settings: '#/settings', install: '#/install', privacy: '#/privacy',
  };
  $$('[data-open-feature]').forEach((btn) => {
    btn.onclick = () => {
      const key = btn.dataset.openFeature;
      if (key === 'adhan') { playAdhan(); return; }
      const target = FEATURE_ROUTE[key];
      if (target) location.hash = target;
    };
  });

  $$('[data-action="toggle-theme"]').forEach((btn) => { btn.onclick = toggleTheme; });

  $$('[data-quick-zikr]').forEach((btn) => {
    btn.onclick = () => {
      const key = btn.dataset.quickZikr;
      location.hash = key === 'sleep' ? '#/azkar/sleep' : `#/azkar/${key}`;
    };
  });

  const resume = $('#btn-resume-quran');
  if (resume) resume.onclick = () => {
    const lr = state.lastRead;
    location.hash = lr ? `#/sura/${lr.s}?a=${lr.a}` : '#/quran';
  };

  $$('[data-quran-tab]').forEach((chip) => {
    chip.onclick = () => {
      quranTab = chip.dataset.quranTab;
      $$('[data-quran-tab]').forEach((c) => {
        const on = c === chip;
        c.classList.toggle('is-selected', on);
        c.setAttribute('aria-pressed', String(on));
      });
      paintQuranIndex();
    };
  });

  const search = $('#quran-search');
  if (search) search.addEventListener('input', (e) => { quranQuery = e.target.value; paintQuranIndex(); });

  document.addEventListener('click', (e) => {
    const suraBtn = e.target.closest('[data-open-sura]');
    if (suraBtn) {
      const n = Number(suraBtn.dataset.openSura);
      const a = Number(suraBtn.dataset.openAyah || 1);
      location.hash = a > 1 ? `#/sura/${n}?a=${a}` : `#/sura/${n}`;
      return;
    }
    const hadithBtn = e.target.closest('[data-hadith]');
    if (hadithBtn) {
      const item = (DATA.hadith || []).find((h, i) => String(h.id || i) === hadithBtn.dataset.hadith);
      if (item) {
        openSheet(item.title || 'حديث', `
          <p class="hadith-card__text">${esc(item.t)}</p>
          ${item.exp ? `<div class="card"><strong class="caption-text">الشرح</strong><p style="margin:6px 0 0;font-size:15px;line-height:1.9">${esc(item.exp)}</p></div>` : ''}
          <div class="hadith-card__foot"><span class="gold-tag">${esc(item.cat || 'حديث')}</span><span class="caption-text">${esc(item.src || '')}</span></div>`);
      }
    }
  });

  const readerBack = $('#btn-reader-back');
  if (readerBack) readerBack.onclick = () => { location.hash = '#/quran'; };
  const readerPlay = $('#btn-reader-play');
  if (readerPlay) readerPlay.onclick = () => playAyah(state.currentSura || 1, 1);
  const readerBookmark = $('#btn-reader-bookmark');
  if (readerBookmark) readerBookmark.onclick = () => toggleBookmark(state.currentSura || 1, 1);
  const ayahs = $('#reader-ayahs');
  if (ayahs) ayahs.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const tok = e.target.closest('.ayah-token');
    if (!tok) return;
    e.preventDefault();
    tok.click();
  });
  if (ayahs) ayahs.addEventListener('click', (e) => {
    const tok = e.target.closest('.ayah-token');
    if (!tok) return;
    const a = Number(tok.dataset.ayahNo);
    const sura = suraByNum(state.currentSura);
    const ay = sura ? sura.ayahs[a - 1] : null;
    openAyahSheet(state.currentSura, a, ay ? ay.t : '', ay ? ay.f : '');
  });
  const prevSura = $('#btn-prev-sura');
  if (prevSura) prevSura.onclick = () => { if (state.currentSura > 1) location.hash = `#/sura/${state.currentSura - 1}`; };
  const nextSura = $('#btn-next-sura');
  if (nextSura) nextSura.onclick = () => { if (state.currentSura < 114) location.hash = `#/sura/${state.currentSura + 1}`; };
  const markRead = $('#btn-mark-sura-read');
  if (markRead) markRead.onclick = () => {
    const n = state.currentSura;
    const set = new Set(state.khatma.done || []);
    if (set.has(n)) set.delete(n); else set.add(n);
    state.khatma.done = Array.from(set).sort((a, b) => a - b);
    save(true);
    toast(set.has(n) ? 'سُجّلت السورة في الختمة' : 'أُزيلت من الختمة');
  };

  const azkarCats = $('#azkar-cats-view');
  if (azkarCats) azkarCats.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-azkar-cat]');
    if (btn) location.hash = `#/azkar/${DATA.azkar.cats[Number(btn.dataset.azkarCat)].id}`;
  });
  const azkarBack = $('#btn-azkar-back');
  if (azkarBack) azkarBack.onclick = () => { location.hash = '#/azkar'; };
  const zikrCount = $('#btn-zikr-count');
  if (zikrCount) zikrCount.onclick = tapZikrCounter;
  const zikrNext = $('#btn-zikr-next');
  if (zikrNext) zikrNext.onclick = () => {
    const cat = DATA.azkar.cats[azkarSession.catIndex];
    if (cat && azkarSession.itemIndex < cat.items.length - 1) { azkarSession.itemIndex += 1; paintZikr(); }
  };
  const zikrPrev = $('#btn-zikr-prev');
  if (zikrPrev) zikrPrev.onclick = () => {
    if (azkarSession.itemIndex > 0) { azkarSession.itemIndex -= 1; paintZikr(); }
  };
  const zikrReset = $('#btn-zikr-reset');
  if (zikrReset) zikrReset.onclick = () => {
    const cat = DATA.azkar.cats[azkarSession.catIndex];
    if (!cat) return;
    delete state.azkarDone[`${cat.id}#${azkarSession.itemIndex}`];
    save(true);
    paintZikr();
    toast('أُعيد العدّ');
  };

  const hadithCats = $('#hadith-cats');
  if (hadithCats) hadithCats.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-hadith-cat]');
    if (!btn) return;
    hadithCat = btn.dataset.hadithCat;
    renderHadith();
  });

  const playerToggle = $('#btn-player-toggle');
  if (playerToggle) playerToggle.onclick = toggleAudioPlay;
  const playerPrev = $('#btn-player-prev');
  if (playerPrev) playerPrev.onclick = () => { if (AUDIO.s && AUDIO.a > 1) playAyah(AUDIO.s, AUDIO.a - 1); };
  const playerNext = $('#btn-player-next');
  if (playerNext) playerNext.onclick = () => {
    const max = (suraByNum(AUDIO.s) || { ayahs: [] }).ayahs.length || 0;
    if (AUDIO.s && AUDIO.a < max) playAyah(AUDIO.s, AUDIO.a + 1);
  };
  const playerClose = $('#btn-player-close');
  if (playerClose) playerClose.onclick = closeAudioPlayer;
  const cycleReciter = $('#btn-cycle-reciter');
  if (cycleReciter) cycleReciter.onclick = reciterPicker;

  const featureBack = $('#btn-feature-back');
  if (featureBack) featureBack.onclick = () => { location.hash = '#/more'; };
  const sheetClose = $('#btn-sheet-close');
  if (sheetClose) sheetClose.onclick = closeSheet;
  const backdrop = $('#sheet-backdrop');
  if (backdrop) backdrop.addEventListener('click', (e) => { if (e.target.id === 'sheet-backdrop') closeSheet(); });

  window.addEventListener('hashchange', route);
}

/* ---------- تسجيل Service Worker ---------- */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js?v=7').then((reg) => reg.update().catch(() => {})).catch(() => {});
  });
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || !hadController) return;
    reloaded = true;
    location.reload();
  });
}

/* ---------- التشغيل ---------- */
state.currentSura = state.currentSura || 1;
state.currentScreen = 'home';
applyTheme();
bindEvents();
renderPlayer();
route();

loadAllData().then(() => {
  route();
  paintNextPrayer();
});

setInterval(prayerWatch, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) paintNextPrayer(); });
registerSW();
