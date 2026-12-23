/* The dashboard's own symbols, drawn on a square of 24. Use: icon('moon') gives an <svg>. */
(function (root) {
  'use strict';
  const line = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w || 1.9}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const fill = d => `<path fill-rule="evenodd" d="${d}"/>`, dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, ring = (x, y, r, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="${w || 1.9}"/>`;
  const round = n => Math.round(n * 100) / 100;
  const rays = (x, y, from, to, angles) => line(angles.map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `M${round(x + c * from)} ${round(y + s * from)}L${round(x + c * to)} ${round(y + s * to)}`; }).join(''), 1.8);
  const eight = [0, 45, 90, 135, 180, 225, 270, 315];
  const half = (y, r) => fill(`M${12 - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0z`);
  const star = (x, y, r) => { const k = r * 0.22; return `M${x} ${round(y - r)}Q${round(x + k)} ${round(y - k)} ${round(x + r)} ${y}Q${round(x + k)} ${round(y + k)} ${x} ${round(y + r)}Q${round(x - k)} ${round(y + k)} ${round(x - r)} ${y}Q${round(x - k)} ${round(y - k)} ${x} ${round(y - r)}z`; };
  const crescent = 'M14.9 19.9A8.6 8.6 0 1 1 11 3.5a7 7 0 0 0 9.6 9.9 8.6 8.6 0 0 1-5.7 6.5z';
  const gear = (() => {
    const at = (a, r) => `${round(12 + r * Math.cos(a * Math.PI / 180))} ${round(12 + r * Math.sin(a * Math.PI / 180))}`;
    let d = '';
    for (let i = 0; i < 8; i++) { const a = i * 45; d += `${i ? 'L' : 'M'}${at(a - 14, 7.5)}L${at(a - 9.5, 10)}L${at(a + 9.5, 10)}L${at(a + 14, 7.5)}`; }
    return `<path d="${d}z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill-rule="evenodd"/><circle cx="12" cy="12" r="3.3" fill="var(--hole, #fff)"/>`;
  })();
  const seal = (() => {
    let d = '';
    for (let i = 0; i < 24; i++) { const a = i * 15 * Math.PI / 180, r = i % 2 ? 8.5 : 9.9; d += `${i ? 'L' : 'M'}${round(12 + r * Math.cos(a))} ${round(12 + r * Math.sin(a))}`; }
    return `<path d="${d}z M6.9 12.9 10.6 16.6 17.1 9.75 15.65 8.4 10.55 13.8 8.3 11.5z" stroke="currentColor" stroke-width=".9" stroke-linejoin="round" fill-rule="evenodd"/>`;
  })();
  const beads = [0, 60, 120, 180, 240, 300].map(a => dot(round(12 + 6.8 * Math.sin(a * Math.PI / 180)), round(12 - 6.8 * Math.cos(a * Math.PI / 180)), 2.95)).join('');
  const horizon = line('M2.8 19.8h18.4', 1.8) + half(16.4, 4.7) + rays(12, 16.4, 6.9, 8.9, [180, 215, 325, 360]);

  const all = {
    // The prayers
    fajr: half(13.4, 4.7) + rays(12, 13.4, 6.9, 9, [180, 225, 270, 315, 360]) + line('M4.4 17h15.2M7.4 20.3h9.2', 1.8),
    sunrise: horizon + line('M12 8.7V3.6M9.5 5.9 12 3.4l2.5 2.5', 1.8),
    dhuhr: dot(12, 12, 4.6) + rays(12, 12, 7.2, 9.7, eight),
    asr: dot(12, 12, 4.4) + eight.map(a => dot(round(12 + 8 * Math.cos(a * Math.PI / 180)), round(12 + 8 * Math.sin(a * Math.PI / 180)), 1.05)).join(''),
    maghrib: horizon + line('M12 3.4v5.1M9.5 6.2 12 8.7l2.5-2.5', 1.8),
    isha: fill(crescent) + fill(star(16.9, 6.1, 3.1)) + fill(star(21, 10.6, 1.6)),
    // The pages
    qibla: fill('M12 1.9a10.1 10.1 0 1 0 0 20.2 10.1 10.1 0 0 0 0-20.2zm.56 4.5 4.1 9.6c.26.6-.36 1.2-.95.92L12 15.2l-3.71 1.72c-.6.28-1.2-.32-.95-.92l4.1-9.6a.61.61 0 0 1 1.12 0z'),
    beads: beads,
    book: fill('M6.8 2.4h10.4A1.8 1.8 0 0 1 19 4.2v12.3H7a2.1 2.1 0 0 0-1.2.4V4.4a2 2 0 0 1 1-2z') + line('M19 16.6v4.7H7.1a2.3 2.3 0 0 1 0-4.6H19', 1.7),
    gear: gear,
    calendar: `<path fill-rule="evenodd" d="M5.8 4h12.4A2.8 2.8 0 0 1 21 6.8v11.4a2.8 2.8 0 0 1-2.8 2.8H5.8A2.8 2.8 0 0 1 3 18.2V6.8A2.8 2.8 0 0 1 5.8 4zM4.8 9.3v8.9a1 1 0 0 0 1 1h12.4a1 1 0 0 0 1-1V9.3z"/>` + dot(8.2, 12.4, 1) + dot(12, 12.4, 1) + dot(15.8, 12.4, 1) + dot(8.2, 16, 1) + dot(12, 16, 1),
    widgets: fill('M4.8 3h4.4A1.8 1.8 0 0 1 11 4.8v4.4A1.8 1.8 0 0 1 9.2 11H4.8A1.8 1.8 0 0 1 3 9.2V4.8A1.8 1.8 0 0 1 4.8 3zM14.8 3h4.4A1.8 1.8 0 0 1 21 4.8v4.4a1.8 1.8 0 0 1-1.8 1.8h-4.4A1.8 1.8 0 0 1 13 9.2V4.8A1.8 1.8 0 0 1 14.8 3zM4.8 13h4.4a1.8 1.8 0 0 1 1.8 1.8v4.4A1.8 1.8 0 0 1 9.2 21H4.8A1.8 1.8 0 0 1 3 19.2v-4.4A1.8 1.8 0 0 1 4.8 13zM14.8 13h4.4a1.8 1.8 0 0 1 1.8 1.8v4.4a1.8 1.8 0 0 1-1.8 1.8h-4.4a1.8 1.8 0 0 1-1.8-1.8v-4.4a1.8 1.8 0 0 1 1.8-1.8z'),
    // The adhkar
    morning: line('M2.8 17.2h18.4M6.2 20.6h11.6', 1.8) + half(14, 4.7) + rays(12, 14, 6.9, 9.2, [180, 225, 270, 315, 360]),
    evening: horizon + line('M12 3.4v5.1M9.5 6.2 12 8.7l2.5-2.5', 1.8),
    afterPrayer: seal,
    sleep: fill(crescent) + line('M14.3 3.4h3.9l-3.9 4.7h3.9M20 10.2h1.9', 1.6),
    waking: ring(12, 13.2, 7.2, 2) + line('M12 9.4v4l2.6 1.7M4 6.6 7 4M20 6.6 17 4M6.6 18.8 5 20.8M17.4 18.8 19 20.8', 1.8),
    leavingHome: `<path fill-rule="evenodd" d="M7.2 2.8h9.6A1.7 1.7 0 0 1 18.5 4.5v15.7H21a.9.9 0 0 1 0 1.8H3a.9.9 0 0 1 0-1.8h2.5V4.5a1.7 1.7 0 0 1 1.7-1.7zm7.9 8.2a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"/>`,
    enteringHome: fill('M12.9 3 21.4 10.4c.6.5.2 1.5-.6 1.5h-1.6v7.3a1.9 1.9 0 0 1-1.9 1.9h-3v-5.3a1 1 0 0 0-1-1h-2.6a1 1 0 0 0-1 1v5.3h-3a1.9 1.9 0 0 1-1.9-1.9v-7.3H3.2c-.8 0-1.2-1-.6-1.5L11.1 3a1.4 1.4 0 0 1 1.8 0z'),
    travel: fill('M22 12c0-1-1.1-1.7-2.4-1.7h-4.4L10.7 3a.9.9 0 0 0-.8-.4H8.5l2 7.7H6.3L4.6 8.2a.8.8 0 0 0-.6-.3H2.6l1 4.1-1 4.1H4a.8.8 0 0 0 .6-.3l1.7-2.1h4.2l-2 7.7h1.4a.9.9 0 0 0 .8-.4l4.5-7.3h4.4c1.3 0 2.4-.7 2.4-1.7z'),
    distress: fill('M12 21S2.6 15.7 2.6 8.9A5.2 5.2 0 0 1 12 5.8a5.2 5.2 0 0 1 9.4 3.1C21.4 15.7 12 21 12 21z'),
    anxiety: dot(8, 8.2, 3) + rays(8, 8.2, 4.7, 6.3, [135, 180, 225, 270, 315]) + fill('M9.8 20a4 4 0 0 1-.5-8 5.3 5.3 0 0 1 10.1 1 3.6 3.6 0 0 1-.7 7z'),
    sayyidIstighfar: `<path d="M12 2.9l2.75 5.85 6.4.8-4.7 4.4 1.2 6.35L12 17.2l-5.65 3.1 1.2-6.35-4.7-4.4 6.4-.8z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>`,
    istighfar: line('M5 12.4a7.2 7.2 0 1 0 2.2-5.2L4.6 9.6M4.6 4.8v4.8h4.8', 2.1),
    mosque: fill('M12.7 2.6c.7 2.4 5.5 3.7 5.5 7.6 0 .6-.1 1.1-.3 1.6H6.1c-.2-.5-.3-1-.3-1.6 0-3.9 4.8-5.2 5.5-7.6a.72.72 0 0 1 1.4 0zM5 13.4h14v7.7h-4.4v-2.7a2.6 2.6 0 0 0-5.2 0v2.7H5z'),
    bell: fill('M12 2.4a1.5 1.5 0 0 1 1.5 1.5v.5a6 6 0 0 1 4.5 5.8v3.1c0 1.3.5 2.2 1.4 3.2.7.8.2 2-.9 2H5.5c-1.1 0-1.6-1.2-.9-2 .9-1 1.4-1.9 1.4-3.2v-3.1a6 6 0 0 1 4.5-5.8v-.5A1.5 1.5 0 0 1 12 2.4zM9.3 19.8h5.4a2.7 2.7 0 0 1-5.4 0z'),
    bellOff: fill('M12 2.4a1.5 1.5 0 0 1 1.5 1.5v.5a6 6 0 0 1 4.5 5.8v3.1c0 1.3.5 2.2 1.4 3.2.7.8.2 2-.9 2H5.5c-1.1 0-1.6-1.2-.9-2 .9-1 1.4-1.9 1.4-3.2v-3.1a6 6 0 0 1 4.5-5.8v-.5A1.5 1.5 0 0 1 12 2.4zM9.3 19.8h5.4a2.7 2.7 0 0 1-5.4 0z') + `<path d="M3.6 4.4 20.2 21" fill="none" stroke="var(--hole, #fff)" stroke-width="4.6" stroke-linecap="round"/>` + line('M3.6 4.4 20.2 21', 1.9),
    turnRight: line('M4.6 19.4v-5.6a4 4 0 0 1 4-4h10.6M14.6 4.9l4.8 4.9-4.8 4.9', 2.4),
    turnLeft: line('M19.4 19.4v-5.6a4 4 0 0 0-4-4H4.8M9.4 4.9 4.6 9.8l4.8 4.9', 2.4),
    aa: line('M3.4 18 7.9 6.6h.3L12.7 18M5 14.2h6.1', 1.9) + line('M13.6 18l3-7.4h.2l3 7.4M14.7 15.6h4.1', 1.7),
    sun: dot(12, 12, 4.4) + rays(12, 12, 6.9, 9.3, eight),
    tap: ring(12, 12, 8.9, 1.9) + dot(12, 12, 3.4),
    download: line('M12 3.8v11M7.4 10.6 12 15.2l4.6-4.6M4.8 19.8h14.4', 2),
    // Marks and actions
    here: fill('M20.6 2.9 3.1 10.2c-1 .4-.9 1.8.1 2l7.2 1.4 1.4 7.2c.2 1 1.6 1.1 2 .1l7.3-17.5c.2-.4-.2-.7-.5-.5z'),
    pin: fill('M12 1.9A7.4 7.4 0 0 0 4.6 9.3c0 5.2 6.2 11.6 7 12.4.2.2.6.2.8 0 .8-.8 7-7.2 7-12.4A7.4 7.4 0 0 0 12 1.9zm0 10.2a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6z'),
    chevron: line('M9 5l7 7-7 7', 2.5), down: line('M7 9.5l5 5 5-5', 2.3), back: line('M15 5l-7 7 7 7', 2.5),
    check: line('M4.8 12.9l4.7 4.7L19.4 7', 2.7), plus: line('M12 5v14M5 12h14', 2.5), minus: line('M5 12h14', 2.5), close: line('M6 6l12 12M18 6 6 18', 2.3),
    again: line('M5 12.4a7.2 7.2 0 1 0 2.2-5.2L4.6 9.6M4.6 4.8v4.8h4.8', 2),
    heart: fill('M12 21S2.6 15.7 2.6 8.9A5.2 5.2 0 0 1 12 5.8a5.2 5.2 0 0 1 9.4 3.1C21.4 15.7 12 21 12 21z'),
    heartLine: line('M12 20.2S3.5 15.2 3.5 9A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.5 2c0 6.2-8.5 11.2-8.5 11.2z', 1.8),
    share: line('M12 14.6V3.6M8.3 7 12 3.3 15.7 7M7.4 10.6H6a1.4 1.4 0 0 0-1.4 1.4v7A1.4 1.4 0 0 0 6 20.4h12a1.4 1.4 0 0 0 1.4-1.4v-7a1.4 1.4 0 0 0-1.4-1.4h-1.4', 1.8),
    search: ring(10.6, 10.6, 6.6, 2) + line('M15.6 15.6l5 5', 2.2),
    bookmark: fill('M7 2.8h10a1.6 1.6 0 0 1 1.6 1.6v15.9c0 .6-.7.9-1.2.6L12 17.1l-5.4 3.8c-.5.3-1.2 0-1.2-.6V4.4A1.6 1.6 0 0 1 7 2.8z'),
    moon: fill(crescent), sparkles: fill(star(10, 13.4, 6.6)) + fill(star(18.6, 6.2, 3.6)) + fill(star(18.8, 18.6, 2.5)),
    info: ring(12, 12, 8.9) + dot(12, 7.9, 1.25) + line('M12 11.4v5', 2.1),
    globe: ring(12, 12, 8.9, 1.8) + line('M3.4 12h17.2M12 3.2c5 5 5 12.6 0 17.6M12 3.2c-5 5-5 12.6 0 17.6', 1.6),
    half: ring(12, 12, 8.9, 1.9) + fill('M12 3.4a8.6 8.6 0 0 1 0 17.2z'),
    horizon: line('M2.8 19.8h18.4', 1.8) + half(16.4, 4.7) + rays(12, 16.4, 6.9, 9.2, [180, 225, 270, 315, 360]),
    plusminus: line('M12 3.6v8.2M7.9 7.7h8.2M7.9 18.6h8.2', 2.2),
    fx: line('M14.4 4.4c-2.5-.7-3.6.6-4 2.9L8.5 17.6c-.4 2-1.4 3-3.4 2.4M7 10.4h6.6', 2) + line('M14.2 13.6l5 5.8M19.2 13.6l-5 5.8', 1.9),
    shield: fill('M12.4 1.9 19.6 4.6a1 1 0 0 1 .7 1v5.6c0 5.2-3.4 9-7.9 10.8a1 1 0 0 1-.8 0c-4.5-1.8-7.9-5.6-7.9-10.8V5.6a1 1 0 0 1 .7-1l7.2-2.7a1 1 0 0 1 .8 0zM7.4 12 10.8 15.4 16.8 9.1 15.4 7.8 10.75 12.6 8.8 10.6z'),
    mail: fill('M4.6 4.6h14.8A2.4 2.4 0 0 1 21.8 7l-9.3 5.5a1 1 0 0 1-1 0L2.2 7a2.4 2.4 0 0 1 2.4-2.4zM2.2 9l8.4 5a2.8 2.8 0 0 0 2.8 0l8.4-5v8a2.4 2.4 0 0 1-2.4 2.4H4.6A2.4 2.4 0 0 1 2.2 17z'),
    phone: `<path fill-rule="evenodd" d="M8.2 1.9h7.6a2.4 2.4 0 0 1 2.4 2.4v15.4a2.4 2.4 0 0 1-2.4 2.4H8.2a2.4 2.4 0 0 1-2.4-2.4V4.3a2.4 2.4 0 0 1 2.4-2.4zm-.6 3v14.2h8.8V4.9z"/>`,
    watch: `<path d="M8.6 2.4h6.8l.8 3.2H7.8zM8.6 21.6h6.8l.8-3.2H7.8z"/><rect x="5.9" y="5.6" width="12.2" height="12.8" rx="3.6" fill="none" stroke="currentColor" stroke-width="1.9"/>` + line('M12 9.2V12l1.9 1.3', 1.7),
    expand: line('M9 3.9H5.4a1.5 1.5 0 0 0-1.5 1.5V9M15 3.9h3.6a1.5 1.5 0 0 1 1.5 1.5V9M9 20.1H5.4a1.5 1.5 0 0 1-1.5-1.5V15M15 20.1h3.6a1.5 1.5 0 0 0 1.5-1.5V15', 2.1),
    shrink: line('M4 9h3.5A1.5 1.5 0 0 0 9 7.5V4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20M20 15h-3.5a1.5 1.5 0 0 0-1.5 1.5V20', 2.1),
    print: line('M7 8.2V3.6h10v4.6M7 16.6H4.9a1.6 1.6 0 0 1-1.6-1.6v-5.2a1.6 1.6 0 0 1 1.6-1.6h14.2a1.6 1.6 0 0 1 1.6 1.6V15a1.6 1.6 0 0 1-1.6 1.6H17M7 13.8h10v6.6H7z', 1.8),
    link: line('M13.6 4H20v6.4M20 4l-8.6 8.6M17.6 14v4.4a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.4V8a1.6 1.6 0 0 1 1.6-1.6H10', 1.9),
    timer: ring(12, 13.4, 7.6, 2) + line('M9.6 2.6h4.8M12 13.4l2.8-2.8M18 6.6l1.3 1.3', 2),
    next: fill('M4.2 6.2v11.6c0 .8.9 1.2 1.5.8L13 13v4.8c0 .8.9 1.2 1.5.8l6.6-5.8a1 1 0 0 0 0-1.6l-6.6-5.8c-.6-.4-1.5 0-1.5.8V11L5.7 5.4c-.6-.4-1.5 0-1.5.8z'),
    circle: `<circle cx="12" cy="12" r="8.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3.4 3.2"/>`,
    clock: fill('M12 2.4a9.6 9.6 0 1 0 0 19.2 9.6 9.6 0 0 0 0-19.2zm.95 4.7v4.4l3.2 1.9-1 1.6-4.1-2.5V7.1z'),
    list: dot(4.8, 6.4, 1.35) + dot(4.8, 12, 1.35) + dot(4.8, 17.6, 1.35) + line('M9 6.4h11.4M9 12h11.4M9 17.6h11.4', 2),
    quote: fill('M9.9 6.2C6.5 7.2 4 9.9 4 13.6a3.9 3.9 0 1 0 4.4-3.9c.3-.9 1-1.7 2.2-2.2zM19.3 6.2c-3.4 1-5.9 3.7-5.9 7.4a3.9 3.9 0 1 0 4.4-3.9c.3-.9 1-1.7 2.2-2.2z'),
    compass: ring(12, 12, 8.9, 1.9) + fill('M16.7 7.3 13.9 13.9 7.3 16.7 10.1 10.1z')
  };
  root.icon = (name, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${all[name] || ''}</svg>`;
  root.ICONS = Object.keys(all);
})(typeof globalThis !== 'undefined' ? globalThis : this);
