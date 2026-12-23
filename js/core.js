/* What the app calculates, carried over line by line from Shared/*.swift. It needs nothing from the internet.
   Moments are milliseconds since 1970. Tests/web.sh compares every result with the Swift code. */
(function (root) {
  'use strict';
  const rad = Math.PI / 180, sin = Math.sin, cos = Math.cos, tan = Math.tan, atan2 = Math.atan2, sqrt = Math.sqrt, abs = Math.abs;
  const DAY = 86400000;
  const wrap360 = d => { const r = d % 360; return r < 0 ? r + 360 : r; };
  const wrap180 = d => { const r = wrap360(d); return r > 180 ? r - 360 : r; };

  // MARK: Time zones

  const zoneFormats = {}, offsets = new Map();
  /** Milliseconds from UTC to the clock of a place at a moment. */
  function offset(ms, tz) {
    const key = tz + '|' + Math.floor(ms / 900000); // clocks only ever change on a quarter of an hour
    let o = offsets.get(key);
    if (o === undefined) {
      const f = zoneFormats[tz] || (zoneFormats[tz] = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
      const p = {};
      for (const x of f.formatToParts(ms)) p[x.type] = +x.value;
      o = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
      if (offsets.size > 20000) offsets.clear();
      offsets.set(key, o);
    }
    return o;
  }
  /** The clock and calendar of a place: read it with getUTC… */
  const local = (ms, tz) => new Date(ms + offset(ms, tz));
  /** Noon on the day that contains this moment. Days are always counted from here, so a change of clock never skips one. */
  function noon(ms, tz, plus) {
    const d = local(ms, tz), wall = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + (plus || 0), 12);
    return wall - offset(wall - offset(wall, tz), tz);
  }
  const dayKey = (ms, tz) => local(ms, tz).toISOString().slice(0, 10);

  // MARK: The sun (Meeus, "Astronomical Algorithms", chapter 25)

  const TURN = 360.98564736629; // the sky turns this many degrees a day
  const Sun = {
    place(t, longitude) {
      const days = t / DAY - 10957.5, c = (days + 69.2 / 86400) / 36525;
      const mean = 280.46646 + 36000.76983 * c + 0.0003032 * c * c;
      const anomaly = (357.52911 + 35999.05029 * c - 0.0001537 * c * c) * rad;
      const center = (1.914602 - 0.004817 * c - 0.000014 * c * c) * sin(anomaly) + (0.019993 - 0.000101 * c) * sin(2 * anomaly) + 0.000289 * sin(3 * anomaly);
      const node = (125.04 - 1934.136 * c) * rad;
      const long = (mean + center - 0.00569 - 0.00478 * sin(node)) * rad;
      const tilt = (23.439291 - 0.0130042 * c + 0.00256 * cos(node)) * rad;
      const right = atan2(cos(tilt) * sin(long), cos(long)) / rad;
      const sidereal = 280.46061837 + TURN * days + 0.000387933 * c * c - 0.00478 * sin(node) * cos(tilt);
      return { declination: Math.asin(sin(tilt) * sin(long)) / rad, hourAngle: wrap180(sidereal + longitude - right) };
    },
    /** Height over the horizon and direction from true north. */
    position(t, latitude, longitude) {
      const s = Sun.place(t, longitude), d = s.declination * rad, h = s.hourAngle * rad, p = latitude * rad;
      return { altitude: Math.asin(sin(p) * sin(d) + cos(p) * cos(d) * cos(h)) / rad,
               azimuth: wrap360(atan2(-cos(d) * sin(h), sin(d) * cos(p) - cos(d) * sin(p) * cos(h)) / rad) };
    },
    noon(t, longitude) {
      for (let i = 0; i < 6; i++) t += -Sun.place(t, longitude).hourAngle / TURN * DAY;
      return t;
    },
    /** When the sun passes a height before or after its noon; null when it never gets there that day. */
    passes(height, morning, noon, latitude, longitude) {
      let t = noon;
      const p = latitude * rad;
      for (let i = 0; i < 12; i++) {
        const s = Sun.place(t, longitude), d = s.declination * rad, c = (sin(height * rad) - sin(p) * sin(d)) / (cos(p) * cos(d));
        if (!(abs(c) <= 1)) return null;
        const angle = Math.acos(c) / rad, step = wrap180((morning ? -angle : angle) - s.hourAngle) / TURN * DAY;
        t += step;
        if (abs(step) < 50) break;
      }
      return t;
    }
  };

  // MARK: Prayer times

  const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'], FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const METHODS = {
    qatar: { fajr: 18, isha: null, minutes: () => 90 },
    ummAlQura: { fajr: 18.5, isha: null, minutes: ramadan => ramadan ? 120 : 90 },
    muslimWorldLeague: { fajr: 18, isha: 17 },
    moonsightingCommittee: { fajr: 18, isha: 18 },
    isna: { fajr: 15, isha: 15 },
    egypt: { fajr: 19.5, isha: 17.5 },
    karachi: { fajr: 18, isha: 18 }
  };
  const MADHABS = ['hanbali', 'shafi', 'maliki', 'hanafi'];
  const up = t => Math.ceil(t / 60000) * 60000, down = t => Math.floor(t / 60000) * 60000, nearest = t => Math.round(t / 60000) * 60000;

  /** The Moonsighting Committee's twilight, in minutes, by latitude and season. */
  function twilight(latitude, day, tz, a, b, d, e) {
    const l = local(day, tz), y = l.getUTCFullYear(), start = Date.UTC(y, 0, 1), year = (Date.UTC(y + 1, 0, 1) - start) / DAY;
    let n = (Date.UTC(y, l.getUTCMonth(), l.getUTCDate()) - start) / DAY + 1 + (latitude < 0 ? -(year === 366 ? 173 : 172) : 10);
    if (n < 0) n += year;
    if (n >= year) n -= year;
    const k = abs(latitude) / 55, A = 75 + a * k, B = 75 + b * k, C = 75 + d * k, D = 75 + e * k;
    if (n < 91) return A + (B - A) / 91 * n;
    if (n < 137) return B + (C - B) / 46 * (n - 91);
    if (n < 183) return C + (D - C) / 46 * (n - 137);
    if (n < 229) return D + (C - D) / 46 * (n - 183);
    if (n < 275) return C + (B - C) / 46 * (n - 229);
    return B + (A - B) / 91 * (n - 275);
  }

  /** The prayer times of one place, worked out here. */
  class Timetable {
    constructor(o) {
      this.latitude = o.latitude; this.longitude = o.longitude; this.tz = o.tz;
      this.method = METHODS[o.method] ? o.method : 'qatar'; this.madhab = o.madhab || 'hanbali'; this.high = o.high || 'automatic'; this.adjust = o.adjust || {};
      this.days = new Map();
    }
    noon(ms, plus) { return noon(ms, this.tz, plus); }
    day(ms) {
      const at = this.noon(ms);
      let d = this.days.get(at);
      if (d) return d;
      const today = this.events(at), tomorrow = this.events(this.noon(ms, 1)), night = tomorrow.fajr - today.maghrib;
      d = { day: at, midnight: nearest(today.maghrib + night / 2), lastThird: nearest(today.maghrib + night * 2 / 3), isEstimated: today.isEstimated };
      d.times = PRAYERS.map(p => ({ prayer: p, date: today[p] + (this.adjust[p] || 0) * 60000 }));
      for (const t of d.times) d[t.prayer] = t.date;
      d.prayers = d.times.filter(t => t.prayer !== 'sunrise');
      this.days.set(at, d);
      return d;
    }
    /** What is current and next. In summer Isha can come after midnight, so the day before always counts too. */
    moment(now) {
      const list = [];
      for (let i = -1; i < 3; i++) list.push(...this.day(this.noon(now, i)).prayers);
      list.sort((a, b) => a.date - b.date);
      let i = list.findIndex(t => t.date > now);
      if (i < 0) i = list.length - 2;
      const previous = list[Math.max(0, i - 1)];
      const current = previous.prayer === 'fajr' && now >= this.day(previous.date).sunrise ? null : previous;
      return { current, previous, next: list[i], following: list[i + 1] };
    }
    events(noonMs) {
      const { latitude, longitude, method, tz } = this, m = METHODS[method], transit = Sun.noon(noonMs, longitude);
      const pass = (below, morning, lat) => Sun.passes(-below, morning, transit, lat, longitude);
      // The nearest latitude where the sun still rises and sets, with three hours of light and an hour of night at least.
      let lat = latitude, rise = pass(0.8333, true, lat), set = pass(0.8333, false, lat);
      const hasDay = () => rise !== null && set !== null && set - rise > 3 * 3600e3 && set - rise < 23 * 3600e3;
      while (!hasDay() && abs(lat) > 40) {
        lat -= lat > 0 ? 0.25 : -0.25;
        rise = pass(0.8333, true, lat); set = pass(0.8333, false, lat);
      }
      const sunrise = rise === null ? transit - 6 * 3600e3 : rise, sunset = set === null ? transit + 6 * 3600e3 : set, night = DAY - (sunset - sunrise);
      const committee = method === 'moonsightingCommittee', share = angle => this.high === 'seventh' && abs(latitude) >= 45 ? 1 / 7 : angle / 60;
      let fajr = pass(m.fajr, true, lat), isha = m.isha === null ? null : pass(m.isha, false, lat), isEstimated = lat !== latitude;
      if (fajr === null) fajr = -Infinity;
      if (isha === null) isha = Infinity;
      if (committee) {
        // This committee has its own table of how long twilight lasts by season, and a seventh of the night above 55°.
        let dawn = twilight(lat, noonMs, tz, 28.65, 19.44, 32.74, 48.10) * 60000, dusk = twilight(lat, noonMs, tz, 25.60, 2.05, -9.21, 6.14) * 60000;
        if (abs(lat) >= 55) { dawn = Math.min(dawn, night / 7); dusk = Math.min(dusk, night / 7); }
        fajr = Math.max(fajr, sunrise - dawn);
        isha = Math.min(isha, sunset + dusk);
      } else {
        const first = sunrise - night * share(m.fajr), last = sunset + night * share(m.isha);
        if (fajr < first) { fajr = first; isEstimated = true; }
        if (m.isha !== null && isha > last) { isha = last; isEstimated = true; }
      }
      // Asr: the shadow at noon, and then the length of the thing itself on top of it (twice for the Hanafi madhab).
      const noonShadow = tan(abs(lat - Sun.place(transit, longitude).declination) * rad);
      const asrHeight = Math.atan(1 / ((this.madhab === 'hanafi' ? 2 : 1) + noonShadow)) / rad;
      const asr = Sun.passes(asrHeight, false, transit, lat, longitude);
      // Whole minutes, and never a minute too soon: Dhuhr waits until the sun has passed its highest point and Maghrib until
      // it is really down, and sunrise, which ends Fajr, is never shown late.
      const dhuhr = up(transit + (committee ? 300e3 : 0)), maghrib = up(sunset + (committee ? 180e3 : 0));
      if (m.minutes) isha = maghrib + Math.min(m.minutes(hijri(noonMs, tz).month === 9) * 60000, night * 0.4);
      const afternoon = Math.max(nearest(asr === null ? transit + (sunset - transit) * 0.6 : asr), dhuhr + 60000);
      return { fajr: nearest(fajr), sunrise: down(sunrise), dhuhr, asr: afternoon, maghrib, isha: nearest(isha), isEstimated };
    }
  }
  /** 0 at the previous prayer, 1 at the next. */
  const progress = (m, now) => { const whole = m.next.date - m.previous.date; return whole <= 0 ? 1 : Math.min(1, Math.max(0, (now - m.previous.date) / whole)); };

  const sky = (d, now) => now < d.fajr ? 'night' : now < d.sunrise ? 'dawn' : now < d.dhuhr ? 'morning' : now < d.asr ? 'noon' : now < d.maghrib ? 'afternoon' : now < d.isha ? 'dusk' : 'night';
  const skyOf = { fajr: 'dawn', sunrise: 'morning', dhuhr: 'noon', asr: 'afternoon', maghrib: 'dusk', isha: 'night' };
  /** The adhkar that belong to this part of the day. */
  const adhkarTime = (d, t) => t < d.fajr ? 'sleep' : t < d.dhuhr ? 'morning' : t < d.asr ? 'afterPrayer' : t < d.isha ? 'evening' : 'sleep';

  // MARK: The Umm al-Qura calendar

  const hijriFormats = {}, hijriDays = new Map();
  function hijri(ms, tz, plus) {
    const at = noon(ms, tz, plus || 0), key = tz + '|' + at;
    let h = hijriDays.get(key);
    if (!h) {
      const f = hijriFormats[tz] || (hijriFormats[tz] = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }));
      h = { day: 1, month: 1, year: 1448 };
      for (const x of f.formatToParts(at)) if (x.type in h) h[x.type] = parseInt(x.value, 10);
      if (hijriDays.size > 5000) hijriDays.clear();
      hijriDays.set(key, h);
    }
    return h;
  }

  // MARK: The qibla

  const KAABA = { latitude: 21.422487, longitude: 39.826206 };
  /** Vincenty's solution on the earth's real shape (WGS 84). Near the point opposite the Kaaba the sphere takes over. */
  function qiblaPath(latitude, longitude) {
    const a = 6378137, f = 1 / 298.257223563, b = a * (1 - f), L = wrap180(KAABA.longitude - longitude) * rad;
    const u1 = Math.atan((1 - f) * tan(latitude * rad)), u2 = Math.atan((1 - f) * tan(KAABA.latitude * rad));
    const s1 = sin(u1), c1 = cos(u1), s2 = sin(u2), c2 = cos(u2);
    let lambda = L;
    for (let i = 0; i < 200; i++) {
      const sl = sin(lambda), cl = cos(lambda), ss = sqrt((c2 * sl) * (c2 * sl) + (c1 * s2 - s1 * c2 * cl) * (c1 * s2 - s1 * c2 * cl));
      if (ss === 0) return { bearing: 0, meters: 0 };
      const cs = s1 * s2 + c1 * c2 * cl, sigma = atan2(ss, cs), sa = c1 * c2 * sl / ss, c2a = 1 - sa * sa;
      const cm = c2a === 0 ? 0 : cs - 2 * s1 * s2 / c2a, C = f / 16 * c2a * (4 + f * (4 - 3 * c2a));
      const next = L + (1 - C) * f * sa * (sigma + C * ss * (cm + C * cs * (2 * cm * cm - 1)));
      if (abs(next - lambda) < 1e-12) {
        const u = c2a * (a * a - b * b) / (b * b), A = 1 + u / 16384 * (4096 + u * (-768 + u * (320 - 175 * u))), B = u / 1024 * (256 + u * (-128 + u * (74 - 47 * u)));
        const d = B * ss * (cm + B / 4 * (cs * (2 * cm * cm - 1) - B / 6 * cm * (4 * ss * ss - 3) * (4 * cm * cm - 3)));
        return { bearing: wrap360(atan2(c2 * sl, c1 * s2 - s1 * c2 * cl) / rad), meters: b * A * (sigma - d) };
      }
      lambda = next;
    }
    const p1 = latitude * rad, p2 = KAABA.latitude * rad, dl = (KAABA.longitude - longitude) * rad;
    const h = sin((p2 - p1) / 2) ** 2 + cos(p1) * cos(p2) * sin(dl / 2) ** 2;
    return { bearing: wrap360(atan2(sin(dl) * cos(p2), cos(p1) * sin(p2) - sin(p1) * cos(p2) * cos(dl)) / rad), meters: 2 * 6371008.8 * Math.asin(Math.min(1, sqrt(h))) };
  }

  // MARK: True north (World Magnetic Model 2025, public domain, good until the end of 2029)

  const WMM = ('-29351.8,0,12,0;-1410.8,4545.4,9.7,-21.5;-2556.6,0,-11.6,0;2951.1,-3133.6,-5.2,-27.7;1649.3,-815.1,-8,-12.1;1361,0,-1.3,0;-2404.1,-56.6,-4.2,4;' +
    '1243.8,237.5,0.4,-0.3;453.6,-549.5,-15.6,-4.1;895,0,-1.6,0;799.5,278.6,-2.4,-1.1;55.7,-133.9,-6,4.1;-281.1,212,5.6,1.6;12.1,-375.6,-7,-4.4;' +
    '-233.2,0,0.6,0;368.9,45.4,1.4,-0.5;187.2,220.2,0,2.2;-138.7,-122.9,0.6,0.4;-142,43,2.2,1.7;20.9,106.1,0.9,1.9;64.4,0,-0.2,0;63.8,-18.4,-0.4,0.3;' +
    '76.9,16.8,0.9,-1.6;-115.7,48.8,1.2,-0.4;-40.9,-59.8,-0.9,0.9;14.9,10.9,0.3,0.7;-60.7,72.7,0.9,0.9;79.5,0,0,0;-77,-48.9,-0.1,0.6;-8.8,-14.4,-0.1,0.5;' +
    '59.3,-1,0.5,-0.8;15.8,23.4,-0.1,0;2.5,-7.4,-0.8,-1;-11.1,-25.1,-0.8,0.6;14.2,-2.3,0.8,-0.2;23.2,0,-0.1,0;10.8,7.1,0.2,-0.2;-17.5,-12.6,0,0.5;' +
    '2,11.4,0.5,-0.4;-21.7,-9.7,-0.1,0.4;16.9,12.7,0.3,-0.5;15,0.7,0.2,-0.6;-16.8,-5.2,0,0.3;0.9,3.9,0.2,0.2;4.6,0,0,0;7.8,-24.8,-0.1,-0.3;3,12.2,0.1,0.3;' +
    '-0.2,8.3,0.3,-0.3;-2.5,-3.3,-0.3,0.3;-13.1,-5.2,0,0.2;2.4,7.2,0.3,-0.1;8.6,-0.6,-0.1,-0.2;-8.7,0.8,0.1,0.4;-12.9,10,-0.1,0.1;-1.3,0,0.1,0;-6.4,3.3,0,0;' +
    '0.2,0,0.1,0;2,2.4,0.1,-0.2;-1,5.3,0,0.1;-0.6,-9.1,-0.3,-0.1;-0.9,0.4,0,0.1;1.5,-4.2,-0.1,0;0.9,-3.8,-0.1,-0.1;-2.7,0.9,0,0.2;-3.9,-9.1,0,0;2.9,0,0,0;' +
    '-1.5,0,0,0;-2.5,2.9,0,0.1;2.4,-0.6,0,0;-0.6,0.2,0,0.1;-0.1,0.5,-0.1,0;-0.6,-0.3,0,0;-0.1,-1.2,0,0.1;1.1,-1.7,-0.1,0;-1,-2.9,-0.1,0;-0.2,-1.8,-0.1,0;' +
    '2.6,-2.3,-0.1,0;-2,0,0,0;-0.2,-1.3,0,0;0.3,0.7,0,0;1.2,1,0,-0.1;-1.3,-1.4,0,0.1;0.6,0,0,0;0.6,0.6,0.1,0;0.5,-0.1,0,0;-0.1,0.8,0,0;-0.4,0.1,0,0;' +
    '-0.2,-1,-0.1,0;-1.3,0.1,0,0;-0.7,0.2,-0.1,-0.1').split(';').map(r => r.split(',').map(Number));
  /** Degrees to add to a magnetic heading to get the true one; east is positive. */
  function declination(latitude, longitude, ms, altitudeKm, yearIs) {
    const year = yearIs || 2025 + (ms - 1735689600000) / (365.25 * DAY), alt = altitudeKm || 0;
    const lat = Math.min(89.999, Math.max(-89.999, latitude)) * rad, lon = longitude * rad;
    const a = 6378.137, f = 1 / 298.257223563, e2 = f * (2 - f), rc = a / sqrt(1 - e2 * sin(lat) * sin(lat));
    const p = (rc + alt) * cos(lat), z = (rc * (1 - e2) + alt) * sin(lat), r = sqrt(p * p + z * z), geo = Math.asin(z / r);
    const years = year - 2025, re = 6371.2, order = 12, sinG = sin(geo), cosG = cos(geo), leg = [[1]], der = [[0]];
    for (let n = 1; n <= order; n++) {
      leg[n] = []; der[n] = [];
      for (let m = 0; m <= n; m++) {
        if (n === m) {
          const k = m === 1 ? 1 : sqrt(1 - 1 / (2 * m));
          leg[n][m] = k * cosG * leg[n - 1][m - 1];
          der[n][m] = k * (cosG * der[n - 1][m - 1] + sinG * leg[n - 1][m - 1]);
        } else {
          const d = sqrt(n * n - m * m), below = n - 2 >= m ? sqrt((n - 1) * (n - 1) - m * m) : 0;
          leg[n][m] = ((2 * n - 1) * sinG * leg[n - 1][m] - (below ? below * leg[n - 2][m] : 0)) / d;
          der[n][m] = ((2 * n - 1) * (sinG * der[n - 1][m] - cosG * leg[n - 1][m]) - (below ? below * der[n - 2][m] : 0)) / d;
        }
      }
    }
    let north = 0, east = 0, vertical = 0, i = 0, ratio = (re / r) * (re / r);
    for (let n = 1; n <= order; n++) {
      ratio *= re / r;
      for (let m = 0; m <= n; m++) {
        const c = WMM[i++], g = c[0] + years * c[2], h = c[1] + years * c[3], cm = cos(m * lon), sm = sin(m * lon);
        north += ratio * (g * cm + h * sm) * der[n][m];
        east += ratio * m * (g * sm - h * cm) * leg[n][m] / cosG;
        vertical -= ratio * (n + 1) * (g * cm + h * sm) * leg[n][m];
      }
    }
    const psi = geo - lat;
    return atan2(east, north * cos(psi) - vertical * sin(psi)) / rad;
  }

  // MARK: Searching

  /** Ignores case, vowel marks, hamza forms, taa marbuta and the kind of digits. */
  const folded = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u200e\u200f\u2066-\u2069]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, 'ا').replace(/\u0629/g, 'ه').replace(/[\u0649\u06cc]/g, 'ي').replace(/\u0624/g, 'و').replace(/\u0626/g, 'ي')
    .replace(/[\u0660-\u0669]/g, d => String.fromCharCode(d.charCodeAt(0) - 0x0660 + 48));

  function kilometers(aLat, aLon, bLat, bLon) {
    const c = sin(aLat * rad) * sin(bLat * rad) + cos(aLat * rad) * cos(bLat * rad) * cos((bLon - aLon) * rad);
    return Math.acos(Math.min(1, Math.max(-1, c))) * 6371;
  }

  root.PT = { rad, DAY, wrap360, wrap180, offset, local, noon, dayKey, Sun, PRAYERS, FIVE, METHODS, MADHABS, Timetable, progress, sky, skyOf, adhkarTime, hijri, KAABA, qiblaPath, declination, folded, kilometers };
})(typeof globalThis !== 'undefined' ? globalThis : this);
