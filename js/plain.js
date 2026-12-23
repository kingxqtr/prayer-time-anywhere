/* For the two pages of plain text, support and privacy: one language at a time, in the look of the dashboard. */
(function () {
  'use strict';
  const root = document.documentElement, dark = window.matchMedia('(prefers-color-scheme: dark)');
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem('pta-settings')) || {}; } catch (e) { /* Nothing kept yet. */ }
  function show() {
    const asked = location.hash === '#en' ? 'en' : location.hash === '#ar' ? 'ar' : kept.lang, reads = (navigator.languages || [navigator.language]).some(l => /^ar/i.test(l || ''));
    root.lang = asked === 'ar' || asked === 'en' ? asked : reads ? 'ar' : 'en';
    root.dir = root.lang === 'ar' ? 'rtl' : 'ltr';
    root.dataset.show = root.lang;
    root.dataset.theme = kept.look === 'dark' || kept.look !== 'light' && dark.matches ? 'dark' : 'light';
  }
  show();
  window.addEventListener('hashchange', () => { show(); window.scrollTo(0, 0); });
  dark.addEventListener('change', show);
})();
