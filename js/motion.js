import { $, $$, reduceMotion, finePointer } from './util.js';

// GSAP + ScrollTrigger choreography. Everything here is progressive enhancement:
// if GSAP is unavailable the page still reads perfectly.
export function initMotion() {
  const gsap = window.gsap, ST = window.ScrollTrigger;
  if (!gsap || !ST || reduceMotion) return;
  gsap.registerPlugin(ST);

  // Hero leaves the stage as you scroll away
  const hero = $('#home');
  if (hero) {
    // explicit start values: GSAP must not sample the entrance animation mid-flight
    gsap.fromTo('.hero-grid', { yPercent: 0, opacity: 1 }, { yPercent: -9, opacity: 0.1, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 25%', scrub: true } });
  }

  // Section headings: a clipped slide-up
  $$('.sec-head h2').forEach((h) => {
    gsap.fromTo(h, { clipPath: 'inset(0 0 100% 0)', y: 30 }, { clipPath: 'inset(0 0 -10% 0)', y: 0, ease: 'power3.out', duration: 1, scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
  });

  // Experience: cards swing up out of depth as the timeline glows towards them
  const tl = $('#timeline');
  if (tl) {
    gsap.set(tl, { perspective: 1200 });
    $$('.timeline > li').forEach((li) => {
      const card = $('.what', li), when = $('.when', li);
      gsap.fromTo(card, { rotateX: 16, z: -150, opacity: 0.15, transformOrigin: '50% 100%' }, {
        rotateX: 0, z: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: li, start: 'top 92%', end: 'top 50%', scrub: 0.6 },
      });
      gsap.fromTo(when, { x: -30, opacity: 0 }, { x: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 92%', end: 'top 60%', scrub: 0.6 } });
      ST.create({ trigger: li, start: 'top 62%', toggleClass: { targets: li, className: 'lit' } });
    });
  }

  gsap.from('.edu article', { y: 40, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.edu', start: 'top 82%', once: true } });
  const j = $('.journey');
  if (j) gsap.from('.journey li', { y: 24, opacity: 0, stagger: 0.14, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: j, start: 'top 85%', once: true } });

  window.addEventListener('load', () => ST.refresh());
}

// Perspective tilt with depth layers and a moving highlight on the open-source project cards.
export function initTilt() {
  if (!finePointer || reduceMotion) return;
  $$('[data-tilt]').forEach((card) => {
    const glare = document.createElement('i');
    glare.className = 'glare'; glare.setAttribute('aria-hidden', 'true');
    card.append(glare);
    let raf = 0;
    card.addEventListener('pointerenter', () => {
      // hand the transform over from the scroll-reveal to the tilt once the reveal has played
      if (card.classList.contains('reveal')) { if (!card.classList.contains('in')) return; card.classList.remove('reveal'); }
      card.classList.add('tilting');
    });
    card.addEventListener('pointermove', (e) => {
      if (!card.classList.contains('tilting')) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((px - 0.5) * 12).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - py) * 10).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
    });
    card.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
      card.classList.remove('tilting');
    });
  });
}
