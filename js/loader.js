import { reduceMotion } from './util.js';

// Shows a short branded loader, then triggers the hero entrance (html.ready).
export function initLoader() {
  const root = document.documentElement;
  const loader = document.getElementById('loader');
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    loader && loader.classList.add('done');
    root.classList.add('ready');
    setTimeout(() => loader && loader.remove(), 800);
  };

  if (reduceMotion || !loader) return finish();
  const minimum = new Promise((r) => setTimeout(r, 900));
  const loaded = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise((r) => window.addEventListener('load', r, { once: true }));
  Promise.all([minimum, loaded]).then(finish);
  setTimeout(finish, 3500); // fail-safe: never trap the visitor behind the loader
}
