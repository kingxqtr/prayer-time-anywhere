/* The widgets of the phone and the watch, drawn as the app draws them
   (Shared/WidgetDesign.swift, WidgetFaces.swift, WidgetAccessories.swift and PrayerApp/Views/StudioPage.swift). */
(function (root) {
  'use strict';
  const { S, L, of, store, clock } = App, F = Fmt;
  const AREAS = { home: ['الرئيسية', 'Home'], lock: ['شاشة القفل', 'Lock Screen'], watch: ['الساعة', 'Watch'] };
  const SHAPES = { small: ['صغير', 'Small'], medium: ['متوسط', 'Medium'], large: ['كبير', 'Large'], circular: ['دائري', 'Circle'], rectangular: ['مستطيل', 'Rectangle'], inline: ['سطر واحد', 'One line'], corner: ['زاوية', 'Corner'] };
  const SLOTS = { phoneSmall: ['home', 'small', 158, 158], phoneMedium: ['home', 'medium', 338, 158], phoneLarge: ['home', 'large', 338, 354],
                  lockCircular: ['lock', 'circular', 76, 76], lockRectangular: ['lock', 'rectangular', 172, 76], lockInline: ['lock', 'inline', 250, 30],
                  watchCircular: ['watch', 'circular', 76, 76], watchRectangular: ['watch', 'rectangular', 172, 76], watchCorner: ['watch', 'corner', 110, 110], watchInline: ['watch', 'inline', 250, 30] };
  const SHOWS = { nextPrayerCountdown: ['العد التنازلي', 'Countdown', 'timer'], nextAndFollowing: ['القادمة واللي بعدها', 'Next and after', 'next'], prayerRing: ['حلقة الصلاة', 'Prayer ring', 'circle'], prayerTime: ['الصلاة القادمة', 'Next prayer', 'clock'],
                  todaysPrayers: ['صلوات اليوم', "Today's prayers", 'list'], dhikr: ['ذكر', 'Dhikr', 'quote'], qibla: ['القبلة', 'Qibla', 'qibla'], hijriDate: ['التاريخ الهجري', 'Hijri date', 'moon'], tasbih: ['المسبحة', 'Counter', 'beads'] };
  /** Name, color, the bright color on the black of a watch, and the color of the next prayer. */
  const THEMES = {
    sky: ['سماء الوقت', 'Living sky', null, null, '#FFE1A0'], midnightGold: ['ليلي ذهبي', 'Midnight gold', '#0A1229', '#F4C960', '#F4C960'], clean: ['أبيض', 'White', '#F7FAFF', '#FFFFFF', '#1E5BB8'], emerald: ['زمردي', 'Emerald', '#054D38', '#3FE0A0', '#F4C960'],
    desertSand: ['رملي', 'Sand', '#EDD19E', '#EBD2A0', '#8A3B0A'], roseDawn: ['وردي', 'Rose', '#FAC7D1', '#FFB3C8', '#9C1F4B'], lavender: ['لافندر', 'Lavender', '#D1C7F5', '#CDBFFF', '#1E5BB8'], oceanDeep: ['محيط', 'Ocean', '#053361', '#66AEFF', '#BFE3FF'],
    forest: ['غابة', 'Forest', '#144729', '#86DE7C', '#F4C960'], burgundy: ['عنابي', 'Burgundy', '#5C1429', '#FF7F9B', '#F4C960'], turquoise: ['فيروزي', 'Turquoise', '#1AA69E', '#3FE3E0', '#FFFFFF'], coral: ['مرجاني', 'Coral', '#FA8C73', '#FF9478', '#6B1408'],
    slate: ['رمادي أزرق', 'Slate', '#47576B', '#93ACCB', '#BFE3FF'], royalPurple: ['بنفسجي', 'Purple', '#4D2485', '#C184FF', '#F4C960'], mint: ['نعناعي', 'Mint', '#B8F2D6', '#B9F5DA', '#0B6B45'], peach: ['خوخي', 'Peach', '#FFD9B3', '#FFC795', '#8A3B0A'],
    navySilver: ['كحلي فضي', 'Navy silver', '#0F1F47', '#D3DAE6', '#D9E2F2'], olive: ['زيتوني', 'Olive', '#5C6B2E', '#C9D96A', '#F4C960'], maroonGold: ['عودي ذهبي', 'Maroon gold', '#4D0D14', '#E09B4B', '#F4C960'], iceBlue: ['سماوي', 'Ice blue', '#D6EDFF', '#B4E4FF', '#1E5BB8']
  };
  const BRIGHT = { night: '#9DB0FF', dawn: '#E7A6CF', morning: '#FFC56B', noon: '#7FC0FF', afternoon: '#F5BC6A', dusk: '#FF9F7D' };
  const isHome = shape => ['small', 'medium', 'large'].includes(shape), counts = show => ['nextPrayerCountdown', 'nextAndFollowing', 'prayerRing'].includes(show);
  const showsOf = shape => Object.keys(SHOWS).filter(k => !isHome(shape) || !['nextAndFollowing', 'prayerRing', 'tasbih'].includes(k));

  // MARK: Small sums with colors

  const parts = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const Shade = {
    light(hex) { const [r, g, b] = parts(hex).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; },
    contrast(a, b) { const x = this.light(a), y = this.light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); },
    best(base, list) { return list.reduce((a, b) => this.contrast(b, base) > this.contrast(a, base) ? b : a); },
    blend(a, b, share) { const x = parts(a), y = parts(b); return '#' + x.map((v, i) => Math.round((v + (y[i] - v) * share) * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); },
    lifted(hex, ground, least) {
      const worst = c => Math.min(...ground.map(g => this.contrast(c, g)));
      if (worst(hex) >= least) return hex;
      const end = this.best(ground[ground.length >> 1], ['#FFFFFF', '#0B1020']);
      for (let s = 0.08; s <= 1; s += 0.08) { const c = this.blend(hex, end, s); if (worst(c) >= least) return c; }
      return end;
    }
  };

  // MARK: The design, kept in this browser

  const plain = () => ({ show: 'nextPrayerCountdown', theme: 'sky', bg: null, ink: null, accent: null, plate: false, seconds: true });
  const color = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v.toUpperCase() : null;
  const kept = store.get('design', {}), D = { slot: SLOTS[kept.slot] ? kept.slot : 'phoneSmall', of: {} };
  for (const slot of Object.keys(SLOTS)) {
    const k = (kept.of || {})[slot] || {}, c = plain();
    D.of[slot] = { show: showsOf(SLOTS[slot][1]).includes(k.show) ? k.show : c.show, theme: THEMES[k.theme] ? k.theme : 'sky', bg: color(k.bg), ink: color(k.ink), accent: color(k.accent), plate: !!k.plate, seconds: k.seconds !== false };
  }
  const isOwn = c => !!(c.bg || c.ink || c.accent);
  /** The system draws the Lock Screen and every single line in a color of its own. */
  const hasColors = slot => SLOTS[slot][0] !== 'lock' && SLOTS[slot][1] !== 'inline';

  function lookOf(c, sky, area) {
    const [, , themeBase, themeBright, themeAccent] = THEMES[c.theme];
    if (area === 'lock') return { back: [], ink: '#FFFFFF', accent: '#FFFFFF', seconds: c.seconds };
    if (area === 'watch') {
      const accent = c.accent || themeBright || BRIGHT[sky];
      const back = c.bg ? [Shade.blend(c.bg, '#FFFFFF', 0.06), Shade.blend(c.bg, '#000000', 0.1)] : c.theme === 'sky' && !c.accent ? Draw.SKY[sky].map(x => Shade.blend(x, '#000000', 0.42)) : [Shade.blend(accent, '#000000', 0.7), Shade.blend(accent, '#000000', 0.82)];
      const ground = c.plate ? back : ['#000000'];
      return { back, ink: Shade.lifted(c.ink || '#FFFFFF', ground, 6), accent: Shade.lifted(accent, ground, c.plate ? 4.5 : 6), plate: c.plate, seconds: c.seconds, isWatch: true };
    }
    const base = c.bg || themeBase, ink = c.ink || (base ? Shade.best(base, ['#FFFFFF', '#0F1E3C']) : '#FFFFFF');
    return { back: base ? [Shade.blend(base, '#FFFFFF', 0.08), Shade.blend(base, '#000000', 0.06)] : Draw.SKY[sky], ink, accent: c.accent || (base ? Shade.contrast(themeAccent, base) >= 3 ? themeAccent : ink : themeAccent), isSky: !base, seconds: true };
  }
  const gradient = list => `linear-gradient(${list.join(',')})`;

  // MARK: Pieces. All sizes are those of the real widget, in units that shrink with the page.

  const px = n => `calc(var(--u)*${Math.round(n * 100) / 100})`;
  /** The same for text that gets smaller when it has to (--f, see fit below). */
  const pf = n => `calc(var(--u)*${Math.round(n * 100) / 100}*var(--f,1))`;
  const t = (text, size, more) => `<span class="fit" data-fit style="font-size:${pf(size)};${more || ''}">${text}</span>`;
  const DIM = 'opacity:.85;', BOLD = 'font-weight:700;', ROUND = 'font-family:var(--round);font-variant-numeric:tabular-nums;', ACCENT = 'color:var(--wa);';
  const name = p => of(App.NAMES.prayer[p]), CODE = { fajr: 'FJR', dhuhr: 'DHR', asr: 'ASR', maghrib: 'MGB', isha: 'ISH' }, short = p => L(name(p), CODE[p]);
  const HOUR = { morning: ['الصباح', 'Morning', 'morning'], afterPrayer: ['بعد الصلاة', 'Prayer', 'afterPrayer'], evening: ['المساء', 'Evening', 'evening'], sleep: ['النوم', 'Sleep', 'sleep'] };
  const DHIKR = [
    ['سبحان الله وبحمده', 'Subhan Allahi wa bihamdih', 'متفق عليه', 'Bukhari and Muslim'], ['لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير', "La ilaha illa Allah, wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa ala kulli shay'in qadir", 'متفق عليه', 'Bukhari and Muslim'],
    ['أستغفر الله وأتوب إليه', 'Astaghfirullaha wa atubu ilayh', 'رواه البخاري', 'Bukhari'], ['اللهم صل وسلم على نبينا محمد', 'Allahumma salli wa sallim ala nabiyyina Muhammad', 'رواه الطبراني', 'Al-Tabarani'],
    ['لا حول ولا قوة إلا بالله', 'La hawla wa la quwwata illa billah', 'متفق عليه', 'Bukhari and Muslim'], ['سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر', 'Subhan Allah, wal-hamdu lillah, wa la ilaha illa Allah, wallahu akbar', 'رواه مسلم', 'Muslim'],
    ['رضيت بالله ربا، وبالإسلام دينا، وبمحمد ﷺ نبيا', 'Raditu billahi rabba, wa bil-islami dina, wa bi-Muhammadin nabiyya', 'رواه أبو داود والترمذي', 'Abu Dawud and Tirmidhi'],
    ['يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين', "Ya Hayyu ya Qayyum, bi-rahmatika astaghith, aslih li sha'ni kullah, wa la takilni ila nafsi tarfata ayn", 'رواه الحاكم', 'Al-Hakim'], ['سبحان الله وبحمده، سبحان الله العظيم', 'Subhan Allahi wa bihamdih, subhan Allahil-azim', 'متفق عليه', 'Bukhari and Muslim']
  ];
  /** A new one every hour, and only those that fit whole. */
  const dhikrFor = (now, most) => { const list = DHIKR.filter(d => of(d).length <= most); return list[Math.floor(now / 3600000) % list.length]; };
  const line = () => L(30, 34), cardful = () => L(80, 72);

  const left = (x, size, more) => {
    const ms = x.m.next.date - x.now, at = x.m.next.date, style = `font-size:${pf(size)};${ROUND}${more || BOLD}`;
    if (x.look.seconds) return `<span class="run fit" data-fit dir="ltr" data-t="left" data-at="${at}" style="${style}">${F.hms(ms)}</span>`;
    return `<span class="run fit" data-fit style="${style}"><span dir="ltr" data-t="short" data-at="${at}">${F.shortLeft(ms)}</span><small>${ms >= 3600000 ? L('س', 'h') : L('د', 'm')}</small></span>`;
  };
  const arch = (x, w, h, o) => `<div class="warch" style="width:${px(w)};height:${px(h)}">${Draw.progress({ w, h, line: o.line || 3.5, disc: o.disc || 18, t: PT.progress(x.m, x.now), sky: x.sky, rtl: S.lang === 'ar', light: x.look.accent, track: `color-mix(in srgb,${x.look.ink} 20%,transparent)`, id: 'w' })}` +
    `<div class="wwords" style="padding:0 ${px((o.disc || 18) + 3)} ${px(4)}">${t(name(x.m.next.prayer), o.name, BOLD)}${o.time ? t(F.time(x.m.next.date, S.lang, x.tz), o.number, ROUND + 'font-weight:600;') : left(x, o.number, 'font-weight:600;')}</div></div>`;
  const isNext = (x, e) => e.prayer === x.m.next.prayer && e.date === x.m.next.date, state = (x, e) => isNext(x, e) ? 'n' : e.date <= x.now ? 'p' : '';
  const rows = (x, size, o = {}) => `<div class="wrows" style="font-size:${px(size)}">${(o.sunrise ? x.day.times : x.day.prayers).map(e => `<div class="${state(x, e)}">${o.icons ? icon(e.prayer) : ''}<span>${name(e.prayer)}</span><time>${F.time(e.date, S.lang, x.tz)}</time></div>`).join('')}</div>`;
  const columns = (x, size, style) => `<div class="wcols ${style}" style="font-size:${px(size)}">${x.day.prayers.map(e => `<div class="${state(x, e)}">${style === 'names' ? '' : icon(e.prayer)}<span>${L(name(e.prayer), style === 'cards' ? name(e.prayer) : CODE[e.prayer])}</span><time>${F.shortTime(e.date, x.tz)}</time></div>`).join('')}</div>`;
  /** North is up, and the arrow shows where the Kaaba is from it. */
  function rose(x) {
    // South of Makkah the Kaaba stands where the letter for north is. There the letter for south says which way is up.
    const k = x.look.isWatch ? 20 : 15, b = Math.round(x.bearing * 100) / 100, covered = Math.abs(PT.wrap180(b)) < (x.look.isWatch ? 38 : 32);
    let ticks = '';
    for (let i = 1; i < 12; i++) { if (covered && i === 6) continue; const h = i % 3 === 0 ? 6 : 3.5; ticks += `<rect x="49.3" y="${7.5 - h / 2}" width="1.4" height="${h}" rx=".7" fill-opacity="${i % 3 === 0 ? 0.8 : 0.4}" transform="rotate(${i * 30} 50 50)"/>`; }
    return `<svg class="rose" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="2"/>${ticks}<text x="50" y="${covered ? 97 - k * 0.6 : k * 0.6 + 3}" font-size="${k}" font-weight="800">${covered ? L('ج', 'S') : L('ش', 'N')}</text>` +
      `<g transform="rotate(${b} 50 50)"><path d="M50 19L54.7 50H45.3z" fill="var(--wa)"/><g transform="rotate(${-b} 50 15)">${Draw.kaaba(50, 15, 17)}</g></g><circle cx="50" cy="50" r="4.5" fill="var(--wa)"/></svg>`;
  }
  const degrees = x => F.degrees(x.bearing) + ' ' + F.side(x.bearing, S.lang);
  const dhikrText = (x, size, most) => { const d = dhikrFor(x.now, most || 999); return `<div class="wdhikr" data-fit="box" style="font-size:${pf(size)}"><b>${of(d)}</b><small>${L(d[2], d[3])}</small></div>`; };
  const hijriDay = x => `<div class="wday">${t(F.weekday(x.now, S.lang, x.tz), 14, 'font-weight:600;' + DIM)}${t(x.hijri.day, 52, ROUND + BOLD + ACCENT + 'line-height:1.08;')}${t(F.hijriMonth(x.hijri, S.lang), 18, BOLD)}${t(F.dayMonth(x.now, S.lang, x.tz), 12, 'font-weight:500;opacity:.8;margin-top:' + px(2))}</div>`;
  const dates = x => t(F.hijri(x.hijri, S.lang) + '  ·  ' + F.shortDate(x.now, S.lang, x.tz), 13, 'font-weight:600;opacity:.88;');
  const then = (x, time) => L('بعدها ', 'Then ') + name(x.m.following.prayer) + ' ' + time;
  const circle = (share, w) => `<svg class="wring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${50 - w / 2}" stroke-width="${w}" stroke="currentColor" stroke-opacity=".2"/><circle cx="50" cy="50" r="${50 - w / 2}" stroke-width="${w}" stroke="var(--wa)" stroke-linecap="round" pathLength="100" stroke-dasharray="${(share * 100).toFixed(2)} 200" transform="rotate(-90 50 50)"${share > 0 ? '' : ' opacity="0"'}/></svg>`;
  /** The lit part of the moon of this night (Shared/Moon.swift). */
  function moon(x, light) {
    const c = (x.now / 86400000 + 2440587.5 - 2451545) / 36525, r = PT.rad, d = (297.8501921 + 445267.1114034 * c - 0.0018819 * c * c) * r, sun = (357.5291092 + 35999.0502909 * c) * r, m = (134.9633964 + 477198.8675055 * c + 0.0087414 * c * c) * r;
    const turns = (d / r + 6.289 * Math.sin(m) - 2.1 * Math.sin(sun) + 1.274 * Math.sin(2 * d - m) + 0.658 * Math.sin(2 * d) + 0.214 * Math.sin(2 * m) + 0.11 * Math.sin(d)) / 360, age = turns - Math.floor(turns), side = (age < 0.5) !== !!(S.place && S.place.lat < 0) ? 1 : -1, inner = Math.cos(2 * Math.PI * age), pts = [];
    for (let i = 0; i <= 48; i++) { const a = (i / 48 - 0.5) * Math.PI; pts.push([50 + 50 * side * Math.cos(a), 50 + 50 * Math.sin(a)]); }
    for (let i = 48; i >= 0; i--) { const a = (i / 48 - 0.5) * Math.PI; pts.push([50 + 50 * side * inner * Math.cos(a), 50 + 50 * Math.sin(a)]); }
    return `<svg class="wmoon" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="currentColor" fill-opacity=".14"/><path d="M${pts.map(p => p.map(v => Math.round(v * 10) / 10).join(' ')).join('L')}z" fill="var(--wa)" fill-opacity="${light || 1}"/></svg>`;
  }

  // MARK: Home Screen

  const HOME = {
    small: {
      countdown: x => `<div class="wcol" style="gap:${px(3)}">${arch(x, 122, 105, { name: 20, number: 23 })}${t(F.time(x.m.next.date, S.lang, x.tz), 14, 'font-weight:600;opacity:.9;')}</div>`,
      prayerTime: x => `<div class="wcol start"><div class="wline">${t(L('الصلاة القادمة', 'Next prayer'), 12, 'font-weight:600;' + DIM)}<span class="wico" style="font-size:${px(17)}">${icon(x.m.next.prayer)}</span></div><i class="sp"></i>${t(name(x.m.next.prayer), 27, BOLD)}${t(F.time(x.m.next.date, S.lang, x.tz), 25, ROUND + ACCENT + 'font-weight:600;')}<i class="sp"></i>${t(then(x, F.shortTime(x.m.following.date, x.tz)), 12, 'font-weight:600;' + DIM)}</div>`,
      todaysPrayers: x => `<div class="wfull" style="margin-inline:${px(-6)}">${rows(x, 13)}</div>`,
      qibla: x => `<div class="wcol" style="gap:${px(4)}">${rose(x)}${t(degrees(x), 14, BOLD)}</div>`,
      hijriDate: hijriDay, dhikr: x => dhikrText(x, 18)
    },
    medium: {
      countdown: x => `<div class="wtwo" style="gap:${px(14)}"><div class="wcol" style="width:${px(136)};gap:${px(3)}">${arch(x, 136, 106, { name: 20, number: 22, time: x.show === 'prayerTime' })}${t(x.show === 'prayerTime' ? F.hijriShort(x.hijri, S.lang) : F.time(x.m.next.date, S.lang, x.tz), 13, 'font-weight:600;opacity:.9;')}</div>${rows(x, 14)}</div>`,
      todaysPrayers: x => `<div class="wcol" style="gap:${px(7)}"><div class="wline">${t(x.place, 14, BOLD)}${t(F.hijri(x.hijri, S.lang), 13, 'font-weight:600;' + DIM)}</div>${columns(x, 12.5, 'cards')}<div class="wline"><span class="wpair" style="font-size:${px(13)}">${L('باقي على ' + name(x.m.next.prayer), name(x.m.next.prayer) + ' in')} <span style="color:var(--wa)">${left(x, 13)}</span></span>${t(name('sunrise') + ' ' + F.time(x.day.sunrise, S.lang, x.tz), 13, 'font-weight:600;' + DIM)}</div></div>`,
      qibla: x => `<div class="wtwo" style="gap:${px(18)}"><div style="width:${px(124)};flex:none">${rose(x)}</div><div class="wcol start mid">${t(L('القبلة من ', 'Qibla from ') + x.place, 13, 'font-weight:600;' + DIM)}${t(F.degrees(x.bearing), 38, ROUND + BOLD + ACCENT)}${t(F.side(x.bearing, S.lang), 17, BOLD)}${t(L('مكة على ' + F.km(x.km, 'ar'), 'Makkah is ' + F.km(x.km, 'en') + ' away'), 13, 'font-weight:500;' + DIM)}</div></div>`,
      hijriDate: x => `<div class="wtwo" style="gap:${px(14)}"><div style="width:${px(122)};flex:none;height:100%">${hijriDay(x)}</div>${x.m ? rows(x, 14) : t(F.hijri(x.hijri, S.lang), 17, BOLD)}</div>`,
      dhikr: x => dhikrText(x, 22)
    },
    large: {
      countdown: x => `<div class="wcol" style="gap:${px(10)}">${arch(x, 190, 136, { name: 26, number: 32, line: 4.5, disc: 24, time: x.show === 'prayerTime' })}${dates(x)}${rows(x, 15.5, { icons: true, sunrise: true })}</div>`,
      todaysPrayers: x => `<div class="wcol" style="gap:${px(10)}"><div class="wline"><div class="wcol start">${t(x.place, 20, BOLD)}${t(F.hijri(x.hijri, S.lang), 13, 'font-weight:600;' + DIM)}</div><div class="wcol end" style="max-width:${px(130)}">${t(L('باقي على ' + name(x.m.next.prayer), name(x.m.next.prayer) + ' in'), 12, 'font-weight:600;' + DIM)}<span style="color:var(--wa)">${left(x, 21)}</span></div></div>${rows(x, 18, { icons: true, sunrise: true })}</div>`,
      qibla: x => `<div class="wcol" style="gap:${px(14)}">${rose(x)}<div class="wline">${t(degrees(x), 21, BOLD)}${t(L('مكة على ' + F.km(x.km, 'ar'), 'Makkah ' + F.km(x.km, 'en')), 15, 'font-weight:600;' + DIM)}</div></div>`,
      hijriDate: hijriMonth,
      dhikr: x => `<div class="wcol" style="gap:${px(10)}">${dhikrText(x, 28)}${dates(x)}</div>`
    }
  };
  /** The whole Hijri month, a week to a line. */
  function hijriMonth(x) {
    const first = PT.noon(x.now, x.tz, 1 - x.hijri.day), blanks = PT.local(first, x.tz).getUTCDay(), count = PT.hijri(PT.noon(x.now, x.tz, 29 - x.hijri.day + 1), x.tz, S.hijri).month === x.hijri.month ? 30 : 29;
    const days = L(['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'], ['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    return `<div class="wcol" style="gap:${px(8)}"><div class="wline base"><span class="wpair">${t(F.hijriMonth(x.hijri, S.lang), 22, BOLD)} ${t(x.hijri.year, 16, 'font-weight:600;opacity:.8;')}</span>${t(F.shortDate(x.now, S.lang, x.tz), 13, 'font-weight:600;' + DIM)}</div>` +
      `<div class="wweek" style="font-size:${px(12)};font-weight:700;opacity:.7">${days.map(d => `<span>${d}</span>`).join('')}</div><div class="wmonth" style="font-size:${px(16)}">${[...Array(Math.ceil((blanks + count) / 7) * 7)].map((_, i) => { const d = i - blanks + 1; return `<span${d === x.hijri.day ? ' class="n"' : ''}>${d >= 1 && d <= count ? d : ''}</span>`; }).join('')}</div></div>`;
  }

  // MARK: Circle, rectangle, one line and corner

  /** Text at a place in the circle, given as shares of its side. */
  const put = (html, y, width) => `<div class="wput" style="top:${50 + y * 100}%;width:${(width || 0.8) * 100}%">${html}</div>`;
  const digits = (x, few, some, many) => { const ms = x.m.next.date - x.now; return ms < 3600000 ? few : ms < 36000000 ? some : many; };
  const CIRCLE = {
    count(x, s, below, size) {
      const k = x.look.seconds ? digits(x, 0.345, 0.262, 0.225) : digits(x, 0.375, 0.305, 0.25);
      return put(t(name(x.m.next.prayer), s * 0.25, BOLD + ACCENT), -0.285, 0.74) + put(left(x, s * k), -0.02, 0.95) + put(t(below, s * size, 'font-weight:600;' + DIM), 0.245, 0.8);
    },
    nextPrayerCountdown: (x, s) => CIRCLE.count(x, s, F.shortTime(x.m.next.date, x.tz), 0.19),
    nextAndFollowing: (x, s) => CIRCLE.count(x, s, short(x.m.following.prayer) + ' ' + F.shortTime(x.m.following.date, x.tz), 0.168),
    prayerRing: (x, s) => circle(PT.progress(x.m, x.now), 10) + put(t(name(x.m.next.prayer), s * 0.2, BOLD), -0.13, 0.62) + put(left(x, s * (x.look.seconds ? digits(x, 0.24, 0.18, 0.18) : digits(x, 0.29, 0.225, 0.185)), 'font-weight:600;'), 0.1, 0.72),
    prayerTime: (x, s) => put(`<span class="wico plain" style="font-size:${px(s * 0.23)}">${icon(x.m.next.prayer)}</span>`, -0.29) + put(t(F.shortTime(x.m.next.date, x.tz), s * 0.31, ROUND + BOLD), -0.02, 0.92) + put(t(name(x.m.next.prayer), s * 0.21, BOLD + ACCENT), 0.245, 0.74),
    todaysPrayers: (x, s) => `<svg class="wring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" stroke="currentColor" stroke-opacity=".2" stroke-width="2.6"/>${x.day.prayers.map((e, i) => { const on = isNext(x, e); return `<circle cx="50" cy="8" r="${on ? 7.5 : 5}" fill="${on ? 'var(--wa)' : 'currentColor'}" fill-opacity="${on ? 1 : e.date <= x.now ? 0.95 : 0.4}" transform="rotate(${i * 72} 50 50)"/>`; }).join('')}</svg>` + put(t(name(x.m.next.prayer), s * 0.2, BOLD), -0.12, 0.62) + put(t(F.shortTime(x.m.next.date, x.tz), s * 0.23, ROUND + BOLD), 0.12, 0.66),
    qibla: rose,
    hijriDate: (x, s) => moon(x, 0.34) + put(t(x.hijri.day, s * 0.42, ROUND + BOLD), -0.09) + put(t(F.hijriMonth(x.hijri, S.lang), s * 0.175, BOLD), 0.21, 0.78),
    dhikr: (x, s) => put(`<span class="wico" style="font-size:${px(s * 0.36)}">${icon(HOUR[x.hour][2])}</span>`, -0.13) + put(t(of(HOUR[x.hour]), s * 0.2, BOLD), 0.2, 0.78),
    tasbih: (x, s) => circle(Beads().share, 8.5) + put(t(App.Beads.data.goal ? App.Beads.inRound : App.Beads.data.count, s * 0.36, ROUND + BOLD), -0.06, 0.7) + put(t(App.Beads.data.goal ? L('من ', 'of ') + App.Beads.data.goal : L('تسبيح', 'Count'), s * 0.165, 'font-weight:600;' + DIM), 0.19, 0.6)
  };
  function Beads() { App.Beads.turn(); return App.Beads; }
  const needsPlace = show => !['dhikr', 'hijriDate', 'tasbih'].includes(show);
  /** Rings and the compass are round themselves and stand on their own. */
  const isRound = show => ['prayerRing', 'todaysPrayers', 'qibla', 'tasbih'].includes(show);
  function circleFace(x, side) {
    const ground = x.look.isWatch ? x.look.plate && gradient(x.look.back) : !isRound(x.show) && 'rgb(255 255 255/.17)';
    return `<div class="wcircle" style="width:${px(side)};height:${px(side)}${ground ? ';background:' + ground : ''}">${CIRCLE[x.show](x, side)}</div>`;
  }
  const bar = x => `<div class="wbar"><i style="width:${(PT.progress(x.m, x.now) * 100).toFixed(1)}%"></i></div>`;
  const three = (k, a, size, b, second, c) => `<div class="wcol start mid" style="gap:${px(k)}">${t(a, size * k, BOLD + ACCENT)}${t(b, second * k, 'font-weight:600;')}${c ? t(c, 12 * k, 'font-weight:500;' + DIM) : ''}</div>`;
  const phrase = () => App.PHRASES[App.Beads.data.phrase];
  const RECT = {
    nextPrayerCountdown: (x, k) => `<div class="wcol start mid" style="gap:${px(2 * k)}"><span class="wpair" style="gap:${px(5 * k)}">${t(name(x.m.next.prayer), 16 * k, BOLD + ACCENT)}${left(x, 16 * k, 'font-weight:600;')}</span>${columns(x, L(10, 11) * k, 'names')}${t(F.hijri(x.hijri, S.lang) + ' · ' + F.dayMonth(x.now, S.lang, x.tz), 11 * k, 'font-weight:600;' + DIM)}</div>`,
    nextAndFollowing: (x, k) => `<div class="wcol start mid" style="gap:${px(3 * k)}"><div class="wline base"><span class="wpair" style="gap:${px(6 * k)}">${t(name(x.m.next.prayer), 18 * k, BOLD + ACCENT)}${left(x, 19 * k)}</span>${t(S.lang === 'ar' ? F.time(x.m.next.date, 'ar', x.tz) : F.shortTime(x.m.next.date, x.tz), 13 * k, ROUND + 'font-weight:600;' + DIM)}</div>${bar(x)}<div class="wline" style="opacity:.85">${t(L('بعدها ', 'Then ') + name(x.m.following.prayer), 13 * k, 'font-weight:600;')}${t(F.time(x.m.following.date, S.lang, x.tz), 13 * k, ROUND + 'font-weight:600;')}</div></div>`,
    prayerRing: (x, k) => `<div class="wtwo" style="gap:${px((x.look.isWatch ? 8 : 6) * k)};align-items:center">${arch(x, (x.look.isWatch ? 104 : 91) * k, x.look.isWatch ? 66 * k : 74, { name: 12 * k, number: 19 * k, line: 3.2 * k, disc: 12 * k })}<div class="wcol start mid">${t(F.shortTime(x.m.next.date, x.tz), (x.look.isWatch ? 19 : 16) * k, ROUND + BOLD)}${t(name(x.m.following.prayer), 11 * k, 'font-weight:600;' + DIM + 'margin-top:' + px(3 * k))}${t(F.shortTime(x.m.following.date, x.tz), 13 * k, ROUND + 'font-weight:600;' + DIM)}</div></div>`,
    prayerTime: (x, k) => `<div class="wcol start mid" style="gap:${px(3 * k)}"><div class="wline" style="color:var(--wa)"><span class="wpair" style="gap:${px(6 * k)}"><span class="wico" style="font-size:${px(16 * k)}">${icon(x.m.next.prayer)}</span>${t(name(x.m.next.prayer), 18 * k, BOLD)}</span>${t(F.time(x.m.next.date, S.lang, x.tz), 18 * k, ROUND + BOLD)}</div>${bar(x)}${t(then(x, F.time(x.m.following.date, S.lang, x.tz)), 13 * k, 'font-weight:600;' + DIM)}</div>`,
    todaysPrayers: (x, k) => `<div class="wcol start mid" style="gap:${px(2 * k)}">${t(F.hijri(x.hijri, S.lang), 13 * k, BOLD + ACCENT)}${columns(x, L(10, 11) * k, 'icons')}</div>`,
    qibla: (x, k) => `<div class="wtwo" style="gap:${px(9 * k)};align-items:center"><div style="width:${px(66 * k)};flex:none">${rose(x)}</div>${three(k, L('القبلة ', 'Qibla ') + F.degrees(x.bearing), 15, F.side(x.bearing, S.lang), 14, F.km(x.km, S.lang))}</div>`,
    hijriDate: (x, k) => `<div class="wtwo" style="gap:${px(9 * k)};align-items:center"><div style="width:${px(40 * k)};flex:none;position:relative;aspect-ratio:1">${moon(x)}</div>${three(k, F.hijri(x.hijri, S.lang), 16, F.gregorian(x.now, S.lang, x.tz), 12, x.m && name(x.m.next.prayer) + ' ' + F.time(x.m.next.date, S.lang, x.tz))}</div>`,
    dhikr: (x, k) => dhikrText(x, 15 * k, cardful()).replace('wdhikr', 'wdhikr start'),
    tasbih: (x, k) => `<div class="wtwo" style="gap:${px(10 * k)};align-items:center"><div class="wcircle" style="width:${px(58 * k)};height:${px(58 * k)}">${CIRCLE.tasbih(x, 58 * k)}</div><div class="wcol start mid" style="gap:${px(2 * k)}">${t(of(phrase()), 15 * k, BOLD + ACCENT)}${t(L('اليوم ', 'Today ') + App.Beads.data.today, 13 * k, 'font-weight:600;' + DIM)}</div></div>`
  };
  function lineText(x) {
    if (!needsPlace(x.show)) return x.show === 'hijriDate' ? F.hijri(x.hijri, S.lang) : x.show === 'tasbih' ? of(phrase()) + ' · ' + Beads().data.count + (App.Beads.data.goal ? ' / ' + App.Beads.data.goal : '') : of(dhikrFor(x.now, line()));
    const next = name(x.m.next.prayer), at = F.shortTime(x.m.next.date, x.tz), after = name(x.m.following.prayer) + ' ' + F.shortTime(x.m.following.date, x.tz), run = more => `<span class="wpair" dir="ltr">${L(`${more ? more + ' · ' : ''}${left(x, 15)} <bdi>${next}</bdi>`, `<bdi>${next}</bdi> ${left(x, 15)}${more ? ' · ' + more : ''}`)}</span>`, iso = s => `<bdi>${s}</bdi>`;
    return { nextPrayerCountdown: () => run(''), nextAndFollowing: () => run(iso(after)), prayerRing: () => run(iso(F.time(x.m.next.date, S.lang, x.tz))), todaysPrayers: () => `${next} ${at} · ${after}`, qibla: () => L('القبلة ', 'Qibla ') + degrees(x), prayerTime: () => next + ' ' + F.time(x.m.next.date, S.lang, x.tz) }[x.show]();
  }

  /** The top corner of the watch face: a word or a number along the edge, and a line below it. */
  function cornerFace(x) {
    const m = x.m, next = m && name(m.next.prayer), at = m && F.shortTime(m.next.date, x.tz), line = s => t(s, 12.5, 'font-weight:600;'), word = s => t(s, /[\u0600-\u06FF]/.test(s) ? 20 : 23, ROUND + BOLD + ACCENT);
    const sign = drawing => `<span class="wico" style="font-size:${px(26)}">${drawing}</span>`, meter = share => `<div class="wbar" style="height:${px(5)}"><i style="width:${(share * 100).toFixed(1)}%"></i></div>`, count = () => [word(next), left(x, 14, 'font-weight:600;')];
    const [big, small] = {
      nextPrayerCountdown: count, nextAndFollowing: count, prayerRing: () => [word(at), meter(PT.progress(m, x.now))], prayerTime: () => [word(at), line(next)],
      todaysPrayers: () => [word(at), line(`${next} · ${name(m.following.prayer)} ${F.shortTime(m.following.date, x.tz)}`)],
      qibla: () => [sign(`<svg class="i" viewBox="0 0 24 24" fill="currentColor" style="transform:rotate(${Math.round(x.bearing + 45)}deg)"><path d="M12 2.2l7.3 18.4a.7.7 0 0 1-1 .85L12 18l-6.3 3.45a.7.7 0 0 1-1-.85z"/></svg>`), line(L('القبلة ', 'Qibla ') + F.degrees(x.bearing))],
      hijriDate: () => [word(String(x.hijri.day)), line(F.hijriMonth(x.hijri, S.lang))], tasbih: () => { const b = Beads(); return [word(String(b.data.goal ? b.inRound : b.data.count)), meter(b.share)]; }, dhikr: () => [sign(icon(HOUR[x.hour][2])), line(of(HOUR[x.hour]))]
    }[x.show]();
    return `<svg class="wring" viewBox="0 0 110 110" aria-hidden="true"><path d="M5 104V58A53 53 0 0 1 58 5h46" stroke="currentColor" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/></svg><div class="wput wturn" style="top:35%;left:35%;width:62%">${big}</div><div class="wput wturn" style="top:52%;left:52%;width:86%">${small}</div>`;
  }

  function face(slot, x) {
    const [, shape, w, h] = SLOTS[slot], look = x.look, vars = `--w:${w};--hh:${h};--wi:${look.ink};--wa:${look.accent}`;
    if (!x.m && needsPlace(x.show)) return `<div class="wdg ${shape}" style="${vars}${isHome(shape) ? ';background:' + gradient(look.back) : ''}"><div class="wcol mid" style="gap:${px(6)}"><span class="wico plain" style="font-size:${px(24)}">${icon('pin')}</span>${shape === 'circular' ? '' : t(L('حدد مكانك', 'Set your place'), 13, 'font-weight:600;')}</div></div>`;
    if (isHome(shape)) { const f = HOME[shape], key = x.show === 'nextPrayerCountdown' || x.show === 'prayerTime' && shape !== 'small' ? 'countdown' : x.show; return `<div class="wdg whome ${shape}" style="${vars};background:${gradient(look.back)}">${look.isSky ? Draw.scene(x.sky, '.fit, .wrows, .wcols, .rose') : ''}${f[key](x)}</div>`; }
    if (shape === 'circular') return `<div class="wdg" style="${vars}">${circleFace(x, 76)}</div>`;
    if (shape === 'rectangular') { const k = look.isWatch ? look.plate ? 154 / 158 : 172 / 158 : 1; return `<div class="wdg rect" style="${vars}${look.plate ? `;background:${gradient(look.back)};padding:${px(5)} ${px(9)};border-radius:${px(17)}` : ''}">${RECT[x.show](x, k)}</div>`; }
    if (shape === 'inline') return `<div class="wdg one" style="${vars}">${t(lineText(x), 15, 'font-weight:600;')}</div>`;
    return `<div class="wdg" dir="${S.lang === 'ar' ? 'rtl' : 'ltr'}" style="${vars}">${cornerFace(x)}</div>`;
  }

  // MARK: The page

  function now() {
    const x = App.today(), at = clock.now(), hour = new Date(at).getHours(), out = { now: at, tz: App.zone(), sky: App.sky(), hijri: App.hijri(at), place: '', hour: hour < 4 || hour >= 20 ? 'sleep' : hour < 12 ? 'morning' : hour < 15 ? 'afterPrayer' : 'evening' };
    if (x) { const q = PT.qiblaPath(S.place.lat, S.place.lon); Object.assign(out, { m: x.moment, day: x.day, place: App.placeName(S.place).replace(/[&<>"]/g, ''), bearing: q.bearing, km: q.meters / 1000, hour: PT.adhkarTime(x.day, x.now) }); }
    return out;
  }
  const HOW = {
    home: [['اضغط ضغطة طويلة على أي مكان فاضي في الشاشة الرئيسية.', 'Touch and hold an empty spot on the Home Screen.'], ['اضغط «تعديل» فوق ثم «إضافة أداة».', 'Tap “Edit” at the top, then “Add Widget”.'], ['ابحث عن «مواقيت الصلاة» واختر «تصميمك».', 'Search for “Prayer Time” and pick “Your design”.']],
    lock: [['اضغط ضغطة طويلة على شاشة القفل واختر «تخصيص».', 'Touch and hold the Lock Screen, then tap “Customize”.'], ['اضغط المكان اللي تحت الساعة أو فوقها.', 'Tap the area under or above the clock.'], ['اختر «مواقيت الصلاة» ثم «تصميمك».', 'Pick “Prayer Time”, then “Your design”.']],
    watch: [['اضغط ضغطة طويلة على وجه الساعة ثم «تعديل».', 'Touch and hold the watch face, then tap “Edit”.'], ['اسحب لين آخر صفحة واضغط المكان اللي تبيه.', 'Swipe to the last page and tap a spot.'], ['اختر «مواقيت الصلاة» ثم «تصميمك».', 'Pick “Prayer Time”, then “Your design”.']]
  };
  function page(bar) {
    const slot = D.slot, c = D.of[slot], [area, shape] = SLOTS[slot], x = now(), look = lookOf(c, x.sky, hasColors(slot) ? area : 'lock'), slots = Object.keys(SLOTS).filter(k => SLOTS[k][0] === area);
    const seg = (what, list, on, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, text]) => `<button data-do="${what}" data-v="${k}" aria-pressed="${k === on}">${text}</button>`).join('')}</div>`;
    const toggle = (what, title, on) => `<label><span>${title}</span><input class="switch" type="checkbox" role="switch" data-do="${what}"${on ? ' checked' : ''}></label>`, own = (what, title, value) => `<label><span>${title}</span><input class="well" type="color" data-in="${what}" value="${value.toLowerCase()}" aria-label="${title}"></label>`;
    const canHavePlate = slot === 'watchCircular' || slot === 'watchRectangular', switches = [!isHome(shape) && counts(c.show) && !(shape === 'corner' && c.show === 'prayerRing') ? toggle('wSeconds', L('الثواني في العد', 'Seconds in the countdown'), c.seconds) : '', canHavePlate ? toggle('wPlate', L('خلفية ملوّنة', 'Colored background'), c.plate) : ''].join('');
    const swatch = k => { const v = lookOf(Object.assign(plain(), { theme: k, plate: c.plate }), x.sky, area), on = c.theme === k && !isOwn(c); return `<button data-do="wTheme" data-v="${k}" aria-pressed="${on}"><span style="background:${area === 'watch' && !c.plate ? '#000' : gradient(v.back)}"><svg viewBox="0 0 20 23" aria-hidden="true"><path d="${Draw.arch(1.5, 1.5, 17, 20).d}" fill="none" stroke="${v.accent}" stroke-width="2.5" stroke-linecap="round"/></svg></span>${of(THEMES[k])}</button>`; };
    const colors = !hasColors(slot) ? `<p class="note plain">${icon('info')}<span>${area === 'lock' ? L('ألوان شاشة القفل تجي من إعدادات الجهاز، فما نغيرها من هنا.', 'The device picks the Lock Screen\'s colors, so there is nothing to choose here.') : L('لون السطر يجي من وجه الساعة، فما نغيره من هنا.', 'The watch face picks the color of the line, so there is nothing to choose here.')}</span></p>`
      : `<section><h2 class="head2">${L('اللون', 'Color')}</h2><div class="themes">${Object.keys(THEMES).map(swatch).join('')}</div></section><div class="rows">${isHome(shape) || canHavePlate && c.plate ? own('wBg', L('خلفية من اختيارك', 'Your own background'), c.bg || look.back[look.back.length >> 1]) : ''}${own('wInk', L('لون الكتابة', 'Text color'), look.ink)}${own('wAccent', L('لون التمييز', 'Highlight color'), look.accent)}${isOwn(c) ? `<button data-do="wPlain" style="color:var(--live)">${L('شيل ألواني', 'Remove my colors')}</button>` : ''}</div><button class="btn soft" data-do="wSpread">${L('نفس الألوان لكل الأحجام', 'Use these colors everywhere')}</button>`;
    return `<div class="page wide">${bar}<div class="studio"><div class="st stack">${seg('wArea', Object.entries(AREAS).map(([k, v]) => [k, of(v)]), area, L('المكان', 'Where'))}<div class="wall w-${area}" data-k="wall">${face(slot, Object.assign(x, { look, show: c.show }))}</div>${seg('wSlot', slots.map(k => [k, of(SHAPES[SLOTS[k][1]])]), slot, L('الحجم', 'Size'))}` +
      `<p class="note plain">${icon('phone')}<span>${L('هذي معاينة. عشان يطلع في جهازك، اختر نفس الشكل من البرنامج: الإعدادات، «صمّم الودجت».', 'This is a preview. To get it on your device, choose the same design in the app: Settings, Design your widgets.')}</span></p></div>` +
      `<div class="stack far"><section><h2 class="head2">${L('وش تبي فيه', 'What it shows')}</h2><div class="shows">${showsOf(shape).map(k => `<button data-do="wShow" data-v="${k}" aria-pressed="${k === c.show}">${icon(SHOWS[k][2])}${of(SHOWS[k])}</button>`).join('')}</div></section>${switches ? `<div class="rows">${switches}</div>` : ''}${colors}` +
      `<div class="card how"><b>${L('كيف أضيفه', 'How to add it')}</b><ol>${HOW[area].map(s => `<li>${of(s)}</li>`).join('')}</ol></div></div></div></div>`;
  }

  // MARK: What the buttons do

  function actions(render) {
    const keep = () => { store.set('design', D); render(); }, here = () => D.of[D.slot], wear = (c, from) => Object.assign(c, { theme: from.theme, bg: from.bg, ink: from.ink, accent: from.accent });
    return {
      wArea(el) { D.slot = Object.keys(SLOTS).find(k => SLOTS[k][0] === el.dataset.v); keep(); }, wSlot(el) { D.slot = el.dataset.v; keep(); }, wShow(el) { here().show = el.dataset.v; keep(); },
      wTheme(el) { wear(here(), Object.assign(plain(), { theme: el.dataset.v })); keep(); }, wPlain() { wear(here(), Object.assign(plain(), { theme: here().theme })); keep(); }, wSpread() { for (const c of Object.values(D.of)) wear(c, here()); keep(); },
      wSeconds() { here().seconds = !here().seconds; keep(); }, wPlate() { here().plate = !here().plate; keep(); }
    };
  }
  function input(kind, el, render) { const key = { wBg: 'bg', wInk: 'ink', wAccent: 'accent' }[kind]; if (!key) return; D.of[D.slot][key] = color(el.value); store.set('design', D); render(); }

  /** After drawing: what is too long for its place gets smaller, as on the phone. */
  function fit(page) {
    for (const e of page.querySelectorAll('.wall [data-fit]')) {
      e.style.setProperty('--f', 1);
      if (e.dataset.fit === 'box') { for (let f = 1; f > 0.5 && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1); f -= 0.05) e.style.setProperty('--f', f.toFixed(2)); continue; }
      // Letters do not shrink quite as evenly as numbers do, so it looks again.
      for (let i = 0, f = 1; i < 3 && f > 0.5 && e.scrollWidth > e.clientWidth + 0.5; i++) { f = Math.max(0.5, f * e.clientWidth / e.scrollWidth * 0.985); e.style.setProperty('--f', f.toFixed(3)); }
    }
  }

  root.Studio = { page, actions, input, fit, Shade, THEMES, SLOTS, SHOWS, D, lookOf, plain };
})(typeof globalThis !== 'undefined' ? globalThis : this);
