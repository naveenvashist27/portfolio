import { $, $$ } from './util.js';

export function initNav() {
  const nav = $('#nav');
  const btn = $('#menuBtn');
  const links = $('#links');
  const ind = $('#navInd');
  const bar = $('#progress');
  const anchors = $$('a[href^="#"]:not(.cta)', links);

  btn.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    nav.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open);
  });
  $$('a', links).forEach((a) => a.addEventListener('click', () => {
    links.classList.remove('open');
    nav.classList.remove('menu-open');
    btn.setAttribute('aria-expanded', 'false');
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && links.classList.contains('open')) { btn.click(); btn.focus(); }
  });

  // scrolled background + progress bar
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      nav.classList.toggle('scrolled', y > 24);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // sliding indicator
  const moveInd = (a) => {
    if (!a) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1;
    ind.style.width = a.offsetWidth + 'px';
    ind.style.transform = `translateX(${a.offsetLeft}px)`;
  };

  // active section
  let current = null;
  const sections = $$('main section[id]');
  const setActive = (id) => {
    current = id;
    let active = null;
    anchors.forEach((a) => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('active', on);
      if (on) { a.setAttribute('aria-current', 'true'); active = a; } else a.removeAttribute('aria-current');
    });
    moveInd(active);
  };
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => so.observe(s));
  }
  window.addEventListener('resize', () => setActive(current));
  document.fonts && document.fonts.ready.then(() => setActive(current));
}
