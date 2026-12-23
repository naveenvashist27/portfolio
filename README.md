# Naveen Vashist — Portfolio

Personal portfolio of Naveen Vashist, AI/ML Engineer (LLM agents, MCP, OAuth 2.0).

Live: https://naveenvashist27.github.io/portfolio/

## Stack
Plain HTML, CSS and JavaScript (ES modules). **No dependencies and no build step**, so it deploys as-is on GitHub Pages. Fonts (Inter, JetBrains Mono, Space Grotesk) load from Google Fonts.

## Highlights
- Canvas knowledge-graph hero with the real portrait, orbiting labels and pointer parallax
- Interactive pipeline: follow an AI action (request, LLM, MCP, authorization, human approval, audit) or a document workflow; hover for the purpose, click for details
- Project showcase with an architecture diagram per production project, and a bento grid of open-source projects with live demo links
- Skill map with an inspector that shows what each technology is and which projects use it
- Loader, scroll progress, sliding nav indicator, scroll reveals, magnetic buttons and cursor follower
- Respects `prefers-reduced-motion`; custom cursor only on fine pointers; the native cursor is never hidden

## Structure
- `index.html` — all content and semantic markup
- `style.css` — design tokens and responsive layout
- `js/main.js` — entry point; loads the modules below, each isolated so one failure cannot break the page
  - `loader.js`, `nav.js`, `reveal.js`, `hero.js`, `network.js` (canvas), `pipeline.js`, `showcase.js`, `skills.js`, `cursor.js`, `contact.js`, `util.js`
- `assets/` — portrait and favicon
- `Naveen_Vashist_Resume.pdf` — downloadable résumé

## Run locally
ES modules need an HTTP server (opening `index.html` from the file system will not load them):

```
python -m http.server 8000
```
then open http://localhost:8000/

## Deploy
Push to `main`; GitHub Pages (Settings → Pages → Deploy from branch → `main` / root) serves it at `/portfolio/`. All paths are relative, so no base-path configuration is needed.

## Updating content
Edit the text in `index.html`. Pipeline steps live in `js/pipeline.js`; each skill's description is its `data-d` attribute in `index.html`. Replace the PDF when the résumé changes.
