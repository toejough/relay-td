# Relay • Evolution

## Design brief

Build a game where the player evolves technology and the opponent evolves threats. Discovery should come from interactions the player can see and exploit. Never highlight a winning purchase or secretly buff a suggested choice. Let the defense that actually survives determine the result.

## Progression plan • next release

**The first wave teaches the whole starting game.** The player places a Basic tower, watches it shoot, earns gold and protects the core. Every subsequent discovery should make sense in light of something the player has seen. The game itself is the tutorial. No separate tutorial campaign or required reading.

This plan supersedes the opening draft and split-card interaction described in [the current build](#playable-implementation--evolution). The current build remains the baseline for comparison. The schedule below is the agreed direction. Specific examples, placement lifetimes, refund rates and timing thresholds are proposals to playtest.

### Start with one decision

- Begin with one visible route, one ordinary enemy, one Basic tower, gold and lives. Every legal site is available. The first question is “Where should I build?”
- Show the cost, range preview, incoming enemies and core. Keep locked systems off the board. No component names, draft, upgrade tree, special traits, pressure score or research menu on the opening screen.
- Let the player build during combat from the start. A restriction on building is itself a mechanic and must be introduced visibly before it applies. Never remove an occupied site or silently change a purchased tower.

### Difficulty controls the pace of discovery

For planning, one level means one wave. Count the opening wave as the first wave of practice. The first new rule arrives after the first interval. All modes can eventually reach the same mechanical depth.

| Mode | Cadence | First introductions | What the player practices |
| --- | --- | --- | --- |
| Easy | One new mechanic every 3 waves | 4, 7, 10 | React, try alternatives, master a rule |
| Normal | One every 2 waves | 3, 5, 7 | Anticipate the next wave |
| Hard | One every wave after the opener | 2, 3, 4 | Plan ahead and improvise |
| Extreme | Introductions during combat | First warned event during wave 1, after the player sees ordinary combat | Adapt in real time |

Start Extreme with one warned change per wave. Test that pace before adding more. Use **Extreme** for the planned fourth mode. **Expert** is the current build's label.

A new mechanic is a rule the player has to learn. More enemies, higher HP or a new combination of familiar effects need not count. A second route, a first upgrade, a new targeting rule or expiring sites each spend a discovery slot. Count introductions across all systems together. Never introduce armor, a new tower and a placement restriction in the same slot.

Keep cadence predictable. The model chooses *which* rule arrives, using the board, difficulty, seed and evidence of understanding. Practice waves vary familiar situations without adding a new rule. Keep offer quality, enemy budgets and information separate from cadence so each can be tested independently.

### How the director chooses a discovery

1. Record what happened, including tower usage, overkill, clusters hit, breaches, placement changes, and which options the player could afford and actually see.
2. At a discovery slot, filter the component catalog by prerequisites, legal routes, available responses and remaining complexity. For example, introduce a second tower before requiring cooperation between towers.
3. Estimate familiarity from experimentation, successful responses, improved results and interactions with older mechanics. Ignoring an unaffordable option or choosing another viable strategy is not evidence of confusion. Treat this estimate as uncertain, local to the run and distinct from survival pressure.
4. Simulate candidates against unchanged and responsive defenses under equal resources. Prefer changes that reward a decision the player can actually make. If an existing mechanic is poorly understood, choose a related discovery or a fresh application of it before layering on an unrelated system. If nothing is safe, reinforce a familiar rule and record the skipped slot. Never accumulate a backlog of surprise changes.
5. Commit the event, show its cause and effect, then let players observe it. Keep the opponent from immediately canceling their response. On practice waves, use the existing adaptation system only within the unlocked rules.

### Tower evolution and communication

Buying and upgrading are separate actions. Buying places a familiar tower. Selecting an owned tower opens that tower's history and upgrade choices. Let towers develop different branches through use, even when they started with the same chassis. Keep the underlying weight composition available for inspection.

| Observed behavior | Possible discovery | Explanation shown before purchase |
| --- | --- | --- |
| A Sniper repeatedly overkills targets | Piercing | Excess damage continues to the next enemy in line. |
| A Basic tower often fires into groups | Fork | Each shot can branch to a second nearby enemy. |
| A Splash tower fights beside other towers | Resonance | A nearby tower can repeat the pulse. |

Show a short name, full price, exact numerical effect, activation condition, duration and trade-off where relevant. Preview what changes and what stays. A generated name may summarize a composition. The description must be computable from its actual parameters. For example, “Overcharged Sniper · 100 gold. Deals 25 damage every 3 ticks at range 5. Deals 8 extra damage below 100 gold.” For the existing Core Impact effect, say “Adds 4 damage to every target hit.” Never require an expanded glossary to understand a purchase.

Introduce each rule with one short explanation and a visible change. For example, “Armor appeared. Shells absorb 3 damage from each volley.” Show the shell and blocked damage. Explain the rule without naming a winning counter. Keep a reviewable discovery log. Only claim a cause supported by the recorded events.

### Placement and advance warning

These are tuning hypotheses for **after** placement limits unlock. Easy keeps construction and upgrades available throughout combat. Preserve ordinary build-anywhere play until a placement rule is explicitly introduced.

| Mode | Sites | Build and upgrade | Relocation proposal |
| --- | --- | --- | --- |
| Easy | Abundant, persistent | Anytime | Full refund |
| Normal | Moderate, persist several waves | Anytime | Partial refund |
| Hard | Limited, last through the offered wave | Anytime | Limited moves |
| Extreme | Scarce, planning phase only once introduced | Planning phase after warning | Expensive moves |

Show site lifetime before selection, with a countdown ring and text such as “Closes at launch.” Keep a closed marker visible. Existing towers remain. In Extreme, never require a mid-wave build when construction is locked. Offer a usable intervention, allow advance preparation, or reject the event.

For a mid-wave route change, draw the forming bridge and show a countdown **before** an enemy can take it. Apply changes prospectively. Never teleport enemies past built defenses. Pause freezes warnings. Give a minimum real-time reaction window even at 3× speed. Simulate the warning and activation as part of the committed wave, including any effects on targeting and budgets.

### Keep endless play understandable

Track active rules separately from historical discoveries. Budget the number of simultaneous decisions, dependencies, exceptions and overlapping warnings. At capacity, replace, specialize, combine or retire familiar environmental or enemy rules. Explain what leaves as well as what arrives. Keep bought abilities intact and reserve room for their interactions. A combination that demands a genuinely new response consumes a discovery slot. Calibrate the cap through playtests instead of assuming an arbitrary number.

### Illustrative Normal run

This is one possible trace, never a scripted unlock tree.

| Waves | Discovery | Practice |
| --- | --- | --- |
| 1–2 | Basic tower and ordinary enemies | Experiment with placement |
| 3–4 | Fast enemies | Compare path coverage |
| 5–6 | First tower-specific upgrade | Observe its effect |
| 7–8 | A second route | Redistribute defenses |
| 9–10 | Armor | Reuse existing technology |
| 11–12 | Another tower type | Compare roles |
| 13–14 | Adjacency effects | Discover combinations |
| 15 onward | Enemy cooperation | Respond using familiar tools |

### Implementation order and acceptance checks

| Stage | Work | Evidence before moving on |
| --- | --- | --- |
| 1. Opening and pacing | Add model state for known rules, practice intervals, discovery slots and seed. Gate existing systems behind unlocks. | Replay the first ten waves in each mode. Verify the table, one shared introduction budget, and no locked behavior leaking into forecasts or combat. |
| 2. Tower progression | Separate placement from upgrades. Record per-tower history, generate legal branches and render exact effects. | Two identical towers with different histories can receive different branches. A first-time player can explain a purchase without opening help. |
| 3. Director | Add familiarity evidence, prerequisites, counterfactual trials, assistance distributions and safe fallbacks. | Hold resources constant. Check different histories produce plausible choices, identical seeds and actions replay, and ignoring an unavailable option has no penalty. |
| 4. Space and time | Add visible site lifetimes, relocation rules and Extreme event warnings. | Test on touch and desktop, at 1× and 3×, paused and resumed. No silent disappearing sites, retroactive effects or unreachable responses. |
| 5. Endless balance | Add complexity accounting, replacement and retirement. Compare responsive and fixed strategies on held-out seeds. | Inspect wave 100 and longer traces for bounded active rules, preserved purchases and readable changes. Report win or survival differences separately from human comprehension tests. |

Keep scheduling, eligibility, causal history, costs, mutations and event resolution in model weights and recurrent state. The browser displays the resulting state, supplies input and runs generic inference. Retain the current modes as regression fixtures while developing the new progression.

## Supporting design

### Assistance as a distribution

Easy should draw from the strongest legal counters and locations. Normal should mix effectiveness with surprise. Hard should sample legal choices independently of usefulness. Extreme can add scarcity, less scouting and stronger opposition. A continuous variant samples with probability proportional to exp(beta × utility). Zero beta gives uniform draws, and larger beta favors strong options. Guarantee legal actions, a valid route, honest costs and readable telegraphs. Random play need not guarantee a win.

### Architecture

The fixed simulation owns reachability, resources, cooldowns, targeting, victory, loss and numerical bounds. A recurrent player model estimates vulnerabilities. An opponent generator composes formations and updates a bounded set of mutable weights. A technology generator combines compatible modules. A director evaluates candidate futures and controls how offers are distributed. These are responsibilities that may share one sparse neural graph. A generic runtime can evaluate copies and apply writes only to designated coefficients. Generated weights must never change validators or the learning rule. Keep the renderer and input adapter outside the simulation. No external model or training service.

### Component catalog and research directions

| System | Building blocks and combinations |
| --- | --- |
| Towers | Lead, nearest, strongest, clustered or fast targeting. Projectile, chain, beam, pulse, cone, field or ring delivery. Burst, charge, echo, accumulating damage, heat, recharge or minimum range. |
| Technology | Combine triggers with payloads. Link neighbors, relay energy, store damage, mark enemies, share capacity or trigger effects on kills. Bound feedback and define simultaneous resolution. |
| Enemy ecology | Attraction, repulsion, acceleration, drift, teleport, shields, healing, sharing, death effects, mutation and bounded splitting. A caravan shares health, a hydra divides remaining health, a shepherd clusters allies. |
| Space | Branches, moving entrances, bridges, shortcuts, elevated pads, footprints, line of sight, expansion, relocation, sacrificing sites and terraforming. |
| Economy | Bounties, rerolls, banking, energy grids, batteries, heat, investments, research, component rewards and optional risk. |
| Environment | Weather, visibility, gravity, time dilation, day and night cycles, temporary modifiers and terrain conductivity. |
| Goals | Multiple cores, escorts, survival timers, optional objectives, active powers and emergency interventions. |
| Information | Vary preview detail and forecast confidence without misrepresenting committed mechanics. |

Possible discoveries include a charged pulse repeated by a neighbor, a mark transferred down a chain, or a tower powered by nearby deaths. These are experiments, not promises of emergence. Compositions should be bounded by a cost ledger and measured in simulation because effects can multiply. Explicitly test for runaway loops, degenerate offers, forced losses, deterministic replay and adaptation that merely cancels player skill.

### Evaluation

Keep tuning seeds separate from holdouts. Compare identical starts, resources and placements. Track survival, remaining lives, diversity, offer usefulness and the difference between informed and uninformed play. Test both immediate outcomes and long-run effects. A director optimized exclusively for player losses will learn to remove agency. Prioritize meaningful choices and novelty within a difficulty band.

The catalog describes the design space. The next release follows the progression plan above. The notes below document the existing playable subset.

## Playable implementation • Evolution

Open index.html and choose Evolution. It is an endless run with a fresh draft before each wave. The old Endless and Classic modes remain available. The browser sends one seed for each run. Pick difficulty before purchasing or redrawing.

| Setting | Candidate battles for the player | Redraw | Construction |
| --- | --- | --- | --- |
| Easy | Best of three sampled pairs for each chassis | Once free | Up to three open sites |
| Normal | Best of three in one seeded pool, two unranked draws | Once for 20 gold | Up to three |
| Hard | Unranked seeded draw for every pool | Once for 40 gold | Up to three |
| Expert | Same random draws with additional enemy pressure | None | Up to two |

The three pools interleave locations across the map. Each samples a starting rank among vacant sites and a component, with two alternative ranks spaced around the pool. The director releases the chosen sites to all cards. You may mix a card and a different open site. Sites expire at launch. Occupied sites persist. A full pool offers a component without a fresh site. Every draw is bounded and reproducible, with a finite 64-seed opening space.

Each card carries a chassis and a module. A new tower gets both. An upgrade keeps the old chassis and adds the selected module at the existing tower's normal upgrade price. Modules stack and the installed list records the result. Each trigger can connect to each payload, giving nine modules and 27 initial tower combinations.

| Trigger | Condition | Multiplier |
| --- | --- | --- |
| Core | Always | 1 |
| Link | Another tower within Manhattan distance three | 2 |
| Surge | Less than 100 gold at the attack tick | 2 |

| Payload | Per unit of active trigger |
| --- | --- |
| Impact | Four extra damage per target |
| Flak | Ten extra damage against fast enemies |
| Mint | One gold per volley with at least one target |

### Which weights change

The compiler emits one sparse graph. Its fixed paths enforce purchases, map geometry, targeting, timing, memory, price limits and safe write destinations. Each simulation owns a private copy of just the writable rows. The runtime copies designated outputs into 418 actual synapses after inference. Each of 30 pads has a three-by-three trigger-to-payload weight matrix. Each of 74 enemy slots has two defensive coefficients. A reset zeroes them. Learning is local to the run, with a hand-authored update rule and no gradient training.

Enemy plate blocks up to four damage per tick. Pack can recover up to three damage from a surviving hit when another unit is within two path positions. Both can combine with the earlier variants. Progress memory, previous traits, difficulty, the tower distribution, recent breaches and a seeded draw inform the proposed defense. Two variants move one point between plate and pack where legal. Each variant faces the current board and a copy with a prospective purchase. The graph scores the improvement a player could achieve, penalizes effortless survival and adjusts pressure by difficulty. At a bound the variants can coincide. The result is locked before shopping. Redrawing leaves enemy defenses and the next wave's random stream alone.

The player-side search runs up to nine additional copies, each testing a single prospective purchase against the committed formation. If the candidate cannot be built, it tries an affordable upgrade where possible. Surviving lives dominate the score, then enemy progress and small gold thresholds. An early defeat scores zero. A tie keeps the earlier draw. No simulated expense, mutation or reward leaks into the live board. A projected winner is the best sampled single move for that pool. It cannot anticipate all multi-purchase combinations.

### Scope and verification

This release implements bounded online weight generation in a single recurrent network. Reproduction, terrain editing, player-built arbitrary feedback graphs, persistent cross-run learning, unrestricted evolution of the learning rule and the other catalog ideas above are research directions. No external inference service is used.

Run `node compile.mjs`, `node test.mjs` and `node evolution.mjs`. The latter plays seeded runs, replays Easy forecasts, tests redraw limits, checks all three payloads and activation conditions, verifies both enemy defenses, and tests isolation and full-board upgrades. Its ten-wave cutoff is a smoke test rather than a survival limit.
