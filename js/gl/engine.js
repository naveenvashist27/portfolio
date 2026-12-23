import { loadGL, hasWebGL } from './loader.js';
import { createBackground } from './views/background.js';
import { createHero } from './views/hero.js';
import { createAbout } from './views/about.js';
import { createSkills } from './views/skills.js';
import { createContact } from './views/contact.js';

/**
 * One fixed full-screen WebGL canvas behind the page. Every 3D section registers a view
 * (a scene + camera + the DOM element it lives in) and is rendered into that element's
 * rectangle with viewport/scissor, so the whole site uses a single WebGL context.
 */
export async function initEngine() {
  const root = document.documentElement;
  if (!hasWebGL()) { root.classList.add('no-webgl'); return null; }
  let T;
  try { T = await loadGL(); } catch (err) { console.error('3D library failed to load', err); root.classList.add('no-webgl'); return null; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  const canvas = document.getElementById('gl');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: 'high-performance' });
  } catch (err) { console.error(err); root.classList.add('no-webgl'); return null; }
  const pr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  renderer.setPixelRatio(pr);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  const resize = () => renderer.setSize(innerWidth, innerHeight);
  resize();

  const pointer = { x: -9999, y: -9999 };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; dirty = true; }, { passive: true });
  addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });

  const engine = { T, renderer, pr, mobile, reduce, pointer, views: [] };
  const add = (v) => { if (v) engine.views.push(v); };
  [createBackground, createHero, createAbout, createSkills, createContact].forEach((make) => {
    try { add(make(engine)); } catch (err) { console.error(make.name, err); }
  });

  let dirty = true, raf = 0, last = performance.now(), time = reduce ? 6 : 0, resizeT;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { resize(); dirty = true; }, 120); });
  addEventListener('scroll', () => { dirty = true; }, { passive: true });

  const W = () => innerWidth, H = () => innerHeight;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (reduce && !dirty) return;
    if (!reduce) time += dt;
    dirty = false;

    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);

    const w = W(), h = H();
    for (const v of engine.views) {
      const rect = v.el ? v.el.getBoundingClientRect() : { left: 0, top: 0, right: w, bottom: h, width: w, height: h };
      if (rect.width < 2 || rect.height < 2 || rect.bottom < -40 || rect.top > h + 40 || rect.right < 0 || rect.left > w) { v.visible = false; continue; }
      v.visible = true;
      const lx = ((pointer.x - rect.left) / rect.width) * 2 - 1;
      const ly = -(((pointer.y - rect.top) / rect.height) * 2 - 1);
      const ctx = {
        t: time, dt: reduce ? 0 : dt, rect, w: rect.width, h: rect.height, pr, scrollY: scrollY,
        pointer: { x: Math.max(-1.5, Math.min(1.5, lx)), y: Math.max(-1.5, Math.min(1.5, ly)), inside: Math.abs(lx) <= 1 && Math.abs(ly) <= 1, cx: pointer.x, cy: pointer.y },
      };
      v.camera.aspect = rect.width / rect.height;
      v.camera.updateProjectionMatrix();
      v.update && v.update(ctx);
      const left = rect.left, bottom = h - rect.bottom;
      renderer.setViewport(left, bottom, rect.width, rect.height);
      renderer.setScissor(left, bottom, rect.width, rect.height);
      renderer.render(v.scene, v.camera);
    }
    if (!canvas.classList.contains('on')) { canvas.classList.add('on'); root.classList.add('gl-on'); }
  };
  raf = requestAnimationFrame(frame);

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); root.classList.add('no-webgl'); });
  engine.stop = () => cancelAnimationFrame(raf);
  return engine;
}
