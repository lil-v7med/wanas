/* ونس — Quran: data, reader, bookmarks, khatma, ayah audio */
'use strict';

const RECITERS = [
  { id: 'Minshawy_Murattal_128kbps', name: 'المنشاوي (مرتل)' },
  { id: 'Husary_128kbps', name: 'الحصري' },
  { id: 'Abdul_Basit_Murattal_192kbps', name: 'عبد الباسط (مرتل)' },
  { id: 'Alafasy_128kbps', name: 'مشاري العفاسي' },
  { id: 'Minshawy_Mujawwad_192kbps', name: 'المنشاوي (مجوّد)' },
];

const QURAN_CACHE = { data: null, loading: null, tafsir: null, tafsirLoading: null };

async function getQuran() {
  if (QURAN_CACHE.data) return QURAN_CACHE.data;
  if (!QURAN_CACHE.loading) {
    QURAN_CACHE.loading = fetch('quran.json')
      .then((r) => { if (!r.ok) throw new Error('quran ' + r.status); return r.json(); })
      .then((d) => { QURAN_CACHE.data = d; return d; })
      .catch((e) => { QURAN_CACHE.loading = null; throw e; });
  }
  return QURAN_CACHE.loading;
}

const norm = (s) => String(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ًٌٍَُِّْـ]/g, '').trim();

/* ---------- surah list ---------- */
async function viewQuran(root) {
  root.innerHTML = `
    <div class="topbar">
      <div class="brand"><div class="brand-mark">${ICON.book}</div><div class="brand-text"><b>المصحف</b><span>١١٤ سورة · ٦٢٣٦ آية · ٦٠٤ صفحات</span></div></div>
    </div>
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="ابحث عن سورة…" autocomplete="off" enterkeyhint="search"></div>
    <div class="chips" id="chips">
      <button class="chip" aria-pressed="true" data-tab="sura">السور</button>
      <button class="chip" aria-pressed="false" data-tab="juz">الأجزاء</button>
      <button class="chip" aria-pressed="false" data-tab="page">الصفحات</button>
    </div>
    <div id="qlist" class="list" style="margin-top:10px"><div style="padding:16px" class="muted small">جارٍ تحميل المصحف…</div></div>
    <p class="footer-note">الرسم العثماني من Tanzil.net · يُحفظ آخر موضع قراءة على جهازك</p>`;

  let tab = 'sura';
  let data;
  try {
    data = await getQuran();
  } catch {
    $('#qlist').innerHTML = `<div style="padding:16px" class="muted small">تعذّر تحميل المصحف. تحقّق من الاتصال ثم أعد المحاولة.</div>`;
    return;
  }
  const render = () => {
    const q = norm($('#q').value || '');
    const list = $('#qlist');
    if (tab === 'sura') {
      const rows = data.suras.filter((s) => !q || norm(s.name).includes(q) || String(s.n) === q || norm(s.tname).toLowerCase().includes(q.toLowerCase()));
      list.innerHTML = rows.map((s) => `
        <a class="list-item" href="#/sura/${s.n}">
          <span class="num-badge orn">${AR(s.n)}</span>
          <span class="grow"><span class="t">سورة ${esc(s.name)}</span><span class="s">${s.type} · ${AR(s.ayahs.length)} آية</span></span>
          <span class="chev">${ICON.chev}</span>
        </a>`).join('') || `<div style="padding:16px" class="muted small">لا توجد نتائج</div>`;
    } else if (tab === 'juz') {
      list.innerHTML = data.juz.map(([s, a], i) => `
        <a class="list-item" href="#/sura/${s}?a=${a}">
          <span class="num-badge">${AR(i + 1)}</span>
          <span class="grow"><span class="t">الجزء ${AR(i + 1)}</span><span class="s">يبدأ من ${esc(suraByNum(s)?.name || '')} · آية ${AR(a)}</span></span>
          <span class="chev">${ICON.chev}</span>
        </a>`).join('');
    } else {
      list.innerHTML = data.pages.map(([s, a], i) => `
        <a class="list-item" href="#/sura/${s}?a=${a}">
          <span class="num-badge">${AR(i + 1)}</span>
          <span class="grow"><span class="t">صفحة ${AR(i + 1)}</span><span class="s">${esc(suraByNum(s)?.name || '')} · آية ${AR(a)}</span></span>
          <span class="chev">${ICON.chev}</span>
        </a>`).join('');
    }
  };
  render();
  $('#q').addEventListener('input', render);
  $$('#chips .chip').forEach((c) => c.addEventListener('click', () => {
    tab = c.dataset.tab;
    $$('#chips .chip').forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    render();
  }));
}

/* ---------- reader ---------- */
async function viewSura(root, arg) {
  const n = parseInt(arg || '1', 10);
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  const jump = parseInt(params.get('a') || '0', 10);
  root.innerHTML = `<div class="reader-head"><div class="row">
      <a class="icon-btn" href="#/quran" aria-label="رجوع">${ICON.back}</a>
      <div class="title">جارٍ التحميل…<small> </small></div>
      <button class="icon-btn" id="font" aria-label="حجم الخط">أ</button>
    </div></div>`;
  let data;
  try {
    data = await getQuran();
  } catch {
    root.innerHTML = `<div class="card">تعذّر تحميل المصحف. تحقّق من الاتصال.</div>`;
    return;
  }
  const sura = data.suras[n - 1];
  if (!sura) { root.innerHTML = `<div class="card">السورة غير موجودة</div>`; return; }
  const isFav = state.bookmarks.some((b) => b.s === n);
  root.innerHTML = `
    <div class="reader-head"><div class="row">
      <a class="icon-btn" href="#/quran" aria-label="رجوع">${ICON.back}</a>
      <div class="title">سورة ${esc(sura.name)}<small>${sura.type} · ${AR(sura.ayahs.length)} آية</small></div>
      <button class="icon-btn" id="play-all" aria-label="تشغيل التلاوة">${ICON.play}</button>
      <button class="icon-btn" id="mark-sura" aria-label="علامة" style="${isFav ? 'color:var(--gold)' : ''}">${ICON.bookmark}</button>
    </div></div>
    ${n !== 1 && n !== 9 ? `<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>` : ''}
    <div class="ayat" id="ayat">${sura.ayahs.map((ay, i) => `
      <div class="ayah" data-a="${i + 1}"><span class="txt">${esc(ay.t)}</span> <span class="mark">${AR(i + 1)}</span></div>`).join('')}
    </div>
    <div class="sura-nav">
      ${n > 1 ? `<a class="btn ghost" href="#/sura/${n - 1}">${ICON.prev} ${esc(data.suras[n - 2].name)}</a>` : ''}
      ${n < 114 ? `<a class="btn ghost" href="#/sura/${n + 1}">${esc(data.suras[n].name)} ${ICON.next}</a>` : ''}
    </div>
    <p class="footer-note">اضغط على أي آية للتلاوة أو التفسير أو الحفظ</p>`;

  const markSura = $('#mark-sura');
  markSura?.addEventListener('click', () => {
    const i = state.bookmarks.findIndex((b) => b.s === n);
    if (i >= 0) state.bookmarks.splice(i, 1); else state.bookmarks.unshift({ s: n, a: 1, ts: Date.now() });
    save(); markSura.style.color = i >= 0 ? '' : 'var(--gold)';
    toast(i >= 0 ? 'أُزيلت العلامة' : 'أُضيفت علامة على السورة');
  });
  $('#play-all')?.addEventListener('click', () => playAyah(n, 1));
  $('#font')?.addEventListener('click', () => {
    const next = state.settings.fontScale >= 1.3 ? 0.9 : Math.round((state.settings.fontScale + 0.1) * 10) / 10;
    state.settings.fontScale = next; save(); applyTheme();
    toast(`حجم الخط ${AR(Math.round(next * 100))}%`);
  });

  // tap an ayah
  $('#ayat').addEventListener('click', (e) => {
    const a = e.target.closest('.ayah');
    if (!a) return;
    const num = +a.dataset.a;
    ayahSheet(n, num, sura.ayahs[num - 1].t, sura.ayahs[num - 1].f);
  });

  // restore position
  const start = jump || (state.lastRead && state.lastRead.s === n ? state.lastRead.a : 0);
  if (start > 1) {
    const target = root.querySelector(`.ayah[data-a="${start}"]`);
    if (target) {
      requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
      target.classList.add('hit');
      setTimeout(() => target.classList.remove('hit'), 2200);
    }
  }
  state.lastRead = { s: n, a: start || 1, ts: Date.now() };
  save();
  // update progress as the user scrolls
  let tick = 0;
  const onScroll = () => {
    if (tick) return;
    tick = setTimeout(() => {
      tick = 0;
      const ayat = $$('#ayat .ayah', root);
      const mid = window.innerHeight * 0.4;
      let cur = 1;
      for (const el of ayat) {
        const r = el.getBoundingClientRect();
        if (r.top <= mid) cur = +el.dataset.a; else break;
      }
      if (state.lastRead.s !== n || state.lastRead.a !== cur) {
        state.lastRead = { s: n, a: cur, ts: Date.now() };
        save();
      }
    }, 400);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

function ayahSheet(s, a, text, tafsirText) {
  const marked = state.bookmarks.some((b) => b.s === s && b.a === a);
  const sh = openSheet(`
    <h3>${esc(ayahLabel(s, a))}</h3>
    <p class="tafsir" style="font-family:'Amiri Quran',serif;font-size:20px;line-height:2.1;margin-bottom:14px">${esc(text)}</p>
    <button class="opt" data-act="play">${ICON.play}<span>تشغيل التلاوة</span></button>
    <button class="opt" data-act="tafsir">${ICON.book}<span>التفسير الميسر</span></button>
    <button class="opt" data-act="bookmark">${ICON.bookmark}<span>${marked ? 'إزالة العلامة' : 'حفظ علامة'}</span></button>
    <button class="opt" data-act="copy">${ICON.copy}<span>نسخ الآية</span></button>
    <button class="opt" data-act="share">${ICON.share}<span>مشاركة</span></button>`);
  sh.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    closeSheet();
    if (act === 'play') playAyah(s, a);
    if (act === 'bookmark') {
      const i = state.bookmarks.findIndex((x) => x.s === s && x.a === a);
      if (i >= 0) state.bookmarks.splice(i, 1); else state.bookmarks.unshift({ s, a, ts: Date.now() });
      save(); toast(i >= 0 ? 'أُزيلت العلامة' : 'حُفظت العلامة');
    }
    if (act === 'copy') {
      try { await navigator.clipboard.writeText(`${text}\n\n[${ayahLabel(s, a)}]`); toast('نُسخت الآية'); }
      catch { toast('تعذّر النسخ'); }
    }
    if (act === 'share') {
      const payload = `${text}\n\n[${ayahLabel(s, a)} — ونس]`;
      if (navigator.share) { try { await navigator.share({ text: payload }); } catch {} }
      else { try { await navigator.clipboard.writeText(payload); toast('نُسخت للمشاركة'); } catch { toast('تعذّرت المشاركة'); } }
    }
    if (act === 'tafsir') {
      const body = tafsirText || 'لا يتوفر تفسير لهذه الآية.';
      openSheet(`<h3>${esc(ayahLabel(s, a))} — التفسير الميسر</h3><p class="tafsir">${esc(body)}</p>`);
    }
  });
}

/* ---------- audio ---------- */
const AUDIO = { el: null, s: null, a: null, playing: false };
function ayahUrl(s, a) {
  const pad = (x, n) => String(x).padStart(n, '0');
  const known = RECITERS.some((r) => r.id === state.settings.reciter);
  const rec = known ? state.settings.reciter : 'Minshawy_Murattal_128kbps';
  return `https://everyayah.com/data/${rec}/${pad(s, 3)}${pad(a, 3)}.mp3`;
}
function playAyah(s, a) {
  if (!AUDIO.el) {
    AUDIO.el = new Audio();
    AUDIO.el.preload = 'none';
    AUDIO.el.addEventListener('ended', () => {
      const max = suraByNum(AUDIO.s)?.ayahs.length || 0;
      if (AUDIO.a < max) playAyah(AUDIO.s, AUDIO.a + 1);
      else { AUDIO.playing = false; renderPlayer(); }
    });
    AUDIO.el.addEventListener('error', () => {
      AUDIO.playing = false; renderPlayer();
      toast('تعذّر تشغيل التلاوة — تحتاج اتصالاً بالإنترنت');
    });
    AUDIO.el.addEventListener('play', () => { AUDIO.playing = true; renderPlayer(); });
    AUDIO.el.addEventListener('pause', () => { AUDIO.playing = false; renderPlayer(); });
  }
  AUDIO.s = s; AUDIO.a = a;
  AUDIO.el.src = ayahUrl(s, a);
  AUDIO.el.play().catch(() => toast('تعذّر تشغيل التلاوة'));
  if (typeof gaEvent === 'function') gaEvent('play_recitation', { surah: Number(s) || 0, ayah: Number(a) || 0 });
  state.lastRead = { s, a, ts: Date.now() }; save();
  renderPlayer();
}
function renderPlayer() {
  const box = $('#player');
  const view = $('#view');
  if (!AUDIO.s) { box.hidden = true; box.innerHTML = ''; view.classList.remove('has-player'); return; }
  box.hidden = false;
  view.classList.add('has-player');
  const sura = suraByNum(AUDIO.s);
  const rec = RECITERS.find((r) => r.id === state.settings.reciter)?.name || '';
  box.innerHTML = `<div class="row">
    <button class="pbtn" id="p-toggle" aria-label="تشغيل/إيقاف">${AUDIO.playing ? ICON.pause : ICON.play}</button>
    <div class="meta"><div class="t">${esc(sura ? 'سورة ' + sura.name : '')} · ${AR(AUDIO.a)}</div><div class="s">${esc(rec)} · تلاوة آية بآية</div></div>
    <button class="pbtn ghost" id="p-prev" aria-label="السابق">${ICON.prev}</button>
    <button class="pbtn ghost" id="p-next" aria-label="التالي">${ICON.next}</button>
    <button class="pbtn ghost" id="p-close" aria-label="إغلاق">✕</button>
  </div>`;
  $('#p-toggle').onclick = () => { if (AUDIO.el.paused) AUDIO.el.play().catch(() => {}); else AUDIO.el.pause(); };
  $('#p-next').onclick = () => { const max = suraByNum(AUDIO.s)?.ayahs.length || 0; if (AUDIO.a < max) playAyah(AUDIO.s, AUDIO.a + 1); };
  $('#p-prev').onclick = () => { if (AUDIO.a > 1) playAyah(AUDIO.s, AUDIO.a - 1); };
  $('#p-close').onclick = () => { try { AUDIO.el.pause(); } catch {} AUDIO.s = null; AUDIO.a = null; renderPlayer(); };
}

/* ---------- bookmarks ---------- */
async function viewBookmarks(root) {
  root.innerHTML = `<div class="topbar"><a class="icon-btn" href="#/more" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">العلامات المرجعية</h1></div><div id="bm"></div>`;
  const box = $('#bm');
  if (!state.bookmarks.length) {
    box.innerHTML = `<div class="card"><p class="muted">لا توجد علامات بعد. افتح المصحف واضغط على أي آية ثم «حفظ علامة».</p></div>`;
    return;
  }
  await getQuran().catch(() => {});
  box.innerHTML = `<div class="list">${state.bookmarks.map((b, i) => {
    const su = suraByNum(b.s);
    const txt = su ? ((su.ayahs[b.a - 1] || {}).t || '').slice(0, 90) : '';
    return `<div class="list-item"><a class="grow" href="#/sura/${b.s}?a=${b.a}" style="color:inherit;text-decoration:none">
        <span class="t">${esc(ayahLabel(b.s, b.a))}</span><span class="s" style="display:block;font-family:'Amiri Quran',serif;font-size:15px">${esc(txt)}…</span></a>
      <button class="icon-btn" data-del="${i}" aria-label="حذف">${ICON.trash}</button></div>`;
  }).join('')}</div>`;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    state.bookmarks.splice(+b.dataset.del, 1); save(); viewBookmarks(root);
  });
}

/* ---------- khatma ---------- */
async function viewKhatma(root) {
  const done = new Set(state.khatma.done || []);
  root.innerHTML = `<div class="topbar"><a class="icon-btn" href="#/more" aria-label="رجوع">${ICON.back}</a><h1 style="font-size:19px">الختمة</h1></div>
    <div class="card">
      <div class="row between"><b>تقدّمك</b><span class="muted small">${AR(done.size)} من ١١٤ سورة</span></div>
      <div class="progress" style="margin:12px 0"><i style="width:${(done.size / 114) * 100}%"></i></div>
      <p class="muted small">${done.size === 114 ? 'تمّت الختمة، تقبّل الله 🤍' : done.size === 0 ? 'علّم السور التي أنهيتها لتتابع ختمتك.' : `بقيت ${AR(114 - done.size)} سورة.`}</p>
      <div class="row" style="margin-top:14px;gap:8px">
        <button class="btn sm" id="next-unread">التالي غير المقروء</button>
        <button class="btn ghost sm" id="reset">بدء ختمة جديدة</button>
      </div>
    </div>
    <div class="list" style="margin-top:14px" id="klist"></div>`;
  const data = await getQuran().catch(() => null);
  if (data) {
    $('#klist').innerHTML = data.suras.map((s) => `
      <div class="list-item">
        <button class="check" data-k="${s.n}" aria-checked="${done.has(s.n)}" aria-label="تمت">${done.has(s.n) ? ICON.check : ''}</button>
        <a class="grow" href="#/sura/${s.n}" style="color:inherit;text-decoration:none"><span class="t">سورة ${esc(s.name)}</span><span class="s">${AR(s.ayahs.length)} آية</span></a>
      </div>`).join('');
  }
  $('#klist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const n = +b.dataset.k;
    const set = new Set(state.khatma.done || []);
    if (set.has(n)) set.delete(n); else set.add(n);
    state.khatma.done = [...set].sort((a, b2) => a - b2);
    save(true); viewKhatma(root);
  });
  $('#next-unread')?.addEventListener('click', () => {
    const set = new Set(state.khatma.done || []);
    const next = [...Array(114)].map((_, i) => i + 1).find((n) => !set.has(n));
    location.hash = next ? `#/sura/${next}` : '#/quran';
  });
  $('#reset')?.addEventListener('click', () => {
    state.khatma.done = []; save(true); toast('بدأت ختمة جديدة'); viewKhatma(root);
  });
}
