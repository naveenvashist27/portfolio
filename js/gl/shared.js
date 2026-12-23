// Shared shaders and helpers for the intro and the in-page scenes.
// ShaderMaterial colours are plain sRGB triples so they match the CSS palette exactly.
export const rgb = (T, hex) => new T.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

const PARTICLE_VERT = /* glsl */`
uniform float uTime, uPR, uScale, uFocus, uRange, uSpeed, uSize, uDrift;
uniform vec3 uMouse;
attribute float aSize;
attribute float aSeed;
varying float vAlpha;
varying float vMix;
void main() {
  vec3 p = position;
  float t = uTime * uSpeed;
  p.x += sin(t * 0.25 + aSeed * 6.2831) * 0.35 * uDrift;
  p.y += cos(t * 0.21 + aSeed * 12.566) * 0.30 * uDrift;
  p.z += sin(t * 0.17 + aSeed * 3.1) * 0.40 * uDrift;
  vec2 d = p.xy - uMouse.xy;
  float md = length(d);
  p.xy += normalize(d + 1e-4) * smoothstep(2.2, 0.0, md) * 0.55 * uDrift;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float dist = max(-mv.z, 0.2);
  float blur = clamp(abs(dist - uFocus) / uRange, 0.0, 1.0);
  gl_PointSize = min(aSize * uSize * uPR * 0.035 * (uScale / dist) * (1.0 + blur * 1.5), 46.0 * uPR);
  float tw = 0.78 + 0.22 * sin(t * 1.3 + aSeed * 60.0);
  vAlpha = (1.0 - blur * 0.6) * (0.3 + 0.7 * fract(aSeed * 13.0)) * tw;
  vMix = fract(aSeed * 7.3);
  gl_Position = projectionMatrix * mv;
}`;

const PARTICLE_FRAG = /* glsl */`
uniform vec3 uColA, uColB;
uniform float uOpacity;
varying float vAlpha;
varying float vMix;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = pow(smoothstep(0.5, 0.0, d), 1.6) * vAlpha * uOpacity;
  if (a < 0.003) discard;
  gl_FragColor = vec4(mix(uColA, uColB, vMix), a);
}`;

/** Soft, depth-of-field aware particle cloud. */
export function createParticleField(T, o) {
  const { count, box, size = 1, colors = [0xffffff, 0x3ad7ff], focus = 8, range = 10, speed = 1, drift = 1, opacity = 1, sizeRange = [0.6, 1.6] } = o;
  const [bx, by, z0, z1] = box;
  const pos = new Float32Array(count * 3), sz = new Float32Array(count), sd = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * bx;
    pos[i * 3 + 1] = (Math.random() * 2 - 1) * by;
    pos[i * 3 + 2] = z0 + Math.random() * (z1 - z0);
    sz[i] = sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]);
    sd[i] = Math.random();
  }
  return pointsFrom(T, pos, sz, sd, { size, colors, focus, range, speed, drift, opacity });
}

export function pointsFrom(T, pos, sz, sd, o) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('aSize', new T.BufferAttribute(sz, 1));
  g.setAttribute('aSeed', new T.BufferAttribute(sd, 1));
  const m = new T.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uPR: { value: 1 }, uScale: { value: 600 }, uFocus: { value: o.focus ?? 8 }, uRange: { value: o.range ?? 10 },
      uSpeed: { value: o.speed ?? 1 }, uSize: { value: o.size ?? 1 }, uDrift: { value: o.drift ?? 1 }, uOpacity: { value: o.opacity ?? 1 },
      uMouse: { value: new T.Vector3(999, 999, 0) },
      uColA: { value: rgb(T, o.colors?.[0] ?? 0xffffff) }, uColB: { value: rgb(T, o.colors?.[1] ?? 0x3ad7ff) },
    },
    vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const pts = new T.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}

/** Keeps point-size maths correct for a given camera and viewport height (CSS px). */
export function syncPoints(obj, { time, pr, camera, heightCss, mouse }) {
  obj.traverse?.((o) => {
    const u = o.material && o.material.uniforms;
    if (!u || !u.uScale) return;
    u.uTime.value = time;
    u.uPR.value = pr;
    u.uScale.value = heightCss / (2 * Math.tan((camera.fov * Math.PI) / 360));
    if (mouse && u.uMouse) u.uMouse.value.copy(mouse);
  });
}

export function glowTexture(T) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.16, 'rgba(170,238,255,.6)');
  g.addColorStop(0.5, 'rgba(40,150,255,.13)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

export function radialMask(T) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#777'); g.addColorStop(1, '#000');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(c);
}

/** Additive light-shaft cone (a real mesh with a view-dependent shader, not a CSS gradient). */
export function createBeam(T, { color = 0x2bd4ff, intensity = 0.3, radius = 3.2, height = 22 }) {
  const mat = new T.ShaderMaterial({
    uniforms: { uCol: { value: rgb(T, color) }, uI: { value: intensity }, uTime: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`uniform vec3 uCol; uniform float uI, uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float along = pow(vUv.y, 2.4); float fl = 0.85 + 0.15 * sin(uTime * 0.6 + vUv.x * 18.85);
        gl_FragColor = vec4(uCol, f * along * uI * fl); }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  });
  const cone = new T.Mesh(new T.ConeGeometry(radius, height, 28, 1, true), mat);
  cone.position.y = -height / 2;
  const pivot = new T.Group();
  pivot.add(cone);
  pivot.userData.mat = mat;
  return pivot;
}
