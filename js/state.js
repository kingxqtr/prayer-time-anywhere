/* What the dashboard knows: the settings, the place, what was read today and the counter. All of it stays in this browser. */
(function (root) {
  'use strict';
  const two = n => String(n).padStart(2, '0');
  const store = {
    get(key, other) { try { const v = JSON.parse(localStorage.getItem('pta-' + key)); return v === null ? other : v; } catch (e) { return other; } },
    set(key, value) { try { localStorage.setItem('pta-' + key, JSON.stringify(value)); } catch (e) { /* A private window keeps nothing. */ } }
  };
  /** Every clock on the page asks here, so a test can choose the hour. */
  const clock = { shift: 0, now: () => Date.now() + clock.shift };
  const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } };
  const isZone = tz => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return !!tz; } catch (e) { return false; } };

  // MARK: Settings. Whatever comes from storage or from a link is checked before it is used.

  const oneOf = (v, list, other) => list.includes(v) ? v : other;
  const whole = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 0; };
  const within = (v, lo, hi) => { const n = v === null || v === '' || v === undefined ? NaN : Number(v); return n >= lo && n <= hi ? n : null; };
  function cleanPlace(p) {
    const lat = within(p && p.lat, -90, 90), lon = within(p && p.lon, -180, 180), name = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (lat === null || lon === null) return null;
    return { lat, lon, ar: name(p.ar) || name(p.en) || 'موقعي', en: name(p.en) || name(p.ar) || 'My location', cc: /^[A-Z]{2}$/.test(p.cc || '') ? p.cc : '', tz: isZone(p.tz) ? p.tz : deviceZone() };
  }
  const languages = (root.navigator && (navigator.languages || [navigator.language])) || [];
  function clean(d) {
    const adjust = {}, list = v => Array.isArray(v) ? v : [];
    for (const p of PT.PRAYERS) { const n = whole((d.adjust || {})[p], -30, 30); if (n) adjust[p] = n; }
    return {
      lang: oneOf(d.lang, ['ar', 'en'], languages.some(x => /^ar/i.test(x || '')) ? 'ar' : 'en'), look: oneOf(d.look, ['system', 'light', 'dark'], 'system'),
      place: cleanPlace(d.place), follows: !!d.follows, readAt: Number(d.readAt) || 0, accuracy: Number(d.accuracy) || 0,
      method: oneOf(d.method, Object.keys(PT.METHODS), 'qatar'), madhab: oneOf(d.madhab, PT.MADHABS, 'hanbali'), high: oneOf(d.high, ['automatic', 'seventh'], 'automatic'),
      adjust, hijri: whole(d.hijri, -2, 2), size: within(d.size, 0.8, 1.8) || 1,
      alerts: list(d.alerts).filter(p => PT.PRAYERS.includes(p)), recent: list(d.recent).map(cleanPlace).filter(Boolean).slice(0, 6)
    };
  }
  const S = clean(store.get('settings', {}));
  const L = (ar, en) => S.lang === 'ar' ? ar : en;
  const of = pair => pair[S.lang === 'ar' ? 0 : 1];
  let table = null;
  function save() { store.set('settings', S); table = null; }

  // MARK: Names

  const NAMES = {
    prayer: { fajr: ['الفجر', 'Fajr'], sunrise: ['الشروق', 'Sunrise'], dhuhr: ['الظهر', 'Dhuhr'], asr: ['العصر', 'Asr'], maghrib: ['المغرب', 'Maghrib'], isha: ['العشاء', 'Isha'] },
    method: { qatar: ['قطر', 'Qatar'], ummAlQura: ['أم القرى، مكة', 'Umm al-Qura, Makkah'], muslimWorldLeague: ['رابطة العالم الإسلامي', 'Muslim World League'], moonsightingCommittee: ['لجنة رؤية الهلال', 'Moonsighting Committee'],
              isna: ['أمريكا الشمالية (ISNA)', 'North America (ISNA)'], egypt: ['الهيئة المصرية', 'Egypt'], karachi: ['جامعة كراتشي', 'Karachi'] },
    madhab: { hanbali: ['الحنبلي', 'Hanbali'], shafi: ['الشافعي', 'Shafi'], maliki: ['المالكي', 'Maliki'], hanafi: ['الحنفي', 'Hanafi'] },
    high: { automatic: ['تلقائي', 'Automatic'], seventh: ['سُبع الليل', 'One seventh'] },
    look: { system: ['مثل الجهاز', 'Same as device'], light: ['فاتح', 'Light'], dark: ['داكن', 'Dark'] }
  };
  const d = s => Fmt.ltr(s);
  const DETAIL = {
    qatar: [`الفجر ${d('18°')}، العشاء بعد المغرب بساعة ونصف`, `Fajr ${d('18°')}, Isha 90 minutes after Maghrib`],
    ummAlQura: [`الفجر ${d('18.5°')}، العشاء بعد المغرب بساعة ونصف، وساعتين في رمضان`, `Fajr ${d('18.5°')}, Isha 90 minutes after Maghrib, 2 hours in Ramadan`],
    muslimWorldLeague: [`الفجر ${d('18°')}، العشاء ${d('17°')}`, `Fajr ${d('18°')}, Isha ${d('17°')}`],
    moonsightingCommittee: [`${d('18°')} مع جدول للشفق حسب الموسم، منتشرة في بريطانيا`, `${d('18°')} with seasonal twilight, common in Britain`],
    isna: [`الفجر ${d('15°')}، العشاء ${d('15°')}`, `Fajr ${d('15°')}, Isha ${d('15°')}`], egypt: [`الفجر ${d('19.5°')}، العشاء ${d('17.5°')}`, `Fajr ${d('19.5°')}, Isha ${d('17.5°')}`],
    karachi: [`الفجر ${d('18°')}، العشاء ${d('18°')}`, `Fajr ${d('18°')}, Isha ${d('18°')}`]
  };

  // MARK: The place

  const CITY = CITIES.map(([ar, en, cc, lat, lon, tz]) => ({ ar, en, cc, lat, lon, tz }));
  const placeName = p => p ? (S.lang === 'ar' ? p.ar : p.en) : '';
  const regions = {};
  function countryName(cc, l) {
    if (!cc) return '';
    try { const f = regions[l || S.lang] || (regions[l || S.lang] = new Intl.DisplayNames([l || S.lang], { type: 'region' })); return f.of(cc) || ''; } catch (e) { return ''; }
  }
  function nearest(lat, lon, km) {
    let best = null, least = km;
    for (const c of CITY) { const far = PT.kilometers(lat, lon, c.lat, c.lon); if (far <= least) { best = c; least = far; } }
    return best;
  }
  /** The well-known cities, with those that share the clock of this browser first. */
  function commonCities() {
    const tz = deviceZone(), here = CITY.filter(c => c.tz === tz).slice(0, 4), known = COMMON_CITIES.map(n => CITY.find(c => c.en === n)).filter(Boolean);
    return [...here, ...known.filter(c => !here.includes(c))].slice(0, 12);
  }
  let folded = null;
  function searchCities(text, limit) {
    const q = PT.folded(text).trim(), plain = f => f.startsWith('ال') ? f.slice(2) : f, p = plain(q);
    if (!q) return [];
    folded = folded || CITY.map(c => ({ c, ar: PT.folded(c.ar), en: PT.folded(c.en), car: PT.folded(countryName(c.cc, 'ar')), cen: PT.folded(countryName(c.cc, 'en')) }));
    const hits = folded.filter(x => x.ar.includes(q) || x.en.includes(q) || plain(x.ar).startsWith(p) || x.car.startsWith(q) || x.cen.startsWith(q));
    const first = hits.filter(x => plain(x.ar).startsWith(p) || x.en.startsWith(q));
    return [...first, ...hits.filter(x => !first.includes(x))].slice(0, limit || 30).map(x => x.c);
  }
  function choose(place, follows, accuracy) {
    S.place = cleanPlace(place);
    S.follows = !!follows; S.accuracy = accuracy || 0; S.readAt = follows ? clock.now() : 0;
    save();
  }
  function remember(place) { S.recent = [cleanPlace(place), ...S.recent.filter(p => p.en !== place.en)].slice(0, 6); save(); }

  // MARK: The day

  const settingsFor = method => ({ latitude: S.place.lat, longitude: S.place.lon, tz: S.place.tz, method: method || S.method, madhab: S.madhab, high: S.high, adjust: S.adjust });
  const timetable = () => S.place ? table || (table = new PT.Timetable(settingsFor())) : null;
  /** The same as the app's first page: which day the list shows, what is current and next, and the sky. */
  function today(at) {
    const t = timetable(), now = at || clock.now();
    if (!t) return null;
    const moment = t.moment(now), yesterday = t.day(t.noon(now, -1)), has = x => x.prayers.some(p => p.date === moment.next.date && p.prayer === moment.next.prayer);
    // In summer Isha can come in after midnight. Until then the day before goes on.
    const day = has(yesterday) ? yesterday : t.day(now);
    return { t, now, day, moment, tomorrow: has(day) ? null : moment.next, sky: PT.sky(t.day(now), now) };
  }
  const zone = () => S.place ? S.place.tz : deviceZone();
  const hijri = ms => PT.hijri(ms, zone(), S.hijri);
  function sky() {
    const x = today();
    if (x) return x.sky;
    const h = new Date(clock.now()).getHours();
    return h < 5 || h >= 19 ? 'night' : h < 7 ? 'dawn' : h < 11 ? 'morning' : h < 15 ? 'noon' : h < 17 ? 'afternoon' : 'dusk';
  }

  // MARK: Hisn al-Muslim, unchanged and complete, as IslamHouse allowed (Adhkar/AdhkarData.swift)

  const chapters = {}, adhkar = {};
  for (const c of HISN) { chapters[c.id] = c; for (const x of c.adhkar) adhkar[x.id] = { chapter: c, dhikr: x }; }
  const byNumber = n => chapters['hisn-ch-' + String(n).padStart(3, '0')];
  const STEPS = {
    'hisn-025-001': [['أستغفر الله', 'Astaghfirullah', 3], ['اللهم أنت السلام…', 'Allahumma antas-salam…', 1]],
    'hisn-025-004': [['سبحان الله', 'Subhan Allah', 33], ['الحمد لله', 'Alhamdulillah', 33], ['الله أكبر', 'Allahu akbar', 33], ['لا إله إلا الله وحده…', 'La ilaha illa Allah…', 1]],
    'hisn-028-008': [['سبحان الله', 'Subhan Allah', 33], ['الحمد لله', 'Alhamdulillah', 33], ['الله أكبر', 'Allahu akbar', 34]]
  };
  const steps = x => STEPS[x.id] || [['', '', Math.max(1, x.repeat || 1)]];
  const target = x => steps(x).reduce((sum, s) => sum + s[2], 0);
  const lines = s => (s || '').split('\n').filter(t => t.trim());
  const eveningLines = x => lines(x.takhrij).filter(t => t.startsWith('وإذا أمسى قال'));
  function notes(x) {
    const out = lines(x.takhrij);
    if (x.footnote && x.footnote !== x.takhrij) out.push(...lines(x.footnote));
    if (x.virtue && x.virtue !== x.takhrij && x.virtue !== x.footnote) out.unshift(x.virtue);
    return out;
  }
  const set = (ar, en, number, icon, note, without) => ({ ar, en, number, icon, note: note || ['', ''], without: without || [] });
  const SETS = {
    morning: set('أذكار الصباح', 'Morning adhkar', 27, 'morning', ['من بعد الفجر', 'From Fajr on'], ['hisn-027-024']),
    evening: set('أذكار المساء', 'Evening adhkar', 27, 'evening', ['من بعد العصر', 'From Asr on'], ['hisn-027-020', 'hisn-027-021', 'hisn-027-022']),
    afterPrayer: set('أذكار بعد الصلاة', 'After prayer', 25, 'afterPrayer', ['بعد السلام من الصلاة', 'After the prayer ends']),
    sleep: set('أذكار النوم', 'Sleep adhkar', 28, 'sleep', ['قبل ما تنام', 'Before you sleep']),
    waking: set('أذكار الاستيقاظ', 'On waking', 1, 'waking'), leavingHome: set('الخروج من المنزل', 'Leaving home', 10, 'leavingHome'), enteringHome: set('دخول المنزل', 'Entering home', 11, 'enteringHome'),
    travel: set('أذكار السفر', 'Travel', 96, 'travel'), distress: set('دعاء الكرب', 'In distress', 35, 'distress'), anxiety: set('الهم والحزن', 'Worry and sorrow', 34, 'anxiety'),
    sayyidIstighfar: set('سيد الاستغفار', 'Sayyid al-Istighfar', 27, 'sayyidIstighfar'), istighfar: set('الاستغفار والتوبة', 'Istighfar and tawbah', 129, 'istighfar'), mosque: set('دخول المسجد', 'Entering the mosque', 13, 'mosque')
  };
  const OTHERS = ['afterPrayer', 'sleep', 'waking', 'leavingHome', 'enteringHome', 'mosque', 'travel', 'distress', 'anxiety', 'istighfar', 'sayyidIstighfar'];
  const QUICK = ['morning', 'evening', 'afterPrayer', 'sleep', 'waking', 'leavingHome', 'enteringHome', 'travel', 'distress', 'anxiety', 'sayyidIstighfar', 'istighfar'];
  /** Part of the chapter is left out in these, so their page points to all of it. */
  const isPart = id => ['morning', 'evening', 'sayyidIstighfar', 'afterPrayer'].includes(id);
  /** The prayer that has just been prayed: its adhkar start again after each one. */
  const afterWhich = () => { const x = today(); return x ? x.moment.previous.prayer : null; };
  /** A shelf is the name of a set or the id of a chapter. */
  function entries(shelf) {
    const s = SETS[shelf];
    if (!s) return chapters[shelf] ? chapters[shelf].adhkar : [];
    const all = byNumber(s.number).adhkar, p = afterWhich();
    if (shelf === 'sayyidIstighfar') return all.filter(x => x.id === 'hisn-027-006');
    if (shelf === 'afterPrayer' && p && p !== 'fajr') return all.filter(x => x.id !== 'hisn-025-008' && (p === 'maghrib' || x.id !== 'hisn-025-007'));
    return all.filter(x => !s.without.includes(x.id));
  }
  function excerpt(text, q) {
    const words = text.split(/\s+/), first = q.split(' ')[0], i = Math.max(0, words.findIndex(w => PT.folded(w).includes(first))), from = Math.max(0, i - 4);
    return (from > 0 ? '… ' : '') + words.slice(from, from + 14).join(' ') + (from + 14 < words.length ? ' …' : '');
  }
  let index = null;
  /** Chapters with the words in their title first, then those with the words in a dhikr. */
  function searchBook(text) {
    const q = PT.folded(text).trim();
    if (!q) return [];
    index = index || HISN.map(c => ({ c, title: PT.folded(c.title), texts: c.adhkar.map(x => [x, PT.folded(x.text)]) }));
    const titles = index.filter(x => x.title.includes(q) || String(x.c.number) === q);
    return [...titles.map(x => ({ chapter: x.c })), ...index.filter(x => !titles.includes(x)).map(x => { const hit = x.texts.find(t => t[1].includes(q)); return hit && { chapter: x.c, dhikr: hit[0].id, line: excerpt(hit[0].text, q) }; }).filter(Boolean)];
  }

  // MARK: What was read today (Core/Tally.swift)

  /** The day ends at three in the morning, so what is read after midnight still belongs to the night before. */
  const readingDay = () => { const x = new Date(clock.now() - 3 * 3600e3); return x.getFullYear() + '-' + two(x.getMonth() + 1) + '-' + two(x.getDate()); };
  const Tally = {
    data: store.get('tally', {}), favourites: store.get('favourites', []).filter(id => adhkar[id]), last: store.get('last', null),
    turn() { const day = readingDay(); if (this.data.day !== day) this.data = { day, counts: {} }; },
    key: (shelf, id) => (shelf === 'afterPrayer' ? 'afterPrayer-' + (afterWhich() || '') : SETS[shelf] ? shelf : 'hisn') + '|' + id,
    count(shelf, x) { this.turn(); return Math.min(target(x), this.data.counts[this.key(shelf, x.id)] || 0); },
    isDone(shelf, x) { return this.count(shelf, x) >= target(x); },
    put(shelf, x, n) { this.turn(); if (n > 0) this.data.counts[this.key(shelf, x.id)] = n; else delete this.data.counts[this.key(shelf, x.id)]; store.set('tally', this.data); },
    clear(shelf) { for (const x of entries(shelf)) delete this.data.counts[this.key(shelf, x.id)]; store.set('tally', this.data); },
    done(shelf) { return entries(shelf).filter(x => this.isDone(shelf, x)).length; },
    share(shelf) { const all = entries(shelf); return all.length ? all.reduce((sum, x) => sum + this.count(shelf, x) / target(x), 0) / all.length : 0; },
    opened(id) { if (this.last !== id) { this.last = id; store.set('last', id); } },
    favour(id) { this.favourites = this.favourites.includes(id) ? this.favourites.filter(x => x !== id) : [id, ...this.favourites]; store.set('favourites', this.favourites); }
  };

  // MARK: The free counter (Shared/Beads.swift)

  const PHRASES = [
    ['سبحان الله', 'Subhan Allah', 'رواه مسلم', 'Muslim'], ['الحمد لله', 'Alhamdulillah', 'رواه مسلم', 'Muslim'], ['الله أكبر', 'Allahu akbar', 'رواه مسلم', 'Muslim'], ['لا إله إلا الله', 'La ilaha illa Allah', 'رواه مسلم', 'Muslim'],
    ['سبحان الله وبحمده', 'Subhan Allahi wa bihamdih', 'متفق عليه', 'Bukhari and Muslim'], ['أستغفر الله وأتوب إليه', 'Astaghfirullaha wa atubu ilayh', 'رواه البخاري', 'Bukhari'],
    ['اللهم صل وسلم على نبينا محمد', 'Allahumma salli wa sallim ala nabiyyina Muhammad', 'رواه الطبراني', 'Al-Tabarani'], ['لا حول ولا قوة إلا بالله', 'La hawla wa la quwwata illa billah', 'متفق عليه', 'Bukhari and Muslim']
  ];
  const Beads = {
    data: Object.assign({ phrase: 0, goal: 33, count: 0, today: 0, day: '' }, store.get('beads', {})),
    turn() { const day = readingDay(); if (this.data.day !== day) Object.assign(this.data, { day, today: 0, count: 0 }); return this.data; },
    keep() { store.set('beads', this.data); },
    add() { const b = this.turn(); b.count++; b.today++; this.keep(); },
    /** How far this round is. Without a limit the ring starts again after every 33. */
    get inRound() { const b = this.turn(); return b.goal === 0 ? b.count % 33 : b.count === 0 ? 0 : (b.count - 1) % b.goal + 1; },
    get share() { return this.inRound / (this.data.goal || 33); }
  };
  if (![0, 33, 100].includes(Beads.data.goal)) Beads.data.goal = 33;
  Beads.data.phrase = whole(Beads.data.phrase, 0, PHRASES.length - 1);

  // MARK: The settings as a link. They stand behind the # sign, which a browser never sends to anybody.

  function link() {
    const q = new URLSearchParams(), p = S.place;
    if (p) for (const [k, v] of Object.entries({ lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), ar: p.ar, en: p.en, cc: p.cc, tz: p.tz })) q.set(k, v);
    q.set('m', S.method); q.set('a', S.madhab); q.set('h', S.high); q.set('hij', S.hijri); q.set('l', S.lang);
    const adj = Object.entries(S.adjust).map(([k, v]) => k + ':' + v).join(',');
    if (adj) q.set('adj', adj);
    return location.href.split('#')[0] + '#set?' + q.toString();
  }
  function fromLink(hash) {
    const q = new URLSearchParams(hash.slice(hash.indexOf('?') + 1)), get = k => q.has(k) ? q.get(k) : undefined;
    const adjust = {};
    for (const part of (get('adj') || '').split(',')) { const [k, v] = part.split(':'); if (v) adjust[k] = v; }
    const place = cleanPlace({ lat: get('lat'), lon: get('lon'), ar: get('ar'), en: get('en'), cc: get('cc'), tz: get('tz') });
    const n = clean(Object.assign({}, S, { method: get('m') || S.method, madhab: get('a') || S.madhab, high: get('h') || S.high, hijri: get('hij') === undefined ? S.hijri : get('hij'), lang: get('l') || S.lang, adjust: q.has('m') ? adjust : S.adjust }));
    if (place) { n.place = place; n.follows = false; n.readAt = 0; n.accuracy = 0; }
    Object.assign(S, n);
    save();
    return !!place;
  }

  root.App = { S, L, of, store, clock, save, clean, cleanPlace, NAMES, DETAIL, CITY, placeName, countryName, nearest, commonCities, searchCities, choose, remember, timetable, settingsFor, today, zone, deviceZone, hijri, sky,
               chapters, adhkar, byNumber, steps, target, eveningLines, notes, SETS, OTHERS, QUICK, isPart, afterWhich, entries, searchBook, Tally, PHRASES, Beads, link, fromLink, whole };
})(typeof globalThis !== 'undefined' ? globalThis : this);
