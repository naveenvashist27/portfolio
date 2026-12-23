import { initLoader } from './loader.js';
import { initNav } from './nav.js';
import { initReveal } from './reveal.js';
import { initHero } from './hero.js';
import { initNetwork } from './network.js';
import { initPipeline } from './pipeline.js';
import { initShowcase } from './showcase.js';
import { initSkills } from './skills.js';
import { initCursor, initMagnetic } from './cursor.js';
import { initContact } from './contact.js';
import { $ } from './util.js';

// Each module is isolated so one failure can never blank the page.
const safe = (fn, ...args) => { try { fn(...args); } catch (err) { console.error(fn.name, err); } };

safe(initLoader);
safe(initNav);
safe(initReveal);
safe(initHero);
safe(initNetwork, $('#net'));
safe(initPipeline);
safe(initShowcase);
safe(initSkills);
safe(initCursor);
safe(initMagnetic);
safe(initContact);
$('#year').textContent = new Date().getFullYear();
