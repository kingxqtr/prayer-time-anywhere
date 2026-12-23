/* The pictures of the app: the living sky, the arch with its sun and moon, the logo, the qibla dial and the beads. */
(function (root) {
  'use strict';
  const rad = Math.PI / 180, f = n => Math.round(n * 100) / 100;
  const hasMoon = s => s === 'night' || s === 'dawn';

  // MARK: The arch (Shared/Theme.swift)

  const shapes = {};
  /** The path of the arch in a box, with the point at any share of its way. */
  function arch(x, y, w, h, legs) {
    const key = [x, y, w, h, legs].join();
    if (shapes[key]) return shapes[key];
    const bottom = y + h, spring = bottom - h * (legs || 0.42), mid = x + w / 2, right = x + w, rise = spring - y;
    const a = [[x, spring], [x, spring - rise * 0.56], [mid - w * 0.17, y + rise * 0.2], [mid, y]], b = [[mid, y], [mid + w * 0.17, y + rise * 0.2], [right, spring - rise * 0.56], [right, spring]];
    const at = (c, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * c[0][i] + 3 * u * u * t * c[1][i] + 3 * u * t * t * c[2][i] + t * t * t * c[3][i]); };
    const pts = [[x, bottom]];
    for (const c of [a, b]) for (let i = 0; i <= 60; i++) pts.push(at(c, i / 60));
    pts.push([right, bottom]);
    const way = [0];
    for (let i = 1; i < pts.length; i++) way.push(way[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const whole = way[way.length - 1], p = c => c.map(f).join(' ');
    return shapes[key] = {
      d: `M${p([x, bottom])}L${p(a[0])}C${p(a[1])} ${p(a[2])} ${p(a[3])}C${p(b[1])} ${p(b[2])} ${p(b[3])}L${p([right, bottom])}`,
      point(t) {
        const s = Math.min(1, Math.max(0, t)) * whole;
        let i = way.findIndex(v => v >= s);
        if (i <= 0) return pts[0];
        const k = (s - way[i - 1]) / (way[i] - way[i - 1] || 1);
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
      }
    };
  }

  /** A crescent of radius r around 0, turned like the app's. */
  function crescent(r, thickness) {
    // Where the circle of the moon meets the smaller one that is cut out of it.
    const s = r * 0.86, shift = r * (thickness || 0.3) * 1.25, cx = shift, cy = -shift * 0.35, d = Math.hypot(cx, cy);
    const a = (r * r - s * s + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a)), ux = cx / d, uy = cy / d;
    const p = [a * ux - h * uy, a * uy + h * ux], q = [a * ux + h * uy, a * uy - h * ux];
    return `M${f(p[0])} ${f(p[1])}A${f(r)} ${f(r)} 0 1 1 ${f(q[0])} ${f(q[1])}A${f(s)} ${f(s)} 0 1 0 ${f(p[0])} ${f(p[1])}z`;
  }

  const SKY = { night: ['#060B1E', '#0F1B42', '#1C2C63'], dawn: ['#141B46', '#4A3A78', '#A65E6E'], morning: ['#0E4A93', '#1C63AD', '#2F78BE'], noon: ['#0C4C9E', '#1762B4', '#2674BF'], afternoon: ['#1D4F8C', '#4D5F78', '#9C6627'], dusk: ['#23184B', '#6A2F5A', '#B9502F'] };

  /** The way from one prayer to the next. In Arabic it goes from right to left. */
  function progress(o) {
    const { w = 312, h = 300, line = 5, disc = 38, t, sky, rtl, light = '#F2BE57', track, id = 'a' } = o;
    const inset = Math.max(line, disc) / 2, a = arch(inset, inset, w - 2 * inset, h - inset - line / 2), share = Math.min(1, Math.max(0.0001, t)), p = a.point(share), x = rtl ? w - p[0] : p[0], g = disc * 1.05;
    const mirror = rtl ? ` transform="translate(${w} 0) scale(-1 1)"` : '';
    const body = hasMoon(sky)
      ? `<circle r="${disc / 2}" fill="${SKY[sky][1]}" stroke="${light}" stroke-opacity=".55" stroke-width="${f(Math.max(0.7, disc * 0.035))}"/><path d="${crescent(disc * 0.31)}" fill="${light}" transform="rotate(-20)"/>`
      : `<circle r="${disc / 2}" fill="url(#${id}d)"/>`;
    return `<svg class="arch" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="${id}w"><stop stop-color="${light}" stop-opacity=".35"/><stop offset="1" stop-color="${light}"/></linearGradient>` +
      `<radialGradient id="${id}g"><stop offset=".38" stop-color="${light}" stop-opacity=".5"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient><radialGradient id="${id}d"><stop stop-color="#FFF3D2"/><stop offset="1" stop-color="${light}"/></radialGradient></defs>` +
      `<g${mirror}><path class="track" d="${a.d}" pathLength="1"${line === 5 ? '' : ` style="stroke-width:${line}${track ? ';stroke:' + track : ''}"`}/><path class="way" d="${a.d}" pathLength="1" stroke="url(#${id}w)" style="stroke-dasharray:${share.toFixed(4)} 2${line === 5 ? '' : ';stroke-width:' + line}"/></g>` +
      `<g class="trav" style="transform:translate(${f(x)}px,${f(p[1])}px)"><circle r="${f(g)}" fill="url(#${id}g)"/>${body}</g></svg>`;
  }

  /** The arches of the app's icon and the light in the last one (LogoArches in PrayerApp/Views/Opening.swift). */
  const logo = () => `<svg class="logo" viewBox="176 160 672 704" aria-hidden="true"><defs><linearGradient id="llight" x2="0" y2="1"><stop stop-color="#FFF1CC"/><stop offset="1" stop-color="#F2BE57"/></linearGradient><radialGradient id="lglow"><stop offset=".3" stop-color="#F2BE57" stop-opacity=".55"/><stop offset="1" stop-color="#F2BE57" stop-opacity="0"/></radialGradient></defs><circle cx="512" cy="680" r="270" fill="url(#lglow)"/>` +
    `<path fill="url(#llight)" d="M374 828.3L374 695C374 591.9 465.1 547.7 512 510.9C558.9 547.7 650 591.9 650 695L650 828.3Z"/><path fill="#C7D3F7" d="M522.4 348.8C531.8 355.9 540.1 361.6 561.2 375.9C583.1 390.7 593.7 398.1 606.7 407.7C645.8 436.6 675 464.3 697.3 496.6C724.9 536.7 739.7 581.5 739.7 632.7L739.7 828.3C739.7 837.8 732 845.5 722.5 845.5C712.9 845.5 705.2 837.8 705.2 828.3L705.2 632.7C705.2 588.7 692.7 550.7 668.9 516.2C649.1 487.5 622.5 462.2 586.2 435.4C573.7 426.2 563.4 419.1 541.9 404.5C527.6 394.9 519 389 512 383.9C504.9 389 496.4 394.9 482.1 404.5C460.6 419.1 450.3 426.2 437.8 435.4C401.5 462.2 374.9 487.5 355.1 516.2C331.3 550.7 318.8 588.7 318.8 632.7L318.8 828.3C318.8 837.8 311.1 845.5 301.6 845.5C292 845.5 284.3 837.8 284.3 828.3L284.3 632.7C284.3 581.5 299.1 536.7 326.7 496.6C349 464.3 378.2 436.6 417.3 407.7C430.3 398.1 440.9 390.7 462.8 375.9C483.9 361.6 492.2 355.9 501.6 348.8L512 340.9Z"/><path fill="#fff" d="M523.1 183.3C536.5 193 548.3 200.7 578.4 220.1C609.3 240.1 624.4 250.1 642.7 262.9C697.7 301.7 738.7 338.8 770 382C808.7 435.5 829.4 495.4 829.4 563.9L829.4 828.3C829.4 838.8 820.9 847.3 810.4 847.3C800 847.3 791.5 838.8 791.5 828.3L791.5 563.9C791.5 503.7 773.4 451.5 739.2 404.2C710.8 365 672.7 330.5 620.8 294C603.1 281.5 588.3 271.7 557.8 252C535.2 237.4 522.7 229.3 512 221.9C501.3 229.3 488.8 237.4 466.2 252C435.7 271.7 420.9 281.5 403.2 294C351.3 330.5 313.2 365 284.8 404.2C250.6 451.5 232.6 503.7 232.6 563.9L232.6 828.3C232.6 838.8 224.1 847.3 213.6 847.3C203.1 847.3 194.6 838.8 194.6 828.3L194.6 563.9C194.6 495.4 215.3 435.5 254 382C285.3 338.8 326.3 301.7 381.3 262.9C399.6 250.1 414.7 240.1 445.6 220.1C475.7 200.7 487.4 193 500.9 183.3L512 175.3Z"/></svg>`;

  // MARK: Stars. None among the words: beside an Arabic letter a star reads as one of its dots.

  /** The sky of a page or a card. `clear` names what must stay free of stars. */
  const scene = (name, clear) => `<div class="sky sky-${name}" data-k="sky"><svg class="stars" data-keep data-clear="${clear || ''}" aria-hidden="true"></svg><div class="clouds" data-keep><i></i><i></i><i></i></div></div>`;
  function sow(svg) {
    const box = svg.getBoundingClientRect();
    if (!box.width || !box.height) return;
    let seed = 0x9E3779B9;
    const next = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const free = svg.dataset.clear ? [...svg.parentNode.parentNode.querySelectorAll(svg.dataset.clear)].map(e => e.getBoundingClientRect()).map(r => [r.left - box.left - 9, r.top - box.top - 7, r.right - box.left + 9, r.bottom - box.top + 7]) : [];
    const count = Math.min(260, Math.max(30, box.width * box.height / 4300)), big = Math.min(1.5, Math.max(1, box.height / 700)), low = Math.min(box.height, 900) / 2, groups = ['', '', '', ''];
    for (let i = 0; i < count; i++) {
      const x = next() * box.width, y = next() * box.height, r = (0.45 + next()) * big, light = (0.2 + next() * 0.6) * Math.min(1, Math.max(0.1, (box.height - y) / low));
      if (free.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3])) continue;
      groups[i % 4] += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill-opacity="${f(light)}"/>`;
    }
    svg.innerHTML = groups.map(g => `<g fill="#fff">${g}</g>`).join('');
  }
  const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(list => { for (const e of list) if (e.target.classList.contains('stars')) sow(e.target); }), seen = new WeakSet();
  /** After a page was drawn: its skies get their stars. */
  function shine(page) {
    for (const s of page.querySelectorAll('.stars')) if (!seen.has(s)) { seen.add(s); if (watch) watch.observe(s); else sow(s); }
  }

  // MARK: The dial (Shared/QiblaDial.swift). Always from left to right: a compass is not a sentence.

  const at = (deg, r) => { const a = (deg - 90) * rad; return [f(200 + r * Math.cos(a)), f(200 + r * Math.sin(a))]; };
  const ticks = (() => {
    let out = '';
    for (let d = 0; d < 360; d += 5) {
      const main = d % 90 === 0, mid = d % 30 === 0, a = at(d, 193), b = at(d, main ? 177 : mid ? 180 : 186);
      out += `<path d="M${a}L${b}" stroke="var(--${main ? 'ink' : mid ? 'ink2' : 'muted'})" stroke-width="${main ? 3.6 : mid ? 2.6 : 1.6}"${main || mid ? '' : ' opacity=".75"'}/>`;
    }
    return `<g stroke-linecap="round">${out}</g>`;
  })();
  const kaaba = (x, y, s) => {
    const l = x - s / 2, t = y - s / 2, c = f(s * 0.14);
    return `<g><rect x="${f(l)}" y="${f(t)}" width="${s}" height="${s}" rx="${c}" fill="#15171C"/><rect x="${f(l)}" y="${f(t + s * 0.22)}" width="${s}" height="${f(s * 0.13)}" fill="#F2BE57"/><rect x="${f(l + s * 0.56)}" y="${f(t + s * 0.64)}" width="${f(s * 0.2)}" height="${f(s * 0.34)}" fill="#F2BE57"/>` +
      `<rect x="${f(l)}" y="${f(t)}" width="${s}" height="${s}" rx="${c}" fill="none" stroke="#F2BE57" stroke-width="${f(Math.max(1, s * 0.05))}"/></g>`;
  };
  function dial(o) {
    const { bearing, sun, letters, live, ok, numbers = true } = o, near = d => Math.abs(PT.wrap180(d - bearing)) < 25;
    let words = '';
    if (numbers) for (let i = 0; i < 12; i++) { const p = at(i * 30, 161); words += `<text class="up" x="${p[0]}" y="${p[1]}" font-size="17.2" font-weight="600" fill="var(--ink2)">${i * 30}</text>`; }
    letters.forEach((w, i) => { if (!near(i * 90)) { const p = at(i * 90, numbers ? 126 : 146); words += `<text class="up" x="${p[0]}" y="${p[1]}" font-size="${numbers ? 31 : 38}" font-weight="800" fill="var(--${i ? 'ink' : 'live'})">${w}</text>`; } });
    const k = at(bearing, 120), s = sun === null || sun === undefined ? '' : (() => { const p = at(sun, 185.6); return `<g><circle cx="${p[0]}" cy="${p[1]}" r="15" fill="var(--surface)"/><g fill="#F5A623" stroke="#F5A623" transform="translate(${p[0]} ${p[1]})"><circle r="4.7"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0-7.4V-9.4" stroke-width="1.8" stroke-linecap="round" transform="rotate(${a})"/>`).join('')}</g></g>`; })();
    return `<svg class="dial${live ? ' live' : ''}${ok ? ' ok' : ''}" viewBox="0 0 400 400" aria-hidden="true"><defs><linearGradient id="needle" x2="0" y2="1"><stop stop-color="#F8D383"/><stop offset="1" stop-color="#EDB445"/></linearGradient></defs><circle class="plate" cx="200" cy="200" r="198.5"/>` +
      `<g class="turn">${ticks}${words}${s}<g transform="rotate(${f(bearing)} 200 200)"><path class="needle" d="M200 92Q205.7 146 213 200Q200 192.4 187 200Q194.3 146 200 92z"/><circle class="hub" cx="200" cy="200" r="15"/></g><g class="up">${kaaba(k[0], k[1], 43)}</g></g>` +
      `${live ? '<path class="ptr" d="M200 30L185-5H215z"/>' : ''}</svg>`;
  }

  // MARK: The beads (PrayerApp/Views/Reader.swift)

  function beads(shown, lit, turned) {
    const bead = Math.min(400 * 0.052, Math.PI * 400 * 0.9 / shown * 0.42), r = 200 - bead - 4;
    let out = '';
    for (let i = 0; i < shown; i++) {
      const a = ((i + 1) / shown * 360 - 90) * rad, on = i < lit;
      out += `<circle cx="${f(200 + r * Math.cos(a))}" cy="${f(200 + r * Math.sin(a))}" r="${f(on ? bead : bead * 0.78)}" fill="${on ? 'url(#bead)' : 'var(--sunken)'}"${on ? '' : ' stroke="var(--line)"'}/>`;
    }
    return `<svg viewBox="0 0 400 400" aria-hidden="true"><defs><radialGradient id="bead" cx=".36" cy=".33" r=".78"><stop stop-color="#FFE9B5"/><stop offset=".5" stop-color="#F2BE57"/><stop offset="1" stop-color="#B97C12"/></radialGradient></defs><circle cx="200" cy="200" r="${f(r)}" fill="none" stroke="var(--line)" stroke-width="2"/><g class="spin" style="transform:rotate(${f(-turned * 360 / shown)}deg)">${out}</g></svg>`;
  }

  root.Draw = { arch, crescent, progress, logo, scene, shine, dial, kaaba, beads, hasMoon, SKY };
})(typeof globalThis !== 'undefined' ? globalThis : this);
