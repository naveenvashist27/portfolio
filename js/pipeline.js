import { $, $$, reduceMotion } from './util.js';

// Both flows are simplified from real work (see index.html: Experience + Projects).
const FLOWS = {
  agent: {
    note: '// Simplified from the AI agent workspace and MCP connectors I build at BizfyLabs.',
    steps: [
      { k: 'REQ', t: 'User request', p: 'A person asks the agent for something in plain language.',
        d: 'Everything starts with intent: for example "draft a reply to this email". The request is tied to an authenticated user so every later step knows whose data is involved.' },
      { k: 'LLM', t: 'LLM reasoning', p: 'The model plans and chooses which tool to call.',
        d: 'Using tool / function calling, the model returns a structured request naming a tool and its arguments. It never touches your data directly; it only asks.' },
      { k: 'MCP', t: 'MCP tool call', p: 'The request reaches an MCP server in a standard format.',
        d: 'Model Context Protocol gives assistants one consistent way to discover and call tools, such as Google Workspace, Microsoft 365 or SEO/AEO platform tools.' },
      { k: 'AUTH', t: 'Authorize & validate', p: 'The server checks who is asking and what they may do.',
        d: 'OAuth 2.0 tokens or API keys identify the caller, permissions are enforced on the server, inputs are validated (Zod) and per-key rate limits apply.' },
      { k: 'OK?', t: 'Human approval', p: 'Actions that change data wait for an explicit yes.',
        d: 'Human-in-the-loop confirmation means no AI action modifies user data without approval. Run controls, including a Stop action, keep users in charge.' },
      { k: 'RUN', t: 'Execute & audit', p: 'The tool runs and the result flows back to the model.',
        d: 'The result is returned to the agent so it can answer. Failed or expired calls are handled gracefully, and what happened can be traced afterwards.' },
    ],
  },
  doc: {
    note: '// Simplified from DocXIntel, the AI document management and workflow platform.',
    steps: [
      { k: 'DOC', t: 'Document in', p: 'A document enters the system.',
        d: 'A document is uploaded and a workflow run is started from a reusable template, guarded by start and publish checks.' },
      { k: 'AI', t: 'AI analysis', p: 'AI analyses the document.',
        d: 'The platform manages AI-analysed documents, so the review that follows is informed by what the analysis found.' },
      { k: 'FSM', t: 'Workflow engine', p: 'A state machine routes the run step by step.',
        d: 'State machine, executors and routing handle the full run lifecycle: start, advance, retry and cancel, with server-side permission checks at every transition.' },
      { k: 'REV', t: 'Review decision', p: 'Reviewers approve, reject or request changes.',
        d: 'Multi-step review and approval, with explicit paths for approval, rejection and request-changes, plus recovery when something goes wrong.' },
      { k: 'LOG', t: 'Events & audit', p: 'Every transition is published and recorded.',
        d: 'Event publishing and a complete audit trail record who did what and when.' },
      { k: 'API', t: 'Agent-facing API', p: 'AI agents can drive the same workflows.',
        d: 'An agent-facing API lets AI agents work with document workflows, under the same permission checks as people.' },
    ],
  },
};

export function initPipeline() {
  const flowEl = $('#flow');
  const readout = $('#labReadout');
  const note = $('#labNote');
  const play = $('#labPlay');
  const tabs = $$('.seg button');
  if (!flowEl) return;

  let key = 'agent';
  let idx = 0;
  let playing = !reduceMotion;
  let pinned = false;
  let timer = 0;

  const build = () => {
    const { steps } = FLOWS[key];
    flowEl.innerHTML = '';
    steps.forEach((s, i) => {
      if (i) { const l = document.createElement('span'); l.className = 'link'; l.setAttribute('aria-hidden', 'true'); flowEl.append(l); }
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'node';
      b.innerHTML = `<span class="orb">${s.k}</span><span class="lbl"></span><span class="tip" role="tooltip"></span>`;
      $('.lbl', b).textContent = s.t;
      $('.tip', b).textContent = s.p;
      b.setAttribute('aria-label', `Step ${i + 1}: ${s.t}. ${s.p}`);
      b.addEventListener('mouseenter', () => pause());
      b.addEventListener('mouseleave', () => { if (!pinned) resume(); });
      b.addEventListener('focus', () => { pause(); show(i); });
      b.addEventListener('click', () => { pinned = true; show(i); pause(); });
      flowEl.append(b);
    });
    note.textContent = FLOWS[key].note;
    show(0);
  };

  const show = (i) => {
    idx = i;
    const { steps } = FLOWS[key];
    $$('.node', flowEl).forEach((n, j) => { n.classList.toggle('on', j === i); n.classList.toggle('done', j < i); });
    $$('.link', flowEl).forEach((l, j) => l.classList.toggle('lit', j < i));
    const s = steps[i];
    readout.innerHTML = '<span class="step mono"></span><h4></h4><p></p>';
    $('.step', readout).textContent = `${String(i + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}`;
    $('h4', readout).textContent = s.t;
    $('p', readout).textContent = s.d;
  };

  const advance = () => show((idx + 1) % FLOWS[key].steps.length);
  const resume = () => { clearInterval(timer); if (playing && !pinned) timer = setInterval(advance, 2400); };
  const pause = () => clearInterval(timer);

  const setPlaying = (on) => {
    playing = on; pinned = false;
    play.setAttribute('aria-pressed', on);
    play.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation');
    play.textContent = on ? '❚❚' : '▶';
    on ? resume() : pause();
  };
  play.addEventListener('click', () => setPlaying(!playing));
  if (!playing) { play.setAttribute('aria-pressed', 'false'); play.textContent = '▶'; }

  tabs.forEach((t) => t.addEventListener('click', () => {
    key = t.dataset.flow; pinned = false;
    tabs.forEach((x) => x.setAttribute('aria-selected', x === t));
    build(); resume();
  }));

  // only animate while visible
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { e.isIntersecting ? resume() : pause(); }, { threshold: 0.25 }).observe(flowEl);
  }
  build();
  // reduced motion: show every link lit on the last step so the whole path is visible
  if (reduceMotion) show(0);
}
