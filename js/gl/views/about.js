import { pointsFrom, syncPoints } from '../shared.js';

// About: an abstract neural lattice (nested polyhedra with glowing vertices) that turns as you scroll.
export function createAbout(e) {
  const el = document.getElementById('about3d');
  if (!el) return null;
  const { T, mobile } = e;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.z = 8.2;
  const obj = new T.Group(); scene.add(obj);

  const wire = (geo, color, opacity) => new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false }));
  const outerGeo = new T.IcosahedronGeometry(2.1, 1);
  const outer = wire(outerGeo, 0x2bd4ff, 0.55);
  const inner = wire(new T.DodecahedronGeometry(1.15, 0), 0x2a6bff, 0.8);
  const core = wire(new T.OctahedronGeometry(0.5, 0), 0xcff6ff, 0.9);
  obj.add(outer, inner, core);

  // glowing vertices + spokes to the centre
  const v = outerGeo.attributes.position, seen = new Map();
  for (let i = 0; i < v.count; i++) { const k = [v.getX(i), v.getY(i), v.getZ(i)].map((n) => n.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, [v.getX(i), v.getY(i), v.getZ(i)]); }
  const verts = [...seen.values()];
  const pos = new Float32Array(verts.length * 3), sz = new Float32Array(verts.length), sd = new Float32Array(verts.length), spokes = [];
  verts.forEach((p, i) => { pos.set(p, i * 3); sz[i] = 3.2 + Math.random() * 2.2; sd[i] = Math.random(); spokes.push(0, 0, 0, ...p); });
  const glow = pointsFrom(T, pos, sz, sd, { size: 1.6, drift: 0, range: 1e4, colors: [0x9deaff, 0x2bd4ff], opacity: 1 });
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(spokes, 3));
  const spokeLines = new T.LineSegments(sg, new T.LineBasicMaterial({ color: 0x2a6bff, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false }));
  obj.add(glow, spokeLines);

  // orbiting dust shell
  const M = mobile ? 90 : 200, dp = new Float32Array(M * 3), ds = new Float32Array(M), dd = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), r = 2.9 + Math.random() * 0.9;
    dp.set([r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)], i * 3); ds[i] = 0.5 + Math.random(); dd[i] = Math.random();
  }
  const dust = pointsFrom(T, dp, ds, dd, { size: 1, drift: 0.4, range: 1e4, opacity: 0.8 });
  scene.add(dust);

  let tx = 0, ty = 0;
  return {
    el, scene, camera,
    update(c) {
      const s = c.scrollY * 0.0022;
      tx += ((c.pointer.inside ? c.pointer.y * 0.4 : 0) - tx) * 0.05; ty += ((c.pointer.inside ? c.pointer.x * 0.5 : 0) - ty) * 0.05;
      obj.rotation.set(0.45 + Math.sin(c.t * 0.2) * 0.15 + tx, c.t * 0.22 + s + ty, 0.1);
      inner.rotation.y = -c.t * 0.5; inner.rotation.x = c.t * 0.3;
      core.rotation.y = c.t * 0.9; core.rotation.z = c.t * 0.6;
      dust.rotation.y = c.t * 0.05 - s * 0.5;
      const pulse = 1 + Math.sin(c.t * 1.6) * 0.03; core.scale.setScalar(pulse);
      syncPoints(scene, { time: c.t, pr: c.pr, camera, heightCss: c.h });
    },
  };
}
