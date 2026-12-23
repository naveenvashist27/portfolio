import { $, $$, reduceMotion, finePointer } from './util.js';

// Decorative cursor follower. The native cursor is never hidden.
export function initCursor() {
  if (!finePointer || reduceMotion) return;
  const root = document.documentElement;
  const dot = $('#cursorDot'), ring = $('#cursorRing');
  root.classList.add('has-cursor');
  let x = 0, y = 0, rx = 0, ry = 0, raf = 0;

  const loop = () => {
    rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    raf = requestAnimationFrame(loop);
  };
  window.addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    if (!root.classList.contains('cursor-on')) { rx = x; ry = y; root.classList.add('cursor-on'); }
    if (!raf) raf = requestAnimationFrame(loop);
    ring.classList.toggle('hot', !!e.target.closest('a, button, .sk'));
  }, { passive: true });
  document.addEventListener('pointerleave', () => root.classList.remove('cursor-on'));
}

// Buttons gently follow the pointer.
export function initMagnetic() {
  if (!finePointer || reduceMotion) return;
  $$('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1)';
      el.style.transform = '';
      setTimeout(() => { el.style.transition = ''; }, 500);
    });
  });
}
