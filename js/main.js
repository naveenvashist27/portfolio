import { initNav } from './nav.js';
import { initReveal } from './reveal.js';
import { initHero } from './hero.js';
import { initPipeline } from './pipeline.js';
import { initShowcase } from './showcase.js';
import { initSkills } from './skills.js';
import { initCursor, initMagnetic } from './cursor.js';
import { initContact } from './contact.js';
import { initMotion, initTilt } from './motion.js';
import { playIntro } from './gl/intro.js';
import { initEngine } from './gl/engine.js';
import { $ } from './util.js';

// Each module is isolated so one failure can never blank the page.
const safe = (fn, ...args) => { try { fn(...args); } catch (err) { console.error(fn.name, err); } };

const root = document.documentElement;

safe(initNav);
safe(initReveal);
safe(initHero);
safe(initPipeline);
safe(initShowcase);
safe(initSkills);
safe(initCursor);
safe(initMagnetic);
safe(initContact);
safe(initTilt);
$('#year').textContent = new Date().getFullYear();

let started = false;
const startSite = () => {
  if (started) return;
  started = true;
  root.classList.add('ready');           // hero entrance animations, counters, typed roles
  safe(initMotion);                      // GSAP / ScrollTrigger choreography
  initEngine().catch((err) => { console.error('3D engine', err); root.classList.add('no-webgl'); });
};

const replay = $('#replayIntro');
if (replay) replay.addEventListener('click', () => { location.href = location.pathname + '?intro'; });

if (root.classList.contains('intro-off')) {
  startSite();
} else {
  // The visitor sees a black screen first; the page behind is inert until they enter.
  const behind = ['#nav', '#main', '.footer'].map((s) => $(s)).filter(Boolean);
  behind.forEach((el) => el.setAttribute('inert', ''));
  playIntro({ onReveal: startSite }).finally(() => behind.forEach((el) => el.removeAttribute('inert')));
}
