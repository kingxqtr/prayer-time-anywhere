/* The pages of the dashboard. Every page is written as HTML, and patch() then changes only what differs on the screen. */
(function () {
  'use strict';
  const { S, L, of, Tally, Beads, store, clock } = App, F = Fmt;
  const doc = document, html = doc.documentElement, $ = (s, r) => (r || doc).querySelector(s), $$ = (s, r) => [...(r || doc).querySelectorAll(s)];
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const query = q => window.matchMedia(q);
  /** Room for a list and what it opens, side by side; and room for the side bar with names. */
  const wide = query('(min-width: 1000px) and (min-height: 501px)'), side = query('(min-width: 1200px) and (min-height: 501px)'), dark = query('(prefers-color-scheme: dark)'), still = query('(prefers-reduced-motion: reduce)');
  const SUPPORT = 'prayertime.support@gmail.com', BOOK = 'https://islamhouse.com/ar/books/2522/';

  const ui = { route: [''], fresh: true, solid: false, place: '', book: '', month: 0, finding: false, problem: '', pop: '', days: 5, install: null, opened: true };
  const nameOf = p => of(App.NAMES.prayer[p]), tint = p => `var(--${PT.skyOf[p]})`, zone = () => App.zone(), time = ms => F.time(ms, S.lang, zone());
  const comma = () => L('، ', ' · '), percent = x => `${Math.round(Math.min(1, x) * 1000) / 10}%`;
  const go = `<svg class="i go flip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
  const badge = (name, color, size, more) => `<span class="badge" style="--c:${color}${size ? ';--z:' + size : ''}">${icon(name)}${more || ''}</span>`;
  const ring = (share, inside, style) => `<span class="ring" style="--p:${Math.min(1, share).toFixed(3)}${style ? ';' + style : ''}"><svg class="r" viewBox="0 0 100 100" aria-hidden="true"><circle class="a" cx="50" cy="50" r="${style && style.includes('--w:13') ? 43 : 45}"/><circle class="b" cx="50" cy="50" r="${style && style.includes('--w:13') ? 43 : 45}" pathLength="100"${share > 0 ? '' : ' style="opacity:0"'}/></svg>${inside || ''}</span>`;
  const book = (text, more) => `<span class="bk${more ? ' ' + more : ''}" lang="ar" dir="rtl">${esc(text)}</span>`;

  // MARK: Changing only what is different

  const keyOf = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
  function patch(a, b) {
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'open') a.removeAttribute(name);
    if (a.hasAttribute('data-keep')) return;
    patchAll(a, b);
    if (a.nodeName === 'INPUT') {
      if (a.type === 'checkbox') a.checked = a.hasAttribute('checked');
      else if (a !== doc.activeElement) a.value = a.getAttribute('value') || '';
    } else if (a.nodeName === 'SELECT') { const o = [...a.options].find(x => x.hasAttribute('selected')); if (o) a.value = o.value; }
  }
  function patchAll(a, b) {
    const keyed = new Map();
    for (const c of a.children) { const k = keyOf(c); if (k) keyed.set(k, c); }
    let at = a.firstChild;
    for (const n of [...b.childNodes]) {
      const k = keyOf(n), old = k ? keyed.get(k) : at && !keyOf(at) ? at : null;
      if (old && old.nodeType === n.nodeType && old.nodeName === n.nodeName) {
        if (old === at) at = at.nextSibling; else a.insertBefore(old, at);
        patch(old, n);
      } else a.insertBefore(n, at);
    }
    while (at) { const next = at.nextSibling; at.remove(); at = next; }
  }
  const mold = doc.createElement('template');
  function put(el, text) { mold.innerHTML = text; patchAll(el, mold.content); }

  // MARK: The frame

  const TABS = [['', 'isha', 'الصلاة', 'Prayers'], ['qibla', 'qibla', 'القبلة', 'Qibla'], ['adhkar', 'beads', 'الأذكار', 'Adhkar'], ['hisn', 'book', 'حصن المسلم', 'Hisn'], ['settings', 'gear', 'الإعدادات', 'Settings']];
  const MORE = [['month', 'calendar', 'جدول الشهر', 'Month timetable'], ['tasbih', 'tap', 'المسبحة', 'Counter'], ['widgets', 'widgets', 'الودجت', 'Widgets']];
  /** Where a page belongs while the bar has only five places. */
  const HOME_OF = { month: '', tasbih: 'adhkar', widgets: 'settings' };
  function nav() {
    const page = ui.route[0], here = side.matches ? page : HOME_OF[page] === undefined ? page : HOME_OF[page];
    const tab = more => ([id, name, ar, en], i) => `<a class="tab${more ? i ? ' more' : ' more first' : ''}" data-k="t-${id}" href="#/${id}"${id === here ? ' aria-current="page"' : ''}>${icon(name)}<span>${L(ar, en)}</span></a>`;
    const looks = [['system', 'half'], ['light', 'sun'], ['dark', 'moon']];
    return `<nav class="nav" aria-label="${L('صفحات البرنامج', 'Pages')}"><a class="brand" href="#/"><img src="icons/icon-192.png" alt="" width="42" height="42"><span>${L('مواقيت الصلاة', 'Prayer Time Anywhere')}</span></a>` +
      `<div class="tabs">${TABS.map(tab(false)).join('')}${MORE.map(tab(true)).join('')}</div>` +
      `<div class="navend"><div class="seg" role="group" aria-label="${L('اللغة', 'Language')}">${[['ar', 'العربية'], ['en', 'English']].map(([l, t]) => `<button data-do="lang" data-v="${l}" lang="${l}" aria-pressed="${S.lang === l}">${t}</button>`).join('')}</div>` +
      `<div class="seg" role="group" aria-label="${L('المظهر', 'Appearance')}">${looks.map(([v, i]) => `<button data-do="look" data-v="${v}" aria-pressed="${S.look === v}" title="${of(App.NAMES.look[v])}" aria-label="${of(App.NAMES.look[v])}">${icon(i)}</button>`).join('')}</div></div></nav>`;
  }

  const bar = (title, o = {}) => `<header class="bar${o.back ? ' sub' : ''}">${o.back ? `<a class="ib back" data-do="back" href="${o.back}" aria-label="${L('رجوع', 'Back')}">${icon('back', 'flip')}</a>` : ''}<h1>${title}</h1>${o.acts ? `<div class="acts">${o.acts}</div>` : ''}${o.more || ''}</header>`;
  const act = (what, name, label, more) => `<button class="ib" data-do="${what}" title="${label}" aria-label="${label}"${more || ''}>${icon(name)}</button>`;
  /** On a phone the list and the page it opens follow each other, on a computer they stand side by side. */
  const split = (list, detail, key) => wide.matches ? `<div class="split"><div class="list" data-k="list">${list}</div><div class="detail" data-k="d-${key}">${detail}</div></div>` : null;

  // MARK: Prayers

  const inWords = ms => L('بعد ', 'in ') + F.left(ms - clock.now(), S.lang), inBrief = ms => L('بعد ', 'in ') + F.brief(ms - clock.now(), S.lang), LEFT = { in: inWords, brief: inBrief, bare: ms => F.brief(ms - clock.now(), S.lang) };
  function label(m) {
    if (App.hijri(m.next.date).month === 9) {
      if (m.next.prayer === 'maghrib') return L('باقي على الإفطار', 'Until iftar');
      if (m.next.prayer === 'fajr') return L('آخر السحور', 'Suhoor ends at');
    }
    return L('الصلاة القادمة', 'Next prayer');
  }
  const canAlert = 'Notification' in window;
  function row(t, state, o = {}) {
    const p = t.prayer, on = S.alerts.includes(p), isFriday = p === 'dhuhr' && F.isFriday(t.date, zone());
    const under = [isFriday ? `<em>${L('الجمعة', 'Jumuah')}</em>` : '', state === 'next' || o.isSoon ? `<span data-t="in" data-at="${t.date}">${inWords(t.date)}</span>` : ''].filter(Boolean).join(' ');
    const pill = o.isTomorrow ? L('بكرة', 'Tomorrow') : state === 'now' ? L('الحين', 'Now') : '';
    return `<div class="prow ${state}" data-k="${p}${o.isTomorrow ? '-tomorrow' : ''}">${badge(p, tint(p), '', state === 'now' ? '<i class="dot"></i>' : '')}<div class="nm"><div class="top1"><b>${nameOf(p)}</b>${pill ? `<span class="nowpill">${pill}</span>` : ''}</div>${under ? `<small>${under}</small>` : ''}</div>` +
      `<time>${time(t.date)}</time>${canAlert ? `<button class="bell" data-do="bell" data-v="${p}" aria-pressed="${on}" aria-label="${L('تنبيه ' + nameOf(p), nameOf(p) + ' alert')}">${icon(on ? 'bell' : 'bellOff')}</button>` : '<span style="width:.6rem"></span>'}</div>`;
  }
  function dayCard(x) {
    const m = x.moment, same = (a, b) => a && b && a.prayer === b.prayer && a.date === b.date;
    const isOver = t => t.date < m.next.date && !same(t, m.current) && !(t.prayer === 'sunrise' && m.current && m.current.prayer === 'fajr');
    return `<div class="day">${x.day.times.map(t => row(t, same(t, m.next) ? 'next' : same(t, m.current) ? 'now' : isOver(t) ? 'passed' : 'later', { isSoon: t.prayer === 'sunrise' && m.current && m.current.prayer === 'fajr' })).join('')}${x.tomorrow ? row(x.tomorrow, 'next', { isTomorrow: true }) : ''}</div>`;
  }
  function progressText(shelf, other) {
    const all = App.entries(shelf).length, done = Tally.done(shelf);
    return Tally.share(shelf) >= 1 ? L('خلصتها، تقبل الله', 'Done, may Allah accept it') : done > 0 ? L(`خلصت ${done} من ${all}`, `${done} of ${all} done`) : other;
  }
  function adhkarOfTheHour(x) {
    const id = PT.adhkarTime(x.day, x.now), s = App.SETS[id], share = Tally.share(id), color = id === 'morning' ? 'var(--morning)' : id === 'evening' ? 'var(--dusk)' : id === 'sleep' ? 'var(--night)' : 'var(--gold)';
    return `<a class="card line" href="#/adhkar/${id}">${ring(share, icon(share >= 1 ? 'check' : s.icon), `--z:3.1rem;--in:${share >= 1 ? 'var(--ok)' : color}`)}<span class="grow"><b>${L(s.ar, s.en)}</b><small>${progressText(id, of(s.note))}</small></span>${go}</a>`;
  }
  const tile = (name, title, ms, note) => `<div class="card tile"><div class="h">${icon(name)}${title}</div><time>${time(ms)}</time><small>${note}</small></div>`;
  const tiles = d => `<div class="tiles">${tile('moon', L('منتصف الليل', 'Midnight'), d.midnight, L('نص المدة بين المغرب والفجر', 'Halfway from Maghrib to Fajr'))}${tile('sparkles', L('الثلث الأخير', 'Last third'), d.lastThird, L('وقت القيام والدعاء', 'For night prayer and dua'))}</div>`;
  const estimateNote = d => d.isEstimated ? `<p class="note plain">${icon('info')}<span>${L('وقت الفجر أو العشاء تقديري بهالأيام، لأن الشمس ما تعطي فجر واضح أو ليل كامل في مكانك. نحسبه حسب إعداد «خطوط العرض العالية».', 'Fajr or Isha is an estimate on these days, because the sun gives no clear dawn or no full night where you are. It follows your high-latitude setting.')}</span></p>` : '';
  function nextDays(x, count) {
    const t = x.t, z = zone();
    return `<div class="card ntable"><table><thead><tr><th scope="col">${L('الأيام القادمة', 'Next days')}</th>${PT.PRAYERS.map(p => `<th scope="col">${nameOf(p)}</th>`).join('')}</tr></thead><tbody>` +
      [...Array(count)].map((_, i) => { const d = t.day(t.noon(x.day.day, i + 1)); return `<tr><th scope="row">${F.weekdayMonth(d.day, S.lang, z)}</th>${d.times.map(e => `<td>${F.shortTime(e.date, z)}</td>`).join('')}</tr>`; }).join('') + '</tbody></table></div>';
  }
  const letters = () => S.lang === 'ar' ? ['ش', 'ق', 'ج', 'غ'] : ['N', 'E', 'S', 'W'];
  function qiblaCard() {
    const q = PT.qiblaPath(S.place.lat, S.place.lon);
    return `<a class="card qcard wideonly" href="#/qibla">${Draw.dial({ bearing: q.bearing, letters: letters(), numbers: false })}<span class="qw"><b>${L('القبلة ', 'Qibla ')}${F.degrees(q.bearing)}</b><small>${F.side(q.bearing, S.lang)}${comma()}${F.km(q.meters / 1000, S.lang)}</small></span></a>`;
  }
  /** The whole Hijri month with the days of the other calendar below, on large screens. */
  function hijriCard(x) {
    const h = App.hijri(x.now), z = zone(), l = S.lang, day = d => x.t.noon(x.now, d - h.day), blanks = PT.local(day(1), z).getUTCDay(), count = App.hijri(day(30)).month === h.month ? 30 : 29;
    return `<div class="card hcal"><h2 class="head2">${F.hijriMonth(h, l)} ${h.year}<small>${F.dayMonth(day(1), l, z)} – ${F.dayMonth(day(count), l, z)}</small></h2><div class="in">${L(['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'], ['S', 'M', 'T', 'W', 'T', 'F', 'S']).map(d => `<span class="wk">${d}</span>`).join('')}` +
      [...Array(count)].map((_, i) => `<span class="d${i + 1 === h.day ? ' on' : (blanks + i) % 7 === 5 ? ' fri' : ''}"${i ? '' : ` style="grid-column:${blanks + 1}"`}>${i + 1}<small>${F.day(day(i + 1), z)}</small></span>`).join('') + '</div></div>';
  }
  const isLate = sky => ['afternoon', 'dusk', 'night'].includes(sky);
  function home() {
    const x = App.today();
    if (!x) return noPlace();
    const m = x.moment, sky = x.sky, z = zone(), l = S.lang, days = ['morning', 'evening'];
    if (isLate(sky)) days.reverse();
    const foot = t => `<div><small>${nameOf(t.prayer)}</small><time>${time(t.date)}</time></div>`;
    return `<div class="home${ui.fresh ? ' fresh' : ''}"><header class="top${ui.solid ? ' solid' : ''}"><a class="chip" href="#/settings/place" aria-label="${L('المكان: ', 'Place: ')}${esc(App.placeName(S.place))}. ${L('اضغط لتغييره', 'Tap to change it')}">${icon(S.follows ? 'here' : 'pin')}<span>${esc(App.placeName(S.place))}</span></a>` +
      `<div class="mini" aria-hidden="true"><b>${nameOf(m.next.prayer)}</b><span class="num" dir="ltr" data-t="left" data-at="${m.next.date}">${F.hms(m.next.date - x.now)}</span></div>` +
      (wide.matches && doc.fullscreenEnabled ? act('full', doc.fullscreenElement ? 'shrink' : 'expand', doc.fullscreenElement ? L('اطلع من ملء الشاشة', 'Leave full screen') : L('ملء الشاشة', 'Full screen')) : '') +
      (side.matches ? '' : `<a class="ib" href="#/month" title="${L('جدول الشهر', 'Month timetable')}" aria-label="${L('جدول الشهر', 'Month timetable')}">${icon('calendar')}</a>`) + '</header>' +
      `<section class="hero onsky" aria-label="${label(m)}">${Draw.scene(sky, '.words, .feet, .hdate, .chip')}<div class="stage"><div class="heroin"><div class="archbox">${Draw.progress({ t: PT.progress(m, x.now), sky, rtl: l === 'ar' })}` +
      `<div class="words"><span class="la">${label(m)}</span><span class="na">${nameOf(m.next.prayer)}</span><span class="co" data-t="left" data-at="${m.next.date}">${F.hms(m.next.date - x.now)}</span><span class="cl" data-t="clock">${F.clock(x.now, l, z)}</span></div></div>` +
      `<div class="feet" aria-hidden="true">${foot(m.previous)}${foot(m.next)}</div><div class="hdate"><b>${F.hijri(App.hijri(x.now), l)}</b><span>${F.gregorian(x.now, l, z)}</span></div></div></div></section>` +
      `<div class="rest"><div class="cards"><div class="col"><div class="o1">${dayCard(x)}</div><div class="o2">${adhkarOfTheHour(x)}</div>${x.day.isEstimated ? `<div class="o4">${estimateNote(x.day)}</div>` : ''}</div>` +
      `<div class="col"><div class="o5 wideonly">${qiblaCard()}</div><div class="o3">${tiles(x.day)}</div></div>` +
      `<div class="col colc wideonly">${days.map(bigSet).join('')}${beadsCard()}<div class="grid">${['afterPrayer', 'sleep', 'waking', 'leavingHome', 'travel', 'istighfar', 'enteringHome', 'mosque', 'distress', 'anxiety'].map((id, i) => quickCard(id, i > 5)).join('')}</div>${hijriCard(x)}</div>` +
      `<div class="across roomy" data-k="days">${nextDays(x, ui.days)}</div></div></div></div>`;
  }
  function noPlace() {
    return `<div class="noplace"><div class="hero0 onsky">${Draw.scene(App.sky(), '')}${Draw.logo()}</div><div class="stack"><h1>${L('ما نعرف مكانك بعد', 'We don\'t know your place yet')}</h1><p class="lead">${L('مواقيت الصلاة والقبلة تعتمد على مكانك. اسمح بالموقع، أو اختر مدينتك بنفسك.', 'Prayer times and the qibla depend on where you are. Allow your location, or choose your city.')}</p></div>` +
      `<div class="stack">${problem()}${whereButton()}<a class="btn soft" href="#/settings/place">${icon('search')}${L('اختر مدينة', 'Choose a city')}</a></div><div class="cities">${App.commonCities().slice(0, 8).map(c => `<button data-do="city" data-v="${App.CITY.indexOf(c)}">${esc(App.placeName(c))}</button>`).join('')}</div></div>`;
  }

  // MARK: Location. Asked for only after a press, and never sent anywhere.

  const problem = () => ui.problem ? `<p class="note bad" role="alert">${icon('info')}<span>${ui.problem === 'denied' ? L('الموقع ممنوع على هالصفحة. اسمح به من إعدادات المتصفح، أو اختر مدينتك بنفسك.', 'Location is blocked for this page. Allow it in the browser\'s settings, or choose your city.') : L('ما قدرنا نحدد مكانك. جرّب مرة ثانية أو اختر مدينتك.', 'We could not find you. Try again, or choose your city.')}</span></p>` : '';
  const whereButton = soft => 'geolocation' in navigator ? `<button class="btn${soft ? ' soft' : ''}" data-do="where"${ui.finding ? ' disabled' : ''}>${icon('here')}${ui.finding ? L('نحدد مكانك…', 'Finding you…') : S.follows && S.place ? L('حدّث موقعي الحين', 'Update my location now') : L('استخدم موقعي', 'Use my location')}</button>` : '';
  function locate(isQuiet) {
    if (ui.finding) return;
    if (!isQuiet) { ui.finding = true; ui.problem = ''; render(); }
    navigator.geolocation.getCurrentPosition(fix => {
      const { latitude: lat, longitude: lon, accuracy } = fix.coords, city = App.nearest(lat, lon, 60);
      App.choose({ lat, lon, ar: city ? city.ar : 'موقعي', en: city ? city.en : 'My location', cc: city ? city.cc : '', tz: App.deviceZone() }, true, accuracy);
      ui.finding = false; ui.problem = '';
      if (!isQuiet) { say(L('المواقيت الحين حسب ' + S.place.ar, 'Times are now for ' + S.place.en), 'here'); if (ui.route[0] === 'settings' && !wide.matches) location.hash = '#/'; }
      render();
    }, error => { ui.finding = false; if (!isQuiet) { ui.problem = error.code === 1 ? 'denied' : 'failed'; render(); } }, { enableHighAccuracy: !isQuiet, timeout: 20000, maximumAge: 120000 });
  }

  // MARK: Qibla

  /** The true heading of the top edge of the screen, from whatever this device tells about itself. */
  const compass = { heading: null, turned: 0, accuracy: null, isOk: false, at: 0, state: 'off',
    needsLeave: () => typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function',
    start() {
      if (this.state !== 'off') return;
      if (typeof DeviceOrientationEvent === 'undefined') { this.state = 'none'; return; }
      this.listen(this.needsLeave() && navigator.maxTouchPoints > 0);
    },
    /** iPhones stay silent until the person allows it, so the button is there until the first reading. Others answer at once. */
    listen(mayAsk) {
      if (this.stopped) this.stopped();
      this.state = mayAsk ? 'ask' : 'waiting';
      const event = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
      this.handler = e => this.read(e);
      window.addEventListener(event, this.handler);
      this.stopped = () => window.removeEventListener(event, this.handler);
      // A computer has the event but never a reading.
      if (!mayAsk) setTimeout(() => { if (this.state === 'waiting') { this.state = 'none'; if (ui.route[0] === 'qibla') render(); } }, 1800);
    },
    stop() { if (this.stopped) this.stopped(); this.stopped = null; this.state = 'off'; this.heading = null; this.isOk = false; },
    read(e) {
      const screenAngle = (screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : window.orientation || 0), rad = PT.rad;
      let magnetic = null;
      if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) { magnetic = e.webkitCompassHeading + screenAngle; this.accuracy = e.webkitCompassAccuracy >= 0 ? e.webkitCompassAccuracy : null; }
      else if (e.absolute && e.alpha !== null && e.alpha !== undefined) {
        const a = e.alpha * rad, b = (e.beta || 0) * rad, c = (e.gamma || 0) * rad, s = screenAngle * rad, sin = Math.sin, cos = Math.cos;
        const east = cos(s) * (-cos(b) * sin(a)) + sin(s) * (cos(a) * cos(c) - sin(a) * sin(b) * sin(c)), north = cos(s) * (cos(a) * cos(b)) + sin(s) * (cos(c) * sin(a) + cos(a) * sin(b) * sin(c));
        magnetic = Math.atan2(east, north) / rad;
      }
      if (magnetic === null || !S.place) return;
      const heading = PT.wrap360(magnetic + PT.declination(S.place.lat, S.place.lon, clock.now(), 0));
      const isFirst = this.heading === null, step = isFirst ? 0 : PT.wrap180(heading - this.heading), share = Math.abs(step) > 25 ? 0.6 : 0.25;
      this.heading = isFirst ? heading : PT.wrap360(this.heading + step * share);
      this.turned = isFirst ? heading : this.turned + step * share;
      const off = Math.abs(PT.wrap180(PT.qiblaPath(S.place.lat, S.place.lon).bearing - this.heading)), was = this.isOk;
      this.isOk = off <= (was ? 5 : 3);
      if (this.isOk && !was && navigator.vibrate) navigator.vibrate(30);
      this.state = 'live';
      const now = Date.now(), box = $('.dialbox');
      if (box) box.style.setProperty('--h', this.turned.toFixed(2));
      if (isFirst || this.isOk !== was || now - this.at > 250) { this.at = now; if (ui.route[0] === 'qibla') render(); }
    } };
  function advice(q) {
    if (compass.isOk) return ['check', L('أنت باتجاه القبلة', 'You are facing the qibla'), L('تقبل الله', 'May Allah accept your prayer')];
    if (compass.heading !== null) { const turn = PT.wrap180(q.bearing - compass.heading); return [turn > 0 ? 'turnRight' : 'turnLeft', turn > 0 ? L('لف يمين', 'Turn right') : L('لف يسار', 'Turn left'), L('خل الجوال مستوي ولف معاه', 'Hold the phone flat and turn with it')]; }
    return ['', L('القبلة ', 'Qibla ') + F.degrees(q.bearing), compass.state === 'none' ? L('هالجهاز ما يعطي قراءة بوصلة. الأعلى في الرسم هو الشمال.', 'This device gives no compass reading. The top of the dial is north.') : compass.state === 'denied' ? L('البوصلة ممنوعة على هالصفحة. قفلها وافتحها من جديد واسمح بالحركة والاتجاه. الأعلى في الرسم هو الشمال.', 'The compass is blocked for this page. Close it, open it again and allow motion and orientation. The top of the dial is north.') : L('الأعلى في الرسم هو الشمال.', 'The top of the dial is north.')];
  }
  function sunCard(q, sun) {
    // Near the top of the sky it stands for no direction.
    if (sun.altitude <= 3 || sun.altitude > 75) return '';
    const turn = PT.wrap180(q.bearing - sun.azimuth), d = Math.round(Math.abs(turn)), n = F.ltr(d + '°');
    const text = d < 4 ? L('الشمس الحين في اتجاه القبلة.', 'The sun is in the direction of the qibla now.') : turn > 0 ? L(`وقف قبال الشمس، والقبلة على يمينك بـ ${n}.`, `Face the sun. The qibla is ${n} to your right.`) : L(`وقف قبال الشمس، والقبلة على يسارك بـ ${n}.`, `Face the sun. The qibla is ${n} to your left.`);
    return `<div class="card line">${badge('sun', 'var(--morning)', '2.65rem')}<span class="grow"><b>${L('تأكد بالشمس', 'Check with the sun')}</b><small>${text} ${L('ولا تطالع الشمس مباشرة.', 'Never look straight at the sun.')}</small></span></div>`;
  }
  function qibla() {
    if (!S.place) return `<div class="page">${bar(L('القبلة', 'Qibla'))}<div class="empty">${icon('qibla')}<b>${L('القبلة تحتاج مكانك', 'The qibla needs your place')}</b></div><div class="stack" style="max-width:26rem;margin:auto">${problem()}${whereButton()}<a class="btn soft" href="#/settings/place">${icon('search')}${L('اختر مدينة', 'Choose a city')}</a></div></div>`;
    const { lat, lon } = S.place, q = PT.qiblaPath(lat, lon), sun = PT.Sun.position(clock.now(), lat, lon), isLive = compass.heading !== null, [sign, big, small] = advice(q), a = compass.accuracy;
    const fact = (title, value, note) => `<div><small>${title}</small><b>${value}</b><span>${note || '&nbsp;'}</span></div>`;
    const quality = a === null ? '' : a <= 10 ? L('ممتازة', 'Excellent') : a <= 20 ? L('جيدة', 'Good') : a <= 30 ? L('مقبولة', 'Fair') : L('ضعيفة', 'Weak');
    return `<div class="page wide">${bar(L('القبلة', 'Qibla'))}<div class="qpage"><div class="advice${compass.isOk ? ' ok' : ''}" aria-live="polite"><b>${sign ? icon(sign) : ''}<span>${big}</span></b><p>${small}</p>${compass.state === 'ask' ? `<button class="btn fit" data-do="compass">${icon('compass')}${L('شغّل البوصلة', 'Turn on the compass')}</button>` : ''}</div>` +
      `<div class="dialbox" style="--h: ${compass.turned.toFixed(2)};" role="img" aria-label="${L('القبلة ', 'Qibla ')}${F.degrees(q.bearing)}، ${F.side(q.bearing, S.lang)}">${Draw.dial({ bearing: q.bearing, sun: sun.altitude > 0 ? sun.azimuth : null, letters: letters(), live: isLive, ok: compass.isOk })}</div>` +
      `<div class="side"><div class="card facts">${fact(L('القبلة', 'Qibla'), F.degrees(q.bearing), F.side(q.bearing, S.lang))}${fact(L('المسافة لمكة', 'To Makkah'), F.km(q.meters / 1000, S.lang))}${isLive && a !== null ? fact(L('دقة البوصلة', 'Accuracy'), F.ltr('±' + Math.round(a) + '°'), quality) : ''}</div>${sunCard(q, sun)}` +
      (S.follows ? '' : `<div class="card stack"><p class="line">${icon('pin')}<span class="grow">${L(`الاتجاه محسوب من ${esc(S.place.ar)}، المدينة اللي اخترتها. إذا أنت في مكان ثاني، استخدم موقعك.`, `Worked out from ${esc(S.place.en)}, the city you chose. If you are somewhere else, use your location.`)}</span></p>${problem()}${whereButton(true)}</div>`) + '</div></div></div>';
  }

  // MARK: Adhkar

  function bigSet(id) {
    const s = App.SETS[id], share = Tally.share(id), isOpen = wide.matches && ui.route[0] === 'adhkar' && shelfOf() === id;
    return `<a class="skycard onsky press" data-k="${id}" href="#/adhkar/${id}"${isOpen ? ' aria-current="true"' : ''}>${Draw.scene(id === 'morning' ? 'morning' : 'dusk', '.txt, .ring')}<span class="txt grow"><b>${L(s.ar, s.en)}</b><small>${progressText(id, F.adhkar(App.entries(id).length, S.lang) + comma() + of(s.note))}</small></span>${ring(share, icon(share >= 1 ? 'check' : s.icon))}</a>`;
  }
  function beadsCard() {
    const n = Beads.turn().today;
    return `<a class="card line" href="#/tasbih">${badge('beads', 'var(--gold)', '2.9rem')}<span class="grow"><b>${L('المسبحة', 'Counter')}</b><small>${n > 0 ? L('سبّحت اليوم ' + F.times(n, 'ar'), F.times(n, 'en') + ' today') : L('سبّح وعدّ بلمسة', 'Count with a tap')}</small></span>${go}</a>`;
  }
  function setCard(id) {
    const s = App.SETS[id], share = Tally.share(id), isOpen = wide.matches && ui.route[0] === 'adhkar' && shelfOf() === id;
    return `<a class="card setcard" data-k="${id}" href="#/adhkar/${id}"${isOpen ? ' aria-current="true"' : ''}><span class="h">${badge(s.icon, 'var(--blue)')}${share > 0 ? ring(share, share >= 1 ? icon('check') : '', '--w:13') : ''}</span><b>${L(s.ar, s.en)}</b><small>${F.adhkar(App.entries(id).length, S.lang)}</small></a>`;
  }
  /** The short way from a page to a set. Sayyid al-Istighfar and the parts of chapters have a page of their own. */
  const quickHref = id => App.isPart(id) || !App.SETS[id] ? '#/adhkar/' + id : '#/hisn/' + App.SETS[id].number;
  const quickCard = (id, isTall) => { const s = App.SETS[id]; return `<a class="card quick${isTall === true ? ' tall' : ''}" data-k="${id}" href="${ui.route[0] === 'hisn' ? quickHref(id) : '#/adhkar/' + id}">${badge(s.icon, ui.route[0] === 'hisn' ? 'var(--gold)' : 'var(--blue)', '2.3rem')}<span>${L(s.ar, s.en)}</span></a>`; };
  function favourites() {
    const kept = Tally.favourites.map(id => App.adhkar[id]).filter(Boolean);
    return kept.length ? `<section><h2 class="head2">${L('المفضلة', 'Favorites')}</h2><div class="stack">${kept.map(({ chapter, dhikr }) => `<a class="card fav" data-k="${dhikr.id}" href="#/hisn/${chapter.number}/${dhikr.id}" lang="ar" dir="rtl"><span class="bk three">${esc(dhikr.text)}</span><small class="bk">${esc(chapter.title)}</small></a>`).join('')}</div></section>` : '';
  }
  const credit = () => `<p class="credit"><b>${L('من كتاب «حصن المسلم من أذكار الكتاب والسنة»', 'From “Hisn al-Muslim”')}</b><span>${L('الشيخ د. سعيد بن علي بن وهف القحطاني رحمه الله', 'by Sheikh Dr. Sa\'id ibn Ali ibn Wahf al-Qahtani, may Allah have mercy on him')}</span><a href="${BOOK}" target="_blank" rel="noopener">${icon('book')}${L('صفحة الكتاب في IslamHouse.com', 'The book at IslamHouse.com')}</a></p>`;
  const hourSet = () => { const x = App.today(); return x ? PT.adhkarTime(x.day, x.now) : isLate(App.sky()) ? 'evening' : 'morning'; };
  const shelfOf = () => App.SETS[ui.route[1]] ? ui.route[1] : wide.matches ? hourSet() : null;
  function adhkarList() {
    const two = ['morning', 'evening'];
    if (isLate(App.sky())) two.reverse();
    return `<div class="page">${bar(L('الأذكار', 'Adhkar'))}<div class="stack far"><div class="grid" style="--min:17.5rem">${two.map(bigSet).join('')}</div>${beadsCard()}<section><h2 class="head2">${L('باقي الأذكار', 'More adhkar')}</h2><div class="grid" style="--min:9rem">${App.OTHERS.map(setCard).join('')}</div></section>${favourites()}${credit()}</div></div>`;
  }
  function adhkar() {
    const shelf = shelfOf();
    if (wide.matches) return split(adhkarList(), reader(shelf, true), shelf);
    return shelf ? reader(shelf) : adhkarList();
  }

  // MARK: Reading and counting

  function card(shelf, x, i) {
    const n = Tally.count(shelf, x), all = App.target(x), isDone = n >= all, isLoved = Tally.favourites.includes(x.id), steps = App.steps(x), notes = App.notes(x), evening = shelf === 'evening' ? App.eveningLines(x) : [];
    let before = 0;
    const parts = steps.length < 2 ? '' : `<div class="sp">${steps.map(([ar, en, many]) => { const got = Math.min(many, Math.max(0, n - before)), state = got >= many ? 'p' : n >= before && !isDone ? 'c' : ''; before += many; return `<span class="${state}">${L(ar, en)} ${F.ltr(got + '/' + many)}</span>`; }).join('')}</div>`;
    const name = isDone ? L('تم', 'Done') : all === 1 ? L('قريته', 'I have read it') : L(`${n} من ${all}`, `${n} of ${all}`);
    return `<article class="dh${isDone ? ' done' : ''}" data-k="${x.id}" id="${x.id}" data-do="count" data-v="${x.id}"><div class="h"><span class="n">${i + 1}</span>` +
      (n > 0 ? act('recount', 'again', L('عدّه من جديد', 'Count again'), ` data-v="${x.id}"`) : '') + (all > 3 && !isDone ? act('finish', 'check', L('خلّصه كامل', 'Mark as complete'), ` data-v="${x.id}"`) : '') +
      `<button class="ib${isLoved ? ' on' : ''}" data-do="love" data-v="${x.id}" aria-pressed="${isLoved}" title="${isLoved ? L('شيله من المفضلة', 'Remove from favorites') : L('حطه في المفضلة', 'Add to favorites')}" aria-label="${L('المفضلة', 'Favorite')}">${icon(isLoved ? 'heart' : 'heartLine')}</button>${act('give', 'share', L('مشاركة', 'Share'), ` data-v="${x.id}"`)}</div>` +
      `<p class="tx" lang="ar" dir="rtl">${esc(x.text)}</p>${evening.map(t => `<p class="ev" lang="ar" dir="rtl">${esc(t)}</p>`).join('')}${parts}` +
      (notes.length ? `<div class="nt" lang="ar" dir="rtl">${notes.filter(t => !evening.includes(t)).map(t => `<p>${esc(t)}</p>`).join('')}</div>` : '') +
      `<button class="count" data-do="count" data-v="${x.id}"><i style="width:${percent(n / all)}"></i>${icon(isDone ? 'check' : 'tap')}<span>${name}</span></button></article>`;
  }
  function reader(shelf, isBeside) {
    const s = App.SETS[shelf], c = s ? App.byNumber(s.number) : App.chapters[shelf], list = App.entries(shelf), done = Tally.done(shelf), all = list.length, isAll = done === all, after = shelf === 'afterPrayer' && App.afterWhich();
    const title = s ? L(s.ar, s.en) : L('باب ', 'Chapter ') + c.number, pop = ui.pop === 'size' ? `<div class="pop" role="group" aria-label="${L('حجم الخط', 'Text size')}"><span>${L('حجم الخط', 'Text size')}</span><div>${icon('aa')}<input type="range" min="0.8" max="1.8" step="0.05" value="${S.size}" data-in="size" aria-label="${L('حجم الخط', 'Text size')}"><span style="font-size:1.6rem;display:grid">${icon('aa')}</span></div></div>`
      : ui.pop === 'reset' ? `<div class="pop"><span>${L('تبدأ العد من جديد؟', 'Start counting again?')}</span><button class="btn fit" data-do="reset" data-v="${shelf}">${L('ابدأ من جديد', 'Start again')}</button><button class="btn soft fit" data-do="pop" data-v="">${L('لا', 'Cancel')}</button></div>` : '';
    return `<div class="page narrow" style="--read:${S.size}">${bar(title, { back: isBeside ? '' : s ? '#/adhkar' : '#/hisn', acts: act('pop', 'aa', L('حجم الخط', 'Text size'), ` data-v="${ui.pop === 'size' ? '' : 'size'}" aria-expanded="${ui.pop === 'size'}"`) + (done > 0 || list.some(x => Tally.count(shelf, x)) ? act('pop', 'again', L('ابدأ من جديد', 'Start again'), ` data-v="${ui.pop === 'reset' ? '' : 'reset'}" aria-expanded="${ui.pop === 'reset'}"`) : ''), more: `<div class="pline"><i style="width:${percent(all ? done / all : 0)}"></i></div>${pop}` })}` +
      `<div class="ptop">${book(c.title)}${after ? `<em>${L('بعد صلاة ' + nameOf(after), 'After ' + nameOf(after))}</em>` : ''}<span>${L(`خلصت ${done} من ${all}`, `${done} of ${all} done`)}</span></div>` +
      `<div class="stack">${list.map((x, i) => card(shelf, x, i)).join('')}${isAll ? `<div class="alldone onsky">${Draw.scene('night', 'svg.ar, .grow')}<svg class="ar" viewBox="0 0 48 54" aria-hidden="true"><path d="${Draw.arch(3, 3, 42, 49).d}" fill="none" stroke="var(--sun)" stroke-width="3.4" stroke-linecap="round"/><path d="M15 34l6.4 6.4L33.6 27" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="grow"><b>${L('ما شاء الله، خلصتها كلها', 'All done, ma sha Allah')}</b>${L('تقبل الله منك', 'May Allah accept it from you')}</span></div>` : ''}` +
      `${s && App.isPart(shelf) ? `<a class="btn soft" href="#/hisn/${s.number}">${icon('book')}${L('الباب كامل في حصن المسلم', 'The whole chapter in Hisn al-Muslim')}</a>` : ''}${credit()}</div></div>`;
  }
  /** What is being read now: a set of adhkar or a chapter of the book. */
  function openShelf() { return ui.route[0] === 'adhkar' ? shelfOf() : ui.route[0] === 'hisn' ? chapterOf() : null; }
  function count(id, to) {
    const shelf = openShelf(), x = App.adhkar[id].dhikr, all = App.target(x), was = Tally.count(shelf, x), n = Math.min(all, to === undefined ? was + 1 : to);
    if (n === was) return;
    Tally.put(shelf, x, n);
    render();
    if (n < all || to === 0) return;
    if (navigator.vibrate) navigator.vibrate(25);
    const list = App.entries(shelf), i = list.findIndex(e => e.id === id), next = list.slice(i + 1).find(e => !Tally.isDone(shelf, e)) || list.find(e => !Tally.isDone(shelf, e));
    setTimeout(() => { const el = next ? doc.getElementById(next.id) : $('.alldone'); if (el && openShelf() === shelf) el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: next ? 'start' : 'center' }); }, 420);
  }

  // MARK: The book

  const chapterOf = () => { const c = App.byNumber(parseInt(ui.route[1], 10)); return c ? c.id : wide.matches ? (App.chapters[Tally.last] || HISN[0]).id : null; };
  const chapterRow = (c, o = {}) => `<a class="card chap" data-k="${c.id}" href="#/hisn/${c.number}${o.dhikr ? '/' + o.dhikr : ''}"${wide.matches && chapterOf() === c.id ? ' aria-current="true"' : ''}><span class="no"><svg viewBox="0 0 38 42" aria-hidden="true"><path d="${Draw.arch(0, 0, 38, 42).d}z"/></svg><span>${c.number}</span></span><span class="grow">${book(c.title)}${o.line ? `<span class="ex" lang="ar" dir="rtl">${esc(o.line)}</span>` : `<small>${F.adhkar(c.adhkar.length, S.lang)}</small>`}</span></a>`;
  function hisnList() {
    const words = ui.book.trim(), last = App.chapters[Tally.last], hits = words ? App.searchBook(words) : null;
    const found = hits && (hits.length ? `<p class="small" role="status">${F.chapters(hits.length, S.lang)}</p><div class="grid" style="--min:20rem">${hits.slice(0, 60).map(h => chapterRow(h.chapter, h)).join('')}</div>`
      : `<div class="empty">${icon('search')}<b>${L(`ما لقينا «${esc(words)}»`, `Nothing found for “${esc(words)}”`)}</b>${L('جرّب كلمة ثانية، مثل: السفر، النوم، المطر.', 'Try another word. The book is in Arabic, for example السفر (travel).')}</div>`);
    return `<div class="page">${bar(L('حصن المسلم', 'Hisn al-Muslim'))}<div class="stack far"><label class="field">${icon('search')}<input type="search" data-in="book" data-k="search" value="${esc(ui.book)}" placeholder="${L('ابحث في الأبواب والأدعية', 'Search chapters and duas (in Arabic)')}" aria-label="${L('ابحث في الأبواب والأدعية', 'Search chapters and duas (in Arabic)')}" autocomplete="off" enterkeyhint="search">${ui.book ? `<button data-do="clearBook" aria-label="${L('امسح', 'Clear')}">${icon('close')}</button>` : ''}</label>` +
      (found ? `<div class="stack" data-k="found">${found}</div>` : `<div class="stack far" data-k="all">${last ? `<a class="skycard slim onsky press" href="#/hisn/${last.number}">${Draw.scene('night', '.txt, .i')}${icon('bookmark')}<span class="txt grow"><small>${L('كمّل من وين وقفت', 'Carry on reading')}</small>${book(last.title)}</span>${go}</a>` : ''}` +
        `<section><h2 class="head2">${L('أهم الأذكار', 'Most used')}</h2><div class="grid" style="--min:9.6rem">${App.QUICK.map(quickCard).join('')}</div></section>` +
        `<section><h2 class="head2">${L('فهرس الكتاب', 'The whole book')}<small>${L(`${F.chapters(HISN.length, 'ar')}، ${F.adhkar(Object.keys(App.adhkar).length, 'ar')}`, `${HISN.length} chapters, ${Object.keys(App.adhkar).length} adhkar`)}</small></h2><div class="grid" style="--min:20rem">${HISN.map(c => chapterRow(c)).join('')}</div></section></div>`) + credit() + '</div></div>';
  }
  function hisn() {
    const id = chapterOf();
    if (wide.matches) return split(hisnList(), reader(id, true), id);
    return id ? reader(id) : hisnList();
  }

  // MARK: The free counter

  function tasbih() {
    const b = Beads.turn(), p = App.PHRASES[b.phrase], shown = b.goal || 33, round = Math.max(1, Math.ceil(b.count / shown));
    return `<div class="page wide">${bar(L('المسبحة', 'Counter'), { back: side.matches ? '' : '#/adhkar', acts: b.count > 0 ? act('unbead', 'again', L('صفّر العداد', 'Reset')) : '' })}<div class="tasbih" data-do="bead"><button class="beads" data-do="bead" aria-label="${L('سبّح', 'Count')}">${Draw.beads(shown, Beads.inRound, b.count)}<span class="mid"><b aria-live="polite">${b.count}</b><em>${of(p)}</em>${b.goal ? `<small>${L('الدورة ', 'Round ')}${round}</small>` : ''}</span></button>` +
      `<div class="bchoice" data-do="none"><div class="seg" role="group" aria-label="${L('العدد', 'Goal')}">${[33, 100, 0].map(n => `<button data-do="goal" data-v="${n}" aria-pressed="${b.goal === n}">${n || L('بلا حد', 'No limit')}</button>`).join('')}</div>` +
      `<div class="rows plist">${App.PHRASES.map((x, i) => `<button data-do="phrase" data-v="${i}" aria-pressed="${i === b.phrase}"><span class="grow"><b class="t1">${of(x)}</b><small class="t2">${L(x[2], x[3])}</small></span>${i === b.phrase ? icon('check') : ''}</button>`).join('')}</div><p class="small">${L('مجموع اليوم: ', 'Today: ')}${F.num(b.today)}</p></div></div></div>`;
  }

  // MARK: Month

  function month() {
    const t = App.timetable();
    if (!t) return noPlace();
    const z = zone(), now = clock.now(), here = PT.local(now, z), y = here.getUTCFullYear(), m = here.getUTCMonth() + ui.month, start = Date.UTC(y, m, 1), today = Date.UTC(y, here.getUTCMonth(), here.getUTCDate()), length = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const days = [...Array(length)].map((_, i) => t.noon(now, Math.round((start - today) / PT.DAY) + i)), a = App.hijri(days[0]), b = App.hijri(days[length - 1]), this_ = t.noon(now), l = S.lang;
    const hijri = a.month === b.month ? `${F.hijriMonth(a, l)} ${a.year}` : `${F.hijriMonth(a, l)} – ${F.hijriMonth(b, l)} ${b.year}`;
    const rows = days.map(at => { const d = t.day(at), h = App.hijri(at), isToday = at === this_; return `<tr class="${isToday ? 'today' : F.isFriday(at, z) ? 'fri' : ''}"${isToday ? ' aria-current="date"' : ''}><th scope="row">${F.day(at, z)} <span class="wd">${F.weekday(at, l, z)}</span><small>${h.day}<span class="wd"> ${F.hijriMonth(h, l)}</span></small></th>${d.times.map(e => `<td>${F.shortTime(e.date, z)}</td>`).join('')}</tr>`; });
    return `<div class="page">${bar(L('جدول الشهر', 'Month timetable'), { back: side.matches ? '' : '#/', acts: act('print', 'print', L('اطبع', 'Print')) })}<div class="mhead"><button class="ib" data-do="month" data-v="-1"${ui.month <= -12 ? ' disabled' : ''} aria-label="${L('الشهر اللي قبل', 'Previous month')}">${icon('back', 'flip')}</button><div aria-live="polite"><b>${F.monthYear(days[0], l, z)}</b><small>${hijri} · ${esc(App.placeName(S.place))}</small></div><button class="ib" data-do="month" data-v="1"${ui.month >= 24 ? ' disabled' : ''} aria-label="${L('الشهر القادم', 'Next month')}">${icon('chevron', 'flip')}</button></div>` +
      `<table class="month"><thead><tr><th scope="col">${L('اليوم', 'Day')}</th>${PT.PRAYERS.map(p => `<th scope="col">${nameOf(p)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>${days.some(d => t.day(d).isEstimated) ? estimateNote({ isEstimated: true }) : ''}</div>`;
  }

  // MARK: Settings

  const link = (href, name, color, title, value) => `<a href="${href}"${wide.matches && location.hash.split('?')[0] === href ? ' aria-current="true"' : ''}>${badge(name, color, '1.9rem')}<span>${title}</span>${value === undefined ? '' : `<span class="val">${value}</span>`}${go}</a>`;
  const choice = (key, name, color, title, options) => `<label class="labeled">${badge(name, color, '1.9rem')}<span class="grow">${title}</span><select class="pick" data-set="${key}">${options.map(([v, t]) => `<option value="${v}"${S[key] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const names = group => Object.entries(App.NAMES[group]).map(([k, v]) => [k, of(v)]);
  const signed = n => F.ltr((n > 0 ? '+' : '−') + Math.abs(n));
  const step = (what, v, title, lo, hi, n) => `<span class="steps"><button data-do="${what}" data-v="${v}" data-by="-1"${n <= lo ? ' disabled' : ''} aria-label="${L('أنقص ' + title, title + ' earlier')}">${icon('minus')}</button><button data-do="${what}" data-v="${v}" data-by="1"${n >= hi ? ' disabled' : ''} aria-label="${L('زوّد ' + title, title + ' later')}">${icon('plus')}</button></span>`;
  function placeState() {
    if (!S.place) return L('المواقيت والقبلة تحتاج مكانك', 'The times and the qibla need it');
    if (ui.finding) return L('نحدد مكانك…', 'Finding you…');
    return S.follows ? L('موقعك، تحدّث ', 'Your location, updated ') + F.ago(S.readAt, S.lang, clock.now()) : L('مدينة اخترتها. اضغط لتغييرها', 'A city you chose. Tap to change it');
  }
  function settingsList() {
    const changed = Object.keys(S.adjust).length, n = S.alerts.filter(p => p !== 'sunrise').length;
    const alerts = !S.alerts.length ? L('مقفلة', 'Off') : Notification_() === 'denied' ? L('ممنوعة', 'Blocked') : !n ? nameOf('sunrise') : n === 5 ? L('كل الصلوات', 'All prayers') : L(`${n} من 5`, `${n} of 5`);
    return `<div class="page narrow">${bar(L('الإعدادات', 'Settings'))}<a class="skycard onsky press" href="#/settings/place"${wide.matches && (ui.route[1] || 'place') === 'place' ? ' aria-current="true"' : ''}>${Draw.scene(App.sky(), '.txt, .badge2')}<span class="badge2">${icon(S.place && S.follows ? 'here' : 'pin')}</span><span class="txt grow"><b>${S.place ? esc(App.placeName(S.place)) : L('حدد مكانك', 'Set your place')}</b><small>${placeState()}</small></span>${go}</a>` +
      `<h2 class="sect">${L('حساب المواقيت', 'Prayer times')}</h2><div class="rows icons">${link('#/settings/method', 'horizon', 'var(--morning)', L('طريقة الحساب', 'Method'), of(App.NAMES.method[S.method]))}${choice('madhab', 'sun', 'var(--afternoon)', L('مذهب العصر', 'Asr madhab'), names('madhab'))}` +
      (S.place && Math.abs(S.place.lat) >= 45 ? choice('high', 'globe', 'var(--noon)', L('خطوط العرض العالية', 'High latitude'), names('high')) : '') + link('#/settings/adjust', 'plusminus', 'var(--dusk)', L('تعديل الدقائق', 'Adjust minutes'), changed ? F.count(changed, S.lang, 'تعديل واحد', 'تعديلين', 'تعديلات', 'تعديل', 'change', 'changes') : L('بدون', 'None')) +
      `<div>${badge('moon', 'var(--night)', '1.9rem')}<span class="grow">${L('التاريخ الهجري', 'Hijri date')}<small class="t2">${F.hijri(App.hijri(clock.now()), S.lang)}${S.hijri ? ' (' + signed(S.hijri) + ')' : ''}</small></span>${step('hijri', '', L('التاريخ الهجري', 'Hijri date'), -2, 2, S.hijri)}</div></div>` +
      (canAlert ? `<h2 class="sect">${L('التنبيهات', 'Alerts')}</h2><div class="rows icons">${link('#/settings/alerts', 'bell', 'var(--live)', L('تنبيهات الصلاة', 'Prayer alerts'), alerts)}</div>` : '') +
      `<h2 class="sect">${L('المظهر واللغة', 'Look and language')}</h2><div class="rows icons">${choice('lang', 'globe', 'var(--blue)', L('اللغة', 'Language'), [['ar', 'العربية'], ['en', 'English']])}${choice('look', 'half', 'var(--night)', L('المظهر', 'Appearance'), names('look'))}</div>` +
      `<h2 class="sect">${L('أجهزتك', 'Your devices')}</h2><div class="rows icons">${link('#/widgets', 'widgets', 'var(--gold)', L('أشكال الودجت', 'Widget designs'))}<button data-do="send">${badge('phone', 'var(--ok)', '1.9rem')}<span class="grow">${L('افتحها على جهاز ثاني', 'Open on another device')}<small class="t2">${L('رابط فيه مكانك وإعداداتك', 'A link with your place and settings')}</small></span>${icon('share')}</button>` +
      (ui.install ? `<button data-do="install">${badge('download', 'var(--blue)', '1.9rem')}<span class="grow">${L('ثبّتها كبرنامج على هالجهاز', 'Install it on this device')}</span></button>` : '') + (doc.fullscreenEnabled ? `<button data-do="full">${badge(doc.fullscreenElement ? 'shrink' : 'expand', 'var(--noon)', '1.9rem')}<span class="grow">${doc.fullscreenElement ? L('اطلع من ملء الشاشة', 'Leave full screen') : L('ملء الشاشة', 'Full screen')}</span></button>` : '') + '</div>' +
      `<h2 class="sect">${L('عن البرنامج', 'About')}</h2><div class="rows icons">${link('#/settings/about', 'fx', 'var(--gold)', L('كيف نحسب المواقيت والقبلة', 'How times and qibla are worked out'))}${link('#/settings/privacy', 'shield', 'var(--ok)', L('الخصوصية', 'Privacy'))}${link('#/settings/support', 'mail', 'var(--blue)', L('الدعم والمصادر', 'Support and sources'))}</div>` +
      `<p class="foot" style="text-align:center;padding:.8rem 0">${L('مواقيت الصلاة والقبلة والأذكار', 'Prayer Time Anywhere')} ${F.ltr('2.0')}</p></div>`;
  }

  const cityRow = c => `<button data-do="city" data-v="${App.CITY.indexOf(c)}"><span>${esc(App.placeName(c))}</span><small class="t2">${esc(App.countryName(c.cc))}</small>${!S.follows && S.place && S.place.en === c.en ? `<span class="val good">${icon('check')}</span>` : ''}</button>`;
  function placePage() {
    const words = ui.place.trim(), hits = words ? App.searchCities(words, 40) : null, p = S.place;
    const known = p ? `<div class="card stack"><div class="skycard slim onsky">${Draw.scene(App.sky(), '.txt, .badge2')}<span class="badge2">${icon(S.follows ? 'here' : 'pin')}</span><span class="txt grow"><b>${esc(App.placeName(p))}</b><small>${[esc(App.countryName(p.cc)), `<span style="white-space:nowrap">${F.ltr(p.lat.toFixed(4) + ', ' + p.lon.toFixed(4))}</span>`].filter(Boolean).join(' · ')}</small></span></div>` +
      `<div class="line" style="flex-wrap:wrap"><span class="pill ${S.follows ? 'ok' : 'blue'}">${icon(S.follows ? 'here' : 'pin')}${S.follows ? L('تلقائي', 'Automatic') : L('مدينة مختارة', 'Chosen city')}</span>${S.follows ? `<span class="small">${L('آخر تحديث ', 'Updated ')}${F.ago(S.readAt, S.lang, clock.now())}${S.accuracy ? comma() + (S.accuracy <= 200 ? L('دقيق', 'Precise') : L('في حدود ', 'within ') + F.km(S.accuracy / 1000, S.lang)) : ''}</span>` : ''}</div>${problem()}${whereButton()}</div>` : `<div class="stack">${problem()}${whereButton()}</div>`;
    const recent = S.recent.filter(r => App.CITY.some(c => c.en === r.en)).map(r => App.CITY.find(c => c.en === r.en));
    const zones = (() => { try { return Intl.supportedValuesOf('timeZone'); } catch (e) { return [...new Set(App.CITY.map(c => c.tz))].sort(); } })();
    const input = (id, title, value, more) => `<label>${title}<input id="${id}" value="${esc(value)}" autocomplete="off" ${more || ''}></label>`;
    return `<div class="page narrow">${bar(L('المكان', 'Place'), { back: wide.matches ? '' : '#/settings' })}<div class="stack far"><label class="field">${icon('search')}<input type="search" data-in="place" value="${esc(ui.place)}" placeholder="${L('ابحث عن مدينة', 'Search for a city')}" aria-label="${L('ابحث عن مدينة', 'Search for a city')}" autocomplete="off" enterkeyhint="search">${ui.place ? `<button data-do="clearPlace" aria-label="${L('امسح', 'Clear')}">${icon('close')}</button>` : ''}</label>` +
      (hits ? hits.length ? `<div class="rows" data-k="hits">${hits.map(cityRow).join('')}</div>` : `<div class="empty" data-k="none">${icon('search')}<b>${L(`ما لقينا «${esc(words)}»`, `Nothing found for “${esc(words)}”`)}</b>${L('جرّب أقرب مدينة كبيرة، أو اكتب الإحداثيات تحت.', 'Try the nearest large city, or enter the coordinates below.')}</div>`
        : `<div class="stack far" data-k="known">${known}${recent.length ? `<section><h2 class="head2">${L('مدن اخترتها قبل', 'Cities you chose')}</h2><div class="rows">${recent.map(cityRow).join('')}</div></section>` : ''}<section><h2 class="head2">${L('مدن', 'Cities')}</h2><div class="rows">${App.commonCities().map(cityRow).join('')}</div></section></div>`) +
      `<details data-k="manual-${S.lang}" data-keep><summary>${L('اكتب الإحداثيات بنفسك', 'Enter coordinates yourself')}</summary><div class="card manual">${input('m-name', L('اسم المكان', 'Name of the place'), '', 'style="direction:inherit"')}<div class="two">${input('m-lat', L('خط العرض', 'Latitude'), '', 'inputmode="text" placeholder="25.2854"')}${input('m-lon', L('خط الطول', 'Longitude'), '', 'inputmode="text" placeholder="51.5310"')}</div>` +
      `<label>${L('المنطقة الزمنية', 'Time zone')}<select id="m-tz">${zones.map(z => `<option${z === zone() ? ' selected' : ''}>${z}</option>`).join('')}</select></label><button class="btn soft" data-do="manual">${L('استخدم هالمكان', 'Use this place')}</button></div></details></div></div>`;
  }
  function methodPage() {
    const day = m => new PT.Timetable(App.settingsFor(m)).day(clock.now());
    return `<div class="page narrow">${bar(L('طريقة الحساب', 'Method'), { back: wide.matches ? '' : '#/settings' })}<div class="stack"><p class="lead">${L('قارن أوقات اليوم بمسجدك واختر الأقرب. الفرق يكون في الفجر والعشاء.', 'Compare today\'s times with your mosque and pick the closest. The difference is in Fajr and Isha.')}</p>${Object.keys(PT.METHODS).map(m => { const on = S.method === m, d = S.place && day(m); return `<button class="card method${on ? ' on' : ''}" data-do="method" data-v="${m}" aria-pressed="${on}"><span class="h">${of(App.NAMES.method[m])}<span class="radio">${on ? icon('check') : ''}</span></span><small class="small">${of(App.DETAIL[m])}</small>${d ? `<span class="five">${d.prayers.map(t => `<span class="${t.prayer === 'fajr' || t.prayer === 'isha' ? 'k' : ''}"><small>${nameOf(t.prayer)}</small><span>${F.shortTime(t.date, zone())}</span></span>`).join('')}</span>` : ''}</button>`; }).join('')}</div></div>`;
  }
  function adjustPage() {
    const d = S.place && App.timetable().day(clock.now());
    return `<div class="page narrow">${bar(L('تعديل الدقائق', 'Adjust minutes'), { back: wide.matches ? '' : '#/settings' })}<div class="rows icons">${PT.PRAYERS.map(p => { const n = S.adjust[p] || 0; return `<div data-k="${p}">${badge(p, tint(p), '1.9rem')}<span class="grow">${nameOf(p)}<small class="t2"${n ? ' style="color:var(--blue)"' : ''}>${d ? time(d[p]) : '—'}${n ? ` (${n > 0 ? '+' : '−'}${F.minutes(Math.abs(n), S.lang)})` : ''}</small></span>${step('adjust', p, nameOf(p), -30, 30, n)}</div>`; }).join('')}</div>` +
      `<p class="foot">${L('استخدمها إذا مسجدك يقدّم أو يأخّر عن الحساب.', 'Use this when your mosque is earlier or later than the calculation.')}</p>${Object.keys(S.adjust).length ? `<button class="btn soft" style="margin-top:1rem" data-do="unadjust">${L('رجّعها كلها مثل الحساب', 'Back to the calculated times')}</button>` : ''}</div>`;
  }
  function alertsPage() {
    const isAll = S.alerts.length === PT.PRAYERS.length, isDenied = Notification_() === 'denied';
    return `<div class="page narrow">${bar(L('تنبيهات الصلاة', 'Prayer alerts'), { back: wide.matches ? '' : '#/settings' })}<div class="stack">${isDenied ? `<p class="note bad">${icon('bellOff')}<span>${L('التنبيهات ممنوعة من المتصفح، فما راح يطلع لك شي لين تسمح بها من إعداداته.', 'Notifications are blocked in the browser, so nothing will appear until you allow them in its settings.')}</span></p>` : ''}` +
      `<div><h2 class="sect" style="margin-top:.4rem">${L('نبهني وقت', 'Tell me at')}</h2><div class="rows icons">${PT.PRAYERS.map(p => `<label>${badge(p, tint(p), '1.9rem')}<span>${nameOf(p)}</span><input class="switch" type="checkbox" role="switch" data-alert="${p}"${S.alerts.includes(p) ? ' checked' : ''}></label>`).join('')}<button data-do="allAlerts" style="color:var(--blue)">${isAll ? L('قفلها كلها', 'Turn all off') : L('شغلها كلها', 'Turn all on')}</button></div></div>` +
      `<p class="note plain">${icon('info')}<span>${L('التنبيه هنا يشتغل والصفحة مفتوحة بس. عشان يوصلك دايم، شغّل التنبيهات من البرنامج على جوالك.', 'Alerts here work only while this page is open. For alerts that always arrive, turn them on in the app on your phone.')}</span></p>${canAlert ? `<button class="btn soft" data-do="tryAlert"${isDenied ? ' disabled' : ''}>${icon('bell')}${L('جرّب التنبيه', 'Try an alert')}</button>` : ''}</div></div>`;
  }
  const prose = (title, blocks, more) => `<div class="page narrow">${bar(title, { back: wide.matches ? '' : '#/settings' })}<div class="prose">${blocks.map(([h, t]) => `<section><h2>${h}</h2><p>${t}</p></section>`).join('')}${more || ''}</div></div>`;
  const mail = `<a href="mailto:${SUPPORT}">${SUPPORT}</a>`;
  const aboutPage = () => prose(L('كيف نحسب', 'How it works'), [
    [L('المواقيت', 'Prayer times'), L('تنحسب في جهازك من مكان الشمس الفعلي لمدينتك في كل يوم، بدون إنترنت. المغرب والظهر نقرّبهم للدقيقة اللي بعدها، والشروق للي قبلها، عشان ما يطلع وقت قبل دخوله. ونفس الحساب بالضبط في البرنامج على جوالك.', 'They are worked out on your device from where the sun really is over your city each day, without the internet. Maghrib and Dhuhr are rounded up to the next minute and sunrise down, so no time is shown before it has begun. The app on your phone uses exactly the same calculation.')],
    [L('الفجر والعشاء في الشمال', 'Fajr and Isha in the north'), L('في الصيف ببريطانيا وأيرلندا ما يغيب الشفق كامل أو يتأخر وايد، فما يطلع فجر واضح بالزاوية. في هالأيام بس نستخدم نسبة من الليل، ونقولها لك في صفحة الصلاة. وباقي السنة نستخدم الفجر الحقيقي.', 'In summer in Britain and Ireland twilight never ends or ends very late, so there is no clear dawn at the angle. Only on those days a share of the night is used, and the prayer page says so. The rest of the year uses the true dawn.')],
    [L('القبلة', 'The qibla'), L('الاتجاه هو أقصر طريق على الأرض من مكانك إلى الكعبة. والبوصلة تشير للشمال الحقيقي، ونصحح فرق الشمال المغناطيسي حسب مكانك بنموذج WMM2025. أي معدن أو مغناطيس قريب يأثر على البوصلة.', 'The direction is the shortest way over the earth from you to the Kaaba. The compass points to true north, corrected for your place with the WMM2025 magnetic model. Metal and magnets nearby disturb any compass.')],
    [L('تأكد من مسجدك', 'Check with your mosque'), L('المساجد تختلف في طريقة الحساب ووقت الإقامة. إذا فيه فرق ثابت، عدّله من «تعديل الدقائق».', 'Mosques differ in method and in the time of iqamah. If the difference stays the same, set it in Adjust minutes.')]]);
  const privacyPage = () => prose(L('الخصوصية', 'Privacy'), [
    [L('ما نجمع عنك شي', 'We collect nothing about you'), L('ما فيه حسابات ولا إعلانات ولا تتبع. إعداداتك ومكانك وأذكارك تنحفظ في هالمتصفح فقط، والحساب كله يصير في جهازك.', 'There are no accounts, ads or trackers. Your settings, place and adhkar stay in this browser, and everything is worked out on your device.')],
    [L('الموقع', 'Location'), L('نطلبه إذا ضغطت «استخدم موقعي»، عشان المواقيت والقبلة. ما ينرسل لأحد، واسم المدينة نطلعه من قائمة داخل الصفحة. وتقدر ترفضه وتختار مدينتك بنفسك.', 'It is asked for when you press Use my location, for the times and the qibla. It is sent to nobody, and the name of the city comes from a list inside the page. You can decline and choose your city yourself.')],
    [L('الرابط بين أجهزتك', 'The link between your devices'), L('رابط «افتحها على جهاز ثاني» فيه مكانك وإعداداتك بعد علامة #، والمتصفح ما يرسل هالجزء للموقع. بس أي شخص معه الرابط يقدر يقرأه، فأرسله لنفسك فقط.', 'The link from Open on another device holds your place and settings after the # sign, a part that browsers send to no site. Anybody who has the link can read it, so send it only to yourself.')],
    [L('الاستضافة', 'Hosting'), L('ملفات الصفحة تجي من GitHub Pages، وGitHub يسجّل عنوان الإنترنت لكل زيارة مثل أي موقع، حسب سياسة خصوصيته.', 'The files of this page come from GitHub Pages. Like any web host, GitHub logs the internet address of each visit under its own privacy statement.')],
    [L('للتواصل', 'Contact'), mail]]);
  const supportPage = () => prose(L('الدعم والمصادر', 'Support and sources'), [
    [L('عندك ملاحظة؟', 'Something wrong?'), L('راسلنا واكتب مدينتك وطريقة الحساب ونوع جهازك: ', 'Write to us with your city, your method and your device: ') + mail],
    [L('حصن المسلم', 'Hisn al-Muslim'), L('نص كتاب «حصن المسلم من أذكار الكتاب والسنة»، تأليف الشيخ د. سعيد بن علي بن وهف القحطاني رحمه الله، كامل مثل ما نشره IslamHouse.com، وبإذن مكتوب منهم. إذا لقيت خطأ في النص بلّغنا عشان نصلحه ونبلّغ المصدر.', 'The full text of Hisn al-Muslim by Sheikh Dr. Sa\'id ibn Ali ibn Wahf al-Qahtani, as published by IslamHouse.com and with their written permission. If you find a mistake in the text, tell us so we can fix it and tell the source.')]],
    `<p><a href="${BOOK}" target="_blank" rel="noopener">${L('صفحة الكتاب في IslamHouse.com', 'The book at IslamHouse.com')}</a></p>`);
  const SUB = { place: placePage, method: methodPage, adjust: adjustPage, alerts: alertsPage, about: aboutPage, privacy: privacyPage, support: supportPage };
  function settings() {
    const id = SUB[ui.route[1]] ? ui.route[1] : wide.matches ? 'place' : null;
    if (wide.matches) return split(settingsList(), SUB[id](), id);
    return id ? SUB[id]() : settingsList();
  }

  const PAGES = { '': home, qibla, adhkar, hisn, tasbih, month, settings, widgets: () => Studio.page(bar(L('الودجت', 'Widgets'), { back: side.matches ? '' : '#/settings' })) };

  // MARK: Alerts. The browser shows them only while the page is open, and the page says so.

  function Notification_() { return canAlert ? Notification.permission : 'denied'; }
  async function setAlerts(list, on) {
    if (on && Notification_() !== 'granted') {
      const answer = await Notification.requestPermission();
      if (answer !== 'granted') { say(L('التنبيهات ممنوعة من المتصفح. اسمح بها من إعداداته.', 'Notifications are blocked. Allow them in the browser\'s settings.'), 'bellOff'); render(); return false; }
    }
    S.alerts = PT.PRAYERS.filter(p => list.includes(p) ? on : S.alerts.includes(p));
    App.save();
    render();
    return true;
  }
  function notify(title, body, tag) {
    const options = { body, tag, icon: 'icons/icon-192.png', lang: S.lang, dir: S.lang === 'ar' ? 'rtl' : 'ltr' };
    const plain = () => { try { new Notification(title, options); } catch (e) { /* This browser wants them from the helper only. */ } };
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(title, options)).catch(plain); else plain();
  }
  let seen = clock.now();
  function ringBells(now) {
    if (now - seen > 10 * 60000 || now < seen) seen = now - 60000;
    if (S.place && S.alerts.length && Notification_() === 'granted') {
      const t = App.timetable();
      for (const e of [...t.day(t.noon(now, -1)).times, ...t.day(now).times]) if (e.date > seen && e.date <= now && S.alerts.includes(e.prayer)) {
        const p = e.prayer, place = App.placeName(S.place), at = time(e.date);
        notify(p === 'sunrise' ? `${nameOf(p)} ${at}` : L(`صلاة ${nameOf(p)} ${at}`, `${nameOf(p)} ${at}`),
          p === 'sunrise' ? L(`أشرقت الشمس في ${place}، وانتهى وقت الفجر`, `The sun is up in ${place}, and Fajr time is over`) : p === 'maghrib' && App.hijri(e.date).month === 9 ? L(`دخل وقت المغرب والإفطار في ${place}`, `Time for Maghrib and iftar in ${place}`) : L(`دخل وقت الصلاة في ${place}`, `It is time to pray in ${place}`), p + e.date);
      }
    }
    seen = now;
  }

  // MARK: What the buttons do

  let hush = 0;
  function say(text, name) {
    const t = $('.toast');
    t.innerHTML = `<span>${icon(name || 'check')}${esc(text)}</span>`;
    t.classList.add('on');
    clearTimeout(hush);
    hush = setTimeout(() => t.classList.remove('on'), 3200);
  }
  async function give(data, done) {
    try {
      if (navigator.share && query('(pointer: coarse)').matches) { await navigator.share(data); return; }
      await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join('\n'));
      say(done, 'check');
    } catch (e) { if (!e || e.name !== 'AbortError') say(L('المتصفح ما سمح بالنسخ', 'The browser did not allow copying'), 'info'); }
  }
  let awake = null;
  async function stayAwake() { try { awake = doc.fullscreenElement && navigator.wakeLock ? await navigator.wakeLock.request('screen') : awake && await awake.release() && null; } catch (e) { awake = null; } }
  const change = (key, value) => { S[key] = value; App.save(); render(); };
  const DO = {
    none() {},
    back(el, e) { if (ui.depth > 1) { e.preventDefault(); history.back(); } },
    lang: el => change('lang', el.dataset.v), look: el => change('look', el.dataset.v), method: el => change('method', el.dataset.v),
    where: () => locate(false),
    city(el) { const c = App.CITY[el.dataset.v]; App.choose(c, false); App.remember(c); ui.place = ''; ui.problem = ''; say(L('المواقيت الحين حسب ' + c.ar, 'Times are now for ' + c.en), 'pin'); if (ui.route[0] === 'settings' && !wide.matches) location.hash = '#/'; else render(); },
    manual() {
      const v = id => doc.getElementById(id).value.trim(), number = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٫]/g, '.'), p = App.cleanPlace({ lat: number(v('m-lat')), lon: number(v('m-lon')), ar: v('m-name') || 'مكان محفوظ', en: v('m-name') || 'Saved place', tz: v('m-tz') });
      if (!p || !v('m-lat') || !v('m-lon')) return say(L('تأكد من الأرقام: العرض من 90- إلى 90، والطول من 180- إلى 180', 'Check the numbers: latitude −90 to 90, longitude −180 to 180'), 'info');
      App.choose(p, false); say(L('المواقيت الحين حسب ' + p.ar, 'Times are now for ' + p.en), 'pin'); if (wide.matches) render(); else location.hash = '#/';
    },
    async bell(el) { const p = el.dataset.v, on = !S.alerts.includes(p); if (await setAlerts([p], on)) say(on ? L(`بننبهك وقت ${nameOf(p)} والصفحة مفتوحة`, `You'll be told at ${nameOf(p)} while this page is open`) : L(`تنبيه ${nameOf(p)} مقفل`, `${nameOf(p)} alert is off`), on ? 'bell' : 'bellOff'); },
    allAlerts: () => setAlerts(PT.PRAYERS, S.alerts.length !== PT.PRAYERS.length),
    async tryAlert() { if (Notification_() === 'granted' || await Notification.requestPermission() === 'granted') notify(L('تنبيه تجربة', 'Test alert'), L('كذا بيوصلك تنبيه الصلاة.', 'Your prayer alerts will look like this.'), 'try'); render(); },
    async compass() { try { if (await DeviceOrientationEvent.requestPermission() === 'granted') compass.listen(); else compass.state = 'denied'; } catch (e) { compass.state = 'none'; } render(); },
    count(el, e) { if (el.nodeName === 'ARTICLE' && (String(getSelection()).length || e.target.closest('a, input'))) return; count(el.dataset.v); },
    recount: el => count(el.dataset.v, 0), finish: el => count(el.dataset.v, 1e6),
    love(el) { Tally.favour(el.dataset.v); render(); },
    give(el) { const { dhikr } = App.adhkar[el.dataset.v]; give({ text: dhikr.text + '\n\n' + L('حصن المسلم، IslamHouse.com', 'Hisn al-Muslim, IslamHouse.com') }, L('نسخنا الذكر', 'Copied')); },
    pop(el) { ui.pop = el.dataset.v; render(); },
    reset(el) { Tally.clear(el.dataset.v); ui.pop = ''; render(); scrollTo(0, 0); },
    bead() { Beads.add(); if (navigator.vibrate) navigator.vibrate(Beads.data.goal && Beads.data.count % Beads.data.goal === 0 ? [40, 60, 40] : 12); render(); },
    unbead() { Beads.data.count = 0; Beads.keep(); render(); }, goal(el) { Beads.data.goal = +el.dataset.v; Beads.data.count = 0; Beads.keep(); render(); }, phrase(el) { Beads.data.phrase = +el.dataset.v; Beads.data.count = 0; Beads.keep(); render(); },
    month(el) { ui.month = Math.min(24, Math.max(-12, ui.month + +el.dataset.v)); render(); }, print: () => window.print(),
    hijri: el => change('hijri', Math.min(2, Math.max(-2, S.hijri + +el.dataset.by))),
    adjust(el) { const p = el.dataset.v, n = Math.min(30, Math.max(-30, (S.adjust[p] || 0) + +el.dataset.by)); if (n) S.adjust[p] = n; else delete S.adjust[p]; App.save(); render(); }, unadjust: () => change('adjust', {}),
    clearBook() { ui.book = ''; render(); const i = $('[data-in=book]'); i.value = ''; i.focus(); }, clearPlace() { ui.place = ''; render(); const i = $('[data-in=place]'); i.value = ''; i.focus(); },
    send: () => give({ url: App.link(), title: L('مواقيت الصلاة', 'Prayer Time Anywhere') }, L('نسخنا الرابط. فيه مكانك وإعداداتك، فأرسله لنفسك فقط', 'Link copied. It holds your place and settings, so send it only to yourself')),
    async install() { const e = ui.install; ui.install = null; if (e) { e.prompt(); await e.userChoice; } render(); },
    async full() { try { if (doc.fullscreenElement) await doc.exitFullscreen(); else await html.requestFullscreen(); } catch (e) { /* Not allowed here. */ } }
  };
  Object.assign(DO, Studio.actions(() => render()));

  // MARK: Drawing

  let drawn = '';
  const TITLES = { qibla: ['القبلة', 'Qibla'], adhkar: ['الأذكار', 'Adhkar'], hisn: ['حصن المسلم', 'Hisn al-Muslim'], tasbih: ['المسبحة', 'Counter'], month: ['جدول الشهر', 'Month timetable'], settings: ['الإعدادات', 'Settings'], widgets: ['الودجت', 'Widgets'] };
  function render() {
    const isDark = S.look === 'dark' || S.look === 'system' && dark.matches, page = ui.route[0], app = $('.app');
    html.lang = S.lang; html.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; html.dataset.theme = isDark ? 'dark' : 'light';
    const text = `${nav()}<main tabindex="-1" data-k="p-${wide.matches ? page : ui.route.slice(0, 2).join('-')}">${PAGES[page]()}</main>`;
    if (text !== drawn) { put(app, text); drawn = text; Draw.shine(app); if (page === 'widgets') Studio.fit(app); }
    const brand = L('مواقيت الصلاة', 'Prayer Time Anywhere'), x = page === '' ? App.today() : null;
    doc.title = page ? of(TITLES[page]) + ' · ' + brand : x ? `${nameOf(x.moment.next.prayer)} ${time(x.moment.next.date)} · ${brand}` : brand;
    $('meta[name=theme-color]').content = page === '' && !ui.solid && S.place && !query('(min-width: 700px)').matches ? Draw.SKY[App.sky()][0] : isDark ? '#0A101E' : '#F3F5F9';
    if (page === '') { fit(); fitNotes(); }
  }
  /** "in 1 hour 24 minutes", or "in 1h 24m" where that does not fit on one line. */
  function fitNotes() {
    let tight = $$('.prow small').map(note => ({ note, left: note.querySelector('[data-t]') })).filter(o => o.left);
    for (const kind in LEFT) {
      for (const { left } of tight) if (left.dataset.t !== kind) { left.dataset.t = kind; left.textContent = LEFT[kind](+left.dataset.at); }
      tight = tight.filter(({ note }) => note.scrollWidth > note.clientWidth + 1);
    }
  }
  /** On large screens the days below end where the sky ends. */
  let isFitting = false;
  function fit() {
    if (isFitting) return;
    const home = $('.home'), hero = $('.hero'), table = $('.ntable');
    if (!home || !table || !table.offsetParent) return;
    const isBeside = Math.abs(hero.getBoundingClientRect().left - table.getBoundingClientRect().left) > 40, rem = parseFloat(getComputedStyle(html).fontSize);
    const room = isBeside ? home.getBoundingClientRect().top + parseFloat(getComputedStyle(home).paddingTop) + hero.offsetHeight - table.getBoundingClientRect().top : 0, rows = isBeside ? Math.floor((room - 0.6 * rem) / (2.75 * rem)) - 1 : 7, days = rows < 3 ? 7 : Math.min(14, rows);
    if (days !== ui.days) { ui.days = days; isFitting = true; render(); isFitting = false; }
  }

  let timer = 0, minute = 0, arch = 0;
  function tick() {
    const now = clock.now(), l = S.lang;
    for (const e of $$('[data-t]')) {
      const kind = e.dataset.t, at = +e.dataset.at, text = kind === 'left' ? F.hms(at - now) : kind === 'short' ? F.shortLeft(at - now) : kind === 'clock' ? F.clock(now, l, zone()) : LEFT[kind](at);
      if (e.textContent !== text) e.textContent = text;
    }
    ringBells(now);
    const next = $('.co'), isDue = next && +next.dataset.at <= now;
    if (isDue || Math.floor(now / 60000) !== minute || ui.route[0] === '' && now - arch > 10000 && !doc.hidden) { minute = Math.floor(now / 60000); arch = now; render(); }
    clearTimeout(timer);
    timer = setTimeout(tick, 1000 - now % 1000 + 4);
  }

  // MARK: Going from page to page

  const places = new Map();
  let visit = 0;
  function read() {
    let hash = location.hash;
    if (/^#set\?/.test(hash)) {
      const hasPlace = App.fromLink(hash);
      history.replaceState(null, '', location.pathname + location.search + '#/');
      hash = '#/';
      setTimeout(() => say(hasPlace ? L('جبنا مكانك وإعداداتك', 'Your place and settings are here') : L('جبنا إعداداتك', 'Your settings are here'), 'check'), 400);
    }
    const route = hash.replace(/^#\/?/, '').split('?')[0].split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return ''; } });
    ui.route = Object.prototype.hasOwnProperty.call(PAGES, route[0]) ? route : [''];
  }
  function open(isFirst) {
    const before = ui.route.join('/');
    read();
    const isBack = history.state && history.state.visit;
    if (isBack) visit = history.state.visit; else { visit++; try { history.replaceState({ visit }, ''); } catch (e) { /* Opened from a file. */ } }
    ui.depth = visit; ui.pop = ''; ui.solid = false; ui.fresh = isFirst || before !== '' && ui.route[0] === '' && !isBack;
    if (ui.route[0] !== 'settings') { ui.problem = ''; ui.place = ''; }
    if (before.split('/')[0] !== ui.route[0]) ui.month = 0;
    if (ui.route[0] === 'qibla') compass.start(); else compass.stop();
    const id = chapterOf();
    if (ui.route[0] === 'hisn' && App.byNumber(parseInt(ui.route[1], 10))) Tally.opened(id);
    render();
    if (ui.fresh) setTimeout(() => { ui.fresh = false; render(); }, 2200);
    const y = isBack ? places.get(visit) || 0 : 0, target = ui.route[0] === 'hisn' && ui.route[2] && !isBack && doc.getElementById(ui.route[2]), today = ui.route[0] === 'month' && !isBack && $('.month .today');
    if (target) target.scrollIntoView({ block: 'start' }); else if (today) today.scrollIntoView({ block: 'center' }); else scrollTo(0, y);
    if (!isFirst) $('main').focus({ preventScroll: true });
    onScroll();
  }
  let isAsked = false;
  function onScroll() {
    if (isAsked) return;
    isAsked = true;
    requestAnimationFrame(() => {
      isAsked = false;
      places.set(visit, scrollY);
      const words = ui.route[0] === '' && $('.hero .words'), isSolid = !!words && words.getBoundingClientRect().bottom < 56;
      if (isSolid !== ui.solid) { ui.solid = isSolid; render(); }
    });
  }

  doc.addEventListener('click', e => {
    const el = e.target.closest('[data-do]');
    if (!el) { if (ui.pop && !e.target.closest('.pop')) { ui.pop = ''; render(); } return; }
    if (ui.pop && !['pop', 'reset'].includes(el.dataset.do) && !e.target.closest('.pop')) { ui.pop = ''; render(); if (el.dataset.do === 'count') return; }
    DO[el.dataset.do](el, e);
  });
  // Quick taps count and do not mark words.
  doc.addEventListener('mousedown', e => { if (e.detail > 1 && e.target.closest('.dh, .tasbih') && !e.target.closest('input, select')) e.preventDefault(); });
  doc.addEventListener('input', e => {
    const kind = e.target.dataset.in;
    if (kind === 'book' || kind === 'place') { ui[kind] = e.target.value; render(); }
    else if (kind === 'size') { S.size = +e.target.value; App.save(); render(); }
    else if (kind) Studio.input(kind, e.target, render);
  });
  doc.addEventListener('change', e => {
    const { set, alert } = e.target.dataset;
    if (set) change(set, e.target.value);
    if (alert) setAlerts([alert], e.target.checked).then(() => { e.target.checked = S.alerts.includes(alert); });
  });
  doc.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ui.pop) { ui.pop = ''; render(); }
    if ((e.key === ' ' || e.key === 'Enter') && ui.route[0] === 'tasbih' && !e.target.closest('button, a, input, select')) { e.preventDefault(); DO.bead(); }
  });
  doc.addEventListener('fullscreenchange', () => { stayAwake(); render(); });
  doc.addEventListener('visibilitychange', () => { if (!doc.hidden) { tick(); render(); stayAwake(); } });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('hashchange', () => open(false));
  window.addEventListener('resize', () => { onScroll(); clearTimeout(open.resized); open.resized = setTimeout(render, 120); });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); ui.install = e; render(); });
  window.addEventListener('storage', e => { if (e.key === 'pta-settings') location.reload(); });
  for (const q of [wide, side, dark]) q.addEventListener('change', render);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  open(true);
  tick();
  // Someone who follows the location and has travelled gets the right place without asking again.
  if (S.follows && navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted' && clock.now() - S.readAt > 30 * 60000) locate(true); }).catch(() => {});
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  /** For the tests: another hour, and drawing at once. */
  window.Dashboard = { at(iso) { clock.shift = iso ? Date.parse(iso) - Date.now() : 0; minute = 0; seen = clock.now(); tick(); render(); }, render, ui, compass, go: hash => { location.hash = hash; } };
})();
