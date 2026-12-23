export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(pointer: fine)').matches;
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Runs fn once the homepage has been revealed (after the intro, or immediately when it is skipped). */
export function onReady(fn) {
  const root = document.documentElement;
  if (root.classList.contains('ready')) return fn();
  new MutationObserver((_, obs) => {
    if (root.classList.contains('ready')) { obs.disconnect(); fn(); }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
}
