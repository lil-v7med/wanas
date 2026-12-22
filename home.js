/* ونس — home screen */
'use strict';

async function viewHome(root) {
  const now = new Date();
  const np = nextPrayer(now);
  const t = np.times;
  const lr = state.lastRead;
  const su = lr ? suraByNum(lr.s) : null;
  const doneCount = (state.khatma.done || []).length;
  const aod = await ayahOfDay();

  root.innerHTML = `
    <div class="topbar">
      <div class="brand"><div class="brand-mark"><img src="icon-192.png" alt="ونس" width="40" height="40"></div>
        <div class="brand-text"><b>${greeting()}</b><span>${longDate(now)} · ${hijri(now)}</span></div>
      </div>
      <span class="spacer"></span>
      <button class="icon-btn" id="theme-toggle" aria-label="الوضع الليلي">${ICON.moon}</button>
    </div>

    <section class="hero">
      <div class="eyebrow">الصلاة القادمة</div>
      <h1>${esc(np.name)}</h1>
      <div class="time">${fmtMinutes(np.minutes)}</div>
      <div class="countdown" id="cd">${humanDuration(np.at - now)}</div>
      <div class="loc">${ICON.pin.replace('<svg', '<svg style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:1.8"')} ${esc(state.settings.city.name)}${np.tomorrow ? ' · غدًا' : ''}</div>
      <div class="hero-actions">
        <button id="open-prayer">مواقيت اليوم</button>
        <button id="open-qibla">اتجاه القبلة</button>
        <button id="open-adhan">الأذان</button>
      </div>
    </section>

    <div class="section-title"><h2>متابعة</h2></div>
    ${su ? `<a class="card" href="#/sura/${lr.s}?a=${lr.a}" style="display:block;text-decoration:none;color:inherit">
        <div class="row between"><span class="eyebrow">أكمل من حيث توقفت</span><span class="small" style="color:var(--green-3)">متابعة ›</span></div>
        <div class="row" style="margin-top:8px">
          <span class="num-badge orn">${AR(lr.s)}</span>
          <div class="grow"><b style="font-size:15.5px">سورة ${esc(su.name)}</b><div class="muted tiny">الآية ${AR(lr.a)} · ${AR(su.ayahs.length)} آية</div></div>
        </div>
      </a>` : `<div class="card"><p class="muted small">ابدأ القراءة من المصحف، وسيحفظ «ونس» موضعك تلقائيًا.</p>
        <a class="btn sm" href="#/quran" style="margin-top:10px">افتح المصحف</a></div>`}

    <div class="section-title"><h2>أدواتك اليومية</h2></div>
    <div class="quick">
      <a href="#/quran">${`<span class="ico">${ICON.book}</span>`}المصحف</a>
      <a href="#/azkar">${`<span class="ico">${ICON.beads}</span>`}الأذكار</a>
      <a href="#/duas">${`<span class="ico">${ICON.moon}</span>`}الأدعية</a>
      <a href="#/qibla">${`<span class="ico">${ICON.compass}</span>`}القبلة</a>
      <a href="#/hadith">${`<span class="ico">${ICON.book}</span>`}الأحاديث</a>
      <a href="#/names">${`<span class="ico">${ICON.star}</span>`}الأسماء</a>
      <a href="#/khatma">${`<span class="ico">${ICON.check}</span>`}الختمة</a>
    </div>

    <div class="section-title"><h2>آية اليوم</h2><a class="more" href="#/sura/${aod.s}?a=${aod.a}">اقرأ السياق</a></div>
    <div class="card" id="aod">
      <p class="tafsir" style="font-family:'Amiri Quran',serif;font-size:21px;line-height:2.15;color:var(--ink)">${esc(aod.text)}</p>
      <div class="row between" style="margin-top:10px">
        <span class="muted small">${esc(aod.label)}</span>
        <button class="btn ghost sm" id="aod-tafsir">التفسير</button>
      </div>
    </div>

    <div class="section-title"><h2>الختمة</h2><a class="more" href="#/khatma">التفاصيل</a></div>
    <div class="card">
      <div class="row between"><span class="small">${AR(doneCount)} من ١١٤ سورة</span><span class="muted tiny">${Math.round((doneCount / 114) * 100)}%</span></div>
      <div class="progress" style="margin-top:10px"><i style="width:${(doneCount / 114) * 100}%"></i></div>
    </div>

    <p class="footer-note">ونس · مجاني بلا إعلانات ولا حسابات<br>يعمل دون إنترنت بعد أول زيارة</p>`;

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
  $('#aod-tafsir')?.addEventListener('click', () => ayahSheet(aod.s, aod.a, aod.text));
  $('#aod')?.addEventListener('click', (e) => {
    if (e.target.id === 'aod-tafsir') return;
    location.hash = `#/sura/${aod.s}?a=${aod.a}`;
  });
}
