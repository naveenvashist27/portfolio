import { $, $$, reduceMotion } from './util.js';

export function initReveal() {
  const items = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('in'));
  }

  // count-up for the hero stats
  const counters = $$('[data-count]');
  const run = (el) => {
    const end = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const t0 = performance.now();
    const dur = 1100;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!reduceMotion) counters.forEach((c) => { c.textContent = '0' + (c.dataset.suffix || ''); });
  const started = new WeakSet();
  const startAll = () => counters.forEach((c) => { if (!started.has(c)) { started.add(c); run(c); } });
  if (document.documentElement.classList.contains('ready')) startAll();
  else new MutationObserver((_, obs) => {
    if (document.documentElement.classList.contains('ready')) { obs.disconnect(); setTimeout(startAll, 700); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // experience timeline line fills as you scroll
  const tl = $('#timeline');
  if (tl) {
    const update = () => {
      const r = tl.getBoundingClientRect();
      const p = (window.innerHeight * 0.65 - r.top) / r.height;
      tl.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
}
