# Naveen Vashist — Portfolio

Personal portfolio of Naveen Vashist, AI/ML Engineer (LLM agents, MCP, OAuth 2.0).

Live: https://naveenvashist27.github.io/portfolio/

[![Portfolio home page: name, role, a 3D neural network around the portrait and headline stats](assets/preview.jpg)](https://naveenvashist27.github.io/portfolio/)

## The experience
1. **Cinematic intro** — a pure black screen, a single spark of light, then **NAVEEN VASHIST** appears letter by letter as real extruded 3D type (Three.js `TextGeometry`, metallic material, environment reflections, rim lights, a travelling light sweep, shadows, a slow camera dolly) inside a particle environment with depth-of-field dust, linked glowing nodes and light shafts. *Enter experience* dissolves the letters into particles and flies the camera into the site.
2. **Hero** — your photo inside a rotating 3D neural network (edges carry light pulses; nodes and edges react to the cursor) with a gyroscope of rings.
3. **About** — a rotating neural lattice that turns with scroll. **Skills** — an interactive 3D constellation linked to the inspector below. **Contact** — a particle galaxy. **Experience** — depth timeline (GSAP ScrollTrigger). **Projects** — perspective-tilt cards with depth layers and a moving highlight.

One fixed WebGL canvas renders every section into its own region of the page (viewport + scissor), so the whole site uses a single WebGL context after the intro's is released.

## Behaviour and safety nets
- **Skip intro** button, `Esc`, or press `Enter`/scroll/swipe to enter. Returning visitors (within 14 days) skip it automatically; *Replay intro* in the footer, or `?intro` in the URL, brings it back.
- `prefers-reduced-motion`: no intro, no animation loops (3D scenes render still frames).
- **No WebGL / slow load (9 s)**: a CSS-only 3D letter reveal replaces the intro and the 3D slots hide; the rest of the site is unchanged.
- The page behind the intro is `inert` until the visitor enters. A black screen with a pulsing dot is shown while assets load.
- Mobile: fewer particles, lower pixel ratio, no shadows.

## Stack
Plain HTML, CSS and ES modules, **no build step**. Libraries are vendored in `vendor/`:
three.js r188 (tree-shaken bundle, ~157 KB gzipped), GSAP + ScrollTrigger, and a 8 KB typeface JSON generated from Space Grotesk Bold. See `vendor/README.md`.

## Structure
- `index.html` — all content, importless; intro markup; 3D slots
- `style.css` — design tokens (black, silver, electric cyan, deep blue), layout, intro, 3D layer
- `js/main.js` — entry; decides intro vs. straight to site
- `js/gl/intro.js` — the cinematic intro; `js/gl/engine.js` — shared renderer + views; `js/gl/views/*` — hero, about, skills, contact, background; `js/gl/shared.js` — shaders and helpers
- `js/motion.js` — GSAP/ScrollTrigger and card tilt; `nav.js`, `reveal.js`, `pipeline.js`, `showcase.js`, `skills.js`, `cursor.js`, `contact.js`, `hero.js`
- `assets/` — portrait, favicon, 3D typeface; `Naveen_Vashist_Resume.pdf`

## Run locally
ES modules need an HTTP server:

```
python -m http.server 8000
```
then open http://localhost:8000/ (add `?intro` to force the intro, `?nointro` to skip it).

## Deploy
Push to `main`; GitHub Pages serves it at `/portfolio/`. All paths are relative.
