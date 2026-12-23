import { $, $$, reduceMotion, finePointer, onReady } from './util.js';

const ROLES = ['AI/ML Engineer', 'LLM agent builder', 'MCP connector developer', 'Python & TypeScript engineer'];

export function initHero() {
  // rotating role line (typed)
  const el = $('#role');
  if (el && !reduceMotion) {
    let i = 0, n = ROLES[0].length, dir = -1, wait = 0;
    const tick = () => {
      if (wait > 0) { wait--; return; }
      n += dir;
      el.textContent = ROLES[i].slice(0, n);
      if (dir === 1 && n === ROLES[i].length) { dir = -1; wait = 24; }
      else if (dir === -1 && n === 0) { i = (i + 1) % ROLES.length; dir = 1; }
    };
    wait = 40;
    onReady(() => setInterval(tick, 60));
  }

  // pointer parallax on the portrait stage
  const stage = $('#stage');
  if (stage && finePointer && !reduceMotion) {
    const layers = $$('[data-depth]', stage);
    const hero = $('#home');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach((l) => {
        const d = Number(l.dataset.depth);
        l.style.transform = `translate3d(${(x * d).toFixed(1)}px, ${(y * d).toFixed(1)}px, 0)`;
      });
    });
    hero.addEventListener('pointerleave', () => layers.forEach((l) => { l.style.transform = ''; }));
  }
}
