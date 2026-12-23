import { $, $$ } from './util.js';

// Hover / focus / tap a skill: show what it is and which projects use it.
export function initSkills() {
  const chips = $$('.sk');
  if (!chips.length) return;
  const name = $('#insName'), desc = $('#insDesc'), cat = $('#insCat'), used = $('#insUsed');

  // project index built from the cards already on the page
  const projects = $$('[data-name][data-tech]').map((el) => ({ name: el.dataset.name, tech: el.dataset.tech.split(/\s+/) }));

  let selected = null;
  const show = (chip) => {
    if (selected) selected.classList.remove('sel');
    selected = chip; chip.classList.add('sel');
    name.textContent = chip.textContent;
    desc.textContent = chip.dataset.d;
    cat.textContent = '// ' + chip.closest('.cluster').querySelector('h3').textContent.replace(/^\d+/, '').trim().toLowerCase();
    const k = chip.dataset.k;
    const hits = k ? projects.filter((p) => p.tech.includes(k)).map((p) => p.name) : [];
    used.textContent = hits.length ? 'used in → ' + hits.join(' · ') : '';
    window.dispatchEvent(new CustomEvent('skill:select', { detail: chip }));
  };
  window.addEventListener('skill:hover', (e) => show(e.detail)); // from the 3D constellation
  chips.forEach((c) => {
    c.addEventListener('mouseenter', () => show(c));
    c.addEventListener('focus', () => show(c));
    c.addEventListener('click', () => show(c));
  });
}
