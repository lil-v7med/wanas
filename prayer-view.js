/* ونس — prayer screen, qibla, city & method pickers */
'use strict';

const PRAYER_IDS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

function viewPrayer(root) {
  const now = new Date();
  const city = state.settings.city;
  const t = timesFor(now);
  const np = nextPrayer(now);
  const log = state.prayers[todayKey(now)] || {};
  const method = METHODS[state.settings.method] || METHODS.egypt;
  const notifSupported = 'Notification' in window;

  root.innerHTML = `
    <div class="topbar">
      <div class="brand"><div class="brand-mark">${ICON.clock}</div><div class="brand-text"><b>مواقيت الصلاة</b><span>${esc(city.name)} · ${esc(city.country)}</span></div></div>
      <span class="spacer"></span>
      <button class="icon-btn" id="pick-city" aria-label="تغيير المدينة">${ICON.pin}</button>
    </div>

    <section class="hero">
      <div class="eyebrow">القادمة${np.tomorrow ? ' · غدًا' : ''}</div>
      <h1>${esc(np.name)}</h1>
      <div class="time">${fmtMinutes(np.minutes)}</div>
      <div class="countdown" id="pcd">${humanDuration(np.at - now)}</div>
      <div class="hero-actions">
        <button id="p-adhan">تشغيل الأذان</button>
        <button id="p-qibla">القبلة</button>
      </div>
    </section>

    <div class="list" style="margin-top:14px">
      ${PRAYER_IDS.map((id) => {
        const meta = PRAYERS.find((p) => p.id === id);
        const isNext = id === np.id && !np.tomorrow;
        return `<div class="list-item" style="${isNext ? 'background:color-mix(in srgb,var(--green-3) 8%,transparent)' : ''}">
          <span class="num-badge">${ICON[meta.icon]}</span>
          <span class="grow"><span class="t">${meta.name}</span><span class="s">${id === 'sunrise' ? 'لا تُصلّى' : isNext ? 'الصلاة القادمة' : ''}</span></span>
          <span style="font-variant-numeric:tabular-nums;font-weight:600">${fmtMinutes(t[id])}</span>
          ${id === 'sunrise' ? '<span style="width:22px"></span>' : `<button class="check" data-log="${id}" aria-checked="${!!log[id]}" aria-label="صليت">${log[id] ? ICON.check : ''}</button>`}
        </div>`;
      }).join('')}
    </div>

    <div class="row between" style="margin-top:10px">
      <span class="muted tiny">${esc(method.name)} · العصر ${state.settings.asr === 'hanafi' ? 'حنفي' : 'شافعي'}</span>
      <button class="btn ghost sm" id="pick-method">تغيير الحساب</button>
    </div>

    <div class="section-title"><h2>التنبيهات</h2></div>
    <div class="card">
      ${notifSupported ? `
        <div class="row between"><div><b style="font-size:14.5px">تنبيه وقت الصلاة</b>
          <div class="muted tiny">${state.settings.notify ? 'مفعّل على هذا الجهاز' : 'غير مفعّل'}</div></div>
          <button class="btn sm ${state.settings.notify ? 'ghost' : ''}" id="notif">${state.settings.notify ? 'مفعّل' : 'تفعيل'}</button>
        </div>` : `<p class="muted small">متصفحك لا يدعم التنبيهات.</p>`}
      <div class="divider"></div>
      <label class="row between" style="cursor:pointer"><span class="small">تشغيل الأذان داخل التطبيق</span>
        <input type="checkbox" id="adhan-on" ${state.settings.adhanOn ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--green-3)"></label>
      <p class="muted tiny" style="margin-top:10px">على الآيفون يعمل التنبيه في تطبيق الويب بعد iOS 16.4 وبعد إضافة «ونس» إلى الشاشة الرئيسية. الأذان يُشغّل داخل التطبيق فقط، ولا يعمل والتطبيق مغلق أو الشاشة مقفلة — هذا قيد نظام آبل على تطبيقات الويب.</p>
    </div>

    <div class="section-title"><h2>سجل الصلوات</h2></div>
    <div class="card">
      <div class="row between"><span class="small">اليوم · ${longDate(now)}</span><span class="muted tiny">${AR(PRAYER_IDS.filter((p) => p !== 'sunrise' && log[p]).length)} من ٥</span></div>
      <div class="progress" style="margin-top:10px"><i style="width:${(PRAYER_IDS.filter((p) => p !== 'sunrise' && log[p]).length / 5) * 100}%"></i></div>
      <p class="muted tiny" style="margin-top:10px">علّم الصلوات من القائمة أعلاه. يُحفظ السجل على جهازك فقط.</p>
    </div>

    <p class="footer-note">تُحسب المواقيت على جهازك من إحداثيات ${esc(city.name)} — بلا إرسال موقعك لأي خادم.</p>`;

  $('#pick-city')?.addEventListener('click', cityPicker);
  $('#pick-method')?.addEventListener('click', methodPicker);
  $('#p-adhan')?.addEventListener('click', playAdhan);
  $('#p-qibla')?.addEventListener('click', () => { location.hash = '#/qibla'; });
  $('#notif')?.addEventListener('click', async () => { await enableNotifications(); viewPrayer(root); });
  $('#adhan-on')?.addEventListener('change', (e) => { state.settings.adhanOn = e.target.checked; save(true); });
  root.querySelector('.list')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-log]');
    if (!b) return;
    const k = todayKey(new Date());
    state.prayers[k] = state.prayers[k] || {};
    state.prayers[k][b.dataset.log] = !state.prayers[k][b.dataset.log];
    save(true); haptic(); viewPrayer(root);
  });

  clearInterval(window.__pTimer);
  window.__pTimer = setInterval(() => {
    const el = $('#pcd');
    if (!el) return clearInterval(window.__pTimer);
    el.textContent = humanDuration(nextPrayer(new Date()).at - new Date());
  }, 30000);
}

function cityPicker() {
  const sh = openSheet(`<h3>المدينة</h3>
    <div class="search">${ICON.search}<input id="city-q" placeholder="ابحث…" autocomplete="off"></div>
    <button class="opt" data-gps="1">${ICON.pin}<span>استخدم موقعي الحالي</span></button>
    <div id="city-list" style="max-height:52dvh;overflow:auto"></div>`);
  const paint = (q = '') => {
    const list = CITIES.filter((c) => !q || norm(c.name).includes(norm(q)) || norm(c.country).includes(norm(q)));
    $('#city-list').innerHTML = list.map((c) => `<button class="opt" data-city='${esc(JSON.stringify(c))}'>
      <span class="grow"><b style="font-size:14.5px">${esc(c.name)}</b><div class="muted tiny">${esc(c.country)}</div></span>
      ${c.name === state.settings.city.name ? ICON.check : ''}</button>`).join('') || '<p class="muted small" style="padding:12px">لا نتائج</p>';
  };
  paint();
  $('#city-q').addEventListener('input', (e) => paint(e.target.value));
  sh.addEventListener('click', (e) => {
    const c = e.target.closest('[data-city]');
    const g = e.target.closest('[data-gps]');
    if (c) {
      state.settings.city = JSON.parse(c.dataset.city); save(true); closeSheet();
      toast(`المدينة: ${state.settings.city.name}`); route();
    }
    if (g) {
      if (!navigator.geolocation) return toast('لا يدعم المتصفح تحديد الموقع');
      toast('جارٍ تحديد موقعك…');
      navigator.geolocation.getCurrentPosition((pos) => {
        state.settings.city = {
          name: 'موقعي', country: 'GPS', lat: +pos.coords.latitude.toFixed(4), lng: +pos.coords.longitude.toFixed(4),
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo',
        };
        save(true); closeSheet(); toast('تم تحديد موقعك'); route();
      }, () => toast('تعذّر تحديد الموقع — اختر مدينة'), { timeout: 12000 });
    }
  });
}

function methodPicker() {
  const sh = openSheet(`<h3>طريقة الحساب</h3>
    ${Object.entries(METHODS).map(([id, m]) => `<button class="opt" data-m="${id}"><span class="grow">${esc(m.name)}</span>${state.settings.method === id ? ICON.check : ''}</button>`).join('')}
    <h3 style="margin-top:16px">مذهب العصر</h3>
    <button class="opt" data-asr="shafi"><span class="grow">شافعي (الظل مثل الشيء)</span>${state.settings.asr === 'shafi' ? ICON.check : ''}</button>
    <button class="opt" data-asr="hanafi"><span class="grow">حنفي (الظل مثلا الشيء)</span>${state.settings.asr === 'hanafi' ? ICON.check : ''}</button>`);
  sh.addEventListener('click', (e) => {
    const m = e.target.closest('[data-m]');
    const a = e.target.closest('[data-asr]');
    if (m) { state.settings.method = m.dataset.m; save(true); closeSheet(); route(); }
    if (a) { state.settings.asr = a.dataset.asr; save(true); closeSheet(); route(); }
  });
}

/* ---------- qibla ---------- */
let qiblaHeadingHandler = null;
function viewQibla(root) {
  const city = state.settings.city;
  const bearing = qiblaBearing(city.lat, city.lng);
  root.innerHTML = `
    <div class="topbar"><a class="icon-btn" href="#/prayer" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">اتجاه القبلة</h1></div>
    <div class="card">
      <div class="row between"><span class="small">من ${esc(city.name)}</span><b style="font-variant-numeric:tabular-nums">${AR(Math.round(bearing))}°</b></div>
      <div class="compass" id="compass">
        <div class="dial" id="dial"></div>
        <div class="kaaba">🕋</div>
        <div class="needle" id="needle"></div>
        <div class="hub"></div>
      </div>
      <div class="row" style="justify-content:center;margin-top:8px">
        <button class="btn sm" id="enable-compass">تشغيل البوصلة</button>
      </div>
      <p class="muted tiny" style="margin-top:12px;text-align:center">${AR(Math.round(bearing))} درجة من الشمال (باتجاه عقارب الساعة). إن لم تعمل البوصلة، وجّه هاتفك بحسب الرقم.</p>
    </div>
    <div class="notice" style="margin-top:14px">${ICON.info}<div><b>دقة البوصلة</b> تعتمد على مغناطيسية الهاتف. أبعِد الهاتف عن المعادن، وتأكد من معايرته بحركة رقم ٨.</div></div>`;

  // dial ticks
  const dial = $('#dial');
  ['ش', 'ق', 'ج', 'غ'].forEach((lab, i) => {
    const d = document.createElement('span');
    d.className = 'deg';
    d.textContent = lab;
    const ang = (i * 90 * Math.PI) / 180;
    d.style.left = `${50 + 41 * Math.sin(ang)}%`;
    d.style.top = `${50 - 41 * Math.cos(ang)}%`;
    dial.appendChild(d);
  });
  for (let a = 0; a < 360; a += 30) {
    if (a % 90 === 0) continue;
    const d = document.createElement('span');
    d.className = 'deg';
    d.style.cssText = `left:${50 + 41 * Math.sin((a * Math.PI) / 180)}%;top:${50 - 41 * Math.cos((a * Math.PI) / 180)}%;width:1px;height:6px;background:var(--line-2)`;
    dial.appendChild(d);
  }
  const needle = $('#needle');
  needle.style.transform = `translate(-50%,-100%) rotate(${bearing}deg)`;

  $('#enable-compass').onclick = async () => {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') return toast('لم يُسمح بالبوصلة');
      }
      if (!('DeviceOrientationEvent' in window)) return toast('لا يوجد مستشعر اتجاه في هذا الجهاز');
      if (qiblaHeadingHandler) window.removeEventListener('deviceorientationabsolute', qiblaHeadingHandler);
      qiblaHeadingHandler = (ev) => {
        const heading = ev.webkitCompassHeading != null ? ev.webkitCompassHeading : (ev.alpha != null ? 360 - ev.alpha : null);
        if (heading == null) return;
        needle.style.transform = `translate(-50%,-100%) rotate(${bearing - heading}deg)`;
      };
      window.addEventListener('deviceorientationabsolute', qiblaHeadingHandler, true);
      window.addEventListener('deviceorientation', qiblaHeadingHandler, true);
      toast('البوصلة تعمل — حرّك الهاتف');
    } catch {
      toast('تعذّر تشغيل البوصلة');
    }
  };
}
