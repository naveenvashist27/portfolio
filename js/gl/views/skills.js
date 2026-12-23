// Skills: an interactive 3D constellation. Each cluster is a hub; each technology orbits its hub.
// Hovering a star selects the matching chip below (and the inspector), and vice versa.
const V = /* glsl */`uniform float uTime, uPR, uScale, uHot; attribute float aSize, aSeed, aIdx, aHub; varying float vA; varying float vHot; varying float vHub;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float hot = 1.0 - step(0.5, abs(aIdx - uHot)); vHot = hot; vHub = aHub;
  float pulse = 0.8 + 0.2 * sin(uTime * 1.3 + aSeed * 40.0);
  float depthFade = clamp(1.25 - (-mv.z - 6.0) * 0.07, 0.35, 1.2);
  gl_PointSize = aSize * uPR * 0.03 * uScale / -mv.z * (pulse + hot * 1.9);
  vA = depthFade * (0.7 + hot); gl_Position = projectionMatrix * mv; }`;
const F = /* glsl */`varying float vA; varying float vHot; varying float vHub;
void main(){ float d = length(gl_PointCoord - 0.5); float core = smoothstep(0.17, 0.0, d); float a = (pow(smoothstep(0.5, 0.0, d), 1.7) * 0.9 + core) * min(vA, 1.4); if (a < 0.004) discard;
  vec3 c = mix(mix(vec3(0.35, 0.85, 1.0), vec3(0.2, 0.45, 1.0), vHub), vec3(1.0), vHot); gl_FragColor = vec4(c, a); }`;

export function createSkills(e) {
  const el = document.getElementById('skills3d');
  if (!el) return null;
  const { T, mobile } = e;
  const clusters = [...document.querySelectorAll('.skillmap .cluster')];
  if (!clusters.length) return null;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.z = 10.5;
  const group = new T.Group(); scene.add(group);

  // deterministic layout so the map is stable between visits
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const H = clusters.length, items = [], chipIdx = new Map(), pos = [], sizes = [], seeds = [], idxs = [], hubs = [], lines = [];
  const hubPos = clusters.map((_, i) => {
    const y = 1 - ((i + 0.5) / H) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996 + 0.6;
    return new T.Vector3(Math.cos(a) * r * 3.7, y * 2.5, Math.sin(a) * r * 3.7);
  });
  clusters.forEach((cl, ci) => {
    const hp = hubPos[ci];
    const title = cl.querySelector('h3').textContent.replace(/^\d+/, '').trim();
    const hubIndex = items.length;
    items.push({ name: title, hub: true, pos: hp, chip: null }); pos.push(hp.x, hp.y, hp.z); sizes.push(9.5); seeds.push(rnd()); idxs.push(hubIndex); hubs.push({ i: hubIndex, title, p: hp });
    cl.querySelectorAll('.sk').forEach((chip) => {
      const th = rnd() * 6.283, ph = Math.acos(2 * rnd() - 1), rr = 0.75 + rnd() * 0.75;
      const p = new T.Vector3(hp.x + rr * Math.sin(ph) * Math.cos(th), hp.y + rr * Math.cos(ph) * 0.85, hp.z + rr * Math.sin(ph) * Math.sin(th));
      const i = items.length; items.push({ name: chip.textContent, hub: false, pos: p, chip }); chipIdx.set(chip, i);
      pos.push(p.x, p.y, p.z); sizes.push(3.3 + rnd() * 1.6); seeds.push(rnd()); idxs.push(i);
      lines.push(hp.x, hp.y, hp.z, p.x, p.y, p.z);
    });
  });
  // hub-to-hub links (each hub to its two nearest)
  hubPos.forEach((p, i) => hubPos.map((q, j) => [j, p.distanceToSquared(q)]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 2)
    .forEach(([j]) => lines.push(p.x, p.y, p.z, hubPos[j].x, hubPos[j].y, hubPos[j].z)));

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSize', new T.Float32BufferAttribute(sizes, 1));
  g.setAttribute('aSeed', new T.Float32BufferAttribute(seeds, 1));
  g.setAttribute('aIdx', new T.Float32BufferAttribute(idxs, 1));
  g.setAttribute('aHub', new T.Float32BufferAttribute(items.map((it) => (it.hub ? 1 : 0)), 1));
  const mat = new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uScale: { value: 600 }, uHot: { value: -1 } },
    vertexShader: V, fragmentShader: F, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const stars = new T.Points(g, mat); stars.frustumCulled = false;
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
  const links = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x2a8bff, transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false }));
  group.add(links, stars);

  // DOM labels for hubs + tooltip
  const tip = document.getElementById('glTip');
  const labels = hubs.map((h) => { const d = document.createElement('span'); d.className = 'gl-label'; d.textContent = h.title; el.append(d); return d; });
  let hover = -1, selected = -1, rotY = 0, rotX = 0;
  const v3 = new T.Vector3();

  const setHot = () => { mat.uniforms.uHot.value = hover >= 0 ? hover : selected; };
  window.addEventListener('skill:select', (ev) => { const i = chipIdx.get(ev.detail); if (i !== undefined) { selected = i; setHot(); } });

  return {
    el, scene, camera,
    update(c) {
      mat.uniforms.uTime.value = c.t; mat.uniforms.uPR.value = c.pr;
      mat.uniforms.uScale.value = c.h / (2 * Math.tan((camera.fov * Math.PI) / 360));
      camera.position.z = c.w < 560 ? 15 : c.w < 900 ? 12.5 : 10.5;
      const ty = c.t * 0.09 + (c.pointer.inside ? c.pointer.x * 0.9 : 0), tx = c.pointer.inside ? -c.pointer.y * 0.4 : 0;
      rotY += (ty - rotY) * 0.05; rotX += (tx - rotX) * 0.05;
      group.rotation.set(rotX, rotY, 0);
      group.updateMatrixWorld(); camera.updateMatrixWorld();

      // project everything once: hub labels + nearest-star hover test
      let best = -1, bd = 22 * 22, bx = 0, by = 0;
      items.forEach((it, i) => {
        v3.copy(it.pos).applyMatrix4(group.matrixWorld).project(camera);
        const sx = (v3.x * 0.5 + 0.5) * c.w, sy = (-v3.y * 0.5 + 0.5) * c.h;
        if (it.hub) {
          const lab = labels[hubs.findIndex((h) => h.i === i)];
          lab.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy + 14).toFixed(1)}px, 0) translateX(-50%)`;
          lab.style.opacity = (0.35 + 0.65 * Math.max(0, Math.min(1, (1 - v3.z) * 40))).toFixed(2);
        }
        if (c.pointer.inside) {
          const dx = sx - (c.pointer.cx - c.rect.left), dy = sy - (c.pointer.cy - c.rect.top), d2 = dx * dx + dy * dy;
          if (d2 < bd) { bd = d2; best = i; bx = sx; by = sy; }
        }
      });
      if (best !== hover) {
        hover = best; setHot();
        if (hover >= 0 && !items[hover].hub) window.dispatchEvent(new CustomEvent('skill:hover', { detail: items[hover].chip }));
      }
      if (tip) {
        if (hover >= 0) { tip.textContent = items[hover].name; tip.style.transform = `translate3d(${bx.toFixed(1)}px, ${(by - 16).toFixed(1)}px, 0) translate(-50%, -100%)`; tip.classList.add('on'); }
        else tip.classList.remove('on');
      }
    },
  };
}
