import { $$ } from './util.js';

// Accessible vertical tabs for the production projects (click, hover on desktop, arrow keys).
export function initShowcase() {
  const tabs = $$('.ptabs [role="tab"]');
  const panels = $$('.ppanels [role="tabpanel"]');
  if (!tabs.length) return;

  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => { p.hidden = p.id !== tab.getAttribute('aria-controls'); });
    if (focus) tab.focus();
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('mouseenter', () => { if (window.matchMedia('(hover: hover) and (min-width: 1001px)').matches) select(t); });
    t.addEventListener('keydown', (e) => {
      const next = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (next) { e.preventDefault(); select(tabs[(i + next + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
}
