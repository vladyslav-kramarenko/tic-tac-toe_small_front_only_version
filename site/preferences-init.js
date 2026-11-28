// Run before styles to avoid a flash of the wrong color scheme.
(() => {
  const root = document.documentElement;
  const supported = ['en', 'ru', 'uk', 'fr', 'de'];
  let storedLanguage = null;
  let preference = 'system';
  try {
    storedLanguage = localStorage.getItem('ttt-language');
    const theme = localStorage.getItem('ttt-theme');
    if (['system', 'light', 'dark'].includes(theme)) preference = theme;
  } catch (_) {}
  const candidates = storedLanguage && supported.includes(storedLanguage)
    ? [storedLanguage]
    : (navigator.languages || [navigator.language || 'en']);
  root.lang = candidates.map(value => String(value).toLowerCase().split(/[-_]/)[0])
    .find(value => supported.includes(value)) || 'en';
  const systemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = preference === 'dark' || (preference === 'system' && systemDark);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? '#101624' : '#f8f7f2');
})();
