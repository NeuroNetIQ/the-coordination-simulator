# First Coordination Simulator Launch Readiness Checklist

Public route: `/simulator/first-coordination`

This checklist is the release gate for the public educational simulator. Mark each item with the date, reviewer, and evidence link before launch.

## 1. Public Access

- [ ] Direct unauthenticated visit to `/simulator/first-coordination` returns HTTP 200.
- [ ] First-time visitor sees the simulator title, introductory copy, `What You Are Watching`, `The Thesis`, and a start/play control.
- [ ] No login, sign-in redirect, account creation, payment prompt, dashboard, workspace, project selector, cookie consent dependency, or local storage dependency blocks use.
- [ ] Page source/runtime imports do not call Supabase, auth, session, private NeuraLoom state, external AI runtimes, multiplayer services, blockchain APIs, or database clients.
- [ ] The route works when third-party analytics and tracking URLs are blocked.

Evidence:

- Playwright spec: `tests/e2e/first-coordination.acceptance.spec.ts`
- Reviewer:
- Date:

## 2. Requirement Acceptance Coverage

- [ ] Default experience shows the complete sequence: nodes → edges → coordination → hierarchy → civilisation → distributed intelligence/inversion.
- [ ] Civilisation stage includes prerequisite or recap context so it does not appear as an unexplained jump.
- [ ] Distributed intelligence is framed as transforming or reducing dependency on prior hierarchy, not as unrelated decoration.
- [ ] Educational copy includes the required ideas: communication creates edges, edges move information, information improves survival, hierarchy forms when one node controls information, and distributed cognition emerges when intelligence spreads.
- [ ] Public page avoids software/code-generation phrasing in the visitor-facing simulator content.

Evidence:

- E2E progression test pass:
- Content review:
- Reviewer:
- Date:

## 3. Simulation Correctness and Boundaries

- [ ] Deterministic initialization from seed is verified for agents, food, danger, and preset settings.
- [ ] Population lower bound is 3 and upper bound is 50; invalid URL/query values are clamped or ignored safely.
- [ ] Population change behavior during a run is explained in the UI, including whether changes apply immediately or on reset.
- [ ] Zero communication range and zero trust produce no false coordination edges.
- [ ] Maximum communication range and maximum trust remain bounded and do not crash or produce invalid metric values.
- [ ] Hunger loss, energy loss, food consumption, danger damage, shelter effects, memory expiration, trust changes, and edge decay stay within documented ranges.
- [ ] Dead agents stop moving, stop consuming resources, stop initiating communication, and are excluded from active metrics according to the documented rule.
- [ ] Network density uses `actual_edges / (n * (n - 1) / 2)` for living agents and returns 0 when fewer than two agents are alive.
- [ ] Hierarchy Index safely returns 0 when there are no edges.
- [ ] Distribution Index, Collective Intelligence, and Civilisation Stability remain deterministic and bounded from 0 to 100 where applicable.

Evidence:

- Unit test pass:
- E2E boundary test pass:
- Reviewer:
- Date:

## 4. Presets and Scenario Arcs

- [ ] `Three Isolated Nodes` starts with low/no coordination and a readable isolated-node state.
- [ ] `The First Leader` shows centrality beginning to concentrate after useful information sharing.
- [ ] `The Pyramid Rises` produces visibly stronger hierarchy than distributed presets.
- [ ] `Trust Collapse` demonstrates fragmentation under low trust or pressure.
- [ ] `Distributed Tribe` demonstrates dense peer-to-peer coordination with lower dominance.
- [ ] `The Great Inversion` uses high AI/tool access, communication, trust, and decentralisation pressure to show higher distributed problem-solving, lower hierarchy dependency, and improved resilience under danger.
- [ ] Each preset sets population, resources, danger, trust, memory, communication, leadership, cooperation, decentralisation, AI/tool access, seed, and scenario label.
- [ ] Each preset produces a recognizable visual arc within the first minute.

Evidence:

- Preset review:
- E2E hierarchy/distribution tests:
- Reviewer:
- Date:

## 5. Failure Pressure and Resilience

- [ ] Centralized, hierarchical, and distributed modes produce distinct resilience tradeoffs under high danger/scarcity.
- [ ] Fragmentation appears when trust collapses or danger/scarcity overwhelms the network.
- [ ] The interpretation panel explains why a run stabilized, centralized, distributed, or fragmented.
- [ ] Stability and collective intelligence metrics remain numerically stable during failure conditions.

Evidence:

- E2E failure-pressure test:
- Reviewer:
- Date:

## 6. Canvas, Performance, and Reliability

- [ ] Canvas renderer handles device pixel ratio and resizing without blurring or layout breakage.
- [ ] `requestAnimationFrame` loop runs at 30–60 FPS with fixed simulation ticks.
- [ ] React metric updates are throttled to approximately 4–10 times per second.
- [ ] Pausing stops continuous simulation updates; Step advances deterministically while paused.
- [ ] Unmounting/route changes clean up animation frames, resize listeners, pointer listeners, and timers.
- [ ] Renderer failure or unavailable Canvas 2D context shows a friendly fallback with Reset rather than a blank page.
- [ ] Simulation remains usable when clipboard, native share, and file download APIs are unavailable; failures show non-blocking messages.
- [ ] Performance remains acceptable on desktop and tablet with 50 agents and all overlays enabled.

Suggested bounds:

- [ ] Main-thread long tasks do not make controls feel unresponsive.
- [ ] No sustained memory growth after repeated reset/start/preset cycles.
- [ ] No uncaught exceptions in the browser console during normal flows.

Evidence:

- Performance profile:
- Fallback test:
- Reviewer:
- Date:

## 7. Accessibility and Responsive Usability

- [ ] Buttons, sliders, preset controls, overlays, and reset/start/step actions are keyboard-operable.
- [ ] Slider controls have accessible labels and concise helper text.
- [ ] Core thesis and current interpretation are available as text outside the canvas.
- [ ] Contrast is readable on the dark cinematic design, including gold/cyan/red/green accents.
- [ ] Reduced-motion preference is respected where practical, with pause/step controls available.
- [ ] Page remains usable at 360px width and on tablet layouts.
- [ ] Focus states are visible and logical.
- [ ] Canvas has an accessible label or adjacent text alternative explaining the core visualization.

Evidence:

- Keyboard-only test:
- 360px mobile test:
- Reduced-motion test:
- Accessibility review:
- Reviewer:
- Date:

## 8. Security, Privacy, and Local Isolation

- [ ] Query string settings, malformed seeds, and out-of-range slider values cannot inject HTML/script into the page.
- [ ] Result summary, share URL, and JSON download escape or serialize user-controllable values safely.
- [ ] No personal information is requested or required.
- [ ] No authentication/session/local token keys are written to localStorage or sessionStorage.
- [ ] State is visitor-local and does not leak across tabs, browsers, visitors, or private application state.
- [ ] The simulator works with analytics blocked and does not depend on third-party tracking.
- [ ] Downloaded JSON contains only scenario settings, seed, metrics timeline/final metrics, final serializable state, and interpretation intended for V2 compatibility.

Evidence:

- Injection test:
- Storage isolation test:
- Privacy review:
- Security review:
- Reviewer:
- Date:

## 9. Cross-Browser Release Gate

Run the E2E suite and manual smoke checks in the supported modern browser set.

- [ ] Chromium: public route, start, reset, preset, canvas, metrics, share/copy/download fallback.
- [ ] Firefox: public route, start, reset, preset, canvas, metrics, share/copy/download fallback.
- [ ] WebKit/Safari-equivalent: public route, start, reset, preset, canvas, metrics, share/copy/download fallback.
- [ ] Mobile viewport 360px: content readable, controls reachable, no horizontal layout trap.
- [ ] Tablet viewport: canvas and panels remain balanced and usable.

Evidence:

- CI or local Playwright report:
- Manual Safari/device notes:
- Reviewer:
- Date:

## 10. Launch Sign-Off

Launch requires all critical items above to be checked or have an approved written exception.

- Product/content reviewer:
- Engineering reviewer:
- Accessibility reviewer:
- Security/privacy reviewer:
- Final launch approver:
- Launch date:
- Approved exceptions:
