/* ونس — more, settings, backup, about */
'use strict';

function viewMore(root) {
  const favs = state.hadithFavs.length;
  root.innerHTML = `
    <div class="topbar"><div class="brand"><div class="brand-mark">${ICON.grid}</div><div class="brand-text"><b>المزيد</b><span>إعداداتك وبياناتك</span></div></div></div>
    <div class="list">
      <a class="list-item" href="#/bookmarks"><span class="num-badge">${ICON.bookmark}</span><span class="grow"><span class="t">العلامات المرجعية</span><span class="s">${AR(state.bookmarks.length)} علامة</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="#/khatma"><span class="num-badge">${ICON.check}</span><span class="grow"><span class="t">الختمة</span><span class="s">${AR((state.khatma.done || []).length)} من ١١٤ سورة</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="#/tasbeeh"><span class="num-badge">${ICON.plus}</span><span class="grow"><span class="t">التسبيح</span><span class="s">المجموع ${AR(state.tasbeeh.total || 0)}</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="#/duas"><span class="num-badge">${ICON.moon}</span><span class="grow"><span class="t">الأدعية</span><span class="s">٢٤ دعاءً قرآنيًا ونبويًا</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="#/hadith"><span class="num-badge">${ICON.book}</span><span class="grow"><span class="t">الأحاديث</span><span class="s">${favs ? `${AR(favs)} في المفضلة` : '٥٤ حديثًا مع الشرح'}</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="#/nawawi"><span class="num-badge">${ICON.book}</span><span class="grow"><span class="t">الأربعون النووية</span><span class="s">٤٢ حديثًا مع التخريج</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="#/names"><span class="num-badge">${ICON.star}</span><span class="grow"><span class="t">أسماء الله الحسنى</span><span class="s">٩٩ اسمًا مع المعاني</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="#/settings"><span class="num-badge">${ICON.gear}</span><span class="grow"><span class="t">الإعدادات</span><span class="s">الخط، المظهر، القارئ، التفسير</span></span><span class="chev">${ICON.chev}</span></a>
    </div>

    <div class="section-title"><h2>نسختك الاحتياطية</h2></div>
    <div class="card">
      <p class="muted small">كل بياناتك على جهازك. صدّرها في ملف JSON واستعدها على جهاز آخر.</p>
      <div class="row" style="margin-top:12px;gap:8px">
        <button class="btn sm" id="export">${ICON.download} تصدير</button>
        <button class="btn ghost sm" id="import">استيراد</button>
        <input type="file" id="file" accept="application/json,.json" hidden>
      </div>
    </div>

    <div class="section-title"><h2>عن التطبيق</h2></div>
    <div class="list">
      <a class="list-item" href="#/install"><span class="num-badge">${ICON.download}</span><span class="grow"><span class="t">ثبّت «ونس» على جهازك</span><span class="s">آيفون وأندرويد والكمبيوتر</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="https://wanas-privacy.surge.sh/" target="_blank" rel="noopener"><span class="num-badge">${ICON.info}</span><span class="grow"><span class="t">سياسة الخصوصية</span><span class="s">بلا تتبع ولا حسابات</span></span><span class="chev">${ICON.chev}</span></a>
      <a class="list-item" href="https://lil-v7med.github.io/wanas-releases/" target="_blank" rel="noopener"><span class="num-badge">${ICON.download}</span><span class="grow"><span class="t">نسخة أندرويد (APK)</span><span class="s">التطبيق الأصلي</span></span><span class="chev">${ICON.chev}</span></a>
      <button class="list-item" id="about"><span class="num-badge">${ICON.info}</span><span class="grow"><span class="t">مصادر المحتوى</span><span class="s">الرسم العثماني، التفسير، التلاوات</span></span><span class="chev">${ICON.chev}</span></button>
    </div>
    <p class="footer-note">ونس · الإصدار ١٫٠ (ويب)<br>مجاني بالكامل، بلا إعلانات ولا تتبع ولا حساب</p>`;

  $('#export').onclick = exportBackup;
  $('#import').onclick = () => $('#file').click();
  $('#file').onchange = (e) => importBackup(e.target.files[0]);
  $('#about').onclick = () => openSheet(`<h3>مصادر المحتوى</h3>
    <p class="tafsir">نص القرآن بالرسم العثماني من <b>Tanzil.net</b> (6236 آية، 114 سورة) بخط أميري قرآن.<br><br>
    التفسير الميسر عبر <b>AlQuran Cloud</b>.<br><br>
    التلاوات آية بآية من <b>EveryAyah</b> (المنشاوي، الحصري، عبد الباسط، العفاسي) وتُبثّ عند الطلب.<br><br>
    الأذكار من «حصن المسلم» والأحاديث من «الأربعون النووية».<br><br>
    ملف الأذان من <b>IslamCan</b>.</p>`);
}

function exportBackup() {
  const data = JSON.stringify({ app: 'wanas', version: 1, exportedAt: new Date().toISOString(), state }, null, 1);
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `wanas-backup-${todayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('صُدّرت النسخة الاحتياطية');
}
function importBackup(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      const s = j.state || j;
      if (!s || typeof s !== 'object') throw new Error('bad');
      state = { ...structuredClone(DEFAULTS), ...s, settings: { ...DEFAULTS.settings, ...(s.settings || {}) } };
      save(true); applyTheme(); toast('استُعيدت النسخة الاحتياطية'); route();
    } catch {
      toast('ملف غير صالح');
    }
  };
  r.readAsText(file);
}

/* ---------- settings ---------- */
function viewSettings(root) {
  const s = state.settings;
  root.innerHTML = `<div class="topbar"><a class="icon-btn" href="#/more" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">الإعدادات</h1></div>
    <div class="section-title"><h2>القراءة</h2></div>
    <div class="card">
      <div class="row between"><span class="small">حجم خط المصحف</span><span class="muted small">${AR(Math.round(s.fontScale * 100))}%</span></div>
      <input type="range" min="0.8" max="1.6" step="0.05" value="${s.fontScale}" id="fs" style="width:100%;margin-top:10px;accent-color:var(--green-3)">
      <div class="divider"></div>
      <div class="row between"><span class="small">القارئ</span></div>
      <select id="reciter" style="width:100%;margin-top:8px;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit">
        ${RECITERS.map((r) => `<option value="${r.id}" ${r.id === s.reciter ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
      </select>
      <p class="muted tiny" style="margin-top:8px">نص القرآن والتفسير والأذكار والأحاديث محفوظة على جهازك بعد أول زيارة.</p>
    </div>

    <div class="section-title"><h2>المظهر</h2></div>
    <div class="card">
      <div class="chips" id="theme">
        ${[['auto', 'تلقائي'], ['light', 'نهاري'], ['dark', 'ليلي']].map(([v, l]) => `<button class="chip" data-theme="${v}" aria-pressed="${s.theme === v}">${l}</button>`).join('')}
      </div>
    </div>

    <div class="section-title"><h2>الصلاة</h2></div>
    <div class="list">
      <button class="list-item" id="city"><span class="grow"><span class="t">المدينة</span><span class="s">${esc(s.city.name)} · ${esc(s.city.country)}</span></span><span class="chev">${ICON.chev}</span></button>
      <button class="list-item" id="method"><span class="grow"><span class="t">طريقة الحساب</span><span class="s">${esc((METHODS[s.method] || METHODS.egypt).name)}</span></span><span class="chev">${ICON.chev}</span></button>
    </div>

    <div class="section-title"><h2>البيانات</h2></div>
    <div class="list">
      <button class="list-item" id="wipe"><span class="num-badge">${ICON.trash}</span><span class="grow"><span class="t">مسح كل البيانات</span><span class="s">العلامات، الختمة، السجل، التسبيح</span></span></button>
    </div>
    <p class="footer-note">الإعدادات محفوظة على جهازك فقط.</p>`;

  $('#fs').oninput = (e) => {
    state.settings.fontScale = +e.target.value; save(); applyTheme();
    $('.muted.small', e.target.parentElement) && null;
  };
  $('#reciter').onchange = (e) => { state.settings.reciter = e.target.value; save(true); toast('تم تغيير القارئ'); };
  $('#theme').onclick = (e) => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    state.settings.theme = b.dataset.theme; save(true); applyTheme(); viewSettings(root);
  };
  $('#city').onclick = cityPicker;
  $('#method').onclick = methodPicker;
  $('#wipe').onclick = () => {
    const sh = openSheet(`<h3>مسح كل البيانات؟</h3><p class="muted small">ستُحذف العلامات والختمة وسجل الصلوات والتسبيح والإعدادات من هذا الجهاز. لا يمكن التراجع.</p>
      <button class="opt" id="yes" style="color:#b3261e">${ICON.trash}<span>امسح الكل</span></button>
      <button class="opt" data-close="1">إلغاء</button>`);
    $('#yes', sh).onclick = () => {
      localStorage.removeItem(KEY); state = structuredClone(DEFAULTS); save(true);
      closeSheet(); applyTheme(); toast('مُسحت البيانات'); location.hash = '#/'; route();
    };
  };
}

/* ---------- install ---------- */
function viewInstall(root) {
  const ios = isIOS();
  root.innerHTML = `<div class="topbar"><a class="icon-btn" href="#/more" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">تثبيت «ونس»</h1></div>
    <div class="card">
      <b style="font-size:15px">آيفون / آيباد (سفاري)</b>
      <ol class="muted small" style="padding-inline-start:20px;margin-top:8px;line-height:2">
        <li>افتح الموقع في متصفح <b>سفاري</b> (ليس كروم).</li>
        <li>اضغط زر المشاركة <b>⎋</b> في الأسفل.</li>
        <li>اختر <b>إضافة إلى الشاشة الرئيسية</b>.</li>
        <li>افتح «ونس» من الأيقونة — سيعمل كتطبيق مستقل.</li>
      </ol>
      <p class="muted tiny" style="margin-top:8px">تنبيهات الصلاة على الآيفون تحتاج iOS 16.4 أو أحدث وبعد التثبيت على الشاشة الرئيسية.</p>
    </div>
    <div class="card" style="margin-top:12px">
      <b style="font-size:15px">أندرويد (كروم)</b>
      <p class="muted small" style="margin-top:8px">افتح القائمة (⋮) ثم <b>تثبيت التطبيق</b> أو <b>إضافة إلى الشاشة الرئيسية</b>.</p>
      <a class="btn sm" data-ga="download_apk" style="margin-top:10px;display:inline-block" href="https://github.com/lil-v7med/wanas-releases/releases/latest/download/wanas.apk" rel="noopener">تحميل نسخة أندرويد (APK)</a>
    </div>
    <div class="card" style="margin-top:12px">
      <b style="font-size:15px">الكمبيوتر</b>
      <p class="muted small" style="margin-top:8px">من شريط العنوان اضغط أيقونة التثبيت، أو من قائمة المتصفح اختر <b>تثبيت</b>. يعمل «ونس» في أي متصفح حديث.</p>
    </div>
    <div class="notice" style="margin-top:14px">${ICON.info}<div>بعد أول زيارة يُحفظ المصحف والأذكار والأحاديث على جهازك، فيعمل التطبيق دون إنترنت.</div></div>`;
}
