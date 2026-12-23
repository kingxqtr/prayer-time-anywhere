/* Dates, times and durations in both languages, as in Shared/Fmt.swift. Times are 12-hour and digits are 1 2 3 in both. */
(function (root) {
  'use strict';
  const NB = '\u00a0', two = n => String(n).padStart(2, '0'), pick = (l, ar, en) => l === 'ar' ? ar : en;
  const ltr = s => '\u2066' + s + '\u2069';
  const MONTHS = { ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
                   en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = { ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
  const HIJRI = { ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
                  en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'] };
  const at = (ms, tz) => PT.local(ms, tz), hour = d => d.getUTCHours() % 12 || 12, letter = (d, l) => d.getUTCHours() < 12 ? pick(l, 'ص', 'AM') : pick(l, 'م', 'PM');

  const F = {
    ltr, two,
    time(ms, l, tz) { const d = at(ms, tz); return hour(d) + ':' + two(d.getUTCMinutes()) + NB + letter(d, l); },
    shortTime(ms, tz) { const d = at(ms, tz); return hour(d) + ':' + two(d.getUTCMinutes()); },
    clock(ms, l, tz) { const d = at(ms, tz); return hour(d) + ':' + two(d.getUTCMinutes()) + ':' + two(d.getUTCSeconds()) + NB + letter(d, l); },
    weekday(ms, l, tz) { return DAYS[l][at(ms, tz).getUTCDay()]; },
    day(ms, tz) { return at(ms, tz).getUTCDate(); },
    isFriday(ms, tz) { return at(ms, tz).getUTCDay() === 5; },
    gregorian(ms, l, tz) { const d = at(ms, tz); return DAYS[l][d.getUTCDay()] + pick(l, '، ', ', ') + d.getUTCDate() + ' ' + MONTHS[l][d.getUTCMonth()] + ' ' + d.getUTCFullYear(); },
    dayMonth(ms, l, tz) { const d = at(ms, tz); return d.getUTCDate() + ' ' + MONTHS[l][d.getUTCMonth()]; },
    weekdayMonth(ms, l, tz) { return F.weekday(ms, l, tz) + ' ' + F.dayMonth(ms, l, tz); },
    shortDate(ms, l, tz) { const d = at(ms, tz); return l === 'ar' ? F.weekdayMonth(ms, l, tz) : DAYS.en[d.getUTCDay()].slice(0, 3) + ' ' + d.getUTCDate() + ' ' + SHORT[d.getUTCMonth()]; },
    monthYear(ms, l, tz) { const d = at(ms, tz); return MONTHS[l][d.getUTCMonth()] + ' ' + d.getUTCFullYear(); },
    hijriMonth: (h, l) => HIJRI[l][h.month - 1],
    hijri: (h, l) => h.day + ' ' + HIJRI[l][h.month - 1] + ' ' + h.year + pick(l, ' هـ', ' AH'),
    hijriShort: (h, l) => h.day + ' ' + HIJRI[l][h.month - 1],
    num: n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','),
    degrees: d => ltr(Math.round(d) % 360 + '°'),
    km: (km, l) => (km < 10 ? km.toFixed(1) : F.num(km)) + pick(l, ' كم', ' km'),
    /** Arabic counting: دقيقة، دقيقتين، 3 دقائق، 11 دقيقة. */
    count(n, l, one, pair, few, many, en, ens) {
      if (l !== 'ar') return F.num(n) + ' ' + (n === 1 ? en : ens);
      const r = n % 100;
      return n === 1 ? one : n === 2 ? pair : r >= 3 && r <= 10 ? F.num(n) + ' ' + few : r >= 11 || n === 0 ? F.num(n) + ' ' + many : F.num(n) + ' ' + one;
    },
    hours: (n, l) => F.count(n, l, 'ساعة', 'ساعتين', 'ساعات', 'ساعة', 'hour', 'hours'),
    minutes: (n, l) => F.count(n, l, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة', 'minute', 'minutes'),
    days: (n, l) => F.count(n, l, 'يوم', 'يومين', 'أيام', 'يوم', 'day', 'days'),
    times: (n, l) => F.count(n, l, 'مرة', 'مرتين', 'مرات', 'مرة', 'time', 'times'),
    adhkar: (n, l) => F.count(n, l, 'ذكر واحد', 'ذكرين', 'أذكار', 'ذكر', 'dhikr', 'adhkar'),
    chapters: (n, l) => F.count(n, l, 'باب واحد', 'بابين', 'أبواب', 'باب', 'chapter', 'chapters'),
    /** "3 ساعات و20 دقيقة" */
    left(ms, l) {
      const m = Math.max(0, Math.ceil(ms / 60000)), h = Math.floor(m / 60), r = m % 60;
      return h === 0 ? F.minutes(Math.max(1, r), l) : r === 0 ? F.hours(h, l) : F.hours(h, l) + pick(l, ' و', ' ') + F.minutes(r, l);
    },
    /** "1:23:45" for a running countdown. */
    hms(ms) {
      const s = Math.max(0, Math.ceil(ms / 1000));
      return s >= 3600 ? Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60) : Math.floor(s / 60) + ':' + two(s % 60);
    },
    /** "3 س 20 د" for narrow places. */
    brief(ms, l) {
      const m = Math.max(0, Math.ceil(ms / 60000)), h = Math.floor(m / 60), r = m % 60, hour = h + pick(l, '\u00A0س', 'h'), minute = r + pick(l, '\u00A0د', 'm');
      return h === 0 ? minute : r === 0 ? hour : hour + '\u00A0' + minute;
    },
    /** The same without the seconds. */
    shortLeft: ms => F.hms(ms).slice(0, -3),
    ago(ms, l, now) {
      const s = Math.max(0, (now - ms) / 1000);
      if (s < 90) return pick(l, 'الحين', 'just now');
      const t = s < 3600 ? F.minutes(Math.floor(s / 60), l) : s < 86400 ? F.hours(Math.floor(s / 3600), l) : F.days(Math.floor(s / 86400), l);
      return pick(l, 'قبل ' + t, t + ' ago');
    },
    side(bearing, l) {
      const ar = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'], en = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
      return pick(l, ar, en)[Math.round(PT.wrap360(bearing) / 45) % 8];
    }
  };
  root.Fmt = F;
})(typeof globalThis !== 'undefined' ? globalThis : this);
