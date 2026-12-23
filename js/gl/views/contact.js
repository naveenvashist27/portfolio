import { pointsFrom, syncPoints, glowTexture } from '../shared.js';

// Contact: a slowly turning galaxy of "knowledge nodes" behind the closing headline.
export function createContact(e) {
  const el = document.getElementById('contactGL');
  if (!el) return null;
  const { T, mobile } = e;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(46, 1, 0.1, 80);
  camera.position.set(0, 3.2, 11.5);
  camera.lookAt(0, 0, 0);

  const N = mobile ? 2400 : 6500, ARMS = 3;
  const pos = new Float32Array(N * 3), sz = new Float32Array(N), sd = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = Math.pow(Math.random(), 0.62) * 9.5;
    const arm = (i % ARMS) * ((Math.PI * 2) / ARMS);
    const ang = arm + r * 0.72 + (Math.random() - 0.5) * (0.35 + r * 0.05);
    const spread = (Math.random() - 0.5) * (0.25 + r * 0.06);
    pos[i * 3] = Math.cos(ang) * r + (Math.random() - 0.5) * 0.25;
    pos[i * 3 + 1] = spread * 0.55;
    pos[i * 3 + 2] = Math.sin(ang) * r + (Math.random() - 0.5) * 0.25;
    sz[i] = 0.5 + Math.random() * 1.5 + (r < 1.6 ? 0.8 : 0); sd[i] = Math.random();
  }
  const galaxy = pointsFrom(T, pos, sz, sd, { size: 0.9, drift: 0.12, speed: 0.6, focus: 12, range: 16, opacity: 0.62, colors: [0xcff6ff, 0x2a8bff] });
  const g = new T.Group(); g.add(galaxy); g.rotation.x = 0.2; scene.add(g);
  const core = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(T), color: 0x66ddff, blending: T.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false }));
  core.scale.set(5, 5, 1); scene.add(core);

  let tx = 0, ty = 0;
  return {
    el, scene, camera,
    update(c) {
      tx += ((c.pointer.inside ? c.pointer.y * 0.25 : 0) - tx) * 0.04; ty += ((c.pointer.inside ? c.pointer.x * 0.35 : 0) - ty) * 0.04;
      g.rotation.y = c.t * 0.06 + ty; g.rotation.x = 0.2 + tx;
      core.material.opacity = 0.26 + Math.sin(c.t * 0.9) * 0.05;
      syncPoints(scene, { time: c.t, pr: c.pr, camera, heightCss: c.h });
    },
  };
}
