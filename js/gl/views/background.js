import { createParticleField, syncPoints } from '../shared.js';

// Page-wide drifting dust. It travels at a different speed to the content, which gives the whole page depth.
export function createBackground(e) {
  const { T, mobile } = e;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 80);
  camera.position.z = 9;
  const field = createParticleField(T, { count: mobile ? 220 : 620, box: [16, 12, -14, 5], size: 1.7, focus: 9, range: 9, speed: 0.7, opacity: 0.55 });
  scene.add(field);
  const mouse = new T.Vector3(999, 999, 0);
  return {
    el: null, scene, camera,
    update(c) {
      camera.position.y = -c.scrollY * 0.0035;
      camera.position.x += ((c.pointer.x * 0.6) - camera.position.x) * 0.04;
      camera.lookAt(camera.position.x * 0.2, camera.position.y, 0);
      if (c.pointer.inside) mouse.set(c.pointer.x * 9 * camera.aspect * 0.6, c.pointer.y * 5 + camera.position.y, 0); else mouse.set(999, 999, 0);
      syncPoints(field, { time: c.t, pr: c.pr, camera, heightCss: c.h, mouse });
    },
  };
}
