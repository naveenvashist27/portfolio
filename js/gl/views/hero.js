// Hero: a neural-network shell around the portrait, with a gyroscope of rings and pulses running along the edges.
const NODE_V = /* glsl */`uniform float uTime, uPR, uScale; uniform vec3 uMouse; attribute float aSize, aSeed; varying float vA; varying float vH;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float h = smoothstep(1.8, 0.0, distance(position, uMouse)); vH = h;
  float pulse = 0.75 + 0.25 * sin(uTime * 1.4 + aSeed * 30.0);
  gl_PointSize = aSize * uPR * 0.03 * uScale / -mv.z * (pulse + h * 1.8);
  vA = (0.55 + 0.45 * pulse) + h; gl_Position = projectionMatrix * mv; }`;
const NODE_F = /* glsl */`varying float vA; varying float vH;
void main(){ float d = length(gl_PointCoord - 0.5); float a = pow(smoothstep(0.5, 0.0, d), 1.6) * min(vA, 1.5); if (a < 0.004) discard;
  gl_FragColor = vec4(mix(vec3(0.3, 0.82, 1.0), vec3(1.0), vH), a); }`;
const EDGE_V = /* glsl */`uniform vec3 uMouse; attribute float aT, aSeed; varying float vT, vS, vH;
void main(){ vT = aT; vS = aSeed; vH = smoothstep(1.7, 0.0, distance(position, uMouse)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const EDGE_F = /* glsl */`uniform float uTime; varying float vT, vS, vH;
void main(){ float ph = fract(vT - uTime * 0.32 + vS); float pulse = smoothstep(0.0, 0.06, ph) * (1.0 - smoothstep(0.06, 0.32, ph));
  float a = 0.09 + pulse * 0.85 + vH * 0.55; gl_FragColor = vec4(mix(vec3(0.17, 0.5, 1.0), vec3(0.6, 0.95, 1.0), pulse + vH), a); }`;

export function createHero(e) {
  const el = document.getElementById('heroGL');
  if (!el) return null;
  const { T, mobile } = e;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.z = 9.4;

  const group = new T.Group();
  scene.add(group);

  // nodes on a jittered fibonacci shell
  const N = mobile ? 44 : 72, pts = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const R = 2.55 + Math.random() * 0.75;
    pts.push(new T.Vector3(Math.cos(a) * r * R, y * R, Math.sin(a) * r * R));
  }
  const np = new Float32Array(N * 3), ns = new Float32Array(N), nd = new Float32Array(N);
  pts.forEach((p, i) => { np.set([p.x, p.y, p.z], i * 3); ns[i] = 3.4 + Math.random() * 3.2; nd[i] = Math.random(); });
  const ng = new T.BufferGeometry();
  ng.setAttribute('position', new T.BufferAttribute(np, 3));
  ng.setAttribute('aSize', new T.BufferAttribute(ns, 1));
  ng.setAttribute('aSeed', new T.BufferAttribute(nd, 1));
  const nodeMat = new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uScale: { value: 600 }, uMouse: { value: new T.Vector3(99, 99, 99) } },
    vertexShader: NODE_V, fragmentShader: NODE_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const nodes = new T.Points(ng, nodeMat); nodes.frustumCulled = false;

  // edges: each node to its 3 nearest neighbours
  const ep = [], et = [], es = [], seen = new Set();
  pts.forEach((p, i) => {
    pts.map((q, j) => [j, p.distanceToSquared(q)]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 3).forEach(([j]) => {
      const key = i < j ? i + '-' + j : j + '-' + i;
      if (seen.has(key)) return; seen.add(key);
      const s = Math.random();
      ep.push(p.x, p.y, p.z, pts[j].x, pts[j].y, pts[j].z); et.push(0, 1); es.push(s, s);
    });
  });
  const eg = new T.BufferGeometry();
  eg.setAttribute('position', new T.Float32BufferAttribute(ep, 3));
  eg.setAttribute('aT', new T.Float32BufferAttribute(et, 1));
  eg.setAttribute('aSeed', new T.Float32BufferAttribute(es, 1));
  const edgeMat = new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMouse: { value: new T.Vector3(99, 99, 99) } },
    vertexShader: EDGE_V, fragmentShader: EDGE_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const edges = new T.LineSegments(eg, edgeMat); edges.frustumCulled = false;
  group.add(edges, nodes);

  // gyroscope: three tilted rings carrying small crystals
  const gyro = new T.Group(); scene.add(gyro);
  const rings = [[1.62, 0x2bd4ff, 0.55], [1.92, 0x2a6bff, 0.5], [2.22, 0x9deaff, 0.35]].map(([r, c, o], i) => {
    const pivot = new T.Group();
    pivot.add(new T.Mesh(new T.TorusGeometry(r, 0.011, 6, mobile ? 90 : 160), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })));
    const gem = new T.Mesh(new T.OctahedronGeometry(0.13, 0), new T.MeshBasicMaterial({ color: 0xcff6ff, wireframe: true, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
    gem.position.set(r, 0, 0); pivot.add(gem);
    pivot.rotation.set(0.5 + i * 0.9, i * 1.1, i * 0.4);
    pivot.userData.spin = [0.22 + i * 0.1, i % 2 ? -1 : 1];
    gyro.add(pivot);
    return pivot;
  });

  const mLocal = new T.Vector3(), mWorld = new T.Vector3();
  let ry = 0, rx = 0;
  return {
    el, scene, camera,
    update(c) {
      nodeMat.uniforms.uTime.value = edgeMat.uniforms.uTime.value = c.t;
      nodeMat.uniforms.uPR.value = c.pr;
      nodeMat.uniforms.uScale.value = c.h / (2 * Math.tan((camera.fov * Math.PI) / 360));
      const targetY = c.t * 0.11 + (c.pointer.inside ? c.pointer.x * 0.45 : 0);
      const targetX = 0.22 + (c.pointer.inside ? -c.pointer.y * 0.3 : 0);
      ry += (targetY - ry) * 0.06; rx += (targetX - rx) * 0.06;
      group.rotation.set(rx, ry, 0);
      gyro.rotation.set(rx * 0.5, ry * 0.3, 0);
      rings.forEach((p) => { p.rotation.z += c.dt * p.userData.spin[0] * p.userData.spin[1]; p.rotation.y += c.dt * 0.12; });
      // pointer -> shell-local space, so nodes and edges light up near the cursor
      const half = camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      if (c.pointer.inside) {
        mWorld.set(c.pointer.x * half * camera.aspect, c.pointer.y * half, 1.2);
        group.updateMatrixWorld(); mLocal.copy(mWorld); group.worldToLocal(mLocal);
      } else mLocal.set(99, 99, 99);
      nodeMat.uniforms.uMouse.value.copy(mLocal); edgeMat.uniforms.uMouse.value.copy(mLocal);
    },
  };
}
