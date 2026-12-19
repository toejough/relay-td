# Relay roadmap

**Now · Can evolved targeting finish a real Duel?** All eight extended matches were still open at round 60. Changing storage order also changed some outcomes. The controller stays in the lab. [Experiment and results](DESIGN.md#evolving-local-targeting)

**Next · Memory → messages → movement.** Test one new freedom at a time. The larger [atom discovery tracker](#atom-discovery-tracker) below keeps all 26 decisions visible.

**Goal ·** Discover strategies and technologies that players can understand, combine and counter. Keep gameplay in model weights. Preserve player orders, fair observation, accounted resources, physical travel, simultaneous resolution, deterministic replay and bounded execution.

## Current work

- [x] **A01 · Lab** Evolve targeting inputs, connections and weights. Three training seeds produced distinct policies. Mutable wiring has no clear advantage over fixed wiring yet.
- [ ] **A01 · Investigate** Replay stalled full games against live and fixed-wiring controls. Isolate the first difference after slot shuffling. Report unresolved matches separately from draws.
- [ ] **A02 · Memory** Give each unit one writable register. Clear it mid-replay to reveal what the unit remembered.
- [ ] **A03 · Messages** Send one bounded signal per hop. Shuffle its content without cutting the link. Does coordination break?
- [ ] **A04 · Movement** Let units choose when to advance, wait or retreat within their orders. Look for regrouping and escorts.

**Before promotion** require mirrored held-out matches, a replay showing what caused the behavior, a credible counter and a human playtest. The [live game](DISCOVERY.md#duel) retains its original targeting rules.

## One path through the design notes

The stage references connect [Duel](DESIGN.md#duel-milestones) and [Discovery](DESIGN.md#discovery-milestones). Later stages describe research goals. Small experiments can run earlier.

| Stage | What changes for the player | Evidence to advance |
| --- | --- | --- |
| Live · D1–D3c, 1–3a | Duel has physical builders, shared parts, reversible refits and radio. Attacker and Defender have private preparation, Iris, Echo and a shared economy. | Keep testing the opening, orders, tech choices, combat readability and victory on mobile. |
| Active · D3c, 4a | A purchased Neuron can change a decision through evolved wiring. | Resolve the targeting questions above. Audit role exceptions, ordering and upkeep. |
| Next experiments · D3c–D3e, 4b–4c | Placement wires a team. Discover useful recipes and engineer reversible builds. | Test memory, communication and movement. Separately test one obstruction, one detector and one surface for signals and shields. |
| D4–D6, 3a–3b | Face varied opponents. Intelligence, opportunity quality and economic advantage can vary independently. | Play archived opponents, test learned messages at scale and price parts by measured value. Archive diverse viable solutions with MAP-Elites. |
| D7, 2–3a.5, 6 | Watch, challenge, take over, inspect, fork and share persistent opponents. | [Shadow defenders](DESIGN.md#shadow-defenders) and the [playable lab](DESIGN.md#playable-evolutionary-lab) reproduce the same match and counterfactuals from one replay. |
| D8, 4c | Discover technologies, save favorites and understand what each branch unlocks. | Show two useful combinations from shared primitives, each with readable costs, ancestry and counterplay. |
| D9, 5a–5c | Explore generated paths, terrain, economies, risks and optional objectives. | Test solvability, adaptation, recovery and pacing on unseen worlds. |
| D10, 7 | Co-evolving players and designers discover mechanics across generations. | Reproduce a novel behavior, its counter and its reuse in another lineage. |

## Parallel work

- **Playability and explainability** · Keep the first turn simple. Separate discovery from fitting. Use the [Observatory](DESIGN.md#observatory) to explain choices with replay interventions. Record [human feedback](DESIGN.md#recurring-human-playtests) separately from simulations.
- **Runtime** · Compact delivery shipped. Benchmark conditional execution, workers, batching, integer and Wasm SIMD against deterministic reference results, mobile startup and large armies. [Execution plan](DESIGN.md#neural-execution-infrastructure)
- **Player model and director** · Test persistent observations, Echo autoplay, adaptive offers and victory forecasts without leaking private plans. Revalidate difficulty after policy or economy changes. [Director](DESIGN.md#player-model-and-adaptive-director) · [Equilibrium](DESIGN.md#competitive-equilibrium-and-player-difficulty)
- **Physical atoms and economics** · Compare energy pricing with 32 points. Test whether [the same operations](DESIGN.md#smallest-useful-vocabulary) can produce radio, radar, shielding and logistics. Preserve quick builds.
- **Parked · Frontier F1–F6** · Keep [open-world prototypes](DESIGN.md#frontier-milestones-parked) available for research. Duel remains the player-facing path.

[All parallel research questions](DESIGN.md#parallel-research-tracks) · [Design history and evidence](DESIGN.md#roadmap)

## Atom discovery tracker

Track each decision separately, even when several belong to one purchasable part. **Lab** means we can vary at least part of it offline. **Next** marks the three proposed intelligence experiments, in order. **Open** preserves a candidate for investigation without committing to ship it. Move a row to **Live** only when the shipped model can make the decision, link evidence and retain any remaining restriction. The live baseline is [the Duel compiler](duel-network.mjs). The examples are tests of what might emerge, never required behaviors.

### Intelligence and coordination

| ID · status | What we prescribe today | Freedom to test and evidence to look for |
| --- | --- | --- |
| A01 · Lab | Mobiles first, slot ties, wounded-target preference and allied damage reservations tied to neuron levels | [Evolve local scoring](DESIGN.md#evolving-local-targeting). Still limited to ten inputs, three hidden neurons and equipment gates. Resolve slot sensitivity and full-board stalls before promotion. |
| A02 · Next 1 | One occupied-site record, prescribed capture and delivery, 64 extra steps of retention per Memory level | Let a circuit write, retain and read one register. Clear it in a replay to test tracking or target persistence. Preserve source and age. |
| A03 · Next 2 | Shared observations and shot commitments have predefined meanings | Let a unit encode, forward or ignore one bounded message per hop. Shuffle payloads while retaining links to test learned coordination. |
| A04 · Next 3 | Scripted waiting and retreat, two travel speeds, limited automatic orders | Give both agents equivalent legal orders. Evolve advance, hold, return and speed choices within player instructions. Test regrouping under fire. |
| A05 · Open | Either endpoint can create a two-way link. Site order favors a tower when choosing the component. Sharing is instantaneous. | Separate transmission, reception, attenuation and delay. Cut a relay and look for rerouting or a courier. |
| A06 · Open | Two Neurons and upgraded Radio on one connected unit grant a targeting service across the network | Meter computation, queue requests and return bounded results. Look for specialists or redundant processing when a hub dies. |
| A07 · Open | Sight reveals a disk. Sensing and communication have separate fixed range rules. | Combine emission, reflection, detection and elapsed time. Compare passive sight, radar and narrow laser links behind one obstruction. Keep map knowledge, sight and contact distinct. |
| A08 · Open | Local circuits inherit a shared design and cannot change their weights during combat | Evolve bounded local learning rules. Freeze updates on replay to separate adaptation from recurrent memory. |
| A09 · Open | No general choice of cooperative roles beyond the available orders and services | Combine observations, signals and local actions. Test escort, sacrifice, scouting or dispersal by removing one partner. |

### Bodies, weapons and work

| ID · status | What we prescribe today | Freedom to test and evidence to look for |
| --- | --- | --- |
| A10 · Open | Direct damage to one target at radius three. Laser appearance has no physical effect. | Vary release, direction, aperture, propagation and coupling. Compare concentrated fire with pulses and area coverage. |
| A11 · Open | Fixed volley timing and damage increments | Store and release charge with throughput, leakage and heat limits. Look for bursts, synchronized shots or momentum. |
| A12 · Open | Armor adds four HP | Let a surface absorb, redirect or pass flux using integrity or stored energy. Can flanking and exhaustion counter different shields? |
| A13 · Open | Work and return disable firing | Share time or power across motion, fire and work. Test whether covering a vulnerable builder remains valuable. |
| A14 · Open | Drive selects mobility and bodies use separate road and site slots | Experiment with impulse, anchoring and deployment cost. Can one design choose to stop and become a fixture? Preserve legal occupancy. |
| A15 · Open | Triggered effects and transfers lack general wiring | Connect local events to bounded stores, transfers and releases. Try harvesting or inherited marks without free energy or infinite loops. |
| A16 · Open | Mining is a switch. A deposit pays six once per side per round. | Vary extraction rate, storage and transport. Test whether miners benefit from escorts or suppliers. |
| A17 · Open | Production is a linked permission with prescribed deployment points | Spend local work and material to assemble and launch. Test mobile factories and forward supply chains. |
| A18 · Open | Construction is a switch with prescribed work location and completion | Allocate work over time or across builders. Interrupt a build and verify material accounting, physical arrival and the player's chosen destination. |
| A19 · Open | Repair and refit have prescribed service eligibility and costs | Reuse transfer and transformation for restoring integrity or replacing parts. Compare field support with returning to base. |
| A20 · Open | Generator and battery purchases affect a side-wide pool | Localize generation, storage, transfer capacity and loss. Sever a supply line and check conservation. |

### Economy, player policy and the designer

These decisions belong to player policies or offline designer search. A local unit cannot rewrite its own price, grant itself resources or change the map rules.

| ID · status | What we prescribe today | Freedom to test and evidence to look for |
| --- | --- | --- |
| A21 · Open | 32 design points. Armor and Gun cap at five, Drive, Sight, Radio, Memory and Neurons at two, industry parts at one. | Compare continuous costs and diminishing returns under equal resources. Separate device limits from balance choices. |
| A22 · Lab | Flat body costs, mobile-only upkeep and restricted part prices | Repeat [pricing](DESIGN.md#pricing-experiment) and [maintenance](DESIGN.md#maintenance-evidence) sweeps as policies improve. Compare charging for use, idle capacity and upkeep. |
| A23 · Lab | The [macro trainer](duel-train.mjs) adjusts 18 coefficients within fixed features, role preferences and a greedy allocation loop | Evolve observations, action sequences, investment and placement. Measure whether different viable openings survive against archived opponents. |
| A24 · Open | Preset starter builds and a seeded 15-node binary tree with three steps and automatic part swaps | Generate branches from useful circuit dependencies and observed performance. Preserve stable offers, visible costs, reversible fitting and favorite recipes. |
| A25 · Open | Fixed switchback, sites, deposits and route access | Search over placement, elevation, obstructions, bridges, hazards and branching routes in isolated maps. Compare coverage and counterplay with the familiar board. |
| A26 · Open | Presets constrain economic grants and available opportunities | Let the director evaluate legal tool and site offers against shadow players. Keep intelligence separate from economic difficulty and respect private information. |

For each change, record the control, allowed mutations, compute and resource budgets, mirrored held-out results, unfinished games, a replay or intervention and any human feedback. Keep [invariants](DESIGN.md#constitution-and-freedom-to-discover) explicit. Alternative objectives and environments belong in [separate experiments](DESIGN.md#a-vocabulary-for-invention).
