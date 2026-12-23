/* ونس — home screen (نفس ترتيب شاشة التطبيق) */
'use strict';

async function viewHome(root) {
  const now = new Date();
  const np = nextPrayer(now);
  const t = np.times;
  const lr = state.lastRead;
  const su = lr ? suraByNum(lr.s) : null;
  const doneCount = (state.khatma.done || []).length;
  let aod = { s: 0, a: 0, text: '', label: '' };
  const strip = PRAYERS.filter((p) => p.id !== 'sunrise').map((p) => `
      <div class="t${np.id === p.id ? ' on' : ''}"><b>${fmtMinutes(t[p.id])}</b>${p.name}</div>`).join('');

  root.innerHTML = `
    <header class="app-header">
      <div class="row between">
        <div class="brand">
          <div class="brand-mark"><img src="icon-192.png" alt="ونس" width="38" height="38"></div>
          <div class="brand-text"><b>${greeting()}</b><span>${longDate(now)} · ${hijri(now)}</span></div>
        </div>
        <button class="icon-btn" id="theme-toggle" aria-label="الوضع الليلي">${ICON.moon}</button>
      </div>
    </header>

    <section class="hero">
      <div class="row between">
        <span class="eyebrow">${ICON.clock.replace('<svg', '<svg style="width:14px;height:14px"')} الصلاة القادمة${np.tomorrow ? ' · غدًا' : ''}</span>
        <span class="loc" style="margin:0">${ICON.pin.replace('<svg', '<svg style="width:13px;height:13px"')} ${esc(state.settings.city.name)}</span>
      </div>
      <h1 style="margin-top:6px">${esc(np.name)}</h1>
      <div class="time">${fmtMinutes(np.minutes)}</div>
      <div class="countdown" id="cd">${humanDuration(np.at - now)}</div>
      <div class="times">${strip}</div>
      <div class="hero-actions">
        <button id="open-prayer">مواقيت اليوم</button>
        <button id="open-qibla">القبلة</button>
        <button id="open-adhan">الأذان</button>
      </div>
    </section>

    <div class="section-title"><h2>أذكار اليوم</h2><a class="more" href="#/azkar">كل الأذكار ›</a></div>
    <div class="quick">
      <a href="#/azkar/morning"><span class="ico">${ICON.sun}</span>أذكار الصباح</a>
      <a href="#/azkar/evening"><span class="ico">${ICON.moon}</span>أذكار المساء</a>
      <a href="#/azkar/sleep"><span class="ico">${ICON.bed}</span>أذكار النوم</a>
    </div>

    <div class="section-title"><h2>القرآن والختمة</h2><a class="more" href="#/khatma">الختمة ›</a></div>
    <a class="card" href="${su ? `#/sura/${lr.s}?a=${lr.a}` : '#/quran'}" style="display:block;color:inherit">
      <div class="row between">
        <div class="row" style="gap:10px;min-width:0">
          ${su ? `<span class="num-badge orn">${AR(lr.s)}</span>` : `<span class="ico" style="width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:var(--primary-soft);color:var(--primary)">${ICON.book}</span>`}
          <div class="grow" style="min-width:0">
            <div style="font-family:var(--serif);font-size:17px;font-weight:700">${su ? 'سورة ' + esc(su.name) : 'ابدأ القراءة'}</div>
            <div class="muted tiny">${su ? `الآية ${AR(lr.a)} · ${AR(su.ayahs.length)} آية` : 'المصحف كامل يعمل بدون إنترنت'}</div>
          </div>
        </div>
        <span class="btn sm">${su ? 'أكمل' : 'افتح'}</span>
      </div>
      <div class="row between" style="margin-top:12px"><span class="muted tiny">الختمة</span><span class="muted tiny">${AR(doneCount)} من ١١٤ سورة</span></div>
      <div class="progress" style="margin-top:6px"><i style="width:${(doneCount / 114) * 100}%"></i></div>
    </a>

    <div class="section-title"><h2>آية اليوم</h2><a class="more" id="aod-link" href="#/quran">السياق ›</a></div>
    <div class="card" id="aod">
      <p class="aod-text" style="font-family:var(--quran);font-size:21px;line-height:2.1;color:var(--ink);min-height:1.6em"></p>
      <div class="row between" style="margin-top:10px">
        <span class="muted tiny aod-label"></span>
        <button class="btn ghost sm" id="aod-tafsir">التفسير</button>
      </div>
    </div>

    <div class="section-title"><h2>أدواتك</h2></div>
    <div class="quick">
      <a href="#/quran"><span class="ico">${ICON.book}</span>القرآن</a>
      <a href="#/hadith"><span class="ico">${ICON.stories}</span>الأحاديث</a>
      <a href="#/tasbeeh"><span class="ico">${ICON.tap}</span>التسبيح</a>
      <a href="#/duas"><span class="ico">${ICON.moon}</span>الأدعية</a>
      <a href="#/names"><span class="ico">${ICON.star}</span>الأسماء</a>
      <a href="#/nawawi"><span class="ico">${ICON.stories}</span>النووية</a>
      <a href="#/qibla"><span class="ico">${ICON.compass}</span>القبلة</a>
      <a href="#/bookmarks"><span class="ico">${ICON.bookmark}</span>العلامات</a>
      <a href="#/more"><span class="ico">${ICON.grid}</span>المزيد</a>
    </div>

    <p class="footer-note">ونس · مجاني بلا إعلانات ولا حسابات<br>يعمل دون إنترنت بعد أول زيارة</p>`;

  ayahOfDay().then((v) => {
    aod = v;
    const box = $('#aod');
    if (box) {
      const t = box.querySelector('.aod-text');
      const l = box.querySelector('.aod-label');
      if (t) t.textContent = v.text;
      if (l) l.textContent = v.label;
    }
    const link = $('#aod-link');
    if (link && v.s) link.href = `#/sura/${v.s}?a=${v.a}`;
  }).catch(() => {});

  const tick = () => {
    const el = $('#cd');
    if (!el) return;
    el.textContent = humanDuration(nextPrayer(new Date()).at - new Date());
  };
  clearInterval(window.__cdTimer);
  window.__cdTimer = setInterval(tick, 30000);

  $('#theme-toggle')?.addEventListener('click', () => {
    const order = ['auto', 'light', 'dark'];
    state.settings.theme = order[(order.indexOf(state.settings.theme) + 1) % 3];
    save(true); applyTheme();
    toast({ auto: 'الوضع التلقائي', light: 'الوضع النهاري', dark: 'الوضع الليلي' }[state.settings.theme]);
    $('#theme-toggle').innerHTML = state.settings.theme === 'dark' ? ICON.sun : ICON.moon;
  });
  $('#open-prayer')?.addEventListener('click', () => { location.hash = '#/prayer'; });
  $('#open-qibla')?.addEventListener('click', () => { location.hash = '#/qibla'; });
  $('#open-adhan')?.addEventListener('click', playAdhan);
  $('#aod-tafsir')?.addEventListener('click', (e) => { e.stopPropagation(); ayahSheet(aod.s, aod.a, aod.text); });
  $('#aod')?.addEventListener('click', (e) => {
    if (e.target.id === 'aod-tafsir') return;
    location.hash = `#/sura/${aod.s}?a=${aod.a}`;
  });
}
