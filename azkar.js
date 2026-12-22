/* ونس — azkar, duas, names, hadith, nawawi, tasbeeh */
'use strict';

const DATA_CACHE = {};
async function getData(name) {
  if (DATA_CACHE[name]) return DATA_CACHE[name];
  const r = await fetch(`${name}.json`);
  if (!r.ok) throw new Error(name);
  DATA_CACHE[name] = await r.json();
  return DATA_CACHE[name];
}

/* ---------- azkar ---------- */
async function viewAzkar(root) {
  root.innerHTML = `
    <div class="topbar"><div class="brand"><div class="brand-mark">${ICON.beads}</div><div class="brand-text"><b>الأذكار</b><span>حصن المسلم · ٢١ قسمًا</span></div></div></div>
    <div class="search">${ICON.search}<input id="az" type="search" placeholder="ابحث في الأذكار…" enterkeyhint="search"></div>
    <div class="list" id="azlist"><div style="padding:16px" class="muted small">جارٍ التحميل…</div></div>`;
  let data;
  try { data = await getData('azkar'); }
  catch { $('#azlist').innerHTML = `<div style="padding:16px" class="muted small">تعذّر تحميل الأذكار.</div>`; return; }
  const paint = (q = '') => {
    const cats = data.cats.filter((c) => !q || norm(c.name).includes(norm(q)) || c.items.some((it) => norm(it.t).includes(norm(q))));
    $('#azlist').innerHTML = cats.map((c, i) => `
      <a class="list-item" href="#/azkar/${c.id}">
        <span class="num-badge">${AR(data.cats.indexOf(c) + 1)}</span>
        <span class="grow"><span class="t">${esc(c.name)}</span><span class="s">${AR(c.items.length)} ذكر</span></span>
        <span class="chev">${ICON.chev}</span>
      </a>`).join('') || `<div style="padding:16px" class="muted small">لا توجد نتائج</div>`;
  };
  paint();
  $('#az').addEventListener('input', (e) => paint(e.target.value));
}

async function viewAzkarCat(root, arg) {
  root.innerHTML = `<div class="reader-head"><div class="row">
      <a class="icon-btn" href="#/azkar" aria-label="رجوع">${ICON.back}</a>
      <div class="title" id="ct">…<small>اضغط الذكر لعدّه</small></div>
      <button class="icon-btn" id="reset-cat" aria-label="إعادة">↺</button>
    </div></div><div id="items" class="stack"><div class="muted small">جارٍ التحميل…</div></div>`;
  let data;
  try { data = await getData('azkar'); }
  catch { $('#items').innerHTML = `<div class="card muted small">تعذّر تحميل الأذكار.</div>`; return; }
  const cat = data.cats.find((c) => c.id === arg || c.name === arg);
  if (!cat) { $('#items').innerHTML = `<div class="card">القسم غير موجود.</div>`; return; }
  $('#ct').innerHTML = `${esc(cat.name)}<small>${esc(cat.sub || 'اضغط الذكر لعدّه')}</small>`;
  const paint = () => {
    $('#items').innerHTML = cat.items.map((it, i) => {
      const n = state.azkarDone[`${cat.id}#${i}`] || 0;
      const done = n >= it.c;
      const quranic = /[ۚۖۗۘۙۛ﴿﴾{}]/.test(it.t);
      return `<div class="zikr ${done ? 'done' : ''}">
        <div class="body ${quranic ? 'quranic' : ''}">${esc(it.t)}</div>
        ${it.f ? `<div class="muted tiny">${esc(it.f)}</div>` : ''}
        <div class="zikr-foot">
          <button class="counter-btn" data-count="${i}">${done ? ICON.check : ICON.plus}<b>${AR(n)}</b> / ${AR(it.c)}</button>
          ${it.s ? `<span class="muted tiny">${esc(it.s)}</span>` : ''}
        </div>
      </div>`;
    }).join('');
  };
  paint();
  $('#items').addEventListener('click', (e) => {
    const b = e.target.closest('[data-count]');
    if (!b) return;
    const i = +b.dataset.count;
    const key = `${cat.id}#${i}`;
    state.azkarDone[key] = (state.azkarDone[key] || 0) + 1;
    save(); haptic();
    if (state.azkarDone[key] >= cat.items[i].c) toast('تمّ الذكر');
    paint();
  });
  $('#reset-cat')?.addEventListener('click', () => {
    cat.items.forEach((_, i) => delete state.azkarDone[`${cat.id}#${i}`]);
    save(true); paint(); toast('أُعيد العدّ');
  });
}

/* ---------- duas ---------- */
async function viewDuas(root) {
  root.innerHTML = `<div class="topbar"><div class="brand"><div class="brand-mark">${ICON.moon}</div><div class="brand-text"><b>الأدعية</b><span>أدعية قرآنية ونبوية</span></div></div></div>
    <div class="search">${ICON.search}<input id="dq" type="search" placeholder="ابحث في الأدعية…" enterkeyhint="search"></div>
    <div id="dlist"><div class="muted small">جارٍ التحميل…</div></div>`;
  let data;
  try { data = await getData('duas'); } catch { $('#dlist').innerHTML = '<div class="card muted small">تعذّر التحميل.</div>'; return; }
  const paint = (q = '') => {
    const items = data.filter((d) => !q || norm(d.title).includes(norm(q)) || norm(d.t).includes(norm(q)) || norm(d.cat).includes(norm(q)));
    const cats = [...new Set(items.map((d) => d.cat))];
    $('#dlist').innerHTML = cats.map((c) => `
      <div class="section-title"><h2>${esc(c)}</h2></div>
      <div class="list">${items.filter((d) => d.cat === c).map((d) => `
        <button class="list-item" data-dua="${esc(d.id)}">
          <span class="grow"><span class="t">${esc(d.title)}</span><span class="s">${esc(d.src || '')}</span></span>
          <span class="chev">${ICON.chev}</span>
        </button>`).join('')}</div>`).join('') || '<p class="muted small">لا نتائج</p>';
  };
  paint();
  $('#dq').addEventListener('input', (e) => paint(e.target.value));
  $('#dlist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-dua]');
    if (!b) return;
    const d = data.find((x) => x.id === b.dataset.dua);
    if (!d) return;
    openSheet(`<h3>${esc(d.title)}</h3>
      <p class="tafsir" style="font-family:'Amiri Quran',serif;font-size:20px;line-height:2.1">${esc(d.t)}</p>
      ${d.note ? `<p class="muted small" style="margin-top:10px">${esc(d.note)}</p>` : ''}
      ${d.src ? `<p class="muted tiny" style="margin-top:8px">${esc(d.src)}</p>` : ''}
      <button class="opt" id="copy-dua">${ICON.copy}<span>نسخ الدعاء</span></button>`);
    $('#copy-dua').onclick = async () => {
      try { await navigator.clipboard.writeText(`${d.t}\n\n${d.src || ''}`); toast('نُسخ الدعاء'); } catch { toast('تعذّر النسخ'); }
    };
  });
}

/* ---------- names ---------- */
async function viewNames(root) {
  root.innerHTML = `<div class="topbar"><div class="brand"><div class="brand-mark">${ICON.star}</div><div class="brand-text"><b>أسماء الله الحسنى</b><span>٩٩ اسمًا مع المعاني</span></div></div></div>
    <div class="search">${ICON.search}<input id="nm" type="search" placeholder="ابحث في الأسماء…" enterkeyhint="search"></div>
    <div id="nlist" class="stack"><div class="muted small">جارٍ التحميل…</div></div>`;
  let data;
  try { data = await getData('names'); } catch { $('#nlist').innerHTML = '<div class="card muted small">تعذّر التحميل.</div>'; return; }
  const paint = (q = '') => {
    const items = data.filter((n) => !q || norm(n.name).includes(norm(q)) || norm(n.m).includes(norm(q)));
    $('#nlist').innerHTML = `<div class="grid c3">${items.map((n) => `
      <button class="card tight" data-name="${n.n}" style="text-align:center;padding:14px 6px">
        <div style="font-family:'Amiri Quran',serif;font-size:21px;color:var(--green-2)">${esc(n.name)}</div>
        <div class="muted tiny">${AR(n.n)}</div>
      </button>`).join('')}</div>` || '<p class="muted small">لا نتائج</p>';
  };
  paint();
  $('#nm').addEventListener('input', (e) => paint(e.target.value));
  $('#nlist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-name]');
    if (!b) return;
    const n = data.find((x) => String(x.n) === b.dataset.name);
    if (!n) return;
    openSheet(`<h3 style="font-family:'Amiri Quran',serif;font-size:26px;text-align:center;color:var(--green-2)">${esc(n.name)}</h3>
      <p class="tafsir">${esc(n.m)}</p>
      ${n.e ? `<p class="muted tiny" style="margin-top:10px">${esc(n.e)}</p>` : ''}`);
  });
}

/* ---------- hadith ---------- */
async function viewHadith(root, arg) {
  if (arg) return viewHadithItem(root, arg);
  root.innerHTML = `<div class="topbar"><a class="icon-btn" href="#/more" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">الأحاديث</h1></div>
    <div class="search">${ICON.search}<input id="hs" type="search" placeholder="ابحث في المتون…" enterkeyhint="search"></div>
    <div class="chips" id="hchips"></div>
    <div class="list" id="hlist" style="margin-top:10px"><div style="padding:16px" class="muted small">جارٍ التحميل…</div></div>`;
  let data;
  try { data = await getData('hadith'); } catch { $('#hlist').innerHTML = '<div style="padding:16px" class="muted small">تعذّر التحميل.</div>'; return; }
  let cat = 'الكل';
  const cats = ['الكل', ...new Set(data.map((h) => h.cat))];
  $('#hchips').innerHTML = cats.map((c) => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join('');
  const paint = () => {
    const q = norm($('#hs').value || '');
    const items = data.filter((h) => (cat === 'الكل' || h.cat === cat) && (!q || norm(h.t).includes(q) || norm(h.title).includes(q)));
    $('#hlist').innerHTML = items.map((h) => `
      <a class="list-item" href="#/hadith/${h.id}">
        <span class="grow"><span class="t">${esc(h.title)}</span><span class="s">${esc(h.narr)}</span></span>
        <span class="chev">${ICON.chev}</span>
      </a>`).join('') || `<div style="padding:16px" class="muted small">لا توجد نتائج</div>`;
  };
  paint();
  $('#hs').addEventListener('input', paint);
  $('#hchips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    cat = b.dataset.cat;
    $$('#hchips .chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    paint();
  });
}

async function viewHadithItem(root, id) {
  root.innerHTML = `<div class="topbar"><a class="icon-btn" href="#/hadith" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">حديث</h1></div><div class="muted small">جارٍ التحميل…</div>`;
  let data;
  try { data = await getData('hadith'); } catch { root.innerHTML = '<div class="card">تعذّر التحميل.</div>'; return; }
  const h = data.find((x) => x.id === id);
  if (!h) { root.innerHTML = '<div class="card">الحديث غير موجود.</div>'; return; }
  const fav = state.hadithFavs.includes(h.id);
  root.innerHTML = `<div class="topbar">
      <a class="icon-btn" href="#/hadith" aria-label="رجوع">${ICON.back}</a>
      <h1 style="font-size:17px;flex:1;min-width:0">${esc(h.title)}</h1>
      <button class="icon-btn" id="fav" aria-label="مفضلة" style="${fav ? 'color:var(--gold)' : ''}">${ICON.star}</button>
      <button class="icon-btn" id="share" aria-label="مشاركة">${ICON.share}</button>
    </div>
    <div class="card"><div class="muted tiny" style="margin-bottom:8px">${esc(h.cat)}</div>
      <p class="hadith-text">${esc(h.t)}</p>
      <div class="divider"></div>
      <p class="muted small">${esc(h.narr)}</p>
      ${h.src ? `<p class="muted tiny" style="margin-top:6px">${esc(h.src)}${h.grade ? ' · ' + esc(h.grade) : ''}</p>` : ''}
    </div>
    ${h.exp ? `<div class="section-title"><h2>الشرح</h2></div><div class="card"><p class="tafsir">${esc(h.exp)}</p></div>` : ''}
    <p class="footer-note">اضغط النجمة لحفظه في المفضلة</p>`;
  $('#fav').onclick = () => {
    const i = state.hadithFavs.indexOf(h.id);
    if (i >= 0) state.hadithFavs.splice(i, 1); else state.hadithFavs.push(h.id);
    save(); $('#fav').style.color = i >= 0 ? '' : 'var(--gold)';
    toast(i >= 0 ? 'أُزيل من المفضلة' : 'أُضيف للمفضلة');
  };
  $('#share').onclick = async () => {
    const text = `${h.title}\n\n${h.t}\n\n${h.narr}${h.src ? '\n' + h.src : ''}\n— ونس`;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch {} }
    try { await navigator.clipboard.writeText(text); toast('نُسخ الحديث'); } catch { toast('تعذّرت المشاركة'); }
  };
}

/* ---------- nawawi 40 ---------- */
async function viewNawawi(root) {
  root.innerHTML = `<div class="topbar"><a class="icon-btn" href="#/more" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">الأربعون النووية</h1></div>
    <div class="list" id="nw"><div style="padding:16px" class="muted small">جارٍ التحميل…</div></div>`;
  let data;
  try { data = await getData('nawawi'); } catch { $('#nw').innerHTML = '<div style="padding:16px" class="muted small">تعذّر التحميل.</div>'; return; }
  $('#nw').innerHTML = data.map((h) => `
    <button class="list-item" data-nw="${h.n}">
      <span class="num-badge">${AR(h.n)}</span>
      <span class="grow"><span class="t">${esc(h.title)}</span><span class="s">${esc(h.narr)}</span></span>
      <span class="chev">${ICON.chev}</span>
    </button>`).join('');
  $('#nw').addEventListener('click', (e) => {
    const b = e.target.closest('[data-nw]');
    if (!b) return;
    const h = data.find((x) => String(x.n) === b.dataset.nw);
    if (!h) return;
    openSheet(`<h3>الحديث ${AR(h.n)} — ${esc(h.title)}</h3>
      <p class="tafsir">${esc(h.sum)}</p>
      <p class="muted small" style="margin-top:10px">${esc(h.narr)}</p>
      <p class="muted tiny" style="margin-top:6px">${esc(h.src)}${h.grade ? ' · ' + esc(h.grade) : ''}</p>`);
  });
}

/* ---------- tasbeeh ---------- */
function viewTasbeeh(root) {
  const t = state.tasbeeh;
  root.innerHTML = `<div class="topbar"><a class="icon-btn" href="#/more" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">التسبيح</h1>
      <span class="spacer"></span><span class="muted small">المجموع ${AR(t.total || 0)}</span></div>
    <div class="tasbeeh-wrap">
      <button class="tasbeeh-tap" id="tap" aria-label="سبّح">
        <span class="n" id="count">${AR(t.count || 0)}</span>
        <span class="lbl">من ${AR(t.target || 33)}</span>
      </button>
      <div class="chips" id="targets">
        ${[33, 100, 1000].map((x) => `<button class="chip" data-target="${x}" aria-pressed="${t.target === x}">${AR(x)}</button>`).join('')}
      </div>
      <div class="row" style="gap:8px">
        <button class="btn ghost sm" id="reset">تصفير</button>
        <button class="btn sm" id="add33">+٣٣</button>
      </div>
      <p class="muted small" style="text-align:center;max-width:34ch">سبحان الله وبحمده، سبحان الله العظيم. يُحفظ العدّ على جهازك.</p>
    </div>`;
  const paint = () => {
    $('#count').textContent = AR(state.tasbeeh.count || 0);
    $('#count').parentElement.querySelector('.lbl').textContent = `من ${AR(state.tasbeeh.target || 33)}`;
  };
  $('#tap').onclick = () => {
    state.tasbeeh.count = (state.tasbeeh.count || 0) + 1;
    state.tasbeeh.total = (state.tasbeeh.total || 0) + 1;
    if (state.tasbeeh.count === state.tasbeeh.target) { haptic(40); toast('تمّ العدد، تقبّل الله'); }
    else haptic(10);
    save(); paint();
  };
  $('#targets').onclick = (e) => {
    const b = e.target.closest('[data-target]');
    if (!b) return;
    state.tasbeeh.target = +b.dataset.target; save(true); viewTasbeeh(root);
  };
  $('#reset').onclick = () => { state.tasbeeh.count = 0; save(true); paint(); toast('تم التصفير'); };
  $('#add33').onclick = () => { state.tasbeeh.count = (state.tasbeeh.count || 0) + 33; state.tasbeeh.total = (state.tasbeeh.total || 0) + 33; save(); paint(); };
}
