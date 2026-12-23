import { reduceMotion } from './util.js';

// Floating knowledge-graph background for the hero. Pure canvas, no dependencies.
export function initNetwork(canvas) {
  const ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if (!ctx) return; // fallback: the page simply shows the CSS gradients

  const COLORS = ['124,240,200', '139,155,255', '90,215,255'];
  const mouse = { x: -9999, y: -9999 };
  let w = 0, h = 0, nodes = [], pulses = [], raf = 0, visible = true, link = 130;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    link = w < 700 ? 95 : 130;
    const count = Math.round(Math.min(95, Math.max(26, (w * h) / 15000)));
    nodes = Array.from({ length: count }, () => ({
      x: w * (1 - Math.pow(Math.random(), 1.5) * 0.92), // denser on the right
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: 1 + Math.random() * 1.6,
      c: COLORS[(Math.random() * COLORS.length) | 0],
    }));
    pulses = [];
    if (reduceMotion) draw();
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < link * link) {
          const o = (1 - Math.sqrt(d2) / link) * 0.34;
          ctx.strokeStyle = `rgba(${a.c},${o})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const mx = a.x - mouse.x, my = a.y - mouse.y;
      const md = mx * mx + my * my;
      if (md < 170 * 170) {
        ctx.strokeStyle = `rgba(124,240,200,${(1 - Math.sqrt(md) / 170) * 0.55})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }
    for (const n of nodes) {
      ctx.fillStyle = `rgba(${n.c},.9)`;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.2832); ctx.fill();
    }
    for (const p of pulses) {
      const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(124,240,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.2832); ctx.fill();
    }
  };

  const step = () => {
    for (const n of nodes) {
      n.x += n.vx; n.y += n.vy;
      if (n.x < -20) n.x = w + 20; else if (n.x > w + 20) n.x = -20;
      if (n.y < -20) n.y = h + 20; else if (n.y > h + 20) n.y = -20;
      const dx = n.x - mouse.x, dy = n.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 120 * 120 && d2 > 1) { const f = (1 - Math.sqrt(d2) / 120) * 0.35; n.x += (dx / Math.sqrt(d2)) * f; n.y += (dy / Math.sqrt(d2)) * f; }
    }
    // signals travelling along edges
    if (pulses.length < 5 && Math.random() < 0.04) {
      const a = nodes[(Math.random() * nodes.length) | 0];
      const near = nodes.filter((b) => b !== a && (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < link * link);
      if (near.length) pulses.push({ a, b: near[(Math.random() * near.length) | 0], t: 0 });
    }
    pulses = pulses.filter((p) => (p.t += 0.018) < 1);
  };

  const loop = () => { step(); draw(); raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0; };
  const start = () => { if (!raf && !reduceMotion) raf = requestAnimationFrame(loop); };

  resize();
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });

  const hero = canvas.parentElement;
  hero.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(canvas);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  start();
}
