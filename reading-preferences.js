(() => {
  let value = {};
  try { value = JSON.parse(localStorage.getItem('rx-reading-preferences-v1')) || {}; } catch {}
  const { dataset } = document.documentElement;
  dataset.readingSize = value.size === 'large' ? 'large' : 'regular';
  dataset.quiet = String(value.quiet === true);
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  window.museumReduceMotion = () => system.matches || dataset.quiet === 'true';
})();