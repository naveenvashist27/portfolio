import { loadGL, hasWebGL } from './loader.js';
import { createParticleField, pointsFrom, syncPoints, glowTexture, radialMask, createBeam, rgb } from './shared.js';

const LINES = ['NAVEEN', 'VASHIST'];
const STORE = 'nv-intro-seen';

export const introSeenRecently = () => {
  try { const t = Number(localStorage.getItem(STORE)); return !!t && Date.now() - t < 14 * 864e5; } catch { return false; }
};
const markSeen = () => { try { localStorage.setItem(STORE, String(Date.now())); } catch { /* private mode */ } };

/**
 * Plays the cinematic intro. Resolves once it is gone and the page is interactive.
 * onReveal() fires when the homepage should start revealing (mid-transition).
 */
export function playIntro({ onReveal }) {
  return new Promise((resolve) => {
    const root = document.documentElement;
    const intro = document.getElementById('intro');
    const canvas = document.getElementById('introCanvas');
    const skipBtn = document.getElementById('introSkip');
    const enterBtn = document.getElementById('introEnter');
    let ready = false, entering = false, done = false, revealed = false;
    let cleanup = () => {};
    let quickOut = null; // set by the active mode

    const reveal = () => { if (!revealed) { revealed = true; onReveal(); } };
    const finish = () => {
      if (done) return;
      done = true;
      markSeen();
      cleanup();
      intro.remove();
      root.classList.remove('intro-lock');
      resolve();
    };

    // ---- shared UI (subtitle, tagline, enter) driven by CSS classes ----
    const showUI = () => {
      intro.classList.add('show-sub');
      setTimeout(() => intro.classList.add('show-tag'), 700);
      setTimeout(() => { intro.classList.add('show-enter'); ready = true; enterBtn.focus({ preventScroll: true }); }, 1500);
    };

    const enter = () => { if (ready && !entering && !done) { entering = true; intro.classList.add('entering'); startTransition(); } };
    let startTransition = () => fadeOut(0.8); // replaced in the WebGL path
    const fadeOut = (sec) => {
      reveal();
      intro.style.transition = `opacity ${sec}s ease`;
      requestAnimationFrame(() => { intro.style.opacity = '0'; });
      setTimeout(finish, sec * 1000 + 60);
    };

    const skip = () => {
      if (done || intro.dataset.skipping) return;
      intro.dataset.skipping = '1';
      if (quickOut) quickOut(); else fadeOut(0.5);
    };

    enterBtn.addEventListener('click', enter);
    skipBtn.addEventListener('click', skip);
    const onKey = (e) => {
      if (e.key === 'Escape') skip();
      else if ((e.key === 'Enter' || e.key === ' ') && ready && document.activeElement !== skipBtn) { e.preventDefault(); enter(); }
    };
    let touchY = null;
    const onWheel = (e) => { if (e.deltaY > 12) enter(); };
    const onTouchStart = (e) => { touchY = e.touches[0].clientY; };
    const onTouchMove = (e) => { if (touchY !== null && touchY - e.touches[0].clientY > 40) { touchY = null; enter(); } };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    const baseCleanup = () => {
      window.removeEventListener('keydown', onKey); window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart); window.removeEventListener('touchmove', onTouchMove);
    };
    cleanup = baseCleanup;

    // ---- CSS-only fallback (no WebGL, slow network, or any failure) ----
    const fallback = () => {
      if (done || intro.classList.contains('intro--css')) return;
      intro.classList.add('intro--css');
      const name = intro.querySelector('.intro-name');
      name.innerHTML = '';
      let i = 0;
      LINES.forEach((line, li) => {
        const row = document.createElement('span');
        row.className = 'row';
        [...line].forEach((ch) => {
          const s = document.createElement('span');
          s.textContent = ch; s.style.setProperty('--i', i++ + (li ? 3 : 0));
          row.append(s);
        });
        name.append(row);
      });
      setTimeout(showUI, i * 150 + 900);
    };

    if (!hasWebGL() || !window.gsap) { fallback(); return; }

    const failTimer = setTimeout(() => { if (!built) fallback(); }, 9000);
    let built = false;
    const fontP = fetch('assets/space-grotesk-bold.typeface.json').then((r) => { if (!r.ok) throw new Error('font'); return r.json(); });
    Promise.all([loadGL(), fontP]).then(([T, fontData]) => {
      if (done || intro.classList.contains('intro--css')) return;
      built = true; clearTimeout(failTimer);
      try { build(T, fontData); } catch (err) { console.error('intro', err); built = false; fallback(); }
    }).catch((err) => { console.error('intro load', err); fallback(); });

    // ======================================================================
    function build(T, fontData) {
      const gsap = window.gsap;
      const mobile = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
      const renderer = new T.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
      const pr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
      renderer.setPixelRatio(pr);
      renderer.setSize(innerWidth, innerHeight, false);
      renderer.setClearColor(0x000000, 1);
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      if (!mobile) { renderer.shadowMap.enabled = true; }

      const scene = new T.Scene();
      const pmrem = new T.PMREMGenerator(renderer);
      // reflections live on the letters only, so the backdrop stays properly black
      const envTex = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;

      const FOV = 32;
      const camera = new T.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 140);
      const tanH = Math.tan((FOV * Math.PI) / 360);

      // ---------- 3D name: one extruded mesh per letter ----------
      const font = new T.FontLoader().parse(fontData);
      const k = 1 / fontData.resolution, TRACK = 0.05;
      const textGroup = new T.Group();
      scene.add(textGroup);
      const letters = [];
      const baselines = [0.5, -0.62];
      let maxW = 0;
      const glowTex = glowTexture(T);
      LINES.forEach((line, li) => {
        let x = 0;
        const row = [];
        [...line].forEach((ch) => {
          const geo = new T.TextGeometry(ch, {
            font, size: 1, depth: 0.34, curveSegments: mobile ? 4 : 8,
            bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.016, bevelSegments: mobile ? 1 : 3,
          });
          geo.computeBoundingBox();
          const mat = new T.MeshStandardMaterial({
            color: 0xcdd6e2, metalness: 1, roughness: 0.24, envMap: envTex, envMapIntensity: 1.15, transparent: true, opacity: 0,
            emissive: 0x7fe3ff, emissiveIntensity: 0,
          });
          const mesh = new T.Mesh(geo, mat);
          mesh.castShadow = !mobile;
          row.push({ ch, mesh, geo, x });
          x += fontData.glyphs[ch].ha * k + TRACK;
        });
        const w = x - TRACK;
        maxW = Math.max(maxW, w);
        row.forEach((L) => {
          L.mesh.position.set(L.x - w / 2, baselines[li], 0);
          const bb = L.geo.boundingBox;
          L.center = new T.Vector3(L.x - w / 2 + (bb.min.x + bb.max.x) / 2, baselines[li] + (bb.min.y + bb.max.y) / 2, 0.15);
          L.glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0x66ddff, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }));
          L.glow.position.copy(L.center);
          L.glow.scale.set(1.5, 1.5, 1);
          L.mesh.position.z = 2.2;
          textGroup.add(L.mesh, L.glow);
          letters.push(L);
        });
      });
      textGroup.position.y = -0.3; // centre the two-line block vertically

      // faint wall behind the text so light and shadows have something to land on
      const wall = new T.Mesh(
        new T.PlaneGeometry(26, 16),
        new T.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.9, metalness: 0, transparent: true, alphaMap: radialMask(T), opacity: 0 }),
      );
      wall.position.z = -0.9; wall.receiveShadow = !mobile;
      scene.add(wall);

      // ---------- lights ----------
      scene.add(new T.AmbientLight(0x0b1626, 0.5));
      const key = new T.DirectionalLight(0xffffff, 0);
      key.position.set(-3.5, 4.5, 7);
      if (!mobile) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 22 }); key.shadow.bias = -0.0004; key.shadow.radius = 5; }
      scene.add(key);
      const rimC = new T.PointLight(0x2bd4ff, 0, 22, 2); rimC.position.set(5.5, 1.5, -3);
      const rimB = new T.PointLight(0x2a5bff, 0, 22, 2); rimB.position.set(-6.5, -2, -2.5);
      const sweep = new T.PointLight(0xffffff, 0, 10, 2); sweep.position.set(-9, 0.4, 2.4);
      scene.add(rimC, rimB, sweep);

      // ---------- atmosphere ----------
      const camDist = () => Math.max((maxW * 1.2 / 2) / (tanH * camera.aspect), 5.0 / 2 / tanH);
      let dist = camDist();
      const field = createParticleField(T, { count: mobile ? 650 : 1500, box: [17, 9.5, -16, 5], size: 1.5, focus: dist, range: dist * 0.85, speed: 1, opacity: 0.8 });
      const bokeh = createParticleField(T, { count: mobile ? 14 : 34, box: [14, 8, -12, 3], size: 7, focus: dist + 30, range: 16, speed: 0.6, opacity: 0.14, colors: [0x8fe8ff, 0x2a6bff], sizeRange: [0.7, 1.6] });
      scene.add(field, bokeh);

      // interlinked glowing nodes
      const NN = mobile ? 12 : 20, np = new Float32Array(NN * 3), ns = new Float32Array(NN), nd = new Float32Array(NN);
      for (let i = 0; i < NN; i++) { np[i * 3] = (Math.random() * 2 - 1) * 10; np[i * 3 + 1] = (Math.random() * 2 - 1) * 5.2; np[i * 3 + 2] = -10 + Math.random() * 6; ns[i] = 3 + Math.random() * 3.4; nd[i] = Math.random(); }
      const nodes = pointsFrom(T, np, ns, nd, { size: 1.6, drift: 0, opacity: 0.9, colors: [0x9deaff, 0x2bd4ff], focus: dist + 9, range: 40 });
      const lp = [];
      for (let i = 0; i < NN; i++) for (let j = i + 1; j < NN; j++) {
        const dx = np[i * 3] - np[j * 3], dy = np[i * 3 + 1] - np[j * 3 + 1], dz = np[i * 3 + 2] - np[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < 30) lp.push(np[i * 3], np[i * 3 + 1], np[i * 3 + 2], np[j * 3], np[j * 3 + 1], np[j * 3 + 2]);
      }
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
      const lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x2bd4ff, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false }));
      const net = new T.Group(); net.add(nodes, lines); scene.add(net);

      // volumetric light shafts
      const beams = [
        { x: -6.5, y: 10, z: -7, a: 0.3, c: 0x2bd4ff, i: 0.18 },
        { x: 4, y: 11, z: -9, a: -0.14, c: 0x2a5bff, i: 0.2 },
        { x: 10, y: 10, z: -6, a: -0.42, c: 0x2bd4ff, i: 0.14 },
      ].map((b) => { const p = createBeam(T, { color: b.c, intensity: 0 }); p.position.set(b.x, b.y, b.z); p.rotation.z = b.a; p.userData.target = b.i; scene.add(p); return p; });

      // the first light: a tiny spark in the centre
      const spark = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xcff6ff, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }));
      spark.scale.set(0.12, 0.12, 1);
      scene.add(spark);

      // ---------- state / interaction ----------
      const cam = { k: 1.34, roll: 0 };
      const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      const mouseW = new T.Vector3(999, 999, 0);
      const onMove = (e) => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = -((e.clientY / innerHeight) * 2 - 1); };
      window.addEventListener('pointermove', onMove);
      const onResize = () => {
        renderer.setSize(innerWidth, innerHeight, false);
        camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
        dist = camDist();
        field.material.uniforms.uFocus.value = dist; field.material.uniforms.uRange.value = dist * 0.85;
      };
      window.addEventListener('resize', onResize);

      // ---------- render loop ----------
      let raf = 0, t0 = performance.now(), dust = null;
      const render = (now) => {
        const t = (now - t0) / 1000;
        mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
        const d = dist * cam.k;
        camera.position.set(Math.sin(t * 0.32) * 0.35 + mouse.x * 0.7, Math.sin(t * 0.25) * 0.14 + mouse.y * 0.35 + 0.22, d);
        camera.lookAt(mouse.x * 0.15, -0.72 + mouse.y * 0.05, 0);
        mouseW.set(mouse.x * dist * tanH * camera.aspect, mouse.y * dist * tanH, 0);
        const h = innerHeight;
        [field, bokeh, nodes].forEach((o) => syncPoints(o, { time: t, pr, camera, heightCss: h, mouse: o === nodes ? null : mouseW }));
        if (dust) { dust.material.uniforms.uPR.value = pr; dust.material.uniforms.uScale.value = h / (2 * tanH); }
        net.rotation.y = Math.sin(t * 0.05) * 0.12 + mouse.x * 0.08;
        beams.forEach((b, i) => { b.userData.mat.uniforms.uTime.value = t + i * 2; b.rotation.x = Math.sin(t * 0.12 + i) * 0.04; });
        textGroup.rotation.y = mouse.x * 0.1; textGroup.rotation.x = -mouse.y * 0.05;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(render);
      };
      raf = requestAnimationFrame(render);

      cleanup = () => {
        baseCleanup();
        cancelAnimationFrame(raf);
        window.removeEventListener('pointermove', onMove); window.removeEventListener('resize', onResize);
        scene.traverse((o) => { o.geometry && o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); });
        pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
        gsap.killTweensOf('*');
      };

      // ---------- the sequence ----------
      canvas.classList.add('live');
      const tl = gsap.timeline({ delay: 0.15 });
      // atmosphere wakes up slowly
      tl.to(cam, { k: 1, duration: 7.5, ease: 'power2.out' }, 0);
      tl.to(key, { intensity: 2.4, duration: 3, ease: 'power1.out' }, 1.0);
      tl.to(rimC, { intensity: 120, duration: 3, ease: 'power1.out' }, 1.2);
      tl.to(rimB, { intensity: 90, duration: 3, ease: 'power1.out' }, 1.2);
      tl.to(wall.material, { opacity: 0.55, duration: 3, ease: 'power1.out' }, 1.0);
      tl.to(lines.material, { opacity: 0.2, duration: 3 }, 1.2);
      beams.forEach((b, i) => tl.to(b.userData.mat.uniforms.uI, { value: b.userData.target, duration: 3.5, ease: 'power1.out' }, 1.0 + i * 0.4));

      // 1. the spark
      tl.to(spark.material, { opacity: 1, duration: 0.7, ease: 'power2.out' }, 0.05);
      tl.to(spark.scale, { x: 0.5, y: 0.5, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0.05);

      // 2. letters, one at a time, led by the spark
      const STEP = 0.17;
      let at = 0.85;
      LINES.forEach((line, li) => {
        const row = letters.filter((L, idx) => (li === 0 ? idx < LINES[0].length : idx >= LINES[0].length));
        row.forEach((L) => {
          const wp = L.center.clone().add(textGroup.position);
          tl.to(spark.position, { x: wp.x, y: wp.y, z: 0.4, duration: 0.16, ease: 'power2.inOut' }, at - 0.15);
          const m = L.mesh, mat = m.material;
          tl.to(mat, { opacity: 1, duration: 0.7, ease: 'power2.out' }, at);
          tl.fromTo(m.position, { z: 2.3 }, { z: 0, duration: 1.3, ease: 'expo.out' }, at);
          tl.fromTo(m.rotation, { x: 0.45, y: -0.75 }, { x: 0, y: 0, duration: 1.3, ease: 'expo.out' }, at);
          tl.fromTo(m.scale, { x: 1.14, y: 1.14, z: 1.14 }, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'expo.out' }, at);
          tl.fromTo(mat, { emissiveIntensity: 2.6 }, { emissiveIntensity: 0, duration: 1.5, ease: 'power2.out' }, at);
          tl.fromTo(L.glow.material, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' }, at);
          tl.to(L.glow.material, { opacity: 0.1, duration: 1.4, ease: 'power2.out' }, at + 0.2);
          tl.fromTo(L.glow.scale, { x: 1.3, y: 1.3 }, { x: 3.6, y: 3.6, duration: 1.4, ease: 'power2.out' }, at);
          at += STEP;
        });
        at += 0.4; // breath between NAVEEN and VASHIST
      });
      tl.to(spark.material, { opacity: 0, duration: 0.5 }, at - 0.4);

      // 3. light sweep across the finished name (repeats)
      const sweepTl = gsap.timeline({ repeat: -1, repeatDelay: 5, delay: at + 0.1 });
      sweepTl.fromTo(sweep.position, { x: -9 }, { x: 9, duration: 2.6, ease: 'power1.inOut' }, 0)
        .fromTo(sweep, { intensity: 0 }, { intensity: 140, duration: 1.0, ease: 'power1.out' }, 0)
        .to(sweep, { intensity: 0, duration: 1.2, ease: 'power1.in' }, 1.4);

      // 4. UI appears, then waits for the visitor
      tl.call(showUI, null, at + 0.4);

      // ---------- transition into the site ----------
      startTransition = () => {
        sweepTl.kill();
        // sample dust from the letter geometry
        textGroup.updateMatrixWorld(true);
        const PER = mobile ? 70 : 150, total = letters.length * PER;
        const pos = new Float32Array(total * 3), dir = new Float32Array(total * 3), sz = new Float32Array(total), sd = new Float32Array(total);
        const v = new T.Vector3();
        let n = 0;
        letters.forEach((L) => {
          const a = L.geo.attributes.position;
          for (let i = 0; i < PER; i++, n++) {
            v.fromBufferAttribute(a, (Math.random() * a.count) | 0).applyMatrix4(L.mesh.matrixWorld);
            pos[n * 3] = v.x; pos[n * 3 + 1] = v.y; pos[n * 3 + 2] = v.z;
            const rx = v.x + (Math.random() - 0.5) * 6, ry = v.y + (Math.random() - 0.5) * 4;
            const len = Math.hypot(rx, ry) + 0.001;
            dir[n * 3] = (rx / len) * (0.6 + Math.random() * 1.4); dir[n * 3 + 1] = (ry / len) * (0.5 + Math.random() * 1.1); dir[n * 3 + 2] = 0.5 + Math.random() * 1.1;
            sz[n] = 0.5 + Math.random() * 1.4; sd[n] = Math.random();
          }
        });
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.setAttribute('aDir', new T.BufferAttribute(dir, 3));
        g.setAttribute('aSize', new T.BufferAttribute(sz, 1));
        g.setAttribute('aSeed', new T.BufferAttribute(sd, 1));
        dust = new T.Points(g, new T.ShaderMaterial({
          uniforms: { uP: { value: 0 }, uPR: { value: pr }, uScale: { value: innerHeight / (2 * tanH) }, uA: { value: rgb(T, 0xffffff) }, uB: { value: rgb(T, 0x3ad7ff) } },
          vertexShader: /* glsl */`uniform float uP, uPR, uScale; attribute vec3 aDir; attribute float aSize, aSeed; varying float vA; varying float vM;
            void main(){ float e = pow(uP, 1.45); vec3 p = position + aDir * e * 22.0;
              float ang = e * (aSeed - 0.5) * 3.2; float c = cos(ang), s = sin(ang); p.xy = mat2(c, -s, s, c) * p.xy;
              vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.4);
              gl_PointSize = min(aSize * uPR * uScale * 0.045 / d * (1.0 + e * 2.0), 80.0 * uPR);
              vA = smoothstep(0.0, 0.07, uP) * (1.0 - smoothstep(0.55, 1.0, uP)); vM = aSeed; gl_Position = projectionMatrix * mv; }`,
          fragmentShader: /* glsl */`uniform vec3 uA, uB; varying float vA; varying float vM;
            void main(){ float d = length(gl_PointCoord - 0.5); float a = pow(smoothstep(0.5, 0.0, d), 1.5) * vA; if (a < 0.004) discard; gl_FragColor = vec4(mix(uA, uB, vM), a); }`,
          transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        }));
        dust.frustumCulled = false;
        scene.add(dust);

        const out = gsap.timeline({ onComplete: finish });
        out.to(intro.querySelectorAll('.intro-ui, .intro-skip'), { opacity: 0, duration: 0.4, ease: 'power1.out' }, 0);
        out.to(textGroup.position, { z: -18, duration: 1.7, ease: 'power3.in' }, 0);
        out.to(textGroup.scale, { x: 0.55, y: 0.55, z: 0.55, duration: 1.7, ease: 'power3.in' }, 0);
        letters.forEach((L, i) => {
          out.to(L.mesh.material, { opacity: 0, duration: 0.7, ease: 'power1.in' }, 0.12 + i * 0.03);
          out.to(L.glow.material, { opacity: 0, duration: 0.5 }, 0);
        });
        out.to(dust.material.uniforms.uP, { value: 1, duration: 2.5, ease: 'power2.inOut' }, 0.05);
        out.to(cam, { k: 0.52, duration: 2.2, ease: 'power2.in' }, 0);
        out.to(field.material.uniforms.uSpeed, { value: 7, duration: 2, ease: 'power2.in' }, 0);
        out.to([rimC, rimB, key], { intensity: 0, duration: 1.4 }, 0.4);
        out.to(wall.material, { opacity: 0, duration: 1.0 }, 0.2);
        out.call(reveal, null, 1.15);
        out.to(intro, { opacity: 0, duration: 1.1, ease: 'power1.inOut' }, 1.3);
      };

      quickOut = () => {
        tl.kill();
        reveal();
        gsap.to(intro, { opacity: 0, duration: 0.45, ease: 'power1.out', onComplete: finish });
      };
    }
  });
}
