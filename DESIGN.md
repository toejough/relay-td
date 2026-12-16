# Relay · Design intent and research roadmap

**Can a small neural network constitute a game, learn to challenge its player, and eventually discover forms of play neither author explicitly programmed?** Tower defense is our first testbed.

Relay's long-term direction is a co-evolving neural roguelike. The game evolves threats. The player evolves technology. The director decides how closely the opportunities fit the threats. The interesting moment is when the player sees a relationship, improvises a response, and changes what the opponent tries next.

**For a fresh session** read the commitments below, [what ships today](DISCOVERY.md) and the [roadmap](#roadmap). The commitments record player feedback. The architecture is a direction. The sampling formula, examples and milestone order are proposals to test. A design example is never evidence that a feature shipped.

## Commitments and the reasons behind them

- **Keep the game in the weights.** The compiler can encode rules. At runtime the browser supplies input, timing, storage, generic inference and rendering. Purchases, legality, adaptation, offers and outcomes belong in the model. Keep live play local and portable, without an external LLM or simulation service.
- **Reward adaptation through consequences.** Early play was too easy. A close finish is satisfying when earned. A director that forces every player toward the same remaining lives erases the value of good play. Players who read a change and respond well should survive longer. Poor responses must be allowed to lose. Never award a hidden bonus for switching strategies or punish a player for ignoring an unavailable option.
- **Offer help without giving away the answer.** An explicit hint felt too obvious. Change which tools appear and where they can be used. A tower with the same configuration must behave consistently across difficulties. Do not quietly weaken a good purchase or counter it retroactively.
- **Start with one comprehensible decision.** Place Basic, see it fire, protect the core. Split cards confused players because placement and upgrades shared a gesture and effects such as Impact were unclear. Keep those decisions separate. Show what a purchase does, its cost, range, strength and timing before commitment. Keep generated effects readable without opening a manual.
- **Make change observable.** Losing sites at launch came as a surprise. Preserve Easy's open sites. Introduce restrictions gradually, display expiry and warn before consequential changes. Keep the continuous drag preview, red cancellation, quiet cooldown rings and visible beams. Players need to see what just happened to infer why.
- **Bound complexity.** Let temporary conditions replace one another. Preserve acquired technology and communicate changes before they take effect. An endless run should remain legible.

## What exists today

Discovery runs one compiled, sparse recurrent ReLU network. [board.mjs](board.mjs) defines the three current tower types and movement lanes. [compile.mjs](compile.mjs) encodes gameplay, including a finite upgrade catalog, seeded discoveries, tower histories, performance pressure and planning requests. [cell.js](cell.js) runs inference, writes designated coefficients and evaluates model-requested trials on copies. [view.js](view.js) handles interaction and display.

The model estimates familiarity from actions and outcomes. A clean wave alone cannot tell us whether the player understood the threat. Current planning compares the board with a prospective Basic purchase and tests some Normal sites. In-run weight changes reset with the match. Seeded tests exist. Persistent opponents, portable match recordings, general component synthesis and autonomous evolution remain open work.

## Target architecture

Four cooperating roles guide the simulation. They can be identifiable parts of one network. Separate models or services are unnecessary.

```text
                     Player behavior
                            |
                      Player model
                       /         \
             Enemy generator    Tool generator
                       \         /
                      Game director <---- trial outcomes
                            |                   ^
                     Simulation network --------+
                            |
                       HTML canvas
```

| Role | Question it answers |
| --- | --- |
| Player model | What does the player favor? How often and how quickly do they respond when it stops working? Track opportunities, affordability and exposure alongside choices. Separate current strength from adaptability. |
| Enemy generator | Which formations, relationships, mutations and route changes could challenge this defense within health, speed and complexity budgets? |
| Tool generator | Which towers, mutations, sites, resources or information could the player legally use? Generate multiple possibilities before ranking them. |
| Game director | Which pairing creates an understandable decision at this difficulty? Evaluate pressure, response diversity, novelty and agency together. |
| Simulation network | What actually happens? Use the same rules for imagined futures and committed play. Isolate trial state, random streams, rewards and mutable weights. |

Fixed weights protect fundamental rules, costs, bounds and permitted writes. Recurrent state holds the world. Generated weights could express particular towers, enemies and terrain. Plastic weights could retain experience. A hypernetwork that emits bounded circuits is a research option. Keep the opponent's long-term memory separate from temporary match advantages.

## Difficulty has several independent controls

Discovery cadence is already part of play. The opportunity policies below describe the intended direction. Earlier notes called the fourth mode Expert. Its current name is Extreme.

| Mode | Discovery pace | Proposed opportunity policy |
| --- | --- | --- |
| Easy | Every third wave after the opening | Strong complementary counters, all sites, detailed forecasts and time to experiment |
| Normal | Every second wave | A useful mix of responses and plausible alternatives, with some favorable sites |
| Hard | Every wave after the opening | Sample uniformly from legal options. Leave synergy discovery to the player |
| Extreme | Warned discoveries during waves | Random options under tighter constraints, scarce sites and faster adaptation |

Keep pressure, discovery cadence and assistance independently tunable. Forecast detail, rerolls and response time are possible controls. Even minimal previews must tell the truth about committed rules.

**Example.** Against tightly grouped regenerating runners, Easy might offer an area attack that suppresses healing and a site covering three bends. Normal might offer chain damage, range and slowing across several sites. Hard might offer storage, transfer and adjacency effects that work together if the player recognizes the combination. Never label the best move.

### A testable director experiment

1. Freeze a planning snapshot. Generate candidate threats and legal, affordable response sets. Include continuing the current strategy and spending the same budget differently.
2. Run matched futures on copies. Score survival, leaks, remaining resources and how many genuinely different responses work. Track how much the player could have inferred from visible information.
3. Estimate **adaptation advantage** as the expected outcome of an informed response minus that of continuing the existing strategy. Compare equal resources and the same threat. An informed policy sees only information the player could see. An omniscient search estimates an upper bound.
4. Reject obvious forced losses and runaway interactions. Fall back to a known playable alternative when confidence is low. A short search cannot prove winnability. Avoid maximizing the gap alone, since that can produce a single obscure mandatory move.
5. Commit before the player spends. Let the chosen defense determine the outcome. Learn from the result for future decisions.

For a legal option or bundle with estimated usefulness U, try sampling with **P(i) ∝ exp(β Uᵢ)**. Positive β favors useful offers. At zero, sampling is uniform among eligible candidates. Compare against a simpler experiment sampling from the top 10% on Easy and top half on Normal. These cutoffs are hypotheses. Evaluate bundles because two individually weak tools can be powerful together. Keep scoring and selection in weights, using a bounded approximation if needed.

## A vocabulary for invention

The goal is to move from selecting named abilities to combining operations and eventually discovering useful circuits. Examples below illustrate the design space. Adding every example as a hardcoded unlock would miss the experiment.

| System | Building blocks worth exploring |
| --- | --- |
| Towers | Target selection, beam or pulse delivery, cone or ring geometry, damage over time, burst timing, charge, marks, cooperation, scaling, heat and minimum range |
| Upgrades | Generate branches from existing weights, combat history, neighbors, recent enemies, resources, difficulty and seed. Identical starters can diverge |
| Enemy ecology | Shelter, scouting, healing, sharing, sacrifice, splitting and dispersal. A caravan could protect its rear or a group could scatter near Splash |
| Placement | Offer sites as resources. Evaluate coverage across bends, neighbor synergy and future routes. Explore elevation, relocation, expansion, bridges, sacrifice and terraforming |
| Geography and objectives | Branching and converging paths, multiple entrances or cores, line of sight, escorts, hazards and timed goals |
| Economy and environment | Energy grids, batteries, investment, scarcity, optional risks, rewards, research, weather, temporary rules, forecast detail and emergency powers |

**A concrete test of emergence.** Give the player a death trigger, a store, a transfer link and a spatial discharge. Can they build a tower that harvests energy from kills and fires through its neighbors without a named rule for that combination? Can the opponent learn to deny it fuel? Can another player understand the interaction by watching it?

Other probes include consecutive hits building momentum, idle cycles charging bursts, neighboring towers synchronizing, and marks passing to nearby targets on death. Require a finite energy or activation budget, deterministic simultaneous resolution, bounded feedback and a readable preview. Preserve ancestry so a surprising behavior can be reproduced and explained.

## Roadmap

Recommended order, subject to playtest evidence. Keep interpretability and player agency visible throughout.

| Phase | Milestone | Evidence worth keeping |
| --- | --- | --- |
| 1 · Active | Refine Discovery and identify the state, outputs and writable rows for each role | First-time players can explain purchases and react to changes without a winning hint |
| 2 · Proposed next | Deterministic match recordings, then optional persistent local opponents | Record model version, initial opponent weights, seed and tick-indexed inputs. Reproduce state and weight changes exactly. Reset, fork and compare a learned opponent with a fresh one |
| 3 | Expand paired trials and build a headless evolutionary laboratory | Co-evolve attackers, defenders, directors, geographers and technology generators. Keep diverse discoveries, failed cases and replayable comparisons on held-out seeds |
| 4 | Compose tower and enemy circuits | Players can discover an effective interaction absent from the named catalog. Verify conservation, termination and understandable effects |
| 5 | Generate geography and environmental mechanics | Routes remain valid and multiple viable construction strategies survive changes |
| 6 | Share opponent lineages | Name, export, import and fork a small versioned collection of weights. Reproduce a friend's opponent locally |
| 7 · Research | Discover new mechanics and eventually explore changes to learning rules | Replay a novel, useful behavior, explain its ancestry and establish that it survives independent playtests |

**Why replay first?** Once an opponent remembers previous matches, a seed alone cannot explain a loss. Preserve the starting weights before making learning persistent. A useful first experiment is to replay one encounter, change one purchase and inspect the difference. An optional inspector could expose activations, changed connections, rejected futures and lineage without giving tactical hints during play.

Use [compare.mjs](compare.mjs) as a baseline. Its purchase policies have different capabilities. A stronger shopping script beating Basic alone does not isolate adaptation. Compare equally capable fixed and responsive strategies on matched starts, keep tuning seeds separate, and report survival curves, lives, offer diversity and failure cases. Verify comprehension and enjoyment with people.

## Keeping context across sessions

When direction changes, record the decision, its reason, and what evidence would change it. Keep shipped behavior in [DISCOVERY.md](DISCOVERY.md), update this roadmap when priorities change, and keep [README.md](README.md) short. Preserve the distinction between a player request, an agreed principle and a proposed experiment. If code and intent diverge, describe both before deciding which to change.
