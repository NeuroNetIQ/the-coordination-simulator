# First Coordination Simulator launch readiness

Route: `/simulator/first-coordination`  
Experience type: public, browser-only educational simulator  
Runtime dependencies: Next.js App Router, React, TypeScript, Tailwind, Canvas 2D, deterministic frontend simulation loop

## 1. Purpose and public promise

The First Coordination Simulator is a public companion experience for the trilogy site. It demonstrates the thesis that isolated nodes become connected by communication edges; those edges move information; information improves survival; repeated coordination can concentrate authority; concentrated authority can accumulate into institutions and civilisation; and distributed cognition begins an inversion when intelligence spreads across the network rather than remaining dependent on a single centre.

The simulator is intentionally not a research-grade civilisation model. It is a deterministic, replayable educational model designed to make a conceptual sequence visible within roughly one minute.

## 2. Stage order

The approved stage order is:

1. **Nodes** — agents begin as isolated survival units with limited knowledge.
2. **Edges** — nearby agents communicate and form relationship links when trust and range allow it.
3. **Coordination** — useful information travels across edges, letting agents find food, avoid danger, and preserve energy.
4. **Hierarchy** — a coordinator emerges when one node holds or routes a disproportionate share of the group information.
5. **Civilisation** — durable coordination patterns create roles, shelters, builders, elders, and institutional nodes.
6. **Distributed intelligence** — high trust, memory, communication, decentralisation pressure, and tool access spread cognition across many nodes, reducing dependency on one dominant centre.

The visual journey should always preserve this order even when a preset begins closer to one stage. Presets may accelerate or suppress stages, but labels and interpretation copy must explain which stage is active and what caused the transition.

## 3. Emergence rules

The implementation should treat the following as launch-stable rules:

- **Edges emerge** when living agents are within communication range and trust is high enough for information exchange.
- **Edges decay** when agents move apart, trust falls, or danger/scarcity interrupts communication.
- **Coordination emerges** when communicated memory improves survival outcomes, such as agents moving toward known food or away from known danger.
- **Hierarchy emerges** when the highest-degree living node has a large share of all active edges. This is centrality dominance, not moral value.
- **Civilisation emerges** when the group sustains survival, memory, role differentiation, shelter use, and institution count over time.
- **Distributed intelligence emerges** when useful information is broadly shared, network density and trust remain high, and no single node dominates the graph.
- **Fragmentation emerges** when trust collapses, deaths rise, danger overwhelms memory, or scarcity causes the graph to break into weakly connected pieces.

Hierarchy, civilisation, and distributed intelligence must be described as tradeoffs. Hierarchy can accelerate decisions and preserve knowledge, but creates dependency and fragility. Distributed cognition can improve resilience and peer-to-peer problem solving, but requires trust, communication capacity, and shared memory.

## 4. Safe parameter bounds

All user-provided settings, URL settings, and preset settings must be clamped before use. Recommended launch bounds:

| Parameter | Safe range | Notes |
| --- | ---: | --- |
| Population | 3–50 | Population changes during a live run should be documented as reset-required or applied deterministically. |
| Resource abundance | 0–100 | Converts to deterministic food count and replenishment pressure. |
| Danger level | 0–100 | Converts to deterministic danger-zone count, radius, and damage pressure. |
| Communication range | 40–260 canvas units | Prevents all-to-all communication at tiny maps and prevents no-op ranges. |
| Trust | 0–100 | Stored internally as 0–1 where appropriate. |
| Memory depth | 1–30 discoveries | Expired memory should be removed deterministically. |
| Intelligence variance | 0–100 | Controls spread around the default intelligence value. |
| Leadership bias | 0–100 | Raises probability that central agents become coordinators. |
| Cooperation bias | 0–100 | Raises sharing and trust recovery probability. |
| Decentralisation pressure | 0–100 | Penalizes excessive central dominance and encourages peer links. |
| AI/tool access | 0–100 | Improves discovery sharing, planning, and distributed resilience without invoking external AI services. |
| Seed | non-empty string, length-limited | Malformed or empty seeds should normalize to a documented default seed. |

Runtime values must remain bounded:

- Hunger: `0–100`, where higher values mean greater need.
- Energy: `0–100`, where lower values reduce movement and resilience.
- Trust: `0–1` internally or `0–100` in UI, never below/above bounds.
- Edge strength: `0–1`.
- Centrality: `0–1` or `0–100` depending on display, documented at conversion boundaries.
- Metrics displayed as percentages should be clamped to `0–100`.

Dead agents must be excluded from active survival and network calculations. They must not move, consume resources, initiate communication, or create new edges.

## 5. Metric formulas

Metric formulas are approximate educational indicators. They must be deterministic, bounded, and documented in code comments near the implementation.

### Survival rate

`survival_rate = living_agents / total_agents * 100`

Return `0` when there are no agents.

### Average hunger

`average_hunger = mean(hunger of living agents)`

Return `0` when no agents are living.

### Average trust

`average_trust = mean(trust values across living agents or active edges)`

Display as `0–100`; internal storage may be `0–1`.

### Communication edges

Count active edges between living agents where edge strength is above the visible/active threshold.

### Network density

`possible_edges = n * (n - 1) / 2`, where `n` is living agents.  
`network_density = actual_edges / possible_edges`

Return `0` when fewer than two agents are living.

### Hierarchy Index

`hierarchy_index = max_node_degree / total_edges * 100`

Return `0` when `total_edges` is `0`. This approximates centrality dominance: how much of the network routes through one node.

### Distribution Index

`distribution_index = network_density * average_trust_normalized * (1 - hierarchy_index_normalized) * 100`

This rewards dense trust and penalizes dependency on a single dominant node.

### Coordinator centrality

`coordinator_centrality = max_node_degree / max_possible_degree * 100`

Return `0` when fewer than two agents are living.

### Collective Intelligence Score

Recommended weighted formula:

`collective_intelligence = clamp01(0.25 * survival + 0.20 * shared_memory + 0.20 * network_density + 0.15 * average_energy + 0.10 * discoveries + 0.10 * tool_access_effect - fragmentation_penalty) * 100`

Where all terms are normalized to `0–1` before weighting.

### Civilisation Stability Score

Recommended weighted formula:

`civilisation_stability = clamp01(0.20 * survival + 0.15 * average_trust + 0.15 * network_density + 0.15 * institution_factor + 0.10 * energy + 0.10 * food_security + 0.10 * distribution_index_normalized - 0.10 * excess_hierarchy - 0.10 * danger_death_pressure - fragmentation_penalty) * 100`

This score should remain interpretable rather than academically exact. It exists to support the visible comparison between pyramid dependency and mesh resilience.

## 6. Privacy and data isolation

V1 must remain local and anonymous:

- No authentication is required.
- No account, project, workspace, payment, or dashboard dependency is required.
- No Supabase, database, private NeuraLoom state, or external AI runtime is required.
- Simulation state is generated in the browser from settings and seed.
- Share URLs may encode settings and seed, but must not include personal data.
- Copy summary and download JSON are user-triggered browser actions only.
- If optional analytics are added later, telemetry must be privacy-safe, aggregate-only, non-blocking, and must not capture agent selections, generated seeds as identifiers, clipboard contents, or downloaded result payloads.

## 7. Fallback behavior

The simulator should fail gracefully:

- Canvas initialization error: show a readable fallback panel with Reset and explanatory text.
- Simulation tick error: pause the loop, show a non-blocking error message, and allow Reset.
- Unsupported clipboard API: show a non-blocking message and keep the simulation running.
- Unsupported file download path: show a non-blocking message and keep the simulation running.
- Malformed URL settings: ignore invalid fields, clamp known fields, and continue with defaults.
- Pointer interaction unavailable: controls remain keyboard-operable and the canvas remains viewable.
- Reduced-motion preference: avoid unnecessary animated flourishes outside the canvas and allow Pause/Step operation.

No fallback may redirect to login or hide the educational thesis.

## 8. Accessibility notes

Launch accessibility requirements:

- Buttons and sliders have visible labels and keyboard focus states.
- Controls are keyboard-operable without relying on drag-only interactions.
- The core thesis is present as text outside the canvas.
- Stage title and explanation are readable without color alone.
- Contrast remains high on the dark cinematic background.
- Metrics include labels, units, and helper text.
- Reduced-motion users can pause the simulation and step deterministically.
- Canvas-only information is mirrored by selected-agent panels, metrics, and stage interpretation text.

## 9. Browser and device support

Target support:

- Current stable Chrome, Edge, Firefox, and Safari.
- Desktop and tablet layouts are primary.
- Mobile must not break; controls may stack vertically and the canvas may reduce height.
- Device pixel ratio handling must keep the canvas crisp without excessive memory allocation.
- Resize and unmount cleanup must remove animation frames and event listeners.

## 10. QA evidence and automated coverage summary

Before launch, attach or summarize evidence for:

- Deterministic initialization from identical seed and settings.
- Different seeds producing different but valid worlds.
- Correct spawning of agents, food, danger, shelter, and resource clusters.
- Hunger and energy loss over fixed ticks.
- Movement toward known food.
- Avoidance of known danger.
- Dead agents excluded from motion, consumption, communication, and active metrics.
- Edge formation, strengthening, weakening, and decay.
- Safe network density when living agents are fewer than two.
- Safe Hierarchy Index when total edges are zero.
- Distribution Index rising in dense low-dominance networks.
- Hierarchy Index rising under central dominance.
- Presets loading all relevant settings.
- Pause, Play, Step, Reset, Seeded Run, Random Scenario.
- Slider clamping for out-of-range values.
- Malformed seed and URL setting recovery.
- Clipboard, share URL, and download failure behavior.
- Canvas cleanup on unmount.
- Public route access without authentication.
- Absence of Supabase/auth/session imports in simulator route and simulator modules.

Automated tests should be linked from the launch issue or release notes. Manual QA may be summarized with browser, device, date, tester, and pass/fail notes.

## 11. Operational launch checklist

| Check | Owner | Status |
| --- | --- | --- |
| `/simulator/first-coordination` returns HTTP 200 in production-like environment | Engineering | Pending |
| Page loads for anonymous visitor in private/incognito browser | Engineering | Pending |
| No auth, Supabase, session, database, payment, dashboard, or workspace calls are imported or invoked | Engineering | Pending |
| Start, Pause/Play, Step, Reset, Seeded Run, Random Scenario work | QA | Pending |
| All presets display recognizable visual arcs within the first minute | QA | Pending |
| Mobile layout does not block controls or hide thesis text | QA | Pending |
| Tablet layout keeps canvas and interpretation readable | QA | Pending |
| Keyboard navigation covers buttons, sliders, and core controls | QA | Pending |
| Reduced-motion preference reviewed; Pause/Step available | QA | Pending |
| Canvas resize and unmount cleanup verified | Engineering | Pending |
| Clipboard unavailable fallback verified | QA | Pending |
| Download unavailable fallback verified | QA | Pending |
| Malformed URL settings do not crash the page | QA | Pending |
| Performance maintains target 30–60 FPS simulation loop on representative hardware | Engineering | Pending |
| React metric updates limited to low-frequency cadence to avoid excessive re-rendering | Engineering | Pending |
| Security review confirms no private state, credentials, or personal data collection | Security/Engineering | Pending |
| Public copy reviewed for neutral framing and no software/code-generation language on the page | Editorial | Pending |

## 12. Known limits

- The model is conceptual and educational, not a scientific civilisation simulator.
- Metrics are approximate indicators designed for interpretability.
- Canvas visuals are not a substitute for the textual thesis and metric explanations.
- Presets are tuned for recognizable arcs, not empirical prediction.
- V1 has no persistence; exported JSON and share URLs are user-controlled artifacts.
- Tool/AI access is simulated as a local parameter. It does not call an external AI service.

## 13. Maintenance guidance

- Keep simulation logic separate from UI and canvas rendering.
- Keep metric formulas documented near code and mirrored in this document when they change.
- Add tests for every new parameter bound, role, stage transition, and preset.
- Preserve deterministic seed behavior across refactors unless a versioned migration is documented.
- Do not introduce authentication, database dependency, private workspace state, or external AI calls into the public route.
- Treat new browser APIs as optional and provide non-blocking fallbacks.
- Review public copy whenever visual stages or metric definitions change.
