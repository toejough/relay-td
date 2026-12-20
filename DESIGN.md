# Relay · Design intent and research roadmap

> Define the smallest set of understandable, fair and inviolable principles. Give the neural network the largest possible space of meaningful decisions within those principles. Let competition discover the strategies, let evolution discover the technologies, and let play determine their value.

[Atom discovery tracker](ROADMAP.md#atom-discovery-tracker) · [Unified roadmap](ROADMAP.md)

## Player-designed blueprint sandbox

**Playable Sandbox.** Let the player invent a unit, field it, observe the consequences and reuse the design. Keep published Duel as a reference. Earlier price searches measured specific policies and scenarios. A transparent linear economy is the sandbox starting point. Defer calibration and specialized opponent training.

- Quick placement commits funded orders on release. Show the card cost, path and destination. Tap a Mob to queue or drag a unit to redirect. Select a marker and tap a destination as an alternative. Correcting a pending destination keeps its source, equipment, reservation and queue order. Undo restores the prior planning state, including references between units, until Start wave. Editing saved designs stays independent of board Undo.
- A starter Tower on either side equips Movement instead of Attack while traveling, then swaps back. Both stages cost 9. It travels with 2 HP and cannot shoot until arrival. The same transfer is available for relocation when both original stages still match. Other designs keep their explicit stages. Unfunded trips need player input. Customize opens the two-stage editor before placement, with the stationary starter Tower available for manual funding.
- Show the current component values, cost, energy remaining and next purchase before confirmation. Starting energy and income per round are adjustable, with unused energy carried forward.
- All six capabilities are removable. An entity needs at least one equipped slot. Equip for 1 energy with zero allocated power. Yellow indicates an inactive slot. Each additional point costs 1. Reducing a level to zero returns its power and leaves the slot installed. Unequip returns the slot plus its remaining power. Keep the slot flag in library designs, orders, travel and arrival snapshots. Older designs infer ownership from positive levels.
- A Mob costs 10. Power Movement from 1 to 10 for 9 more and save Roadrunner for free. Each new copy costs 19. The starting Core has 14 points, five slots, 11 HP and an equipped value of 19. Removing all starting Armor frees 11 and leaves 1 HP if undamaged.
- A blueprint preserves both equipment snapshots of a planned or completed journey, including inactive slots. Save the live transit configuration and its arrival plan while traveling. After successful arrival, pair the retained departure configuration with current equipment. Exclude damage, cooldowns, targets, map coordinates and source identity. A two-stage card always asks for a destination and uses the compiled journey invoice. Single-stage legacy designs keep their stored configuration. Never infer missing stages. Add arrival stage explicitly copies the current draft into independent transit and arrival configurations. Keep both stage tabs visible with their equipment values while scrolling. Require powered transit before saving both together. Live units expose current equipment separately from Edit journey. Search, sort, filter, rename, duplicate, save as a copy or delete. Pin to the deck. Designing and saving are free. Existing purchases keep their snapshots. Keep all Sandbox equipment separate from Duel.
- Keep costs, unlocks, legality and simulated outcomes in model weights. Presentation, names and local storage belong in the client. A mixed queue and speed ten need per-order data, bounded movement and correct timing through bends. Current Duel uses a shared runner recipe, speed one or two and cooldown ticks. Preserve its replay controls.

[Sandbox circuits](sandbox-network.mjs) share the sparse ReLU compiler with Duel. [Simulation](sandbox.js) keeps individual order snapshots, fixed-point positions and a 20-step clock per simulated second. The compiled circuits price purchases and changes, check attributes, rank targets, advance movement and accumulate fire cadence. The client schedules calls, measures geometry, stores state and resolves the ordered list of targets. Reuse Duel's outcome, balance and opponent planning networks. The rival starts with basic recipes and plans from the previous board. It cannot design units or use the player's library yet.

First-play defaults are 40 energy and 15 income, adjustable from 0 to 100 for both sides. The core comes with the board. Positive integer attribute limits are 100 armor, 50 attack power, 15 reach, 20 shots per second and 10 movement. Any unit can have zero movement. Strategic is zero or one. All levels can reach zero. Travel requires powered Movement. These are provisional sandbox bounds. Check [the model tests](sandbox.test.mjs) before changing cadence, spatial precision or compiler thresholds.

Future investigations include blueprint ancestry, sharing and evolution. For general opponents, evaluate actions from component and price inputs across varied games and hold out unseen designs. Revisit learned component pricing only when it supports player experimentation.

### Refundable equipment

**Price the current configuration.** Charge the sum of allocated levels plus one per owned slot. [Compiled circuits](sandbox-network.mjs) distinguish absent from equipped at zero and guard activation, pricing and refunds. The UI may prepare a temporary empty draft. No empty unit can enter play. Identical loadouts have the same value whether purchased from a saved design or edited later. Apply pays or refunds the difference. A zero-cost swap works with no banked energy.

**Effects require power.** Each entity has one intrinsic HP plus Armor. Shooting requires positive Attack power, Reach and Shots/sec together. A missing component suppresses target ranking, including the first shot, so unarmed standoffs can return to planning. Tracking uses a one-tile contact distance without Reach. Only powered Strategic counts toward survival and spawning. An inactive-only configuration costs 1 and can be a stationary obstacle with 1 HP. Watch for cheap blocker strategies during playtesting.

**Reading the editor.** Show equipped but inactive controls in yellow with a zero value. A warning should diminish as the player meets a requirement. For required Movement, highlight the full Equip button, then just the + button and the inactive zero, then neither. Keep the surrounding row neutral and the cost readable throughout. Compare Start → In transit and then In transit → On arrival. Show signed green increases and red decreases relative to the preceding stage. Back preserves both drafts until confirmation. Every energy transfer must visibly balance. Show signed equip and power changes together whenever both change. Match the sum to the bank and any arrival reserve or refund. Separate actual deltas from optional actions and unmet requirements. Leave unchanged rows plain. The receipt reports the net energy due and any refund on arrival. Avoid a second list of changes.

**Reserve for arrival.** Fund the higher of travel and arrival values once. Recompute on retarget. On success reconcile to the arrival value. On a failed refit or loss of a specific target reconcile to the current equipment. Removing Movement manually cancels the destination, shown before Apply. A lost source returns each waiting unit’s current committed amount once. Destroyed deployed equipment pays nothing. Neither the gross history of purchases nor accumulated unlock fees enter a refund.

**Safety conditions.** The [runtime](sandbox.js) supplies dependency and tile observations to the refit circuit. Preserve missing HP and refuse lethal reductions. Protect the last Strategic and require reassignment of queued launches before removing a source. A waiting unit must be able to move. On the field, stop on a free tile before removing all Movement. The compiled model checks prices and refit conditions. The client still manages order replacement, source references, validation and UI state.

**Open question.** Selling starting Armor can fund an early rush. Both sides have the same equipment prices, but the frozen purchasing policy does not explore refits. Playtest that decision before interpreting win rates.

### One blueprint and Strategic objectives

**Sandbox rules.** Tower, Mob and Core are starter recipes in the same editor. New designs start empty. Load older saved designs with Strategic zero. Names have no effect on simulation.

- Every purchase travels from a deployed Strategic unit. See [orders](#orders-on-any-unit) for how zero-Movement designs pay for travel.
- Strategic is a one-point objective flag. The starting unit retains its 13 combat points plus Strategic. Equip Strategic for 1 and allocate 1 to activate it. Saving is free. Copies pay for Strategic and its unlock too.
- Resolve damage together, cancel orders whose sources died, remove casualties, then count living Strategic units including surviving reserves. Either side loses at zero and simultaneous elimination draws. Display counts and summed objective HP. The rival planner receives aggregate objective damage through the existing policy inputs. It still buys basic designs.
- Advance ranks enemy objectives by squared physical distance. A unit can shoot through a divider. The travel field uses connected tiles. Any enemy in range can draw fire, including a stationary one.

### Strategic spawn sources

**Sandbox rules.** Each deployed Strategic unit is both an objective and a spawn source for its owner. Strategic costs one point plus one unlock. A forward source can shorten reinforcement travel and a moving source can carry its queue forward. Every order keeps a source until release.

- The deck automatically selects the only source. With multiple sources the player chooses a numbered unit. The order preview can override the source once. Dropping on a friendly gold ring offers Follow. Tapping a unit still edits it. A queue card identifies its source by number and name. Each order references its own source object. Blueprint names, deck selection and map coordinates can change without retargeting it.
- A new or upgraded Strategic unit on the map is immediately eligible. Queued orders cannot spawn. The [source circuit](sandbox-network.mjs) checks deployment, health and Strategic. The client checks team membership. Both sides use the same rules. When given several eligible sources the rival favors the furthest along the route, breaking ties by purchase order. Its current basic purchasing policy rarely has that choice.
- Keep a shared team clock. The first release occurs at wave start. Further slots are ten steps apart at 20 steps per second. Copy the source’s current physical coordinates, current tile and unfinished edge at release. Detach immediately. A unit launched before lethal damage on the same step survives independently.
- After simultaneous damage, cancel each unreleased order whose source died. Return its current committed value exactly once. Keep other slots unchanged. Resolve objective loss after those cancellations. The refund remains visible through planning.
- [Simulation checks](sandbox.test.mjs) cover duplicate names, eligibility, both seats, mobile launches on and off the route, multiple sources, cancellation and last-objective defeat. [Browser checks](sandbox.browser.cjs) cover deck selection, drag targeting, tap-to-edit and visible attribution. Test independent production rates only if playtesting suggests that position alone is insufficient.

### Orders on any unit

**Playable Sandbox.** Joe wants to grab any owned unit, including a former tower or starting objective, change its capabilities and give it a new job. Apply the same order vocabulary to new purchases and fielded units. A blueprint supplies starting attributes. The individual keeps health, identity, equipped modifications, Strategic and linked spawn orders as it moves. An order can change independently of the blueprint.

- **Capability and intent.** Movement determines immediate ability to travel. Every surviving unit can acquire it again in planning. A zero-Movement unit blocks enemy passage. Every unit continues firing when in range.
- **Two configurations, one transaction.** Drag a card or owned unit to a tile or another unit. Specify all six stats in transit and on arrival. Open with unchanged equipment. The compiled Movement requirement is 2 energy if absent (equip and power), 1 if installed but inactive and 0 if powered. Highlight only the missing steps. Allow undo and require powered Movement to proceed. The player chooses bank funding, released equipment energy or a mix. Never silently undo a player choice. On a new trip, each arrival capability inherits its transit slot and power until the player explicitly edits it on arrival. Back preserves those overrides, even when the values happen to match. A saved pair or reopened order already specifies all arrival capabilities. Keep them independent of transit edits. Powered Movement stops at a tile without blocking or continues pursuing a moving target. The player can explicitly power down or remove Movement to block. The rival uses the same compiled Tower swap. The older donor policy remains an offline test fixture. Both sides submit funded plans to the same validation and purchase path. The player can redistribute Armor, Attack power or any other legal modification and can add or release energy. The order stores its own snapshots, separate from the saved blueprint. Edit journey reopens them. Retarget replaces them. Quick Advance keeps a single traveling configuration.
- **Target a point.** End the trip at the tile. Keeping some Movement allows a mobile formation to stop without becoming a wall. Choosing zero makes it a blocker. There is no separate Hold or Settle order.
- **Target a unit.** Follow a friendly or attack a hostile, including mobile Strategic units. First contact occurs within transit Reach (one tile minimum), sampled at the start and end of each step. After simultaneous damage, apply the arrival equipment once if both are alive. With Movement, keep the same target and follow when it leaves the new Reach. With zero, stay at the exact contact position and release the lock. Later reacquisition never repeats the refit. Only Advance automatically chooses a new objective.
- **Failed refits.** Recheck missing HP, simultaneous claims, remaining objectives and waiting launches. If a change would be lethal or violate a constraint, keep transit gear and show the reason in planning. The player can issue a fresh order. No automatic retries. An interrupted trip that has yet to arrive keeps its plan across waves.

**Execution and limits.** [Sandbox circuits](sandbox-network.mjs) score sparse paths, movement, target priorities, firing, stat transfers and eligibility. [Runtime](sandbox.js) supplies the 15 × 9 adjacency, unit references, order dispatch, field relaxation, collision and arrival bookkeeping and simultaneous updates. Planning and component validation also use ordinary code. The field penalizes entering a settled enemy by 136 steps. One complete open path is always cheaper. Friendly units pass. A contested stationary arrival keeps its travel equipment. A dead claimant gets nothing. Between tile centers, contact keeps exact coordinates and the unfinished edge. For routing, a stopped unit occupies the last tile center it passed. Firing still uses its physical position. The compiled contact circuit applies a legal refit and decides pursuit from the resulting Movement.

The order preview shows a path to the current target tile. Range, motion and new obstructions can change the actual journey. A per-unit safeguard pauses movement after 2,700 moving ticks in a wave. Combat continues and unfinished orders carry over. Revisit if pursuit or legitimate long journeys reach this boundary in play. The frozen rival still chooses old recipe placements and uses the same travel system. Its policy has no learned response to new orders. [Mirrored checks](sandbox.test.mjs) and [browser checks](sandbox.browser.cjs) cover the live implementation. The following lab notes describe the earlier prototype.

### Travel, settlement and breach

**Joe’s direction.** [First offline results](#travel-and-breach-results). Keep the winding route and make it three traversable tiles wide through straights and turns. Thin walls separate adjacent runs. Every tile can be a destination, including bends. Only the initial unit starts in place. All later units physically travel from a chosen deployed Strategic source. The player can seal the approach, forcing an attacker to make a gap.

**Proposed rules to test.** Keep one entity and give it an order. Advance toward enemy objectives or travel to a particular tile and settle. A destination marker reserves no space and provides no fire or spawning. The traveler can fight, take damage and die. Once there, reassign its movement points to the attribute chosen when planning, one for one, in a single transition. Preserve identity, damage, Strategic, price and existing per-instance unlocks. This planned transfer is included in construction. Do not permit repeated conversions to mint points or heal. Start with one point moving to reach. A five-point basic mob becomes the existing five-point tower at arrival. A later editor must explain how four-point designs without a spare stat fund travel. Do not silently change saved designs.

- Model walls as blocked edges. Test movement around each end without crossing the divider or cutting diagonally through a sealed line. Preserve physical firing distance across walls for the first comparison. This keeps the value of covering parallel stretches.
- Start with one settled enemy per blocked tile. Let allies pass so a defensive line need not close its own reinforcement route. Mobile traffic and arrival conflicts need separate tests. Never stack settled units on a contested destination.
- Prefer reachable open routes. When a complete line cuts off the objective, approach a reachable blocker, fire until a passage opens and reassess. Test the same rules in both directions. Distinguish breach behavior from a hardcoded preferred lane. Compare learned choices of where to break through later.
- Keep simultaneous damage, shared release spacing and refunds. A traveling Strategic unit is a live source only at its actual location. Keep gameplay decisions in compiled weights. The existing scalar route position and fixed sites cannot encode lateral movement or connectivity.

**First evidence.** An offline, mirrored three-wide corridor with a bend. Compare a clear approach, partial line, full line, destroyed traveler and reopened gap. Trace actual paths, arrival and stat transfer, damage, time to breach, objective hits and stalls. Only after checking these results propose a playable Sandbox change. Preserve live Duel and Sandbox during this test.

### Travel and breach results

**Offline only.** [Simulation](breach-lab.mjs) · [ReLU circuits](breach-network.mjs) · [Study](breach-study.mjs) · [Results and event traces](breach-report.json) · [Checks](breach.test.mjs) · [Replay generator](breach-replay.mjs). No change to playable Sandbox, Duel or the deployed site.

```sh
node breach.test.mjs
node breach-study.mjs | cmp - breach-report.json
node breach-study.mjs --frames | node breach-replay.mjs > ../Bend.html
```

Open the generated file locally. Build and Attack jump to phase starts. Breach jumps to the first defender destroyed, which can also be a passing shot when there was already a gap. The replay is recorded simulation output. It does not calculate gameplay.

**Method.** A 12 × 6 board has two three-wide runs connected by three columns on the right. The divider removes nine edges between rows 2 and 3. Movement uses orthogonal neighbors. Fire uses Euclidean distance, including across the divider. The experiment reuses Sandbox recipes, spending, sources, spacing, attack cadence, shot eligibility and simultaneous damage settlement. A separate ReLU field propagates the objective value one edge per layer. Crossing an occupied enemy cell incurs a penalty larger than any open route. An adjacent blocker on the selected path gets targeting priority. Arrival converts one Movement into one Reach only after surviving that step. The topology, fixed scenario orders, neighbor enumeration and state updates are supplied by the lab. No policies were trained.

**Scope.** Both sides have 100 energy and no income. The defense builds first and all deployment time is real simulation time. The attack then starts against an established line. These are controlled trials, not equal-spend matches. A sweep of 14 layouts × 3 attacking lanes × 20 wave sizes produced 840 distinct scenarios, plus seven repeated trace cases. All 847 pairs matched after reflecting the board, swapping seats and normalizing simultaneous event order. No attack reached the 90-second cutoff. The independent open-path oracle covered every origin and goal with an open path across all eight bend masks.

**Twelve attackers from the middle lane.** Each side uses five-point units. The core has 10 HP. Gap names indicate the open tile. Times start at the first attack launch.

| Defense | Preparation (s) | Defenders destroyed | Core damage |
|---|---:|---:|---:|
| Open | 0 | 0 | 10 |
| Inner gap | 13.5 | 1 | 4 |
| Middle gap | 13.5 | 1 | 3 |
| Outer gap | 12.5 | 2 | 10 |
| Sealed bend | 14 | 2 | 3 |
| Sealed straight at column 5 | 7 | 0 | 0 |
| Only the divider-side defender at column 5 | 6 | 0 | 0 |

The sealed bend took five attackers to destroy the first defender, seven to enter a formerly blocked tile and eight to damage the core. In the 12-unit trace the first defender fell at 11.05 s and the first entry occurred at 13 s. Six attackers entered formerly occupied tiles. At one HP and one damage a breach only needs one successful shot. An extended siege was not tested.

The lone defender at column 5 killed alternating attackers across the divider, then caught the rest on the return stretch. With the middle launch it held through 18 attackers, fell to 19 and let one damage through at 20. With the outer launch just three killed it. **Open space is not safe space.** Shortest open routes ignore exposure. Do not infer a universal tower price or optimal lane from this deterministic timing.

**Checks and limits.** A one-armor traveler died before arrival without converting. A two-armor control reached its destination with one HP, kept its six-point cost and gained exactly one reach. Allies can pass. Duplicate friendly destinations are rejected. Opposing simultaneous arrivals cannot both settle on a tile. When both starting units were placed directly across the divider the opposing core could kill a departing traveler on the first step. The main comparison therefore fixes the defending start in the middle and varies only the attacking start. The cores cannot shoot each other directly. Keep starts separated in the playable design.

The study uses a single fixed goal per side, one-tile-per-second units, prebuilt defenses during the attack, and free overlap between travelers. It does not resolve general traffic, live placement closing an edge mid-step, mixed speeds or multiple moving objectives. The next design needs to explain how a saved design with zero movement funds its trip, especially a four-point design already at its minimum stats.

## Minimal ECS Duel

**Duel recipes.** [Lane](lane.js) builds actors from data. [Running](running.js) sets the armed core and ranges, then uses a single ordered combat list per side. A recipe supplies durability, damage, interval, range, speed, objective flag, purchase cost and display kind. Placement supplies position and owner. The [compiled network](lane-network.mjs) reads objective priority and actor speed directly. Keep the original order for tied targets and resolve all shots before removing casualties.

The board still supports one fixed objective, fixed sites and a route queue. The queue accepts one shared runner recipe with speed one or two. Site and queue orders still have different placement rules. These are boundaries for future experiments. Cost comes from recipes, and current prices remain fixed. No player-facing editor or discovered designs yet.

Run `node running-replay.test.mjs` for both configurations. The [published comparison](running-published.test.mjs) records orders, shots and per-tick positions, HP, cooldowns, delays, balances and status for up to three rounds. A separate check labels every actor identically and varies speed and cost. The original lab digest omits only the added speed and objective fields to preserve its historical format.

**Combat feedback.** Joe liked the stronger towers and asked for the same destruction cue on cores. Remove the fallen core and play its team-colored tower ring at twice the radius and line width. Both rings play on a draw. Result controls remain available during the fade.

**Published Duel.** [The public game](https://td.toejough.dev/#duel) and Studio preview use the [22-armor tower configuration](#local-tower-trial-and-controller-comparison) with one shot every tick. The unmodified checkout retains the baseline for reproducible lab runs. The browser opponent and income table are unchanged. Earlier statements about local-only play refer to the original experiment.

**Default Duel · armed cores and running fire.** [Play](index.html#duel) · [Rules](DISCOVERY.md#duel) · [Measured balance](#running-fire-balance-lab). Both the browser and [lab](running-lab.mjs) use [the same per-tick runner](running.js). The browser animates one transition at a time. The lab calls them until the wave resolves. Frozen rules and all 101 slider offsets come from [the report](running-balance.json). `node running-sweep.mjs browser` picks the mixed opening with the smallest absolute win/loss count difference against the other 15 controllers in fitting group 10462. It keeps that same rival at every difficulty. The [replay check](running-replay.test.mjs) verifies the original whole-wave lab digest across 73 grant pairs, 13 openings and up to three rounds each.

Joe accepts deliberate inaction and wants to play before considering any forced ending. The repeated attack example below is still possible. No timeout or wear rule. Public deployment was outside this round.

### Earlier passive-core baseline

**Historical context.** Joe chose to recover the placement and attack loop before introducing additional atoms. This supersedes the factory, observation, intelligence, technology and order experiments below. Those remain research history. The other playable roles retain their rules. [Play](index.html#duel) · [Rules](DISCOVERY.md#duel) · [Calibration results](lane-report.json).

### Entities and transitions

[Lane](lane.js) holds player balances and queues, fixed road points, mirrored build sites, cores, towers and mobs. Unit records contain owner, position, durable armor, weapon, cooldown, pending damage and motion components. Presence of a weapon, stationary mount or drive selects the relevant operations. The runner indexes components, enumerates candidates, computes squared Euclidean distance, performs argmax, instantiates entities, advances the road cursor and dispatches the compiled systems. [Compiler](lane-network.mjs) generates straight-line sparse ReLU layers in [lane-weights.js](lane-weights.js) for grant, affordability, transfer, launch delay, targeting, fire, movement intent, simultaneous damage and end state. Blueprint constants, policy and income table are [frozen inputs](lane-config.js). No live model training, random draws, separate bot combat engine or remote simulation.

Both sides see the complete prior board and plan before either draft is committed. The policy ranks saving, buying another mob and buying at each affordable unoccupied site. The twenty coefficients use current owned and enemy tower counts, queued mobs, core damage, cash, round and site coverage, depth, overlap and bend proximity. A fixed geometry mask counts road positions in range. There is no forced purchase mix. Target class precedes nearest distance and mirrored insertion order breaks exact ties. Structures keep damage but start each wave ready. Mobs advance one point per tick when unengaged and spawn two ticks apart. After a simultaneous volley both cores can fall together. If both players buy only towers, settlement advances immediately.

### Income calibration

Run `node compile.mjs`, then `node lane-league.mjs` and `node lane.test.mjs`. The league rewrites the report and frozen game config. The optional `search` and `refine` arguments screen samples of 80 and 160 parameter sets respectively. Additional exploratory screens checked opening biases and nearby configurations. Selection was manual. The refined candidate with 6 tower damage still left roughly 12% of the development matchups open at equal income. Reducing damage to 5 improved completion. These are provisional prices, not a global optimum.

| Base grant X | Mob Y | Tower Z | Core A | Tower B | Mob C | Tower D / E | Mob F / G |
|---|---|---|---|---|---|---|---|
| 34 | 8 | 10 | 43 | 14 | 17 | 5 every 2 ticks | 5 every 3 ticks |

[League](lane-league.mjs) uses deterministic offline initialization and five mutations per controller against eight common sparring policies. Select by wins minus losses. Iris and Echo are interchangeable seats with identical architecture, observations and optimization budget. Individual policies vary in skill. Calibration uses all 992 ordered distinct pairings of 32 controllers. Search quarter-credit offsets, retain improving points and minimize squared error jointly at mirrored slider settings. Lock the table and one mixed-opening browser rival near the training median. Confirm against a separate set of 32 evolved policies in both seats. Each of 53 distinct income pairs runs once across all 992 held-out pairings (52,576 matches), reused for the 101 slider positions. Shared opponents and mirrored fixtures are correlated. Identical-policy symmetry controls are separate.

| Slider | Player / rival income | Losses / 992 | Loss rate | Open after 32 | Mean rounds capped at 32 |
|---|---|---|---|---|---|
| 0 | 42.25 / 25.75 | 0 | 0% | 0 | 2.45 |
| 25 | 36.25 / 31.75 | 236 | 23.79% | 24 | 4.94 |
| 50 | 34 / 34 | 478 | 48.19% | 36 | 5.91 |
| 75 | 31.75 / 36.25 | 732 | 73.79% | 24 | 4.94 |
| 100 | 25.75 / 42.25 | 992 | 100% | 0 | 2.45 |

Losses divided by all starts. No reversals, mean absolute error 1.93 percentage points, worst 6.79 at 71. Adjacent values sometimes buy identical grants. A 32-round limit applies only to measurement. At 50, both seats won 478 and 36 remained unresolved, including 20 certified cycles. The cycle check looks for repeated physical decision state with identical orders even at a far future round. Fixed candidate scores are affine in round above the positive hold threshold. The comparison at ten million rounds exceeds possible crossing times for the sampled bounded states and integer coefficients. The remaining 16 are unclassified. No live match is terminated by a timeout.

**Limitations.** A fixed strategy pair has one deterministic outcome. Against the single browser rival, the 32 held-out policies lost 1, 11, 14, 25 and 32 matches at the five settings above. The population curve cannot predict one person’s odds. At 50, four mobs win in the opening wave against that rival while three mobs alone advance to round two. An unopposed mob can continue hitting a passive core, so core armor often changes time to defeat more than the outcome. Test whether different placements yield meaningful counters before adding complexity.

### Running fire balance lab

**Option 3 only · original lab results, now in local playtest.** [Runner](running-lab.mjs) uses the offline variant of [the compiler](lane-network.mjs) with the same live grant, purchase, placement and settlement conventions. Cores use the tower firing system. Runners fire while advancing through opposition and stop only when the rival core is in range, then prioritize it. Both sides keep surviving structures and armor. No sacrifice, passive wear, live controller swap or public release.

**Reproduction.** Run `node running-sweep.mjs` and `node running-lab.test.mjs`. Intermediate JSON goes to the OS temporary directory. [Report](running-balance.json) contains the three finalists, equal-income placement comparisons and every slider setting. Each policy receives four mutation trials against six common sparring opponents. Both seats use the same observations and budget. Matches pair distinct controllers in both directions. A tie means both cores fell together. Open means still active at round 32. Cycles are a subset of open games using the [affine policy check](#income-calibration). Fixtures share opponents, so percentages describe this league.

**Search.** The [sweep](running-sweep.mjs) samples income, prices, all armor, weapon strength, intervals and ranges, speed and spacing. Screen 320 settings and rank 26 shortlisted settings. The initial leader let runners attack across the bend at step 15 of 42. Nine sites never fired across the opening swaps. Reject that shortcut. Require runner range below three and check volleys per site. Expand with 800 draws and tune 72 nearby tower combinations. Rank on early outcomes, loops, surviving damage, duration, rush wins and site sensitivity. Selection is exploratory. Validate finalists on 32 fresh controllers. The optional curve and refit commands reproduce the discarded shortcut calibration.

| Income | Runner / tower | Core / tower / runner armor | Core, tower, runner damage per interval | Mean rounds | Ties | Site changes outcome | Best site wins | Rush wins |
|---|---|---|---|---|---|---|---|---|
| 28 | 7 / 12 | 40 / 12 / 20 | 6 every 1, 3 every 2, 7 every 4 | 3.49 | 38 | 191 | 621 | 575 |
| 28 | 7 / 9 | 40 / 12 / 20 | Same | 4.55 | 56 | 237 | 577 | 583 |
| 27 | 10 / 15 | 65 / 17 / 24 | 6 every 1, 3 every 3, 5 every 2 | 3.58 | 60 | 209 | 522 | 566 |

Each row uses 992 ordered pairings, with zero round-one finishes or open matches under autonomous play. For the forced openings reuse each pairing with either maximum runners or one tower at each site plus affordable runners. The original controllers take over from round two. Site sensitivity counts pairings with more than one outcome across sites. The first row was chosen because its best tower opening beat rushing while ties were less frequent. Core and tower range 3, runner range 2, speed one road point per tick and spacing one tick. The third row has core range 2. A site at (8,2) fired 2,790 first-wave shots across pairings and won 621. At (2,2) it fired 930 and won 509. Four runners cost 28 while a tower and two runners cost 26, leaving two credits.

**Outcome.** Against a bare 40-armor core with no defending runners, one through four runners left 33, 26, 12 and 0 armor. For the chosen configuration, fit paired quarter-credit offsets on eight groups of 16 policies and validate on eight separate groups of 16. The 73 grant pairs yielded 140,160 held-out starts. Mean absolute loss-rate error was 1.28 percentage points, maximum 3.52, with a small reversal from 96 to 97. At 50, each side won 934 of 1,920, 52 tied and none remained open. At both endpoints 582 of 1,920 ended in round one. Across all distinct pairs, 178 remained open, including eight certified cycles. The goal of no stalemates failed.

**Counterexample.** Each side builds at its mirrored third upper-row site (local coordinate 6,2) once and sends one runner each round. The [test](running-lab.test.mjs) reproduces the same volley trace for 40 rounds. Cores and towers remain untouched and savings grow by 21 per additional round. The same orders stay affordable forever. Both players can also simply save forever. As long as waiting is legal and no persistent quantity must change toward defeat, parameter tuning alone cannot guarantee termination. Discuss an explicit ending rule before integration.

### Sustained rush audit

**Offline only.** Joe consistently won by spending everything on runners at difficulty 50. The old test forced that purchase in round one only. Repeated attacks beat the local rival in two waves (player core 12, rival 0). The rival lost its only tower immediately. The identical rush wins at slider 0–64 and loses at 65–100 against this particular opponent. Even 50 → 51 changes first-wave purchasing power from four runners to three. Repeated identical fixtures carry no additional statistical weight.

Run `node rush-audit.mjs` for [the report](rush-report.json). The [audit](rush-audit.mjs) supplies orders to the same running-fire model, testing every pair of sites in both build orders and reversing seats. Hold means replace missing towers of the chosen pair every wave and bank the remainder. Expand tries all other free sites in index order after the pair. Bank buys the pair only once. Mixed spends leftovers on runners. Pivot stops construction on the specified wave and spends all available credits on runners from then on. Burst saves on odd waves and spends on even waves. Infinite defense is not assumed from surviving 32 waves. Report openingRows store the ascending pair, hold outcome, first core damage round (0 if none), duration, remaining core armor, remaining tower armor, bank and wave-four pivot outcome. Counts under summary include both purchase orders. Example log rows give both order lists (−1 means runner), both core HP, unspent defense credits and surviving tower site/HP pairs.

**Current rules.** All 132 replacement openings lost on wave two. None of the seven tested pivot timings won. All twelve single-tower mixed placements lost. Among 20 fresh evolved policies, 18 lost and two drew against sustained rushing. Screening 96 alternative policy weights against rush, burst and four opponents yielded a challenger that beat 18 of 20 fresh opponents but could only draw against the rush. This does not prove that no counter exists.

**Search.** Screened 1,841 distinct settings on 17 site pairs. Of these, 499 passed an exploratory filter requiring a placement-dependent hold and a winning pivot. Ranked a subset against ten evolved policies, then compared two leaders and two simple stat changes against the baseline. Each validation group had 20 fresh controllers (four mutation trials each against six opponents), 190 distinct pairings with reversed-seat parity checks. These are separate from the intentional scripted holds. Active cycles require repeated decision state with stable future choices and actual launches. Open games can include slow progress.

| Tower change only | Hold / 66 at wave 32 | Wave-four pivot wins / 66 | Bot pairs open at 32 | Still open at 128 |
|---|---|---|---|---|
| Current 12 armor, 3 damage every two ticks | 0 | 0 | 0 | 0 |
| 16 armor, 4 damage every tick | 15 | 38 | 62 | 31 |
| 22 armor, 3 damage every tick | 23 | 42 | 72 | 46 |

**Counterexample to a dominant rush.** With 22 armor and a shot each tick, all 23 holding pairs also win with a wave-four pivot. Place the leftmost tower in each row (indices 0 and 6). Replace the lower tower in waves two and three. End those waves with 20 then 36 banked credits and full core armor. Wave four brings 28 more. Send eight runners for 56 and win with 33 armor. Against that same defense, saving the first grant and sending eight in wave two wins before the counterattack. Sending four in wave one destroys the undefended saver. These are three reproducible matchups, not proof of general balance.

**Outstanding risk.** The 22-armor browser opponent beats the rush but loses to a delayed burst. One active cycle was certified in the 190 learned matchups. A different candidate (runner damage 3, core interval 2, tower range 2 and launch spacing 3) left only 6 of 190 open at 128, but only three pairs held and all their towers were replaced in the example. No candidate adopted. Do not transfer the previous difficulty calibration to changed stats without validation.

### Local tower trial and controller comparison

**Playtest first.** Joe asked to play the 22-armor experiment while Iris and Echo trained. The local preview uses 3 damage every tick for both sides. [Trial overlay](tower-trial.mjs) changes only B and E in a separate static export. The checkout defaults retain the previous rules. The public game subsequently adopted the tower trial. No new controller is selected for play. The old slider still changes income, so 50 grants 28 each. The old percentage calibration is inapplicable.

**Training.** Run `node counter-train.mjs` to reproduce [the controllers and results](counter-results.json). Four initialization seeds supply four Iris and four Echo policies each per group. Match starting weights, random mutation increments, six generations of six proposals, six opponents per evaluation and a 20-wave budget. Score wins minus losses. Control uses six sampled policy vectors. Diverse uses one common sampled policy, the frozen browser rival, steady spending, every-other-wave bursts and two defensive pivots. Total budget is 7,104 training matches per group. Offline [order fixtures](rush-fixtures.mjs) and the browser use the same model transitions.

**Results.** Each count is a matchup verified in both seats. Rush and burst are familiar training fixtures for the diverse group. Three new pivots vary timing and placement. The fresh group contains eight separately trained policies. Peer matches pair Iris and Echo from different seeds.

| Measure | Control | Diverse |
|---|---:|---:|
| Wins vs rush | 29/32 | 32/32 |
| Wins vs burst | 23/32 | 32/32 |
| Wins vs new pivots | 67/96 | 95/96 |
| Wins / losses / draws / open vs fresh opponents at 32 | 33 / 87 / 1 / 135 | 21 / 54 / 1 / 180 |
| Peer games open after 32 waves | 86/192 | 128/192 |
| Peer games still open after 128 waves | 24/192 | 49/192 |
| Certified active peer cycles by 32 | 2 | 6 |
| Iris spends everything on runners every wave vs Echo | 5/192 | 0/192 |
| Iris buys defense then sends more than four runners vs Echo | 7/192 | 5/192 |
| Wins among those pivots | 2 | 2 |

**Interpretation.** All 32 diverse controllers opened with two towers and none launched a bank-funded attack larger than four runners against the steady rush. One replay shows the first Iris rebuilding two towers and sending single runners with spare credits on alternate waves. It kept full armor through wave six while damaging the exposed enemy core. This works against predictable spending. Facing other defenders, the controllers rarely exploited reserves. The pivot metric misses smaller counterattacks and the cycle count is a lower bound. A 128-wave open game is not necessarily a perpetual draw. Do not promote the trained weights or refit income from these results.

### Independent roster price trials

[Lab adapter](price-lab.mjs) · [Sweep](price-search.mjs) · [32 rounds](price-report.json) · [128 rounds](price-128.json). Reproduce with `node price-search.mjs | cmp - price-report.json` and `node price-search.mjs 128 | cmp - price-128.json`. No live stat, controller or price changes.

Each of 64 archived controllers from [counterattack training](counter-results.json) and the browser controller played an identical copy. Both receive 28 credits each round. Only one side replaces a single recipe. The other keeps both shipped units. The adapter supplies each planner with its own prices and coverage, commits each side's actual purchases separately and feeds both teams through the shared tick. Identical recipes matched the original simulator on plans and every tick through 32 rounds for all 65 controllers. Mirrored seats matched on purchases, remaining cash, core HP and results.

At each horizon, 129 price/design combinations × 65 policies × two seats gave 16,770 simulations. Count a seat pair once. The longer runs repeat the same starts. Controllers share training histories, so these are descriptive counts, not independent samples or human win probabilities. The controls sweep unchanged stats and maximum attributes through the same prices. Runner prices span 7–28, tower prices 12–32, in whole credits.

| Candidate at 128 rounds | Credits | Wins | Losses | Simultaneous defeats | Open | Both attacked, cores untouched | Never bought |
|---|---:|---:|---:|---:|---:|---:|---:|
| Shipped mirror | 7 runner, 12 tower | 0 | 0 | 20 | 45 | 41 | 0 runners |
| Fast runner | 7 | 65 | 0 | 0 | 0 | 0 | 0 |
| Fast runner | 20 | 21 | 13 | 0 | 31 | 28 | 0 |
| Fast runner | 21 | 17 | 17 | 0 | 31 | 23 | 0 |
| Fast runner | 22 | 8 | 24 | 0 | 33 | 26 | 0 |
| Long-range tower | 14 | 37 | 0 | 2 | 26 | 23 | 2 |
| Long-range tower | 28 | 32 | 2 | 2 | 29 | 24 | 4 |
| Long-range tower | 29 | 20 | 26 | 2 | 17 | 9 | 27 |

The fast runner has 16 HP, damage 8, range 3, interval 1 and speed 2. The long-range tower has 22 HP, damage 5, range 5 and interval 1. At 21 the runner went from 11 wins, 4 losses and 50 open at round 32 to even resolved counts by round 128. Mean remaining HP at 128 was 26.1 versus 28.2. At 28 the tower side averaged 35.6 versus 18.0. At 29 it fell to 20.2 versus 22.6. Do not infer a stable price from these crossings.

The browser controller opened with one long-range tower and two runners at 14 and won. At 15 it opened with four runners, never bought a tower and lost. Across the panel, 28 to 29 removed all opening towers and increased non-purchases from 4 to 27. The [policy inputs](lane-network.mjs) encode cash and coverage but omit explicit prices and unit attributes. Affordability and the order of purchases can determine results before a design sees combat.

Report arrays are summed over seat pairs per group. `first`, `units` and `enemy` count runners then towers. `hp` gives candidate then rival. `changedMix` compares per-round counts to the same controller's shipped mirror over common rounds. `activeUntouched` requires both teams to have launched runners with zero core damage. An open match has no result at the cutoff. It is neither a draw nor proof of an infinite loop.

**Next evidence needed.** Revisit missed counterattacks before learning prices. Fork active stalls and test whether a different legal purchase sequence breaks the defense against a responding opponent. Preserve equal income, hidden simultaneous orders and the original control. Distinguish policy limitations from structural defenses.

### Offline recipe evolution

[Search](recipe-search.mjs) · [Seeded results](recipe-report.json). Reproduce with `node recipe-search.mjs | cmp - recipe-report.json`. This is a lab result. Public stats, prices and policies are unchanged.

**Question.** Can recombination find useful combinations of the existing attributes? Six paired seeds per slot, 96 unique candidates per method per seed, 16 shared starting samples. Random search samples uniformly from the discrete grids in the report. Evolution retains candidates unbeaten across performance and individual attribute requirements, then uses three-way tournaments, crossover, mutation and occasional random candidates. Lower HP, damage, range and speed and longer intervals each count as less demanding independently. No exchange rates. Training picks the least core damage taken for towers or most dealt for runners, then the other core metric and survival. The final pick favors performance even on the retained frontier.

**Controls.** Fixed 12-credit tower and 7-credit runner prices, 28 income per side. The tower side buys one tower and escorts. The opposing side buys runners. Only the designated slot changes. Both teams use the same runner recipe in runner trials, including the escorts. This measures changes to the entire matchup. It cannot tell us what one player should pay for an exclusive design. Each split crosses six sites with two wave schedules. Even site indices train, odd sites test with new schedules. Each two-wave scenario runs in both seats with equality assertions. The 34,968 simulated matches include post-search probes and exclude cache hits. They are deterministic comparisons, not independent samples of player behavior.

**Held-out means for unrestricted training winners.** HP dealt and taken are measured from the candidate side. Prevention is the reduction in damage taken versus the shipped matchup. Survival is the fraction of towers standing or the mean share of attacking runners that fired on the core. A stall here means neither core took damage over the two waves.

| Slot and search | Dealt | Taken | Prevented | Survival | Stalls |
|---|---:|---:|---:|---:|---:|
| Tower, shipped | 18.08 | 23.83 | 0 | 17% | 0% |
| Tower, random | 22.96 | 2.01 | 21.82 | 79% | 0% |
| Tower, evolved | 24.11 | 0.58 | 23.25 | 92% | 0% |
| Tower, maximum | 25 | 0 | 23.83 | 100% | 0% |
| Runner, shipped | 23.83 | 18.08 | 0 | 47% | 0% |
| Runner, random | 39.44 | 3.89 | 14.19 | 83% | 0% |
| Runner, evolved | 40 | 0.67 | 17.42 | 89% | 0% |
| Runner, maximum | 40 | 0 | 18.08 | 88% | 0% |

Evolution beat random on its primary metric in three of six paired seeds for towers and two of six for runners. Towers tied twice and lost once. Runners tied four times. Both searches approach the ceiling. Filtering the same pools to shipped stat ceilings yielded 27.90 tower damage taken and 14.25 runner damage dealt for evolution, worse than shipped. Short-range caps (tower 3, runner 1) yielded 14.57 taken for evolved towers and 39.61 dealt but 18.61 taken for evolved runners. Filtered subsets vary in size. These are exploratory comparisons.

**Post-search probes.** A 22 HP tower firing 5 every tick took 14.5 core damage on average at range 3 and zero at range 5. With 3 damage at range 5 it took 4.67. A 16 HP runner with damage 8 every tick and range 3 matched maximum core results at speed 2. At speed 1 its side still dealt 40 but took 32. Doubling speed alone on the shipped runner raised damage dealt from 23.83 to 36.17 and damage taken from 18.08 to 25.25. A 12 HP, 6 damage variant with other runner stats unchanged stalled every training and test scenario despite both players attacking. This does not prove an infinite stalemate.

**Decision.** Free improvements saturate the objective. Test whether a design stays useful when its price crowds out other purchases. Require separate rosters and mirrored comparisons before inferring prices. Keep stalls visible and distinguish them from strategic waiting. Defer claims of discovered archetypes or calibrated prices.


## Prior Duel research context

**Prior UX priority · [Five workshops](ROADMAP.md#ux-workshops).** Joe chose a quiet board, optional overlays, a single command deck and animated routes. Joe found all four A2 symbol styles too busy or unintuitive. Joe selected [Minimal](ROADMAP.md#a3-review) with health outlines and equipment details in the deck. Behavioral’s extra cues were hard to spot. Live integration is pending. Preserve private equipment information. Compare 3–5 interactive alternatives for each proposed change before selecting a design. Record the chosen design separately from its release priority.

[Workshop B](technology.html) tests whether players can distinguish learning a capability from paying to fit it. All five drafts make removals explicit. Joe rejected all five layouts. See [Capacity and behavior](#capacity-and-behavior) before another interface round.

**Prior lab · [Order validation](#a04a-role-reversal-and-transfer).** Automatic orders restored combat but lost more often than they won against always assault. Investigate seed and slot effects before promotion. Live Duel retains its original controller and 32-point system.

**Earlier experiment · Duel orders.** Keep the switchback, shared atoms and mobile factory. Frontier is an archived research prototype outside the play menu.

**Human playtest.** The open board made the player manually position a factory before expressing a build. The player wants to point at a site, choose a design and assign a particular builder. A trip home should be a deliberate decision. Preserve physical travel and its risks while letting the player express the whole order up front.

**Implemented.** The compiled cell binds a mobile with Movement and Construction to a pad, reserves energy and snapshots the design. It moves along the road to the nearest approach, with mirrored tie breaking. It cannot shoot while working. Both sides fire before construction resolves. A dead worker loses the investment. Tied arrivals and blocked sites refund. Hidden occupancy stays hidden during planning. No tower exists before successful arrival.

A builder stays on the adjacent road point by default. Its location determines sight, communication, weapon reach, mining, subsequent travel and launch origin. Any mobile can take a road destination, engage locally if armed and hold there. A destination issued after a build becomes its second leg, including an explicit trip home. Settled units do not keep a round open. Ordinary unassigned patrols retain their return behavior. The canvas draws plans and submits inputs. The network authorizes, executes and settles them.

**Human playtest · map, sight and radio.** A known coordinate is enough to plan a blind trip. A live observer identifies what occupies it. A radio path lets the network share information and operate linked equipment. Each answers a different question. Keep them independently readable, including when a sensor outranges radio or an upgraded transmitter outranges sight. Preserve local sight and local fire while disconnected. Never imply that seeing a site guarantees a link, or that losing a link erases a known coordinate.

**Important revision for future agents.** In Duel, secrecy follows from sensing and communication. The earlier blanket ban on seeing preparations applies only to the legacy roles. A starting tower senses three spaces. Extend observation through upgrades, by building a connected lookout network, or by sending a scout that remembers a remote observation and brings it back. Nearby players can see one another preparing. Never expose an unobserved order to a player policy, UI, animation, affordability check or planning oracle. Public rules and victory are common knowledge. Distinguish direct sight, last reports and unknown space. See [Duel research](#duel-research) and [Duel milestones](#duel-milestones) before continuing.

## Frontier

Historical open-map trial. The Duel orders above supersede this interaction.

**Research question.** Can a few physical and computational principles create a changing economy and a battlefield where the player discovers tower defense as one viable strategy? Preserve Duel and both one-sided modes as playable baselines. Frontier is a separate experiment. Its rules, legal orders, costs, policies, sight and combat must run as recurrent neural inference. The canvas presents observations and translates gestures into tokens. Human and self-play matches use the same graph.

**One body.** Each side starts with one identical mobile factory. Its loss is survivable if another entity lives. An emplacement is a unit with zero Movement. Scouts, tanks, artillery, mining colonies, relay computers, engineers, raiders and colony ships are hypotheses about combinations players might discover. Never give them class-specific powers. A remote purchase requires getting a capable unit there first. Construction places a stationary entity at the builder. Production launches a mobile entity there. Moving consumes energy. Extraction depends on location, observation on sensors and coordination on communication. Keep Euclidean geometry, fog and readable range feedback.

**Pace and autonomy.** Plan at leisure and resolve together. Start with moving to a point and fabricating locally, then explore intentions such as exploring a region, guarding a position, following a friendly unit, gathering, engaging and retreating when damaged. Evaluate local neural controllers with explicit sensor and message budgets. Test whether extra neurons enable route finding, spacing, flanking and retreat. Can a stationary computer lend targeting capacity over radio? Cut that link in an otherwise identical replay to test the effect.

**Geography and discovery.** Start open. Introduce obstacles, sensory occlusion and terrain costs gradually. Compare the routes players defend against resource placement, resupply, risk and relay coverage. Try roads that improve with repeated travel. Preserve legibility by showing what causes traffic. Use seeded mirrored self-play, instrument decisions and inspect replays before attributing novel behavior to evolution. Treat generated designs, emergent tactics and learned policies as distinct claims.

### First playable experiment

F1 uses a 13 × 9 grid with Euclidean distance, straight-line moves and no prescribed lane. Every living unit occupies a tile and has the same seven priced fields. Both factories start with Armor 3, Movement 1, Weapon 1, Vision 1, Production and Construction. Manufacturing uses the current location, never a planned destination. Stacks preserve individual health and orders. Use the roster to select overlapping units. The network grows its recurrent state with the army. Each living unit can move, build or hold during planning. Simultaneous resolution moves and fabricates before a volley from surviving pre-round shooters. Damage lands together. Surviving miners collect once per side per deposit.

**Scope.** This is an open discrete board. Obstacles, autonomous multi-turn orders, radio, memory, intelligence upgrades, repair, refits, difficulty and evolved controllers remain future experiments here. The current live view combines friendly sight without simulating radio. Prices and income are provisional. Every input goes through the Frontier model, including both planners. Its graph is constructed lazily and uses the existing cell and replay snapshots. No API or server decisions.

### Frontier self-play evidence

[frontier-league.mjs](frontier-league.mjs) supplies only a seed and joint self-play tokens. Run `node frontier-league.mjs 30` and repeat with `60`. Every fabrication is checked against the previous location and capability of a living ally and the point budget. Swapping seeds rotates the map 180 degrees and exchanges the two sides. Compare outcomes, duration, production sites and component mixes.

| Round limit | Iris wins | Echo wins | Draws | Open | Builds | Distinct designs | Move orders |
|---|---:|---:|---:|---:|---:|---:|---:|
| 30 | 24 | 24 | 0 | 16 | 1,222 | 102 | 610 |
| 60 | 28 | 28 | 0 | 8 | 1,508 | 106 | 610 |

These are the same 64 starts at two horizons. The eight unresolved games at 60 were identical-seed pairings. No timeout awards a victory. All 64 matches collected gold. By round 30, 1,094 builds occurred away from the original factory sites and 390 were stationary. F5 and H5, the tiles flanking the central deposit, accounted for 854 builds. At 60 they accounted for 1,112. The most frequent design by 60 was a stationary unit with Armor 2, Weapon 3, Vision 2, Production and Construction.

The policy has a strong prior toward the opposing start, aims miners at deposits, builds when it can afford to and stops in weapon range. Its component preferences and seeded variation come from fixed weights. There is no training in these runs. The cluster around the central deposit alone cannot demonstrate learned logistics. The extra 30 rounds produced 286 more units and no more movement.

**Control · remove only G5.** With the same 64 seeds and round-30 cutoff, removing the central deposit reduced total energy extracted from 5,512 to 992, total builds from 1,222 to 930 and builds at F5/H5 from 854 to 596. The share at those sites went from 69.9% to 64.1%. Iris and Echo each won 22 games, with 20 open. The concentration survives without G5. The center deposit amplified activity along an already favored route. Both the miner’s goal set and possible income change in this intervention. Next, move the start line off the central row and test explicit flank and standoff goals against identical seeds.

To reproduce the control from the game directory without touching the shipped weights, run

```sh
control=$(mktemp -d)
cp cell.js "$control/"
sed 's/\[3,2\],\[6,4\],\[9,6\]/[3,2],[9,6]/' frontier-network.mjs > "$control/frontier-network.mjs"
sed "s|import './weights.js'|import {compileFrontier} from './frontier-network.mjs'|" frontier-league.mjs > "$control/frontier-league.mjs"
node "$control/frontier-league.mjs" 30 > ../frontier-no-center.jsonl
```

## Duel research

### What can evolution actually change?

**Priority before the new technology tree.** A rule can live entirely in compiled weights and still be a decision we made for the player. For each proposed technology, ask what inputs its owner can obtain, what the circuit may change, what constrains it, and which alternative behaviors evolution can actually try. Preserve the current game as the control.

**Scope of the live macro policy.** [The trainer](duel-train.mjs) mutates 18 bounded coefficients between matches. Seven bias parts, eight affect purchases and placement, and three adjust retreat. Fitness is wins minus losses against the parent over a 30-round horizon. Draws and unfinished games both contribute zero. [Duel](duel-network.mjs) supplies the features, action menu, allocation loop, local controllers and wiring. The trainer cannot invent an input, change what a message means or add a connection. Separate lab sweeps change prices and preferences. A successful price sweep only estimates value under those particular policies and rules.

See the [atom discovery tracker](ROADMAP.md#atom-discovery-tracker) for the full inventory and proposed tests.

#### Targeting baseline and experiment

**Measured counterexample.** Run `node duel-order-probe.mjs` on graph `9ca92bc90b2c`. The script places units in a snapshot and asks the live model to resolve one volley. A five-damage shooter sees an unarmed near target at 5/6 HP and a farther one at 10/10 HP. Swap only their storage slots. In all six pairs (both seats at zero, one and two neurons), the first slot took the shot. The near-first case killed one enemy. The far-first case killed none. With the farther target at 6/14 HP, one or two neurons always chose it, leaving both alive. This isolates how targeting works. It does not establish the best strategy for a match. Keep the probe descriptive so a better controller can change the result.

**First experiment · evolve the decision before pricing it.**

1. Keep the map, current costs, perception, damage, volley timing and orders fixed. Compile a local circuit that scores each visible legal target from distance, current and maximum HP, own damage and, when available, an allied commitment. Permit bounded weighted sums and thresholds. Never feed it slot IDs, omniscient state or labels such as “killable”. Resolve genuine ties with a seeded choice independent of storage order.
2. Start with the same number of operations per shooter. Compare the shipped heuristic, learned coefficients on fixed inputs and evolved wiring at equal compute. Mutations may connect, disconnect or reroute a typed input within the budget. Fit against a population, with mirrored starts and held-out opponents. Keep unfinished matches separate from draws.
3. Look for distinct viable behaviors. Measure overkill, concentration of fire, damage prevented, response to a severed link and whole-match results. Shuffle slots and compare the physical decision. Mute one input in an identical replay to show what mattered. A fixed focus-fire bonus or a hardcoded finishing rule cannot count as a discovery.
4. Only then add one writable register, followed by one limited message channel. Test each addition separately. A unit might signal an intended shot, remember an enemy's motion or preserve a previous target. Keep a behavior only if it generalizes, has counterplay and can be explained through a short replay. Feed useful circuits into [discovery and engineering](#discovery-and-engineering) as optional recipes with visible dependencies.

**Keep explicit.** Fair observation and command boundaries, shared laws for both seats, physical travel, accounting for energy and damage, simultaneous resolution, player control, victory, deterministic replay and bounded execution. Treat the winding road and the three independent map indicators as the current player contract. Runtime bounds protect the device. They do not by themselves justify a two-level technology. Preserve the familiar quick builds while experiments run offline.

### Evolving local targeting

**Lab only.** The first implementation experiments with which legal target to shoot. The live game still uses the original controller. Every shooter evaluates its own circuit in [the compiled Duel model](duel-network.mjs). One genome is inherited across a side. Equipment switches and the unit's own measurements affect which connections are active. Units with the same equipment share a design. Evolution occurs between matches. No individual changes its weights during combat.

**Encoding.** Three bounded ReLU nodes each have a bias, a signed output weight and three incoming edges. Each edge selects a measurement or an earlier node, a signed weight (zero disconnects it), and optionally a part whose presence or absence enables it. The first node is always present. Each purchased Neuron enables another. The compiler validates edges, caps node activations at 64 and masks dead or out-of-range targets. Inputs are distance, current and maximum target HP, authorized allied damage commitments, own weapon strength, current and maximum own HP, movement, Neurons and radio. Candidate ranking, targeting, the simultaneous volley and settlement all run in the weights. The harness only generates experiments, mutates genomes, measures outcomes and selects survivors.

**Limits still imposed.** The shooter must fire when able. A seeded tie rule ranks positions and HP in mirrored order. Identical keys can still fall back to enumeration. This rule can itself carry a strategy. Shot commitments still resolve in a fixed shooter order and use the existing network permission. The test does not evolve message content, memory, movement or economic decisions. A topology mutation can waste a connection on a constant. This is particularly likely for equipment absent from the training fixtures.

**Method.** [Training](duel-circuits.mjs) starts four lineages at the same randomly initialized circuit per seed. Iris and Echo can mutate wiring and weights. Fixed Iris and Fixed Echo can change coefficients on their starting connections. Each generation evaluates the incumbent and five children per lineage against two opponents on eight starts with seat swaps. Opponents alternate between a peer plus the original controller and a peer plus an opposite-architecture lineage. Retain the incumbent on a fitness tie. Only wins minus losses select survivors. Ten generations give 7,680 training bouts per run. Starts are mirrored groups of three or four armed mobiles with varied wounds, speed, radio and compute. The small arena uses the same road and combat graph, with no economy phase. These are targeting tests. Both seats share the same physical starting army. The 48 held-out formations are each evaluated twice with sides swapped. Reversing storage is a separate sensitivity check. These repetitions do not constitute independent evidence.

**Results.** Cells show wins / losses / draws for the first named controller in 96 held-out bouts, default storage order. All bouts settled.

| Training seed | Iris vs Echo | Iris vs original | Echo vs original | Iris vs fixed Echo | Echo vs fixed Iris |
| --- | --- | --- | --- | --- | --- |
| 12973 | 41 / 18 / 37 | 51 / 26 / 19 | 33 / 40 / 23 | 27 / 50 / 19 | 17 / 51 / 28 |
| 12974 | 20 / 59 / 17 | 46 / 29 / 21 | 58 / 26 / 12 | 20 / 32 / 44 | 37 / 22 / 37 |
| 12975 | 33 / 41 / 22 | 51 / 26 / 19 | 42 / 24 / 30 | 17 / 17 / 62 | 41 / 33 / 22 |

**What changed the decisions?** In seed 12973 Iris favored more distant targets in the two-target probe. Cutting distance reduced wins against the original from 51 to 33. Echo's record matched silencing all scores. For 12974 Echo, cutting maximum target HP reduced wins from 58 to 33. Against a 5/6 HP near target and a 10/10 HP far target, the five-damage shooter chose the near one with zero or one Neuron, then the far one with two. For 12975 Echo, cutting current target HP reduced wins from 42 to 33. It chose the near target at every compute level. No explicit rule told these controllers to finish a kill. More compute can change a choice for the worse.

**Cautions.** Fixed wiring won three of six comparisons with mutable wiring, lost two and tied one on net wins. There is no demonstrated advantage to rewiring here. Storage reversal changed seed 12973 Iris versus the original from 51 / 26 / 19 to 35 / 36 / 25. Iris versus Echo stayed 41 / 18 / 37 in that run, but changed by one win in seed 12975. The simple two-target slot probe passes for the new circuits. Whole-army invariance is still open.

**Full-board transfer.** With seed 12973, play normal auto orders on all 104 sites, validation starts 1, 19, 37 and 55 and their seat-swapped mirrors. Iris vs Echo, Iris vs original, Echo vs original and fixed Echo vs original all remained open after 20 rounds (32 runs). All eight Iris vs Echo games were still open after 60. Count them as unfinished. No handicap, price or player-facing technology has been changed.

**Next.** Audit how often multiple targets are available on the full board and why games stall. Include stationary units, asymmetric loadouts and storage permutations during training. Compare against silent scores with identical tie handling in every generation. Check whether distinct wiring generalizes against archived rivals before adding a writable register or evolving relay messages. Preserve the explicit player order and visibility boundaries.

### Causal replay inspector

**Available in Duel → Observatory.** The [recorder](duel-replay.mjs) reads optional addresses from the compiled lab graph. Each combat frame pairs pre-volley state with that tick’s actual model outputs. The selector shows legal targets, permitted allied damage reservations, hidden activations, score and physical tie key. Range is rounded up. A score of 769 is the common offset. The baseline neuron runs without any purchased Neurons. The UI plays saved data and never chooses an action. The lab tapes are independent of live player history. A general replay editor and arbitrary player-match interventions remain open.

**Target switch · encounter 1004.** Iris mobile 3 scores Echo mobiles 1 and 2 at 731 and mobile 3 at 725. With distance edges muted, all three score 725. The tie key switches the shot from 1 to 3. Test the single distance edge to Iris’s first neuron separately. The recorder can also mute commitment inputs or zero installed Neurons on both teams. Each alternative resumes the same registers for one tick, then restores weights and state. [Tests](duel-replay.test.mjs) compare against independent compilation. The longer assault branch instead applies ordinary orders and continues the simulation.

**Simulation evidence · [matched control audit](duel-audit.mjs).** Four starts (1, 19, 37, 55), mirrored seats, same macro policies, prices and 104 sites. All 24 matches reached round 61 without elimination or a draw. Last round with a reported shot in each unmirrored start follows. The cutoff alone does not establish a permanent deadlock.

| Target controllers | 1 | 19 | 37 | 55 |
| --- | --- | --- | --- | --- |
| Evolved Iris and Echo | 49 | 58 | 51 | 55 |
| Original on both sides | 59 | 49 | 49 | 47 |
| Evolved weights with fixed wiring | 58 | 51 | 57 | 57 |

**[Paired interventions](duel-diagnose.mjs).** In the evolved seed 1 run, 19 and 20 mobiles were at their destinations before round 55. All 39 had Construction. Leaving them alone yielded six combat ticks, zero shots and zero casualties through round 60. Issuing assault orders to those units yielded 116 combat ticks, 317 shots and 58 casualties. Both branches remained unresolved. This establishes that orders can restore contact in this case. It does not establish that orders alone explain all unfinished games. Preserve the human instruction to stay after construction. Give the automated player the opportunity to choose a new goal.

In encounter 1000 against the original controller, reversing slots while retaining physical identity changed the first volley. Original seat 1 shooter 1 changed targets from identity 0 to 2 (zero-based). Iris’s targets were unchanged that tick. Isolate equal-key ties from reservation order in evolved-versus-evolved games before attributing their differences to the same mechanism.

**[Priority change](ROADMAP.md#priority-change-after-the-observatory).** B tests automatic redeployment (A04a) before memory and messages. M checks contact. O keeps local execution (A04b) separate until after both. K isolates target and shooter ordering separately. D repeats the mirrored comparison before N changes prices. H tests whether people can explain a target switch and a parked army without prompting. No human playtest result yet.

### A04a automatic orders

**Lab only.** [The compiler](duel-network.mjs) accepts optional redeployment weights per player. At launch, a player using auto can issue a new road waypoint to each living mobile parked at its existing goal. Busy builders, return trips and outstanding journeys stay untouched. All decisions use the pre-launch state. The ordinary movement and combat networks execute the orders. A04b remains separate.

Two affine rows share eight inputs across all owned mobiles. They see progress from home, HP, maximum HP, gun, link, Construction, own entity count and own energy. A positive first row issues an order. The second adds a signed displacement to progress, clamped to the road. No enemy preparation, slot index or hidden information enters these rows. Automatic orders use the same physical destinations as manual orders. The lab shares a learned policy across the two roles, with independent controls for disabling it.

**[Search](duel-orders.mjs) and [results](duel-orders.json).** Two generations, four mutations each, starts 10 and 28 respectively with seat mirrors, 30 rounds. Iris challenged the incumbent on Echo. Wins minus losses determined selection. The first generation produced one winner and none of the second generation displaced it. Four different validation starts used 60 rounds. Each row below lists independent starts in order 1, 19, 37, 55. Seat mirrors reproduced the same results and counts. Open means unresolved at the cutoff. I and E identify the winner with the round of elimination.

| Iris orders | Echo orders | 1 | 19 | 37 | 55 |
| --- | --- | --- | --- | --- | --- |
| Original | Original | Open | Open | Open | Open |
| Learned | Original | I 33 | I 20 | I 38 | I 25 |
| Original | Learned | E 26 | E 33 | E 55 | Open |
| Learned | Learned | E 25 | I 15 | I 30 | E 22 |
| Learned | Always assault | I 52 | I 21 | Open | I 55 |
| Always assault | Learned | E 34 | I 8 | I 35 | Open |

**Interpretation.** Across the four paired learned starts, 1,040 reported shots and 314 casualties occurred before elimination, compared with 985 and 216 through round 60 in the unchanged control. The learned policy beat always assault four times, lost twice and left two games open across the two assignments. The advantage varied by role. These four starts cannot establish balance or generalization.

**What changed.** In the selected weights, the order score rises with missing HP and army size and falls with progress, gun strength and a live link. The displacement increases with energy and army size, and decreases with a live link. For a linked builder it equals twice the entity count plus energy minus 27, before clamping. This makes a short retreat possible with a small, depleted force. The coefficients describe the circuit. Testing whether those responses actually help requires ablations.

**Handoff to D and M.** Compare role-reversed training, more unseen starts, archived targeting policies and always assault. Check for repeated trips to the same location and inspect isolated wins in G. Keep K's slot-order investigation independent. Leave manual play and N’s prices unchanged until these comparisons and human playtests.

### A04a role reversal and transfer

**Lab only.** With the same mutation stream, opponent, budget and start assignments, exchange which targeting circuit carries the challenger mutations and which carries the parent. In both searches, mutation three in generation one won both seat orientations. No second-generation challenger beat it. All 18 final coefficients matched. This is one replicated search path. Testing independent mutation streams remains open.

**[Matched evaluation](duel-transfer.json).** Reuse identical order weights once per matchup. Four fresh pairs of player seeds yield eight assignments by exchanging who receives each seed. Separately, mirror each assignment with the entities, controllers and seeds attached to the same players. These mirrors test symmetry. They do not add independent evidence. The terrain, grants and local movement rules stay fixed. The seeds influence purchasing scores and the targeting tie key. The archived opponents change target selection. They share the macro policy.

Counts are wins / losses / unresolved after 60 rounds for the learned challenger. No draws occurred. All 80 seat mirrors reproduced the physical match totals and outcomes. The rows reuse starts, and the paired row repeats assignments from opposite perspectives.

| Opponent orders | Opponent targeting | Iris challenger | Echo challenger |
| --- | --- | --- | --- |
| Original | Other evolved circuit | 8 / 0 / 0 | 6 / 0 / 2 |
| Learned | Other evolved circuit | 4 / 4 / 0 | 4 / 4 / 0 |
| Always assault | Other evolved circuit | 2 / 3 / 3 | 2 / 5 / 1 |
| Always assault | Other fixed-wiring lineage | 3 / 4 / 1 | 2 / 6 / 0 |
| Always assault | Shipped heuristic | 2 / 5 / 1 | 3 / 5 / 0 |

**Interpretation.** Giving the automatic player orders helped against the original policy. The pilot advantage over always assault did not transfer. The closest repeat was 4 / 8 / 4. Pooling the three always-assault matchups gives 14 / 28 / 6. That pooled comparison varies opponent targeting too. Do not use it as an isolated effect of orders. With learned orders on both sides, the same member of each seed pair won regardless of targeting assignment. The board and seat swap alone cannot explain that result. Four pairs cannot establish that it persists more broadly.

**[Single-order replays](duel-order-forks.json).** Take all four wins against always assault with the other evolved targeter. For each, test the first advance and first retreat that were the sole destination change in a launch, when available. Silence the challenger’s redeployment output for that launch only. Check that exactly one destination changed and restore the original weights for the continuation. Iris on start 3 finished in round 18 instead of 13 without the advance from 26 to 31. On start 23, skipping its advance from 14 to 21 delayed victory from round 16 to 26. Echo on 23 won in round 18 instead of 21 without the advance from 15 to 28. The two retreats tested on start 3 had no effect on the finish round. None of five omissions changed the winner. The fork counters begin after the intervention. These winning examples cannot diagnose losses.

**Decision.** Keep redeployment experimental. Investigate the first divergence when seed assignments change, with separate controls for purchasing perturbations, targeting ties and storage order. Keep prices, terrain, player orders and local execution fixed.

### One entity, one price list

**Design principle.** A tower is a unit with zero Movement. Any two entities with the same parts, damage, location and connections should have the same capabilities at the same prices. Derive differences from physical state, resources, equipment and connectivity. A storage index, drawing symbol or purchase shortcut must never confer a special power. Apply this to both seats and the starting tower. Keep eligibility, pricing, effects and observation in the compiled weights. Test by changing only Movement and comparing the resulting observations and actions.

**Shipped · Vision.** Removed the tower-only Lens purchase, refund, AI action, complexity tier and report fields. Sight is three spaces plus one per Vision level, up to five, at three design points per level. All active entities project live sight locally, even when disconnected. Only connected observations and delivered packets update shared reports. The previous Lens experiments below describe a retired action space. Recheck the economy before drawing conclusions from those results.

**Post-removal symmetry check.** On graph `e09b4e6417bd`, `node duel-league.mjs 30` produced 28 wins per seat, 3 draws and 5 open games across all 64 ordered policy-seed pairs. Reversing seeds mirrored outcomes, action counts and round counts. This checks seat symmetry only. It cannot establish the value of Vision or confirm the difficulty presets.

### Shared service and industry

**Playable.** Give every linked, deployed entity the same preparation actions. Repair restores up to 12 HP for 20 energy. Refit exchanges parts for design points, preserving damage, mobility class and committed launches. A returning unit is at its home dock. A new purchase has no deployed position yet. Let it use the producer’s service link to adjust its design before launch, without granting sight, mining or recursive production.

Production enables launching from the equipped entity. Construction and Movement together enable site orders. Mining lets a linked entity work a deposit within one space, including from the road, once per side per deposit per round. A round pays for work performed during combat, never for toggling a part during preparation. Buy all three from the same design budget. Measure their price in matched self-play with the same openings and competing allocations. Keep simple quick builds and make the equipment they include visible.

#### Industry pricing

Run [duel-industry.mjs](duel-industry.mjs) with `search` and `check` for short screens, `audit` for strong preferences, `normal` for the regular policy and `confirm` for held-out evaluation. Each price changes one component for both seats. Iris and Echo choose all actions through the compiled network. The rival has a −12 marginal preference for the tested part. Early screens use +12 for the player. Normal and confirmation use the regular allocation policy. Other industry prices follow 3/3/3 in search, 3/2/4 in check, audit and normal, then 3/4/3 in confirmation. Matches stop at elimination or the end of round 20.

Normal uses the even rows and columns of the audit seed matrix. Confirmation uses odd rows and columns. Each sweep ran 64 matched starts at each of nine part-price combinations. Entries below are confirmation wins/losses for the regular policy. Draws and unfinished games are excluded from those two counts.

| Part | 2 points | 3 points | 4 points | Provisional price and observed use at that price |
|---|---|---|---|---|
| Production | 23/35 | 23/37 | 24/36 | **3**. Equipped on 769 of 1,269 purchases. The regular policy launched 606 units away from the starting tower versus 525 for the rival. |
| Mining | 22/40 | 25/36 | 37/24 | **4**. Equipped on 307 of 1,232 purchases. Deposits paid 2,646 versus 1,584 before storage limits. |
| Construction | 19/42 | 22/39 | 22/40 | **3**. Equipped on 618 of 964 purchases. The regular policy built 364 sites beyond home reach versus 153. |

At two points the regular policy installed each tested capability on about 90% of purchases. At four, Production and Construction rarely appeared on mobiles. Choose three for those two to retain real allocation choices. Both appear overbought in this comparison. Mining at four showed the strongest evidence for selective investment. The comparison includes opportunity costs and cannot isolate a causal effect per purchase. Next, evolve preferences conditioned on expected return, service access and coverage. Recheck difficulty separately. The regular mirrored 64-game league at 30 rounds finished 28 wins per seat, three draws and five open.

**Audit · remaining differences.** The shared entity model is a goal. Current exceptions are research questions, not permanent rules.

| Area | Current behavior | Next comparison |
|---|---|---|
| Cost and lifetime | Both quick builds cost 16 energy and have the same 32-point design budget. The quick tower carries Production and Mining. The quick mobile spends on Movement, Weapon and Neurons. Each surviving mobile pays 2 upkeep. | Compare cost by actual movement or active parts against the current survivor fee. Rerun matched self-play before changing prices. |
| Repair and refit | Linked towers and docked units share service. Queued purchases use the origin link. | Study mobility changes that preserve wounds, queues and location. |
| Production and territory | Parts control launch, construction and mining. The first surviving tower still anchors radio before docked units. | Test alternatives to site order and compare mining on contact with time spent working. |
| Initiative | Both use the same target and damage kernels. Target ties currently examine mobile enemies first. Shared shot reservations process towers first. | Permute storage order on mirrored boards and compare with a policy using observed target properties. |
| Spatial representation | Towers occupy sites. Mobiles use the road, can hold, retreat and dock, and determine when combat ends. Unlaunched units have no position or sight. | Preserve consequences of motion. Test whether stopping, deploying and moving again can be expressed by one position and movement model. |


**Playtest · live mobile sight.** A player should be able to watch a mobile unit fight beyond its radio network. Every living, deployed unit reveals its Euclidean sight radius (three plus Vision) on the road and at sites, including targets on other stretches. Overlapping observers share a single glow. Loss of the last observer closes that view immediately. The model projects local tower health, queues, enemies and beam endpoints for display separately from policy inputs. Local sight alone never updates the archive, grants a reserve readout or delivers a packet. Only links and successfully delivered memories can leave dated reports. Queued units have no footprint. The final board reveal remains separate.

### Shared computation and mobile upkeep

**Decision.** A returned unit keeps its identity, wounds, parts and behavior. The size of a preallocated array must never veto an affordable purchase. An empty army may spend a 200-energy reserve on twelve 16-energy units, and an army with survivors can buy just as many. Both seats use the same rules. Shared computation here means weight reuse. Units still need radio links to share information.

**Implementation.** The Duel graph contains shared sparse ReLU kernels for targeting, volley decisions, withdrawal, movement, damage, distance and radio propagation. Each call gathers local inputs and writes to its own activations. Radio repeats a shared layer to a fixed point or its compiled iteration bound. State remains private to the appropriate entity and seat. The simulator stores no entity-specific policy in the view. The initial five mobile lanes per seat are scratch capacity only. A recurrent output requests more space when the planning queue fills. The generic runner grows both banks together, transfers named state without spending a turn, and resumes with the same seeds. Snapshots retain the active dimensions.

The static bundle includes a shape compiler. It takes dimensions and fixed configuration and writes sparse weights, without reading play state. The original compiler supplies the same definitions offline. All legality, unit decisions, communication, allocation requests, fees and outcome checks execute in the weights. A larger army still takes more computation. Candidate comparisons and contact edges grow roughly quadratically. Profile recompilation and frame time on phones before making any claim about very large armies.

**Accounting.** A mobile purchase costs 16. Charge two per surviving mobile on each cleared road after resolving the last simultaneous volley. Deduct from this round's generation including surviving mines before adding net income to storage. Neither towers nor casualties incur a bill. No debit to reserves, negative energy, forced removal or final payout. Display the all-return estimate during preparation and the actual fee after settlement. A change in generation, mine ownership or survival may move the actual payout. At 40 gross with thirteen returning units the next deposit is 14 before storage limits. At 20 returns the entire 40 is used. Unspent reserves can fund a temporary overshoot.

#### Maintenance evidence

Run `node duel-maintenance.mjs search current` and `node duel-maintenance.mjs check current`, then repeat for `mixed`, `scout` and `patrol`. Run `node duel-maintenance.mjs long patrol` for the finalist comparison. Use the emitted JSON lines to compare identical starting pairs across prices. The first two batches per price use 32 starts each for the existing policy and eight each for the other pairs. Current games run up to 30 rounds, mixed and scout to 12, patrol to six. The long run uses eight further paired starts up to 15 rounds. This gives 912 games including controls. A cutoff is never an in-game loss.

The current policies returned zero units on all sampled starts, so their results cannot select a price. The lab varies component preferences and retreat weights without scripting moves or changing the live champion. Mixed and scout pair a variant with the champion. Patrol pits two return-oriented variants against one another. Compare reinforcement pressure against the number of side-rounds where the energy balance after payout falls below 16. Keep room for a reinforcement and avoid making scouting prohibitively expensive. Do not optimize for a particular army size.

| Fee | Patrol peak across both six-round sets | Purchases across those sets | Side-rounds below 16 |
| --- | --- | --- | --- |
| 0 | 13 | 332 | 0 |
| 1 | 12 | 323 | 0 |
| 2 | 11 | 312 | 0 |
| 3 | 10 | 285 | 0 |
| 4 | 9 | 267 | 2 |
| 6 | 8 | 229 | 7 |
| 8 | 7 | 194 | 26 |
| 12 | 6 | 152 | 57 |

In the longer games, three cost 12 side-rounds below 16 while two produced none. Two allowed a peak of 16 units versus 14 at three. Use **two provisionally**. All eight two-energy patrol games were still running at 15 rounds, as were seven at three. This is an economic stress test, not evidence of improved match resolution or human balance. Next test learned spending under upkeep, economic recovery after losing production, voluntary retirement if stalled, longer matches and difficulty calibration.

### Atoms, neurons and the director

**Decision.** Design the physical possibilities and the qualities of good play. Let the players learn how to win. Let a separate designer search for worlds with several ways to win. Preserve one board, the existing order tokens, the shared simulation and fast placement. New experiments should be reversible, one capability at a time. Begin with play against a human after each step.

**What a player sees.** Keep Quick builds. The director proposes two understandable branches. Show what each discovery makes possible. Preview any equipment trade before the player confirms a refit. Let a curious player open the parts, edit them and follow a signal through the board. A favorite carries a recipe to another run under that run's budget. Never carry free strength. Aim for a seeded technology tree with a stable ancestry, useful names, a visual demonstration and an optional pinned starting branch. Offers should persist while a player saves up. Give both seats the same legal design space. Vary guidance separately from enemy skill and the energy handicap.

**Playtest · disappearing choices.** Players couldn't plan for a later upgrade when each tap replaced both choices. Keep the whole path visible. A player should be able to explore a sibling, return to the exact previous build and understand what the swap costs before applying it.

**Playable · reversible tech tree.** At Design and Mining, one shared allocation kernel produces two children at each of seven forks. A run seed and a base design determine all three steps. Each edge either spends available design points or trades one part for another. Prefer retaining earlier gains, preserve mobility class and favor radio paired with compute. The network exposes all 15 allocations, including the base. Selecting a descendant takes all its prerequisites. Selecting a different path replaces the allocation in one model transition. Undo selects the parent. No browsing action changes the opponent seed or spends energy. Manual edits, presets and loading a favorite establish a new base. Saving preserves the allocation only. The opponent still allocates directly.

**Current refits and refunds.** Preserve location, launch assignments and accumulated damage. Reject a refit if it changes movement class or leaves zero HP. Design points and energy remain separate. Test whether free refits undermine commitment before introducing a fee.

#### Discovery and engineering

**Human playtest.** The branches felt unrelated. A player could not tell why gaining one part took another away, or why some parts stopped at one level and others went further. Both quick designs spend 31 of 32 points. With a minimum part cost of three, the first branch necessarily trades equipment. The generator searches legal swaps with a seeded preference for variety. Its edges do not establish technological prerequisites.

**Agreed direction.** Keep two decisions separate.

- **Discover a capability.** The director composes a stable tree for the run from the available atoms. Each edge should explain what the parent enables. For example, observing movement and remembering a past observation could enable tracking. Tracking could support prediction. Unlocks stay learned for the run. Browsing and discovering never strip equipment from an existing unit.
- **Engineer a unit.** Choose which learned capabilities this particular body carries. Keep quick builds, saved recipes and reversible previews. Show the resulting behavior, total energy, running cost and any refund before confirmation. The player explicitly chooses what to remove. Preserve damage, position and queued work. A favorite still needs its parts unlocked and paid for.

**Economy experiment.** Test replacing the 32-point allowance and flat purchase price with a body cost plus energy for installed parts, shared by both seats. Compare many cheap units against a few expensive specialists. A capability with one effect can be a switch. A repeatable part should say exactly what the next level buys. Give any ceiling a physical or computational reason. Keep runtime safety bounds explicit. Test increasing marginal prices, diminishing returns, operating energy and complexity-based upkeep one at a time. No prices, research currency, unlock schedule or refund rate have been selected.

**First playable test.** Use one small technology family that the existing simulation can demonstrate. For example, a second targeting neuron can coordinate with allies over radio. Show why both inputs matter by replaying a volley with the link muted. Ask a player to unlock the capability, fit it to one unit and explain which other units changed. Check that a sibling remains available and that an unaffordable draft never silently sells another part.

**Lab test.** Compile prerequisites, eligibility, quotes, payment and settlement into weights. Run the same model for humans and bots. Compare the current economy with direct energy pricing on matched seeds, swap seats and retrain both policies for each economy. Check held-out games for viable specializations, runaway leads, idle turns and refund exploits. Verify replay, saving and refit accounting before recalibrating difficulty. Human comprehension remains a separate playtest.

### Capacity and behavior

**Design review only.** Joe rejected all five [Workshop B](technology.html) layouts. A player could see what they lost without understanding why the new part did what it did. Require a causal explanation for each investment. A part supplies capacity. A circuit chooses how to use it within the player's orders. A discovery can save a useful combination of hardware and wiring. Changing the wiring should never silently replace equipment.

**Evidence.** [Industry pricing](#industry-pricing) established use of forward production and construction. At the provisional prices the regular policy launched 606 units away from home versus 525 and built 364 remote sites versus 153, yet lost more often than it won in both comparisons. Use alone cannot establish value. Those prices bought switches and cannot price throughput. [Targeting experiments](#evolving-local-targeting) found distinct policies but no clear advantage for mutable wiring. Keep a fixed controller as a control and check mirrored starts and slot permutations.

| Today | Buy one more | Let the circuit decide | Constraint and visible test |
|---|---|---|---|
| Neurons unlock wounded-target priority and coordination | One more bounded weighted computation on available inputs | Which features to combine and how to rank legal targets | Spend computation per evaluation. Replay the same volley with that node muted. A preference for low HP must come from its connections. |
| Memory extends one prescribed offline report by 64 ticks per level | One more writable scalar register | What to write, retain, read or overwrite. It could track recent damage or last contact | Reads and writes use computation. Position, HP and age need encoding. Clear one register and replay. Radio still has to carry any message. |
| Mining pays six energy per worked deposit per side per round | One more unit of local work per tick assigned to extraction | When to extract and which accessible source to use | Debit available stock, power and free storage. Show actual yield and the bottleneck. |
| Production grants launch permission | The same work assigned to assembly | Split effort between authorized jobs or finish one first | Consume local inputs and energy. Show remaining work and earliest completion at current allocation. Extra queues alone cannot increase output. |
| Construction grants a site order to a mobile | The same assembly work at a destination | Allocate available effort among approved builds or repairs | Builder must arrive adjacent. Show delivered material and progress. Interrupting work stops progress. A surviving builder stays until ordered elsewhere. |

**Minimal operations.** Store a quantity, transfer it over a valid connection, transform local inputs with work, sense, compute and remember. Information can be copied subject to bandwidth and observation rights. Matter and energy must be accounted for. A faster factory can still starve for inputs. A second worker on a depleted deposit cannot duplicate stock. Let yield, tool specialization, range, parallelism and conversion loss earn their complexity through separate comparisons. A stationary and a mobile body use identical operations.

#### Two equal-cost factories

Illustrative arithmetic, no simulation or proposed prices. Compare identical factories in independent copies of a site. Each has 3 work per tick, 12 energy, space for 6 raw units, an empty inventory and a deposit of 6. Each work costs 1 energy. One extraction moves 1 unit into storage. Three assembly work consume 3 stored units to finish one ordered body. Inputs arrive at tick end. Finished bodies cannot help in this example.

| Tick | Early delivery | Stock first | Energy left for each |
|---|---|---|---|
| 1 | Extract 3, store 3 | Extract 3, store 3 | 9 |
| 2 | Assemble, 1 body and 0 stored | Extract 3, store 6 | 6 |
| 3 | Extract 3, store 3 | Assemble, 1 body and 3 stored | 3 |
| 4 | Assemble, 2 bodies total | Assemble, 2 bodies total | 0 |

An attack on tick 3 favors early delivery. Losing access to the deposit after tick 2 favors stock first, which still finishes both bodies. Early delivery can only finish one. With neither disruption the schedules converge. Two useful strategies already follow from one material and a deadline. If storage is only 3, stock first fails. If work is increased without more energy, the same jobs can finish sooner but total output stays bounded.

**Try a second material on paper.** Replace the six units with four metal and two crystal. If every body consumes two metal and one crystal and both are always co-located in that ratio, bundle them. Nothing changes. Now put the crystal at an exposed source and allow a hull to use three metal or a sensor body to use one metal and two crystal. Both still cost three assembly work. With access to both sources for the first tick only, taking three metal gives a hull on tick 2 but leaves just one accessible metal. Taking both crystals and one metal gives a sensor on tick 2 and leaves three accessible metal for a hull by tick 4. If a hull is essential on tick 2 there is a real trade. This assumes both sources start in reach, the metal remains accessible and neither body restores access. The recipes deliberately introduce specialization. Test whether geography and a single stock already deliver the same dilemma before adding permanent recipes, currencies or UI.

**Boundaries.** Keep conservation, locality, private observations, legal orders, simultaneous settlement and deterministic replay fixed in the model. Allocate contested finite stocks symmetrically, carrying any indivisible remainder forward. Track material in transit, unfinished jobs, finished bodies and wreckage exactly once. A radio link carries information and cannot teleport inventory. Keep numeric precision, unroll length, register width and graph capacity explicit in the lab. Report saturation and repeat at larger bounds. The 32-point pool, per-part caps and three-step tree are design hypotheses. Compare marginal prices and bottlenecks before replacing them. Keep discovery separate from fitting and expose only combinations with a demonstrable effect.

#### Factory lab results

Run `node factory-audit.mjs`. The [compiler](factory.mjs) emits a recurrent ReLU cell for a four-tick factory. Orders request integer extraction and assembly work, including idle and split work. One assembly work converts one stored unit to durable progress. Three progress deliver a body. Assembly can free storage for incoming material but cannot use that tick’s extraction. Rejected orders leave the physical state and clock untouched. The [audit](factory-audit.mjs) branches from snapshots and checks legality independently. It replays every candidate from reset, checks resources after every accepted tick and groups both futures by identical two-tick openings. Best continuations are attainable bounds, not predictions of a trained policy.

At 6 storage and 12 power, there were 30 openings, 1,556 complete schedules with access and 222 if access ended after tick two. Exactly one opening delivered by tick two and exactly one guaranteed two bodies despite losing access. They differ.

| After extracting 3 on tick one, tick two does… | Bodies by tick two | Best final with access | Best final after cutoff |
|---|---|---|---|
| Assemble 3 | 1 | 2 | 1 |
| Extract 1, assemble 2 | 0 | 2 | 1 |
| Extract 2, assemble 1 | 0 | 2 | 1 |
| Extract 3 | 0 | 2 | 2 |

Across 91 settings (storage 0–6, power 0–12), 203,200 candidate transitions passed including rejected orders. With 12 power, storage 3–5 permits two deliveries with access but only one after cutoff. At 11 power no schedule can afford twelve work. This is a deadline trade-off, not evidence for a balanced economy. Both extreme openings spend every available action on a single task because deadlines coincide with whole jobs. No attack, observation policy, learning or combat value was simulated.

#### Split work results

Run `node factory-split.mjs --details` for the alternating frontiers and one replayable witness per gain. Each order token gives access, extraction and assembly. The compiler now permits several small bodies to finish together. The comparator permits idle time and partial effort in either mode. Alternating orders can switch tasks every tick. Mixed orders can also do both together. Each plan shares its opening until the specified possible cutoff, then branches on observed access. The planner knows the possible cutoff time, never the outcome in advance.

For each reachable state the search retains outcomes no other plan matches or beats on all four counts (early and final bodies in open and interrupted futures). A gain means at least one mixed outcome cannot be matched simultaneously by any alternating plan. It need not beat every plan on every count. Checks independently validate legal transitions and replay retained plans in fresh cells. An initial replay caught the search resuming from the wrong snapshot at a fork. Restoring the shared prefix before branching fixed it.

With 6 raw units, 6 storage, 12 energy and 3 work per tick, horizons 4–6, early deadlines 2 through the penultimate tick and cutoffs after any nonfinal tick gave 38 settings per job size.

| Work per body | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Settings gaining a delivery option | 15 | 15 | 0 | 12 | 0 | 0 |

**42 of 228 settings.** For a four-work body, extract two, then extract two while assembling one, then assemble three. A body arrives by tick three even if access ends after tick two. Alternating needs at least two extraction and two assembly ticks. This timing gain survives horizons four through six. Move the early deadline to tick four and it disappears. For two-work bodies and a tick-two deadline and cutoff, splitting can deliver one early and finish three with access or two without. An alternating plan that delivers one early can finish only one after cutoff. Waiting to stockpile instead can still finish three after cutoff.

Keep split allocation available to controllers. These gains depend on timing and integer work, and the settings are not sampled games. The frontier is an attainable bound. It does not establish that a learned controller finds these schedules or that players need a fractional allocation control. Preserve the unchanged three-work case as a negative control.

#### Learned factory allocation

Run `node factory-policy.mjs --details` to retrain and replay. [Frontier search](factory-frontier.mjs) provides one highest-sum demonstration per training case, retaining the first tied plan. This is offline imitation, with no combat or self-play. A shared 13-input, 16-hidden-unit ReLU scorer ranks legal one-step forecasts from the same factory cell. Inputs include a bias, order quantities, job size, relative times to deadline, possible cutoff and end, current access, and forecast energy, inventory, deposit, unfinished progress and bodies. Both futures must choose identical orders until the cutoff becomes observable. No hidden future access or teacher labels enter evaluation.

Hold out all six job sizes for timing triples where (horizon + 2 × deadline + cutoff) mod 3 = 0. Both modes get 150 training and 78 held-out cases, 1,608 demonstration steps per epoch, 32 epochs and seeds 11, 23 and 47. Single-option steps need no gradient. Mixed policies score more legal candidates. Equal examples and epochs do not imply equal compute. Fixed linear rankings maximize extraction or assembly first, using the other activity to break ties.

| Policy | Open early | Open final | Cut early | Cut final | Sum |
|---|---:|---:|---:|---:|---:|
| Mine first, either mode | 90 | 182 | 86 | 155 | 513 |
| Assemble first, either mode | 110 | 182 | 83 | 119 | 494 |
| Alternating 11 | 79 | 162 | 73 | 125 | 439 |
| Alternating 23 | 93 | 179 | 85 | 140 | 497 |
| Alternating 47 | 104 | 180 | 91 | 133 | 508 |
| Mixed 11 | 94 | 175 | 78 | 123 | 470 |
| Mixed 23 | 100 | 166 | 81 | 125 | 472 |
| Mixed 47 | 107 | 181 | 89 | 131 | 508 |
| Best attainable alternating sum | 110 | 182 | 101 | 149 | 542 |
| Best attainable mixed sum | 122 | 180 | 110 | 146 | 558 |

Each early body counts again at the end. Open and interrupted futures carry equal weight. A bound row sums one optimal plan per case, so its individual columns can be exceeded. Mixed seeds split in 0, 5 and 11 held-out cases respectively. Only seed 47 obtained outcomes beyond the alternating frontier, in three cases. The two trained modes averaged 481.3 and 483.3 points respectively. Three seeds and one timing partition give weak evidence for a general advantage.

**Replayed decisions, seed 47.** With job 4, horizon 4, deadline 3 and possible cutoff after tick 2, extract 3, extract 2 while assembling 1, then assemble 3. Both futures deliver by tick 3, which alternating cannot match. With the same job and cutoff but horizon 6 and deadline 2, the controller extracts 3 and idles. After cutoff it cannot acquire the fourth input. It delivers only in the open future. Both futures could have delivered by the end. The earlier deadline is impossible in this case.

**Diagnosis.** The controller has the observation needed to anticipate the risk. The objective ignores progress between checkpoints. Among 1,379 mixed training decisions with alternatives, 302 labels chose idle and 121 chose split work. Some waiting can be optimal. Imitation penalizes other equally good actions and never teaches recovery off the demonstrated path. These are hypotheses about failure, not causal findings. Keep the live game unchanged. Compare action values for all legal choices before adding inputs, materials or UI. Reserve fresh timing cases for confirmation because this split has now informed the design.

#### Smallest useful vocabulary

Treat an atom as an operation with typed inputs, outputs, a cost, and a limit. Use a position, direction, medium and tick for space and time. Quantities include energy, integrity, range, intensity, uncertainty, age and a bounded message vector. A recipe can only use inputs the entity possesses. These are research proposals beyond the current model.

| Operation | Inputs and consequence | What to vary |
| --- | --- | --- |
| Store and release | Accumulate a finite quantity, spend it, leak it or replenish it from an accounted source | Capacity, throughput, loss |
| Emit and propagate | Send a pulse or sustained flux through cells, carrying energy or a signal | Direction, aperture, spectrum, speed, falloff |
| Couple | A material or field absorbs, passes, scatters, reflects or redirects part of a flux | Fraction, medium, angle, saturation |
| Detect | Convert incident flux into a local observation with provenance | Sensitivity, precision, noise, bearing |
| Transform and remember | Weighted sums, thresholds and recurrent state turn observations into bounded outputs | Neurons, latency, memory, learning rate |
| Act | Spend a quantity to move, change integrity, create a local interaction surface or emit again | Impulse, area, upkeep and decay |

Start with scalar quantities on the existing Euclidean board. Add direction, travel time or a medium only when it creates a measurable choice. Keep information distinct from usable energy. Bound propagation, fan-out, storage, computation and feedback per tick. A receiver cannot acquire more energy than arrives. A generated circuit cannot peek into hidden state.

| Example recipe | Composition | Counterplay |
| --- | --- | --- |
| Passive sight | Detect light reaching a sensor along an unobstructed path | Occlusion and poor contrast |
| Radio | Encode a message, emit broadly, attenuate through terrain and decode above threshold | Interception, noise, distance |
| Laser link | Same operations with narrow aperture, aiming and a strongly occluded channel | Break alignment or obstruct the path |
| Radar | Emit a timed pulse, reflect a fraction from a surface, detect a return and remember elapsed time | Absorption, clutter, revealing the emitter |
| Physical shield | A persistent surface intercepts incoming flux and spends finite material integrity | Flank it, wear it down or attack from another angle |
| Force field | An emitter spends stored energy sustaining a temporary surface with the same coupling operation | Exhaust the supply, overload the surface or destroy the emitter |

A useful test is whether a mirror, a relay and a decoy can reuse those operations without a new class switch. Do not build a full wave simulator to prove that test. Start with one obstruction and two paths. Charge a cost only for a capability with a visible benefit and a plausible response.

#### Computing as a resource

The current model reuses two optional hidden ReLU activations across candidate targets. These are logical channels in a fixed graph. Purchasing a neuron enables its contribution. It does not resize the browser model. The first detects health below half. The second detects lethal damage already committed by linked shooters. Resolve intentions in mirrored order, then apply all fire simultaneously. Only targets within the shooter's own range qualify. An allied processor with both neurons and upgraded radio shares the second calculation through a surviving link. An unarmed tower can do this. Breaking the link removes assistance. The controller also uses the neuron count in its previous hold and retreat logic. The current operations and messages are programmed. Eventually evolve which functions these channels implement, how much state they retain and which observations they transmit.

#### Pricing experiment

Separate the inner search for winning players from the outer search for interesting environments. Keep specialists, generalists and counters in an archive. Retrain populations under candidate prices before making strong claims. Track successful strategy diversity, cyclic counters, decision changes after observation, coordination with and without links, adaptation versus fixed plans, recovery after early losses, duration and human legibility. Use matched ablations and unseen opponents. Never score a game as good solely because players bought a part. Test longer games when infrastructure cannot pay back before elimination.

The first price screen holds four spending policies fixed across eight price lists. Each ordered pair plays eight starts, then eight different starts, then repeats the latter with left-side shot coordination muted. That is 2,304 games. The archive uses the champion and three variations emphasizing neurons, radio and broader information. This is a price comparison without a new inner training run. Each unit costs 16 energy and has a 32-point design ceiling. Physical levels cost four. The table gives validation results. Purchase counts and wins with coordination enabled or muted use the left seat only.

| Menu | Vision / radio / memory / neurons | Two-neuron purchases | Wins on / muted out of 96 |
| --- | --- | --- | --- |
| flat | 4 / 4 / 4 / 4 | 238 / 1025 | 55 / 54 |
| compute | 4 / 2 / 4 / 2 | 1159 / 1224 | 52 / 48 |
| information | 2 / 2 / 2 / 2 | 1379 / 1583 | 51 / 50 |
| neuron | 4 / 4 / 4 / 2 | 1131 / 1149 | 52 / 52 |
| middle | 4 / 3 / 4 / 3 | 742 / 1152 | 47 / 46 |
| broad | 3 / 3 / 3 / 3 | 601 / 1179 | 46 / 45 |
| relay | 4 / 2 / 4 / 3 | 629 / 1134 | 47 / 46 |
| local | 4 / 4 / 4 / 3 | 584 / 1050 | 51 / 47 |

Choose **broad** provisionally for simple prices and room for both low and high compute. Compute made three policies more competitive but two neurons nearly universal. Under broad, across both seats the four policies won 40, 33, 19 and 4 of 48 appearances each. The champion still wins most. One extra left win with coordination is weak evidence. Check whether information changes investments, then let policies relearn and retune grants. Keeping the existing grants, a 256-match balanced check per preset yielded 246, 127, 10 and 8 player wins respectively, with two Normal draws. The previous calibration below predates these rules.

### One unit, many roles

**Playtest decision.** An invulnerable scout with a prescribed round trip made reconnaissance feel like a separate rule. Remove that exception. A tower, a mobile attacker and a courier are allocations of the same finite resources. The opening tower participates in the shared combat and information network. Losing it is survivable.

Let the player and both automated seats spend the same budget on durability, movement, firepower, observation, communication, memory and local intelligence. Zero movement means placement on a pad. Mobility opens the road and spends capacity otherwise available for combat or sensing. Allow an unarmed build. All units can be targeted and destroyed. Keep a fast path for placing and deploying and expose the allocation directly. Preserve physical ranges, simultaneous fire, persistent damage and combat to completion.

Every unit should use the same small recurrent policy with local observations and messages. It can advance, retreat, hold, attack, observe and transmit. A fast observer, armored escort or mobile relay should be a description of measured behavior. Never add a class flag, scripted scout route, immunity, instant global knowledge or reward for matching a named archetype. A disconnected observation must travel on a surviving carrier until a connected path exists. A relay can complete that path. Losing the carrier before delivery destroys the undelivered information. Distinguish live observations from timestamped memory.

**Evidence standard.** Separate hand-programmed priors, generated point distributions and behavior that actually occurred. Track held positions, retreats, reports, relay use and losses, including zero counts. Compare archived policies and evolve the marginal values of capabilities in the lab. Demonstrate whether a signal affects decisions with an ablation. Inspect an escort’s choices before claiming intentional protection.

#### Historical first shared-unit experiment before elimination

Eight points buy capabilities. The compiled recurrent controller uses hand-programmed rules for target choice, holding and retreat. Judgment, remaining health, weapons and stored observations influence decisions. Memory keeps one occupied site for 64 or 128 steps, favoring the core. A surviving radio path to the core can deliver it before the carrier reaches home. Preserve observation time and discard superseded information. The model generates allocations. It has yet to learn the controller or a communication protocol.

Run `node duel-units.mjs 30` for 64 ordered seed pairs at equal Normal, Veteran and Mining settings. With units at 20, repairs at 10 and core damage at 3, 58 matches remained open. After a small parameter sweep we chose 16, 20 and 1 respectively. Iris and Echo each won 28, four ended in simultaneous destruction and four remained open at the measurement cutoff. Mirrored starts test symmetry. These results do not calibrate the existing difficulty presets against humans.

The seats bought 176 distinct mobile allocations and 33 stationary ones. We observed 314 returns, 682 deaths with undelivered information and 282 delayed site reports. Of 18 unarmed deployments, 14 carried and sent information. Inspect seed 1, round 6, Iris slot 32. A 3/1/0/0/2/1/1 unit sent its report and returned home. The next test is whether acting on reports improves results.

`node duel-selection.mjs` now follows the whole part list. The original experiment compared seven single-component allocation biases. Favoring weapons won 8/8 selection games and 7/8 on separate starts against baseline scores of 3/8 and 5/8. Keep this candidate in the lab pending wider cross-play and tests of weapon pricing.


### Duel physical geography

**Player feedback.** One of the pleasures of Defender is discovering a site covering several stretches of road. A visually folded lane with linear rules lost that choice. In Duel the road constrains travel. Physical distance governs interactions. Use Euclidean radii in board units so circles, legal sites and the simulation agree. Relays can communicate across folds, observe remote stretches, collect a passing scout’s delayed report and support construction there. A single tower can connect two parts of the network while firing on several passes. Protecting or removing it should matter without an explicit chokepoint bonus.

Compile site and road coordinates into the weights. Use the same geometry for preview, sensing, scout transfers, shooting, squad contact and legal construction. Preserve simultaneous fire, hidden information and exact seat symmetry. Test inclusivity at the radius, diagonal exclusions, multiple stretches, severed supply and delayed observations. Recalibrate from complete games whenever geometry changes.

The 49 positions are the actual points of the original switchback. The number of combat ticks now follows that finer spacing. All 104 off-road tiles sharing an edge or corner with the route are sites, including the outer turns. The two starting road points are exclusively for movement. No pad doubles as a home reserve sensor. A pad at B4 can reach the upper and middle passes and link to B6 directly across the middle road. A home site and the nearest inner pad are √2 apart. A diagonal offset of two by one is √5, outside base radio reach, within an opening tower’s upgraded radio range. Site names use the physical coordinate, starting at A1. The compiler exports the same target and link masks for drawing. This applies to Duel. The original Defender and Attacker baselines keep their own rules.

### Duel settings and economic handicaps

**Decision.** Let a beginner face a clever rival with extra income on their own side. Let an expert play a sparse ruleset under severe economic pressure. Keep three independent choices, each with a slider and named stops. Show the current grant. The player can change any setting before the first purchase of each round. The graph locks settings through planning and combat. Changes cost no order, consume no policy randomness and leave previous payouts intact. Restart retains the settings. Keep a replay’s initial settings and record each change at its round boundary.

* **Difficulty** divides 80 recurring base energy. Both players open with 24, store 120 and use identical prices, stats, sight and victory rules. Normal is even. Easy and Hard exchange the same advantage. Alternating integer payments achieve a half-point average without rounding drift. The schedule follows round parity even after a change. Extreme favors the rival. No hidden correction when a player does well.
* **Intelligence** changes the rival’s scoring policy. Rookie explores heavily. Apprentice accounts for threats and mines. Tactician also reacts to reported positions. Veteran trusts the scores most. All four use the same sensors and action permissions. The evolved policy shares a hand-programmed exploration and perception circuit. Future experiments can vary planning depth, memory and learned policy maturity while holding the economy fixed.
* **Complexity** starts with Basic construction and deployment. Repairs, Economy, Design and Mining cumulatively add capabilities to both seats. Lowering complexity closes future purchases, preserves existing upgrades and units, and suspends mine income below Mining. Default to Normal, Veteran and Mining.

**Territory produces energy.** B3 and N7 are close to home. H4 and H6 invite competition. A linked miner within one space of a diamond earns six energy per unique deposit after combat, subject to storage. A severed tower can still fight. Reconnect it to resume production or destroy it and build on the vacant site. Public geography and base grants disclose no hidden occupancy or earnings. Investment, raiding and reconnecting compete with destroying the remaining units. The graph computes payouts, connectivity, legality, opponent scores and all timing. The browser sends setting tokens and renders outputs.

### Economic calibration evidence

**Current rules · elimination.** Losing all entities ends the match. Both empty means draw. No terminal payout. Each surviving mobile incurs upkeep when the round settles, including guards. A tower anchors radio in home-relative order, falling back to a mobile at home or on station. Earlier calibration results below describe the rules at the time of each experiment.

#### Learning by self-play

Run `node duel-train.mjs` to reproduce the policy and training log, then `node compile.mjs`. Each of five generations tests 12 mutations on eight matched starts against the incumbent. Alternate the challenger seat. Promote only after a positive win minus loss score in selection and another eight-game check. Fitness awards no tactic, mine, survival time or intermediate damage. Both seats inherit the same champion to preserve symmetry. The browser runs fixed weights without online training.

The 18 evolved coefficients adjust component allocation, build depth and support, mining, repairs, deployment, threat response, investment and local retreat. Feature definitions, legal actions, targeting, controller structure and exploration are programmed. A first policy with 100 starting energy routinely ended games before the handicap paid. We tested opening reserves and tower allocations, then retrained from zero offsets with 24 energy and an ordinary starter. The final policy beat zero offsets on all 64 held-out starts. It favors motion and weapons and discounts memory and radio. That result compares one opponent on one map. Test archived opponents, policy diversity and information value next.

The 64 Normal starts from `node duel-units.mjs 30` produced 1,012 mobile purchases across 27 allocations and 682 tower purchases across 38 allocations. The most common mobile design was 1 armor, 2 movement and 5 weapon (214 purchases). We saw 724 mobile relay unit-ticks, 176 deaths with undelivered information and no retreats or delayed deliveries. Investigate a population of opponents before concluding information has no value.

#### Historical elimination calibration before priced neurons

Use `node duel-check.mjs balanced` and `node duel-check.mjs pairs` for four pairings of each of the 256 possible policy RNG states per seat. These 4,096 games use Veteran and Mining. Each row excludes draws and games still open after 30 rounds from the win fraction. The game itself has no cutoff.

| Preset | Average base energy, player / rival | Target | Wins | Losses | Draws | Open | Decided wins |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 46.5 / 33.5 | 90% | 948 | 74 | 2 | 0 | 92.8% |
| Normal | 40 / 40 | 50% | 495 | 495 | 32 | 2 | 50.0% |
| Hard | 33.5 / 46.5 | 10% | 74 | 948 | 2 | 0 | 7.2% |
| Extreme | 29.5 / 50.5 | 1% | 18 | 1006 | 0 | 0 | 1.8% |

Sweeps of recurring transfers and successive seed grids moved the Easy and Hard transfer from 4 to 5.5 to 6.5 and Extreme from 10 to 10.5. Two further 16×16 grids (`audit` and `confirm`) gave Hard 22 wins in 509 decisions and Extreme one in 511. Results are sensitive to seed selection. Mirrored matches are correlated, Normal parity follows from symmetry, and none of these numbers estimates human win rates. No live adjustment uses the score.

#### Historical Euclidean board calibration before shared units

The longer road gives a tower repeated opportunities to fire. At the original 5 damage per tower and 6 per core all 64 initial matches remained open after ten rounds. On the first 24 paired starts at equal income, 3/4 damage left 23 open at 30 rounds, 2/3 left four, and 1/2 left three. At an eight-point transfer the weakest towers still allowed the disadvantaged seat five wins in 24 games. Start with 2/3 damage and keep the deployment and investment prices. Each 14 HP of squad strength still deals five damage. The compiled policy scores physical depth and the number of reachable road points. No named site receives a special cross-bend bonus.

Iris occupies the player seat and Echo the opponent seat, both at Veteran with Mining. The same local policy plays both sides with varied initial random states. Run `node duel-calibrate.mjs --sweep` to compare transfers on the browser starts and `--presets` to check both seats. Run `--physical-check` on four separate grids of initial states. These additional seeds were used in earlier research with different rules. They check sensitivity to starting conditions, not generalization to humans. Rates exclude games still open at 30 rounds. No draws occurred.

| Preset | Your base / rival | Target | Browser wins / decisions | Open | Separate starts | Open |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 43 / 37 then 44 / 36 | 90% | 342 / 381 (89.8%) | 3 | 884 / 985 (89.7%) | 39 |
| Normal | 40 / 40 | 50% | 172 / 344 (50.0%) | 40 | 434 / 868 (50.0%) | 156 |
| Hard | 37 / 43 then 36 / 44 | 10% | 39 / 381 (10.2%) | 3 | 101 / 985 (10.3%) | 39 |
| Extreme | 33 / 47 | 1% | 3 / 383 (0.8%) | 1 | 3 / 1019 (0.3%) | 5 |

Normal is symmetric by construction. Stalled matches and the small number of Extreme wins still need attention. Measure richer policies and human play before changing payouts again.

#### Historical results with logical distances (commit 49d5fd3)

At the original grants, Veteran and Mining, the 384 starts per preset gave 353, 176, 31 and 0 player wins respectively. The 256 additional starts gave 247, 119, 9 and 0. Across all starts Normal had 50 games open at 30 rounds and Extreme had one. No draws. These are the pre-recalibration results at commit `c9113de`.

**Recalibration.** Keep the same starting capital, 80 total base income, prices, sight and combat policy. At Veteran with Mining, Iris occupies the player seat and Echo the rival seat. Both use the same compiled policy with separate initial random states. Count decided games and report games still open after 30 rounds separately. For the live result weight each of the 384 selectable starts equally, as the browser does.

Run `node duel-calibrate.mjs --sweep` for nine transfers of 3 through 7 in half-point steps on 640 starts each. Exchange seats and reverse the transfer for Easy. Four points gave 54 wins in 639 decisions on Hard. Six and a half gave six in 640 decisions on Extreme. Small changes cross purchase thresholds. A larger transfer can occasionally produce more wins for the weaker side.

The first additional 1,024 starts gave Hard 65 wins at four points. We used these starts for refinement (`--refine`). Three points gave 94 wins in 1,022 decisions there, but 66 in 384 on the playable starts. Three and a half gave 67 in 1,024 and 48 in 384 respectively. Keep four for its proximity to the target on the playable starts. Easy mirrors Hard. Normal stays even. Extreme gives the player 34 on odd rounds and 33 on even rounds.

Reproduce the browser distribution with `--presets`. Use `--fresh` for eight additional 16 × 16 grids reserved until after selection. These observations share policy seeds within grids. Treat them as sensitivity checks. The targets apply to self-play at these settings. Human win rates remain unknown.

| Preset | Target | Browser wins / decisions | Open | Fresh wins / decisions | Open |
| --- | --- | --- | --- | --- | --- |
| Easy | 90% | 350 / 384 (91.1%) | 0 | 1917 / 2045 (93.7%) | 3 |
| Normal | 50% | 176 / 352 (50.0%) | 32 | 958 / 1916 (50.0%) | 132 |
| Hard | 10% | 34 / 384 (8.9%) | 0 | 128 / 2045 (6.3%) | 3 |
| Extreme | 1% | 5 / 384 (1.3%) | 0 | 14 / 2047 (0.7%) | 1 |

#### Historical calibration under the twelve-tick limit

Iris and Echo denote the player and rival seats here. Both run the same compiled Duel policy at Veteran with Mining. We varied grants, without training new policies. A sweep of 31 integer transfers on 64 paired starts exposed steep purchase thresholds. A three-point transfer gave the weaker side 6 wins in 64 alternate starts but 46 in 256 more. Five points gave 15 wins in those 256. Testing alternating transfers of four and five got closer to the target across all three grids.

| Preset | Your base / rival, odd then even | Target | Wins | Losses | Open after round 30 | Wins among decisions |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 44 / 36 then 45 / 35 | 90% | 340 | 39 | 5 | 89.7% |
| Normal | 40 / 40 | 50% | 175 | 175 | 34 | 50.0% |
| Hard | 36 / 44 then 35 / 45 | 10% | 39 | 340 | 5 | 10.3% |
| Extreme | 33 / 47 | 1% | 3 | 380 | 1 | 0.8% |

Historical results below use commit `0796a51`. No mutual destruction occurred. The cutoff is only a measurement limit. The three grids (8×8, 8×8 and 16×16) were used to select the presets. Mirrored outcomes are correlated and only three Extreme wins were observed. Equal Normal totals follow from symmetry. Human odds, different intelligence or complexity, and mid-game changes remain uncalibrated. At parity on the largest grid, Iris won 252, 241, 213 and 120 games against Rookie through Veteran respectively, with 3, 3, 9 and 16 open. The large final jump merits tuning.

**Fresh-seed check after locking the presets.** Run `node duel-calibrate.mjs --independent` for 16 unseen initial RNG states paired both ways. At Veteran with Mining, Easy won 247 of 255 decisions (96.9%), Normal 115 of 230 (50%), Hard 8 of 255 (3.1%) and Extreme 0 of 254. Respectively 1, 26, 1 and 2 remained open. This tests seed sensitivity within one policy family. The gap from the calibration grid shows why the targets must remain provisional. Keep this result visible alongside the fit. Avoid chasing one small grid by repeatedly tuning against it.

**Next experiment.** Hold out new opponents and maps. Measure stalled games, mine capture, link interruption, opening diversity and recovery alongside wins. Compare recurring grants with starting capital, storage, infrastructure, maintenance, efficiency and resource geography one at a time. Test purchasable computation separately. A future director could estimate a suitable handicap from human play and offer it between games. Preserve player control and visible terms.

### Constitution and freedom to discover

Protect equal starting capabilities, bounded computation and storage, accounted energy sources and sinks, legal space occupancy, a two-space construction limit from an owned tower, observation provenance, simultaneous conflict resolution and elimination of all enemy entities. Preserve reproducibility and side-swap symmetry. Make every essential rule inspectable. Constrain mutations to explicit budgets. Check invalid state, unbounded replication, free energy, signal loops and physics exploits. Keep the rules for changing settings fixed throughout a match. Mirror grants along with seats. A surprising behavior counts as a candidate discovery only when the rules still hold.

Separate five kinds of weights.

| Layer | Scope and authority |
| --- | --- |
| Constitution | Protected invariants, legality, information boundaries and outcomes |
| Physics | Compiled movement, contact, combat, communication and resource primitives with bounded parameters |
| Entities | Shared local recurrent networks, learned communication and inherited configurations |
| Players | A shared decision architecture with independently learned state and strategies. No access to the opponent's latent state |
| Designer | Offline search over legal prices, opportunities, maps, capabilities and environments. Evaluate before promotion |

Keep all gameplay in weights. JavaScript handles generic inference, inputs, drawing, timing and experimental orchestration. The offline Studio can search much larger populations than the browser. Export small local networks. Compare small recurrent neuroevolution against reinforcement learning on identical seeds, policies and compute. Hand-programmed ReLU scores are a useful initial control. Identify which weights were programmed, generated, trained or modified online.

**Universal entity hypothesis.** Long term, allocate construction and operating budgets across durability, mobility, storage, generation, sensing, projection, transmission, computation and construction. A core has a protected identity. Generators, batteries, relays, scouts, fortresses, tanks and mobile artillery could be discovered configurations. Explore observe, store, transfer, transform, move, connect and construct on energy, integrity, position, momentum, signals and memory. Projecting destructive energy, converting energy to repair, transferring momentum, accumulating charge and sharing targeting observations could yield recognizable abilities. Teach readable names and visuals after observing stable behavior. Keep early player choices simple.

**Placement is neural architecture.** Treat construction reach, firing reach, sensing and signal range as distinct. Isolated towers can fight locally. They cannot extend the command network or send reports until reconnected. Investigate shared energy, distributed reasoning and tower growth through added neurons. Scouts store observations while disconnected. Test what information emerged by removing a connection, muting a channel, ablating memory or scrambling timing on the same starting board. A coordination bonus alone is insufficient evidence. Search for raiding, sieges, interception, protection, scouting, repair and attacks on communication bottlenecks without rewarding a named tactic.

### Research to borrow

These are precedents and proposed experiments. Their results do not establish that Relay is fun or that large training runs will transfer at this scale.

| Research | Application to Relay |
| --- | --- |
| [OpenAI hide and seek](https://openai.com/index/emergent-tool-use/) | General tools, competition and a win objective produced a succession of tactics and exploits. Reward outcomes and test the physics. Avoid rewarding a particular build order. |
| [AlphaStar league](https://deepmind.google/blog/alphastar-grandmaster-level-in-starcraft-ii-using-multi-agent-reinforcement-learning/) and [open-ended symmetric games](https://arxiv.org/abs/1901.08106) | Maintain main agents, exploiters, historical champions, novelty seekers and human-derived policies. Cross-play catches forgotten counters and nontransitive cycles. Iris and Echo could become lineages. |
| [DeepNash](https://arxiv.org/abs/2206.15378) | Investigate regularised Nash dynamics, stochastic policies and bluffing under partial observation. Evaluate predictability and exploitability. |
| [Graph convolutional RL](https://arxiv.org/abs/1810.09202) and [DIAL](https://arxiv.org/abs/1605.06676) | Share small recurrent policies over a changing physical graph. Let messages acquire meaning. Test causality with paired interventions. |
| [AI Economist](https://arxiv.org/abs/2108.02755) and [metagame autobalancing](https://arxiv.org/abs/2006.04419) | Let policies adapt inside a slower price search. Estimate opportunity costs and strategic matchups. Freeze prices for evaluation and test fresh opponents. |
| [Hearthstone MAP-Elites](https://arxiv.org/abs/1904.10656) | Archive competitive diversity by spending tempo, expansion, concentration, retargeting, communication reliance and saving. Name observed archetypes afterward. |
| [PAIRED](https://arxiv.org/abs/2012.02096) | Search solvable scenarios where an adaptive policy beats a rigid one. Check that differences survive side swaps and unseen agents. |
| [XLand](https://arxiv.org/abs/2107.12808) and [GAVEL](https://arxiv.org/abs/2407.09388) | Expand training distributions and evolve constrained rule compositions. Try a neural circuit vocabulary for new games and mechanics without requiring an external LLM. |

### Evaluate the designer

A mirror match can average 50% while being a coin toss. Track side advantage, draws, skill expression, adaptation versus rigid play, discoverable counters, competitive diversity, viable economic alternatives, opponent influence, novelty, recovery from mistakes and meaningful pacing. Compare independently trained policies and preserved champions. Include human evidence for comprehension, fairness, surprise and enjoyment separately. Difficulty can vary planning quality, memory, reasoning depth and assistance within visible rules. Keep the competitive economy symmetric. Avoid live compensation for good decisions.

Connect the playable lab to shadow defenders and timelines. Archive seeds, versions, policy ancestry, order tapes and observations. Let players watch, challenge, inherit, mutate and inspect a discovery. Test hypothetical discoveries like coordinated waiting outside firing range or storage networks concentrating energy before claiming them. Build the smallest useful loop on the Studio before scaling.


## Discovery baseline

**Can a small neural network constitute a game, learn to challenge its player, and eventually discover forms of play neither author explicitly programmed?** Tower defense is our first testbed.

Relay's long-term direction is a co-evolving neural roguelike. The game evolves threats. The player evolves technology. The director decides how closely the opportunities fit the threats. The interesting moment is when the player sees a relationship, improvises a response, and changes what the opponent tries next.

**The player designs a neural network through tower placement.** This is a design goal. A site determines what a tower can reach. We want it to determine [what the tower can think with its neighbors](#placement-as-neural-network-design), too. Enemy formations could build and break their own networks as they move.

**Discovery baseline experiment.** [Shared energy and core investment](#shared-energy-and-core-investment) with [private preparation](#private-preparation). Use matched self-play to infer prices from observed performance. Earlier gold and fixed-budget experiments below are historical controls.

### Shared energy and core investment

**Player intent.** Give each side a core with a depletable, replenishing reserve. A wave is a choice between current force, saving for a burst and investing in future capacity. A thin wave could signal a generator purchase, a feint or preparations for a rush. Let players infer which from play. Preserve the consequences of intelligent investment through future director adjustments.

**First playable experiment.** Both start at 100 energy, regenerate 40 after a completed wave and store 120. Generator purchases increase regeneration by 10 up to 80. A battery costs 30 and raises capacity to 200. One core purchase per preparation. Unspent energy carries over. Overflows are lost. Attacks reserve energy in increments of 10 with a 20 minimum to fund a legal formation. Tower placement, upgrades, sales and repair use the defense reserve. Ordinary kills no longer set the defender's income. Harvest rewards hitting volleys and Surge rewards kills separately.

The attacker pays at launch. Persistent towers and consumable enemies have different lifetimes. A compiled exchange curve converts each unit deployed into more roster points with depth. Keep the curve and upgrade prices experimentally adjustable. Both see the opposing starting balance before private spending. Hide investment and deployment choices. Echo's independent probes use a public reference expenditure. The old victory predictor has no generator, reserve or role inputs. Its probabilities need fresh validation.

**How to read the AI.** The first policies are weight-programmed heuristics. Iris can save after clean holds, invest when payback looks feasible or burst from reserves. Echo compares investment, saving and immediate construction through the existing shopping policies. These tendencies are designed. Report their measured interactions separately from future learned strategy. Pursue economic policies that learn from delayed consequences, including bluffing and counter-investment. Keep execution in local weights and private rollouts. The pricing laboratory and replay tools can run offline.

**Price discovery is a continuing requirement.** Match starts and vary one economic choice at a time. Compare spend versus save, the same opening with either side unable to invest, generator payback, wasted capacity, and marginal value of an extra unit on each side. Test proportional pricing for speed, spacing and enemy count, plus the link between kill income and formation size. Record core survival, time to breach, investment frequency, regret and strategic diversity. A price that forces a single opening is suspect even if wins average 50%. Recheck on fresh seeds, opponents and humans. Keep prices provisional until these tests hold. Balance the player targets of 90/50/10/1 across difficulties and roles separately from measuring neutral strength.

**Open decision about damage.** Symmetric stakes are desirable. The attacker still pays deployed energy and takes no core damage. No kill backlash, automatic failed-wave penalty or temporary generation loss has been approved. Compare a two-way contest over road control, deliberate counterattacks with an opportunity cost, and energy loss alone. Reward successful defense without punishing every scouting wave. Examine comebacks and runaway leads before adding any second loss condition.

**Longer term.** Explore core efficiency, logistics and throughput, research, reasoning capacity, and resilience. A player might wire generators into storage, deployment and research, and route energy to health, speed or spacing. Bound feedback loops and make resource flows observable. This extends placement as neural network design. Give the director both economies and histories, forecast alternative futures, and test small bounded changes to generation. Never compensate away an earned advantage or peek at the current private choices.

### Private preparation

The player wants to read the opponent from previous play and expenditure. Both sides can predict, but neither gets to respond to the other's actual preparation. This supersedes earlier preview and sequential shopping experiments below.

- Keep the last revealed board, observed history, public rules, resources and each side’s own controls. Hide incoming formation details, odds, purchase lists and new towers. Show the opponent's budget and change. Reveal at launch. Preserve normal combat controls and completed-wave analysis.
- The compiled model captures lineup observations at launch. Autoplay, learned order predictions and shopping use those observations. Echo tests hypothetical attacks drawn from public history without using the private roster, proposal stream or allocation decisions. Guided rotating sites compare route coverage independently of the winning formation.
- Iris commits against the previous defense. In the lab the player-side Iris scores cards and optional custom rosters on that same board without any new orders. Echo's purchases stay fixed through edits. The runtime applies the chosen orders only at launch. The director can simulate predictions on private copies. Never use the other side's actual new orders in those trials.
- Test independence by changing only private choices and checking the other side’s plans and scores. This is a game rule in a local client. It offers no security against inspecting browser memory.


**For a fresh session** read the commitments below, [what ships today](DISCOVERY.md), the [parallel research tracks](#parallel-research-tracks) and the [roadmap](#roadmap). The commitments record player feedback. The architecture is a direction. The sampling formula, examples and milestone order are proposals to test. A design example is never evidence that a feature shipped.

## Commitments and the reasons behind them

- **Keep the game in the weights.** The compiler can encode rules. At runtime the browser supplies input, timing, storage, generic inference and rendering. Purchases, legality, adaptation, offers and outcomes belong in the model. Keep live play local and portable, without an external LLM or simulation service.
- **Reward adaptation through consequences.** Early play was too easy. A close finish is satisfying when earned. A director that forces every player toward the same remaining lives erases the value of good play. Players who read a change and respond well should survive longer. Poor responses must be allowed to lose. Never award a hidden bonus for switching strategies or punish a player for ignoring an unavailable option.
- **Offer help without giving away the answer.** An explicit hint felt too obvious. Change which tools appear and where they can be used. A tower with the same configuration must behave consistently across difficulties. Do not quietly weaken a good purchase or counter it retroactively.
- **Start with one comprehensible decision.** Place Basic, see it fire, protect the core. Split cards confused players because placement and upgrades shared a gesture and effects such as Impact were unclear. Keep those decisions separate. Show what a purchase does, its cost, range, strength and timing before commitment. Keep generated effects readable without opening a manual.
- **Make change observable.** Losing sites at launch came as a surprise. Preserve Easy's open sites. Introduce restrictions gradually, display expiry and warn before consequential changes. Keep the continuous drag preview, red cancellation, quiet cooldown rings and visible beams. Players need to see what just happened to infer why.
- **Bound complexity.** Let temporary conditions replace one another. Preserve acquired technology and communicate changes before they take effect. An endless run should remain legible.

## What exists today

Discovery runs a compiled recurrent game network and a separate feed-forward ReLU defender with Steady, Responsive and Echo outputs. A shared player model learns locally from human orders by default. [board.mjs](board.mjs) defines the three current tower types and movement lanes. [compile.mjs](compile.mjs) encodes gameplay, including a finite upgrade catalog, seeded discoveries, tower histories, performance pressure and planning requests. [cell.js](cell.js) runs inference, writes designated coefficients and evaluates model-requested trials on copies. [view.js](view.js) handles interaction and display.

The model estimates familiarity from actions and outcomes. A clean wave alone cannot tell us whether the player understood the threat. After every clear, Iris compares formations on the unchanged layout, with sampled purchases and, after learning begins, with Echo’s predicted next order. Match-specific combat weights reset with the match. The player model persists. Seeded tests exist. General opponent evolution, portable match recordings, general component synthesis and autonomous evolution remain open work.

## Target architecture

Four roles guide the experience. A fifth, the neural defender, can play it. Within the simulation, individual towers and enemies could also make local decisions. These can be identifiable circuits within one network. The player model estimates what a human tends to do. A defender produces an actual sequence of legal actions. Keep those responsibilities independently testable.

```text
 Human decisions --> Player model ----> Echo ----> Autoplay or private trial
                       /       \
             Enemy generator   Tool generator
                       \       /
                      Game director <--------- trial outcomes
                            |                        ^
                      threat + offers                |
                            v                        |
 Human or autoplay --> Live simulation          Trial copies <-- Shadow defenders
                            |                        ^
                            +--- planning snapshot --+
                            |
                         Canvas
```

| Role | Question it answers |
| --- | --- |
| Player model | What does the player favor? How often and how quickly do they respond when it stops working? Track opportunities, affordability and exposure alongside choices. Separate current strength from adaptability. |
| Enemy generator | Which formations, relationships, mutations and route changes could challenge this defense within health, speed and complexity budgets? |
| Tool generator | Which towers, mutations, sites, resources or information could the player legally use? Generate multiple possibilities before ranking them. |
| Game director | Which pairing creates an understandable decision at this difficulty? Evaluate pressure, response diversity, novelty and agency together. |
| Neural defender | Given the visible board, available tools and budget, what would I do next? Output an action or wait. Use the same input tokens and legality checks as the human. |
| Entity networks | Given local observations, private history and signals from reachable peers, what should this tower or enemy try on this tick? |
| Simulation network | What actually happens? Use the same rules for imagined futures and committed play. Isolate trial state, random streams, rewards and mutable weights. |

Fixed weights protect fundamental rules, costs, bounds and permitted writes. Recurrent state holds the world. Generated weights could express particular towers, enemies and terrain. Plastic weights could retain experience. A hypernetwork that emits bounded circuits is a research option. Keep the opponent's long-term memory separate from temporary match advantages.

## Shadow defenders

**The question is what would have happened if the player had kept doing what worked before.** A player who loses two lives after changing tactics may have saved a doomed run. A perfect wave might have required no adaptation. The director needs evidence about that difference before using performance to adjust pressure.

Start with one quiet observer. At a planning decision, record the defender's proposed action without executing it. To estimate an outcome, fork the snapshot and let the defender make subsequent decisions from its own evolving board. Feeding later human board states into a diverged run would invalidate the comparison.

| Defender | What it tests |
| --- | --- |
| Continuation | Freeze the player's estimated preferences before a new threat appears. Keep buying in that style while respecting legal moves. Until imitation works, label a fixed policy as a proxy. |
| Adaptive | Give the same policy access to the new visible evidence. Keep its actions, resources and computation budget matched to the baseline. |
| Specialist | Try thrift, concentrated fire, distributed coverage or experimental synergies to explore other viable responses. |
| Echo | Predict a human order from shared local history. Compare accuracy with Responsive on the same observations, then test transfer on unseen runs. |

**First comparison.** Save the state before shopping, including the committed threat, offers, resources, clock, random streams and writable weights. Replay the human and the continuation policy through the same wave. Give both the same information and opportunities to act. Record lives lost, leaks, spending and remaining resources. Keep the threat and external random events matched even when action counts differ. Separate longer experiments in which the opponent is allowed to respond.

For example, from six lives, a human finishing with four while continuation loses all six suggests a valuable response. An adaptive shadow finishing with five suggests another viable line. These are illustrative outcomes. The human's edge over continuation and the gap between two controlled policies answer different questions. Neither establishes human understanding from a single wave.

**Guardrails.** In normal play, show no preferred move. Shadows get no hidden future state. Run them silently for measurement first. With identical human inputs and learning disabled, switching observers on or off must leave the live replay identical, including random draws and weight writes. Only consider feeding aggregate evidence back into later planning after comparisons hold up across seeds. Never use a shadow's winning move to punish the player who found it.

## Playable evolutionary lab

**The lab is a game mode in its own right.** Imagine watching a defender survive for seventeen waves, pausing at its first breach, taking control just before it spent its last gold, then racing the original replay with a different purchase. Save the fork and its parents. A striking result from overnight simulations should open at the exact decision that made it interesting.

| Mode | Who acts |
| --- | --- |
| Human / shadow | The human controls the live board. Optional defenders run privately. |
| Autoplay / takeover | A neural defender plays. Human input takes priority at a recorded decision boundary. Hand control back without resetting the world. |
| Spectator / fork | Watch attacker, defender and director interact. Pause, step, rewind via replay, branch and compare. Later try taking the attacker's side within its original budget. |
| Echo | Play against or alongside a local strategic descendant trained on your decisions. |

Use the same simulation and recording format for headless runs and interactive play. Keep independent lineages for attackers seeking weaknesses, defenders seeking robust strategies and directors seeking understandable challenges. Preserve diverse strategies and revealing failures alongside winners. Later add geographers and technology generators. Save the paired competitors, director, seed, generation, ancestry and model versions so a friend can replay or fork the encounter.

**Observatory.** In the lab, connect selected towers and decisions to their activations, proposed actions, changed weights, trial scores and rejected futures. Offer a whole-network pixel view for patterns and a focused trace for explanation. To test a causal claim, fork the same checkpoint, freeze one memory or disable one adaptation, then compare matched outcomes. Label interventions, retain the unmodified control and keep experiments out of live opponent memory.

## Placement as neural network design

**The first moment we want a player to discover.** Two towers cover different bends. A third site offers poor coverage but could connect them. Build there and the rear tower starts reserving shots for runners the front tower will miss. Sell the middle tower and the coordination disappears. Can the player notice why, recreate the effect elsewhere and decide when the lost coverage is worth it?

This example describes a behavior to look for. Hardcoding the middle tower to send a warning would answer a different question. Discovery's existing Resonance bonus adds damage for eligible neighbors. That is a useful control for comparison. It does not demonstrate communication.

### Who decides what

The human or neural defender chooses purchases and placement. The attacker proposes populations. The director sets opportunities and pressure. Inside each side, small recurrent networks turn observations into intentions. The simulation validates and resolves those intentions. The lab can evolve the circuits over many matches while an individual remembers events over a few ticks.

| Entity | Local evidence | Possible decisions within unlocked capabilities |
| --- | --- | --- |
| Tower | Enemies in view, recent hits, wasted damage, cooldown, charge, neighbor activity | Rank legal targets, hold a shot, spend energy or transmit a signal |
| Enemy | Nearby allies, observed fire, incoming damage, distance to the core | Adjust spacing, wait, protect a neighbor, choose a legal branch or transmit a signal |

Begin with a common circuit template and private state for each instance. Preserve the familiar Basic opening. Experiment with new decision abilities as explicit discoveries or upgrades. Keep range, damage, movement limits, cooldowns, costs and information boundaries enforceable by the simulation weights. A brain cannot grant itself an extra action.

### Three meanings of sharing neurons

```text
   A <------> B <------> C       B connects two otherwise isolated peers
   A                     C       selling B cuts both links
```

1. **Communication.** Start with a few bounded, continuous outputs per entity. Neighbors read the previous tick's values. Leave their meaning open. Let evolution find a use for them before assigning labels such as a target claim.
2. **Shared memory.** A connected group can read and contribute to a limited pool of recurrent cells. Define how simultaneous writes combine and what survives a split or merge. Begin by clearing shared cells on membership changes while retaining private memory. Test other policies separately.
3. **Neural fusion.** Placement enables actual weighted connections between compatible private circuits. Removing a bridge gates those connections off. Test whether the connected network can accomplish something the same neurons working independently cannot. Manual wiring is a later lab experiment.

Use the model to derive bounded links from position and capability. Read one snapshot, compute intentions and signals, then commit together so iteration order cannot favor a tower. A relay takes time to propagate. Track enemy memory with the moving individual across board slots and clear it on removal. Checkpoint connectivity, delayed signals, shared state and writable weights for isolated forks. Verify identical results when evaluation order changes.

### Intelligence as progression

Keep four mechanisms distinguishable. **Memory** retains activations. **Plasticity** updates designated synapses from experience. **Growth** unlocks neurons, connections or extra inference steps. **Cooperation** changes who can exchange information or compute together. A tower can remember without learning, and a larger network can still make poor decisions.

Try an upgrade choice between more damage and a longer predictive memory at the same price. Start with reactive targeting, then test memory, prediction, communication and specialization separately. Growth can activate dormant capacity under a fixed ceiling. Measure improvement before describing an upgrade as smarter. Show the capability and its cost in ordinary play. Reserve neuron counts for the Observatory.

Budget sensing, processing, memory, plasticity and communication alongside health, speed and defenses. A fragile convoy might spend its allowance on a coordinating member. A scout could pass danger information back, or a group could change spacing to protect vulnerable allies. Can a player disrupt coordination by separating the group? Can the attackers evolve another response? Avoid a universal advantage for clustering or a mandatory relay purchase.

### Experiments in the playable lab

Start with one replayable wave. Fork the same placement and switch only the communication links. Moving a tower also changes coverage, so use a link intervention first. Hold physical stats, opportunities, threat and random events fixed. Compare equally budgeted alternatives on held-out encounters. Keep the failures.

| Test | What would be convincing |
| --- | --- |
| Independent brains | A small reactive circuit improves target selection over a fixed policy with identical capabilities |
| Memory | Preserving history beats clearing it each tick on encounters requiring prediction |
| Communication | Intact links reduce overkill or leaks compared with muted, delayed or shuffled signals. Repeat across layouts |
| Growth | Added capacity improves decisions at fixed physical stats. Compare its value per gold against a damage upgrade |
| Plasticity | Allowing writes beats freezing them with the same starting weights and memory. Test whether specialization transfers |
| Collective computation | Shared cells or cross-network links beat private circuits with matched total capacity. Cut the bridge, restore it and replay |
| Co-evolution | Opponents discover responses across generations. Check older and unfamiliar rivals for brittle cycles |

In the **Observatory**, select an entity to see active capacity, private and shared memory, learned connections, neighbors, recent inputs and decisions. Trace a signal through a bridge, mute it and replay the fork. Treat guessed signal meanings as hypotheses. A glowing link alone cannot establish that a message mattered.

Before ordinary play, test whether someone can predict what connecting or disconnecting a site will change. Preview prospective links alongside firing range and show disruptions when a tower is sold. Keep the decision with the player. Avoid highlighting a winning site or exposing hidden enemy intentions.

## Execution and inspiration

Muffin Smithing's [Breakout demo](https://muffinsmithing.com/breakout/app/mobile/?engine=neural-v3-integer&model=inference-loop&autoplay=1) inspired the split between a game and a neural player. Its [steering adapter](https://muffinsmithing.com/breakout/app/inference-loop-player.js) can evaluate a decision while a human retains control. Its [engine](https://muffinsmithing.com/breakout/app/game/neural-engine.js) runs bounded model-defined stages. Relay's extensions are parallel alternative histories, evolving lineages and playable experiments.

### Neural execution infrastructure

The proposed neural virtual machine keeps [cell.js](cell.js) as a readable JavaScript reference. The compiler emits a versioned artifact containing named circuits, a state schema, allowed weight writes and a bounded execution program. Hash the artifact so a recording identifies the exact model it needs. A generic interpreter can run a stage, follow a model-produced gate, repeat within a limit and commit state. Knowledge of targeting, damage and placement stays in the weights.

For example, a model could run movement on each active tick, evaluate construction only on a purchase attempt and invoke technology generation at a discovery boundary. Skipping a stage must preserve every required state update. Keep the original whole-graph evaluator as a comparison while splitting circuits.

Distinguish the runtime's hard limits from a future gameplay budget. The director could allocate neurons, synapses, memory, communication bandwidth, inference steps and writable connections to individual entities within those limits. This would let a tower grow computationally while keeping a replay's cost predictable.

- **Conditional computation.** Give active combat, rare discoveries and planning distinct execution schedules. Let model outputs request bounded repetition or extra trials when choices are close. Enforce hard limits in the generic runtime.
- **Three clocks.** Simulation advances in deterministic ticks. Presentation renders smoothly from snapshots. Deliberation evaluates private worlds. Fix trial order, tie breaks and evaluation counts per decision. Never select whichever trial finishes first. If required work runs late, hold the decision boundary while the UI stays responsive. Device speed must not change an opponent's intelligence.
- **Mobile startup · shipped.** A player abandoned a mobile load after 30 seconds. A cold Chromium trace at 1 Mbps, 150 ms latency and 4× CPU slowdown took 14.6 seconds, with the model transfer finishing at 12.7 seconds. Ship the static constructors with frozen inputs (101 KB of source) and expand locally, replacing 7.1 MB of repeated literals. This trades some local setup time for fewer bytes. The constructor receives no observations. Gameplay still runs through the same weights. Compare the reconstructed graph and a resized graph with the offline compiler, since checking the embedded hash alone would miss generation errors.
- **Measure before optimizing.** Benchmark a dedicated worker, batched worlds, packed weights and integer or SIMD WebAssembly against the JavaScript reference. Check state, actions and writable weights at every tick, including pause, takeover and replay. Track mobile frame delays, memory and trials per second. Keep the simplest backend that meets the budget. See Breakout's [worker](https://muffinsmithing.com/breakout/app/mobile/neural-browser-worker.js) and [presentation layer](https://muffinsmithing.com/breakout/app/mobile/presentation.js).

## Difficulty has several independent controls

Discovery cadence is already part of play. The opportunity policies below describe the intended direction. Earlier notes called the fourth mode Expert. Its current name is Extreme.

| Mode | Discovery pace | Proposed opportunity policy |
| --- | --- | --- |
| Easy | Every third wave after the opening | Strong complementary counters, all sites, detailed history and time to experiment |
| Normal | Every second wave | A useful mix of responses and plausible alternatives, with some favorable sites |
| Hard | Every wave after the opening | Sample uniformly from legal options. Leave synergy discovery to the player |
| Extreme | Warned discoveries during waves | Random options under tighter constraints, scarce sites and faster adaptation |

Keep pressure, discovery cadence and assistance independently tunable. Historical detail, rerolls and response time are possible controls. Even minimal previews must tell the truth about committed rules.

**Example.** Against tightly grouped regenerating runners, Easy might offer an area attack that suppresses healing and a site covering three bends. Normal might offer chain damage, range and slowing across several sites. Hard might offer storage, transfer and adjacency effects that work together if the player recognizes the combination. Never label the best move.

### Competitive equilibrium and player difficulty

**Decision.** Use one resource law in the competitive lab. Equal opportunity means comparable observations, action costs and computation, while spending can remain asymmetric. Iris buys units, durability, speed and timing. Echo buys sites, towers, upgrades, repairs or the option to save. Both should observe, propose, simulate, evaluate, retain useful combinations and revise their proposal weights. Run each against several historical opponents. Reverse who commits first to measure information advantage.

Three independent controls matter.

- **World complexity** sets available components, terrain, construction constraints and discovery cadence. Both sides inhabit the same world.
- **Intelligence** allocates simulation steps, horizon, working memory and adaptation rate. A first sweep could try 4/8/16/32 simulations and horizons of 1/1/2/3 waves. Let policies trade breadth for depth under a fixed compute allowance. Count simulated ticks as well as candidate counts.
- **Director assistance** controls historical detail, opportunity quality, economic help and recovery after errors. Disable it in competitive tests. Move Iris's deliberate mercy on Easy and at one life out of the competitive objective. Today's lab still includes that behavior.

The existing rules encode designer preferences in weights. Examples include Iris concentrating HP against Splash, avoiding runners against Flak, and Echo prioritizing named upgrades, early coverage or rear reinforcement. Preserve these as a baseline population. Fix legality, resource conservation, combat physics, capacity and communication bounds, victory conditions and compute limits. Evolve how to spend, connect components, coordinate and plan. Test whether learned proposal weights discover counters without being told which named tower should counter which named enemy.

| Difficulty | Target player wins | Desired Iris wins when player defends | Desired Iris wins when player attacks |
| --- | ---: | ---: | ---: |
| Easy | 90% | 10% | 90% |
| Normal | 50% | 50% | 50% |
| Hard | 10% | 90% | 10% |
| Extreme | 1% | 99% | 1% |

These are population goals across matches. Use wave 20 as the first lab checkpoint. A defender succeeds by surviving it, an attacker by destroying the core by then. The live game remains endless. Never compound these probabilities per stage or force a loss after a winning streak. One symmetric matchup produces complementary outcomes. Only Normal can give both roles their target in the same match. Establish neutral parity first, then measure assistance for each player role separately against matched opponents. Validate with human play before interpreting bot rates as player rates.

**Cadence is an experiment.** Five waves was a convenient way to divide a 20-wave measurement window. It has no established gameplay significance. The lab compares changing marginal growth every five waves with smoothly increasing growth every wave. Match the opening, final allowance and cumulative points at zero pressure. The existing feedback still reacts to every cleared wave, so actual points can diverge. Monitor time of first damage, remaining lives, breach timing, adaptation advantage, and diversity. Any later online adjustment should use bounded changes for future uncommitted waves, retain the same published forecast, and protect the payoff for good play.

### Strategic difficulty starts on wave one

Keep the first interaction simple. Give Iris the same formation vocabulary as the human attacker immediately. Discovery gates mechanics such as runners. It never gates the ability to design a lineup. On defense, every opening costs 40 points. Count, individual intervals, reinforcement position and HP split are available from the first decision. The opening has no knowledge of future placements. With local memory enabled, a prediction of an opening order comes from prior observations.

| Difficulty | Proposals | Search and ranking |
| --- | ---: | --- |
| Easy | 3 | Send one proposal per rhythm to the final trials. Favor survival with the current board. |
| Normal | 6 | Screen two per rhythm against Echo’s predicted first order. Favor close calls and multiple surviving purchases. |
| Hard | 9 | Screen three per rhythm. Reward pressure on the current layout and the remembered defense. |
| Extreme | 12 | Screen four per rhythm, with a fourth that always samples broadly across count and spacing. Give greater weight to breaches. |

All three finalists face the same eligibility rule. The unchanged layout must survive or at least two sampled purchases must survive. If none qualify the model still falls back to Spaced. This is a bounded search and cannot guarantee a fair match. Gentle settings and the last life temper pressure. The Observatory preserves the three finalists and their no-purchase trials, not every preliminary simulation.

The compiled graph requests a planning pass on a defense seed or a pre-build settings change. The generic inference loop follows that request. The network controls proposal generation, search eligibility, scoring, the replayable selection within each rhythm and final commitment. Keep the selected lineup stable through shopping. No JavaScript controller may choose the winner.

**Regression evidence.** On twelve selected opening seeds the Easy proposal pool covered counts 1–16 and gaps 1–5. A separate sweep of seeds 0–11 replayed the three finalists on every difficulty. All 144 no-purchase outcomes matched their projections and each roster spent exactly 40 points. Easy seed 15 chose a single 40 HP enemy. Test arrival times, HP, secrecy of future inputs and replay parity. More simulated futures need not produce a harder wave on every seed. Check difficulty with human playtests before making that claim.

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

## Parallel research tracks

[Minimal Duel](#minimal-ecs-duel) takes priority across tracks. Keep legacy features parked during the baseline playtest.

Consult the [track switch guide](ROADMAP.md#parallel-work) for dependencies, exit tests and [decisions that cross tracks](ROADMAP.md#decisions-that-cross-tracks).

Use the [atom discovery tracker](ROADMAP.md#atom-discovery-tracker) to see which decisions remain prescribed across tracks.

[Frontier](#frontier) tests whether local industry and unconstrained geography produce defensible routes. Follow the [Frontier milestones](#frontier-milestones) alongside the existing baselines.

The [roadmap](#roadmap) orders the work. These tracks preserve the questions that span multiple releases. A milestone can advance several tracks. The phase references below are planned checkpoints, not claims of completion.

| Track | Question to keep asking | Checkpoints |
| --- | --- | --- |
| Duel · Scaling | Profile large armies, test recovery under upkeep and train players against resource pressure. Separate shared weights from radio access | D3b, D4, D6 |
| Duel · Entity parity | [Audit movement-based exceptions](#one-entity-one-price-list) with identical equipment, position and connections. Record any remaining differences before shipping new atoms. |
| Duel · Technology | [Atoms and recipes](#smallest-useful-vocabulary). Test [permanent run discoveries and per-unit engineering](#discovery-and-engineering) with a simple opening and reusable recipes | D3b–D3e, D8 |
| Duel · Local intelligence | [Test wiring against fixed controls](#evolving-local-targeting). [One unit, many roles](#one-unit-many-roles). Measure whether memory and radio regain value against opponents beyond the shared self-play champion. | D3–D5 |
| Duel · Spatial strategy | [Physical geography](#duel-physical-geography). Measure whether crossing links and multi-pass fire reward player discovery. Compare maps and isolate the value of communicating over a link. | D2b, D3, D5 |
| Duel · Economic calibration | [Separate economic advantage, intelligence and complexity](#duel-settings-and-economic-handicaps). Test whether mining creates recoverable territorial conflicts and compare self-play with human adaptation. | D2a, D4, D6 |
| Duel · Constitution and emergence | [Duel research](#duel-research) links sensing, communication, populations, economic discovery and rule evolution. Can players infer and counter an unfamiliar strategy? | D1–D10 |
| A · Neural infrastructure | Can the same portable model reproduce a decision across devices and backends within a fixed computation budget? | 1.5a–d, 2a, 6 |
| B · Player intelligence | What opportunities did the human see, what did they choose and how well can a defender model their response? | 2a–c, 2d |
| C · Experience design | Can the director pair threats with opportunities so adaptation pays without prescribing a solution? | 2a, 2d–e, 3a, 5a–c |
| D · Evolution | Which populations produce diverse, robust strategies worth inheriting? | 2c, 3b, 6, 7 |
| E · Entity intelligence | When do memory, growth, communication and topology justify their cost? | 4a–c, 5a |
| F · World generation | How do ecology, geography, placement, resources and objectives change viable strategies? | 2d, 4b–c, 5a–c |
| G · Interpretability | Can we trace a choice, intervene and reproduce its consequences? | 1.5a, 2a, 2d–e, 3a–b, 4a–c, 7 |
| I · Competitive equilibrium | Can a shared economy reward skill on either side across seeds, opponents and commit orders? [Measure investment and deployment trade-offs](#shared-energy-and-core-investment). | 3a.1–5, 3b, 6 |
| H · Human experience | Do people understand, enjoy and want to repeat the decisions the model creates? | 1, 2a, 2d–e and every playable milestone |

### Player model and adaptive director

**One memory, two uses.** The player wanted Autoplay to benefit from the same observations that help Iris adapt. Echo acts on a predicted order. Iris tests that prediction against alternatives before committing a wave. Keep technical controls in the Observatory. Default to one history across difficulties on this device. Preserve opt-out, reset, forks and earlier profiles.

**Implemented.** The update circuit reinforces action and site preferences and decays competing evidence. Opening sites update separately. Ten visible features cover an empty board, gold, low lives, Armor, Pack and the last revealed wave’s runners, high count and three formation identities. Each feature has seven action preferences for three tower classes, Impact, specialization, repair and launch. Four additional preferences distinguish the individual specializations. These bounded weights adjust Responsive’s legal action scores. The [learning rules and controls](DISCOVERY.md#local-memory) describe what persists. The model predicts choices, without assigning the player a personality or a skill rating.

**Observation boundary.** Score exact planning orders against a fresh Responsive control before updating on the human order. Forced launches carry no evidence. Invalid orders, sales, Echo, replay and private trials cannot train the live profile. Record lesson positions in the in-memory tape. Reconstruct the original privately in order. Forked defenders start from the wave’s initial memory and never see later human lessons.

**Director boundary.** On a private board for each candidate, Echo sees legal purchases and last-wave observations and chooses one move. Launch after that move and measure survival. A bounded rating bonus favors pressure the predicted response survives, or full containment under gentle settings. Preserve the original safety test, legal budget, fallback and commit before shopping. The full shopping simulation remains a separate Observatory comparison. One prediction is a limited proxy for what a person will actually do.

**Next research.** Can a small local network predict human moves better than a strong fresh policy on later runs? Measure exact action and site accuracy by opportunity, difficulty, session and sample size. Separate cheap forced choices from meaningful decisions. Compare shared and difficulty-specific histories, full shopping rollouts and a frozen control. Explore bend and overlap preferences, saving and risk, adaptation latency, reliance on specific synergies and changes of strategy. Learn representations from play before claiming those properties are understood. A person who had no viable relocation opportunity gives little evidence about willingness to relocate. Future lab work can fork earlier Echo versions and practice against them privately. Keep simulated training separate from observed human history.

Vary one difficulty dimension at a time on matched encounters. Hold tower behavior fixed.

| Dimension | Contrast to test |
| --- | --- |
| Physical pressure | Generous margins through tight health and speed budgets |
| Opportunity quality | Highly relevant bundles through uniform legal sampling |
| Discovery cadence | Practice intervals through warned mid-wave introductions |
| Information | Public history and budgets with hidden simultaneous choices |
| Construction flexibility | Persistent sites through scarce, expiring sites |
| Strategic novelty | Familiar combinations through unfamiliar interactions |
| Opponent adaptation | Slow responses through rapid changes between commitments |
| Recovery | Frequent repair, salvage or reroll opportunities through scarce recovery |

**Open experiment.** Two people may prefer similar survival odds but different kinds of challenge. Test optional, understandable difficulty profiles against the four presets. Ask about preferences directly. A loss alone gives no reason to infer which dimension someone enjoys.

### Observatory

Build a read-only inspector with replay. Let each new circuit expose its inputs, relevant activations, outputs and model version on demand. Keep these traces out of ordinary play and independent of game decisions.

| Stage | What a person should be able to inspect |
| --- | --- |
| 2a–b | Scrub historical states, compare human and shadow actions and locate the first divergence |
| 2d | Examine candidate threat and tool pairs, their scores, uncertainty, rejected futures and final commitment |
| 3a–b | Follow population ancestry and mutations. Fork an encounter, intervene on one circuit and compare with an untouched control |
| 4a–c | Inspect entity memory and capacity, follow signals between peers and test a claimed effect by cutting one connection |
| 6–7 | Trace a shared behavior back through the components and generations that produced it |

### Playable roles and evolutionary objectives

In the lab, try three human roles on the same encounter. **Architect** places and connects defenses. **Swarm** allocates an attack budget across units, formations and collective abilities. **Director** sets the challenge, available technologies, terrain and evolutionary constraints before play. Preserve the same legality checks for people and policies. Save human-created strategies as challengers for future populations. Architect and the budgeted lineup editor within Swarm are playable. The broader controls remain proposals.

| Population | Selection question |
| --- | --- |
| Attackers | Can they expose weaknesses across unfamiliar defenses within budget? |
| Defenders | Can they generalize across threats and constrained offers? |
| Directors | Can they create understandable choices with several viable responses? |
| Geographers | Do maps reward strategically distinct layouts while remaining traversable? |
| Technology generators | Do unfamiliar combinations create useful, explainable behavior? |

Record fitness, novelty, behavioral diversity, robustness, computational cost and interpretability separately. Compare selection by fitness alone with quality-diversity search. Archive competitors by observable behavior, such as concentration of spending and frequency of relocation. Preserve representative failures, old rivals and unusual strategies. Test against unfamiliar opponents and held-out seeds. An archive full of weight changes that all play alike is a failure of diversity.

### From upgrades to a growing vocabulary

**Player commitment.** A player saved for Harvest and lost the offer while earning the gold. Combat history should expand a tower’s choices. Once discovered, a specialization stays available on that tower until bought or both upgrade slots are spent. Saving, new combat history and wave boundaries never revoke it. Selling or resetting ends that tower’s history. Impact remains repeatable. Each other upgrade can be taken once. Show the full set in a stable order and keep unaffordable choices visible. Record the exact purchase for Echo, Iris and replay so a later discovery cannot change the meaning of an order.

1. Generate branching upgrades from history, constraints and local context. Show how two identical starters diverged.
2. Recombine bounded primitives and test for useful interactions across towers and enemy groups.
3. Let players wire discovered components themselves. Try the [energy harvesting experiment](#a-vocabulary-for-invention).
4. Search for new circuits autonomously. Compare them with simpler existing mechanisms and test safe termination.
5. **Research question.** Can a discovered circuit become a reusable primitive? Preserve its ancestry, inputs, outputs and full cost. Ask whether a later generation builds something new with it. Compare against a frozen vocabulary to detect mere renaming or runaway growth.

### Recurring human playtests

At each playable milestone, save the build, seed, relevant decision and what the player could see. Ask for a prediction before revealing the replay. Record the player's account separately from measured outcomes. Include confusing encounters and abandoned runs. Use these questions again after the next change.

| Quality | Evidence to seek |
| --- | --- |
| Agency | Which decision did the player believe mattered? Does changing it in a fork affect the outcome? |
| Comprehension | Can they explain what happened and predict a similar interaction without help? |
| Discovery | What surprised them, and could they reproduce it deliberately? |
| Adaptation | Did a change in strategy improve survival against a matched continuation? |
| Fairness | Was the threat foreseeable and was an affordable response available in time? |
| Diversity | Did successive runs reward meaningfully different plans? |
| Replayability | Would they try again voluntarily? What would they change? |

Keep simulation results and human findings side by side. A positive adaptation advantage can coexist with an unreadable encounter. Investigate that disagreement before increasing pressure.

## Roadmap

Consult [Up next](ROADMAP.md#up-next) for active work. The sequences below retain research context.

Follow the [atom discovery tracker](ROADMAP.md#atom-discovery-tracker) alongside the milestones. A01 and A04a are in the lab. A02, A03 and A04b remain the local intelligence sequence.

### Duel orders

**Human playtest · simultaneous fire.** Reciprocal shots covered each other and casualties vanished between frames. Draw each shot on a separate side of the line of fire and move a bright point toward the target. Fade the destroyed silhouette with a brief burst, including after combat settles. Only a visible kill at the volley can trigger an enemy death effect. Losing sight gives no evidence of destruction. Keep effect time independent of simulation speed and honor reduced motion.

**Playable · map readability.** Independent + targets, teal sight and gold radio rings. Tap or drag to inspect a coordinate. Check all four sight and signal combinations on mobile, especially around turns. Keep the distinction visible without a tutorial. The 104-site board including diagonals passed a mirrored one-round opening check across 64 pairs. Longer-run balance is uncalibrated.

**Human playtest · launch origin.** A player reported that other towers appeared to queue and launch through the starting unit. Keep the producer independent from the unit receiving movement orders. An unavailable tower must explain why it cannot launch instead of silently using a previous producer. Show per-origin queues and animate the trip from the pad before merging nearby HP markers. Test two producers at distinct positions and a parked builder sharing a tower entry.

1. **Playable.** Site-first and builder-first orders, frozen designs, interruptible construction, hold position, explicit road destinations and one follow-up leg. Keep these in the simulation and replay inputs.
2. **Next playtest.** Can players dispatch a second builder and tell which factory supplies each unit? Test whether the gold route and unit card explain why a job failed. Explore longer queues and conditional orders only after the single order is clear.
3. **Research.** Learn when to escort, relocate, defend or return. Compare holding against automatic recall on identical starts. Reprice industry and upkeep and recalibrate handicaps after complete matches.

**Simulation evidence.** With the initial home-based travel estimate all 64 self-play games ended in round one. Scoring travel from the actual worker or its producer on graph `3453d7b6757b` gave one win per seat and 62 open games at five rounds (`node duel-league.mjs 5`). Mirror checks passed. This is an opening check, with no estimate of human difficulty.

### Frontier milestones (parked)

| Phase | Focus | Evidence to collect |
|---|---|---|
| F1 · Playable | Open arena, one entity schema, identical mobile factories, local construction and production | Prove origin, energy, elimination, replay and seat symmetry |
| F2 · Direct moves and fog playable | Movement intentions, navigation, obstacles and fog | Check blind plans and test paths under partial observation |
| F3 · Local mining playable | Physical extraction and logistics | Compare mobile and settled supply, denial and transport costs |
| F4 | Local neural controllers, shared computation and radio | Compare identical encounters with communication muted |
| F5 | Evolve policies and price parts in self-play | Held-out seeds, intervention tests and human playtests |
| F6 | Generated terrain and evolving routes | Measure corridor formation and counterplay across maps |


### Duel prototype evidence

**Human playtest · energy and production.** The five orders confused a player who understood their energy budget. Remove the countdown and the single investment limit. Each purchase still resolves simultaneously with one rival choice. Fight now submits passes until both sides pass together. Positive prices bound purchases. If both bots claim a site together, inhibit another immediate build to prevent a loop of refunds. Keep income, storage and the elimination rule. The initial 12-slot implementation has been replaced by [shared computation and upkeep](#shared-computation-and-mobile-upkeep).

Every owned tower can produce units, including an isolated one. The network binds each purchase to a site, uses the nearest road point with home-relative tie breaking and reserves one forward step at the far end. Stagger units locally so different towers launch in parallel. Survivors return to the original dock. Do not relocate them when the player changes producers. Show a queue badge only where observable, a launch preview and an individual card for each friendly purchase. Both seats have the same choices. The current automated origin score weighs forward progress, link status, health and congestion. It has not been retrained. In 64 Normal starts the seats each won 27, four drew and six were unresolved at round 30. Revisit pricing and handicaps after observing forward deployments.

**Human playtest · final board.** A player saw Play again, survivors on their side and remembered enemy towers. They could not tell who won. Keep Victory, Defeat or Draw and both survivor counts above the board until restart. Resolve elimination before revealing the final board. Replace last-known positions with actual surviving towers and mobile units in model outputs. Never grant extra visibility during live play or treat the reveal as a radio delivery. Hide mines, empty pads and planning prompts so the last board explains the result.

**Human playtest · opening and motion.** The player could not tell how to place a tower or launch a mobile unit and saw jerky movement. Keep both quick purchases in view with explicit verbs, bright legal pads and an optional editor. The model flags insufficient energy even when a draft hides one purchase type. Fight now ends spending and preserves unspent energy. Movement level one alternates motion and cooldown. Interpolate between adjacent visible sample midpoints along the path for both seats. Reset history on launch and lost contact. Keep beams and links attached to the displayed position. This adds half a tick of visual delay without changing simulation timing.

**Shared interaction design.** Reuse Discovery’s card drag, free cancellation, tap placement and hold inspection in Duel. Use the same switchback coordinates for the displayed sites, road and compiled distances. The compiled firing targets and radio neighbors supply the overlay. Highlight the exact road segment in reach, since the bends change pixel distance. Keep movement, scout reports and attack beams on the same curve. Preserve fog and the calibrated costs and distances.

**Human playtest · combat readability.** A player saw C2 disappear and a red 12 sitting still in planning. The old renderer showed tower fire alone and compressed movement into part of each tick. Under the previous rules seed 24 reproduced the visible outcome with towers at B1, C2 and E2, then Scout and Hold. The player’s precise order history is unknown. Show squad volleys from sensor-limited model traces, interpolate throughout each tick and retain losses through planning. The player prefers each level to resolve completely. Before Euclidean geometry, seed 24 continued two more volleys, leaving B1 at 8 HP and the road clear. Check whether players can explain a loss without opening help.

The [current rules](DISCOVERY.md#duel) use 104 sites, two mobile factories, 49 road positions, energy-limited purchases and simultaneous combat. Local sight is transient. Connected observations and delivered reports update shared history. Duel packs sparse weights into contiguous pages for generic inference to keep the denser map practical on mobile.

The sparse compiled Duel cell handles action legality, shared budgets, simultaneous construction and refunds, reachability, sight, delayed packet delivery, movement, combat, repairs, victory and both decision policies. The runtime presents one token per seat together. The browser provides a starting seed, order inputs, animation timing and a view of the observer's outputs. The current opponent uses a policy evolved offline with seeded score variation. Learned message contents, independently trained micro-networks and evolving technologies remain future experiments.

**Historical probe · retired Lens action.** Across the 64 ordered pairs of eight policy seeds, the initial depth-based lens heuristic never bought a lens. Scoring marginal new coverage at four utility units per tile produced 118 lens orders. At attack price 17, 16 left wins, 16 right wins and 32 still open at 30 rounds all mirrored exactly. All eight identical-seed pairings necessarily start symmetric. At prices 15, 16 and 18, respectively 20, 22 and 32 games remained open. At 15 a probe that only bought attacks won all eight opponent seeds. These are in-sample diagnostics. No price is final. Neither high lens use nor mirrored results demonstrate strategic depth. Test stalemates, varied openings and whether scouting creates actionable counterplay in human games. Keep the cutoff separate from victory.

### Duel milestones

The current milestone is [Minimal ECS Duel](#minimal-ecs-duel). The older sequence below documents the prior Duel branch.

| Stage | Deliverable | Evidence |
| --- | --- | --- |
| D1 · Playable | Constitution, mirrored battlefield, ordinary opening towers, simultaneous planning and execution | Swap seats, resolve mutual destruction, test legal actions and visibility during preparation |
| D2 · Playable | Shared energy, combat to completion, local construction, damage, repairs, sensing, reconnection and scouting | Conservation, range boundaries, stale reports, surviving isolated defenses |
| D2a · Playable | Three round-boundary sliders, connected mines and calibrated grant presets | [Combat-to-completion calibration](#economic-calibration-evidence), mirrored grants, lock and reconnection tests |
| D2b · Physical board | Euclidean fire, links, building, sight and contact on the switchback | Test cross-bend reach, mirrored self-play and new grant presets |
| D3 · Playable | Shared units, budgets, private memory, local decisions and relay paths | Kill a carrier, sever a chain, inspect allocations and follow a return |
| D3a · Self-play shipped | Evolve unit allocation and controller weights across opponents | [Policy training](#learning-by-self-play), seat swaps and fresh economy grid. Next test against archived opponents and ablate intelligence |
| D3b · Playable | [Priced neurons, shared shot information and seeded branches](#atoms-neurons-and-the-director) | Test unarmed support, link loss, saving and activation costs. Collect playtest feedback |
| D3b · Economy shipped | [Shared computation and mobile upkeep](#shared-computation-and-mobile-upkeep) | Verify growth past 12, snapshot identity, live link parity and matched maintenance experiments |
| D3c · Playable | Three-step technology tree, reversible allocation and tower refits | Test path comprehension, wound preservation and the effect of free refits on strategy |
| D3c · Shipped | [One entity, one price list](#one-entity-one-price-list) · shared Vision and local sight | Compare the same coordinates across both seats and every Vision level, including loss of radio |
| D3c · Playable | [Shared service and industry](#shared-service-and-industry) | [Price checks](#industry-pricing) complete. Evolve context-sensitive buying policies and recheck difficulty |
| D3c · Parity audit | Compare target ties, network anchoring and upkeep against state-based eligibility | Test one change at a time in replay and self-play |
| D3c · Lab implemented | [A04a player orders](#a04a-automatic-orders) | [Role reversal and transfer](#a04a-role-reversal-and-transfer) complete. Isolate seed and slot effects. Keep A04b local movement separate. |
| D3c · Lab implemented | [Evolving local targeting](#evolving-local-targeting) | Test full-board stalls, tie dependence and archived opponents before adding one register, then one message channel |
| D3c · After the probe | [Separate discovery from engineering](#discovery-and-engineering) | Demonstrate one prerequisite chain, a locally equipped upgrade and a muted-link replay explaining why the shot changed |
| D3c · Parallel economy lab | Price parts in energy and compare with the 32-point baseline | Verify explicit swaps and refunds. Train on both economies, measure concentration versus swarms and feed held-out results into D6 |
| D3d · Lab | One obstruction, directional and broad emission plus a detector | Show occlusion, interception and a delayed echo in a tiny seeded board before adding radio, laser or radar recipes |
| D3e · Lab | One surface with finite integrity or sustained energy | Compare passive cover and powered protection with accounting, overload and flanking tests |
| D4 | Population self-play and mixed strategies | League and exploitability results across archived rivals |
| D5 | Learned messages over the placed network | Ablate links, memory and messages on identical starts |
| D6 | Performance-driven prices and MAP-Elites | Validate handicaps across settings, unseen policies and human play. Measure mine denial and viable counterstrategies |
| D7 | Playable evolutionary lab | Replay, challenge, inspect, fork and mutate |
| D8 | Generated technologies and mechanics | Discover bounded compositions with understandable effects |
| D9 | Designer network for environments and rules | Validate adaptive skill, recovery, pacing, fairness and comprehension |
| D10 | Open-ended co-evolution | Sustain novel, viable discoveries without erasing prior counters |

### Discovery milestones


**First paired experiment · 1.5a and 2a.** Implemented in the reference interpreter. [test.mjs](test.mjs) records Normal seed 3, wave 5. With 50 gold spent in each branch, the shared economy leaves six lives with Basic at B2, five at E3 and five at B4. This shows placement matters in one scripted encounter. Human comprehension, preference prediction and adaptation advantage across seeds remain unmeasured. Use the fixture for future performance comparisons.

**Scope of the first replay.** Record a [baseline player model](#player-model-and-adaptive-director) of opportunities and choices. Build a minimal [Observatory](#observatory) showing the state and first divergent action. Run one [agency and adaptation check](#recurring-human-playtests) comparing equal starting resources and the same committed wave. Report a single fork as a case study. Estimate adaptation advantage across matched policies and seeds in 2b.

Phase 1.5 is an [engineering track](#neural-execution-infrastructure) alongside the playable milestones. The first shadow can run in JavaScript before modular execution, workers or WebAssembly are ready. Use its measured cost to prioritize 1.5b–d. Keep interpretability and player agency visible throughout.

| Phase | Milestone | Evidence worth keeping |
| --- | --- | --- |
| 1 · Active | Refine Discovery and identify the state, outputs and writable rows for each role | First-time players can explain purchases and react to changes without a winning hint |
| 1.5a · Implemented | Define the reference runtime, versioned model and state schemas, and deterministic snapshots | Restore a snapshot into a fresh instance. Match outputs, recurrent state, random streams and writable weights tick by tick. Reject incompatible model hashes |
| 1.5b | Introduce modular circuits and conditional execution | Compare staged and full evaluation on identical recordings. Demonstrate fewer evaluated rows on idle ticks and enforce bounds on repeated stages |
| 1.5c | Move simulation into a worker and separate simulation, presentation and deliberation clocks | Vary frame rate and trial completion order. Confirm identical decisions, pause behavior and replay while measuring input latency |
| 1.5d · Delivery shipped | Compact graph download and local reconstruction | Measure transfer, graph construction and first playable turn separately on slow connections and phones |
| 1.5e · Benchmark | Test packed weights, batched worlds, integer arithmetic and WebAssembly SIMD against the JavaScript reference | Compare artifact size, peak memory, mobile frame delays and trials per second on the first shadow workload. Require exact replay parity and verified numeric bounds before adopting integer kernels |
| 2a · Scripted baseline | Record choices and opportunities, fork a continuation shadow and inspect the first divergence in the Observatory | Reproduce the original exactly. Change one purchase on the fork. Confirm the live match is identical with the observer enabled or disabled |
| 2b · Implemented | Construct a neural defender, add matched shadows and human takeover | The same policy can propose, play and relinquish control. Replay a handoff without a duplicated action. Compare adaptation on held-out seeds |
| 2c · Playtest | Share a persistent [player model](#player-model-and-adaptive-director) between Iris and Echo | Score predictions before updates, compare against fresh Responsive, verify takeover, isolation, reset and forks |
| 2d · Playtest | Connect the player model to the [adaptive director](#player-model-and-adaptive-director) | Vary pressure, assistance and cadence independently. Compare adaptation advantage, response diversity and human fairness reports. Inspect committed offers and fallback cases |
| 2e · Playtest | Evaluate wave-one search depth and explain the chosen formation and active rules. Show arrival spacing only in completed wave analysis and distinguish recorded trials from what-if cards | Compare stepped and headless inference. Ask players what changed after combat, then whether the rejected futures clarify the decision |
| 3a · Attacker and Defender playable | Test role switching, attack pacing and paired lineups, then prototype [Director](#playable-roles-and-evolutionary-objectives) | Replay and compare both branches in the live engine. Extend session history to durable parent-linked experiments before accepting overnight discoveries |
| 3a.1 · Shared curve live | Fit a [shared economy](#competitive-equilibrium-and-player-difficulty) through paired self-play | Compare smooth and stepped growth, reserve unseen seeds, then check role-specific targets against human play |
| 3a.1b · Internal forecast | Train the director on Iris vs Echo outcomes and [board inputs](#director-board-inputs), withhold entire seeds and compare against a matched baseline | Improve calibration on unseen opponents, budgets and human runs before coupling it to pressure |
| 3a.1c · Live | [Compare allocations](#counterfactual-allocation) before each eligible deal | Repeat the same starts with steering off. Test whether custom play still outperforms fixed lineups and whether prediction error changes after selection |
| 3a.1d · Lab | [Run both player roles](#two-sided-self-play) with offers and legal custom replies | Historical sequential baseline. Compare with private preparation. |
| 3a.1e · Implemented | [Private preparation](#private-preparation) in play and self-play | [Paired runs complete](#private-preparation-results). Compare role-aware forecasts on fresh starts before changing budgets. |
| 3a.1f · Playable | [Shared core reserves](#shared-energy-and-core-investment), deployment, storage, generation and neural spending policies | Check conservation, hidden orders, payback and playability. Discuss symmetric damage separately. |
| 3a.1g · Lab | Discover prices through matched performance experiments | Measure marginal value, timing and counterplay. Retest on independent seeds and both roles. |
| 3a.1h · Research | Learn long-horizon spending policies and retrain the director on both economies | Evaluate role-aware forecasts and bounded generation changes. Preserve earned advantages. |
| 3a.1i · Research | Compose economic neural circuits | Wire storage, research, logistics and deployment. Test bounded feedback and emergent strategies. |
| 3a.2 | Separate intelligence, world complexity and director assistance | Swap initiative, measure compute and disable mercy for neutral play |
| 3a.3 | Replace fixed strategic bonuses with mutable proposal weights | Compare learned combinations against prior policies and unseen opponents |
| 3a.4 | Let each planner allocate its simulation budget across waves | Test saving, sacrifice and delayed rewards at equal cost |
| 3a.5 | Make these duels part of the [playable lab](#playable-evolutionary-lab) | Pick opponents, watch, inspect shadow decisions, fork and take either side |
| 3b | Compare evolutionary objectives and quality-diversity archives in a gallery of discoveries | Check generalization and archive diversity. Open a headless result at a decisive moment. Reproduce it, intervene on one circuit and compare with its control |
| 4a · Lab | Give towers and enemies private [local circuits](#placement-as-neural-network-design) and budget intelligence against physical upgrades | Isolate reactive decisions, memory, growth and plasticity in matched forks. Verify entity memory follows movement and never leaks across lives |
| 4b · Lab | Let placement and formations wire collective brains. Test enemy ecology through scouting, shelter and coordinated spacing | Compare silent, communicating, shared-memory and fused groups. Demonstrate a reproducible bridge effect at fixed coverage and cost |
| 4c · Playtest | Generate upgrade trees, recombine circuits and test player-directed wiring | Players can discover an effective interaction absent from the named catalog. Verify conservation, termination and understandable effects |
| 5a | Generate terrain, route changes and placement opportunities including relocation and expansion | Routes remain valid. Maps create meaningful trade-offs between coverage and connectivity with multiple viable layouts |
| 5b | Generate economies, resource networks, environmental conditions and optional risks | Compare investment, storage and immediate spending. Check for unbounded resource loops and recovery after a setback |
| 5c | Try alternate objectives and victory conditions in the lab | Compare multiple cores, escorts and timed survival. Players can explain success and failure and change plans accordingly. Preserve endless Discovery |
| 6 | Share attacker, defender and director lineages | Name, export, import and fork versioned weights. Replay a friend's matchup or challenge either side |
| 7 · Research | Generate circuits autonomously, test [reuse across generations](#from-upgrades-to-a-growing-vocabulary) and eventually explore changes to learning rules | Replay a novel, useful behavior, explain its ancestry and establish that it survives independent playtests |

**2b evidence.** In the initial [comparison](compare.mjs), both neural policies survived 32 waves on seeds 19 and 43 in all four modes. Responsive ended Hard seed 19 with four lives. Every other run ended with six. On the same 32 planning snapshots from that Responsive run the policies chose different order sequences 14 times. Only wave 4 differed in lives. Responsive spent 60 gold and kept four lives. Steady spent 100 and kept six. This diagnostic uses a selected failure case. It gives no evidence yet that responsiveness reliably improves survival. Keep a separate untouched seed set for future tuning.

**2c shared prediction evidence.** With opening search on Hard seed 3 after Basic at A1, three synthetic observations at B3 led to Rush, while three at C3 led to Spaced from the same planning state. Both profiles used the same tower type and discovery biases. Replaying the predicted order reproduced the trial score. A separate controlled fixture changes only the formation and predicts Basic for Spaced and Splash for Rush after paired examples. These are regression tests. Human prediction quality and fairness remain open.

**2c earlier evidence.** A scripted test reinforces Basic at C3 three times. On Hard seed 0 the fresh and learned opponents agree on the first two discoveries. The third changes from Splash to Armor. The apprentice chooses C3 on a fresh board. This establishes that the biases affect behavior and can be reset. It does not show generalization, better challenge or human enjoyment. Compare exact predictions against Steady on later human purchases. In 2d distinguish forced choices from preference and evaluate difficulty separately from imitation.

**2d evidence before every-wave planning.** [The director comparison](compare.mjs) ran Hard through wave 12 on seeds 19 and 43. The first scoring rule chose Rush on all 14 decisions. A bounded preference for variety changed that to eight Rush and six Regular. All 14 had at least two surviving purchase paths. Gentler pressure produced 13 Spaced and one Rush. Guided sites alone preserved the default formation counts. Extra practice reduced the number of decisions to six. Responsive minus Steady summed to zero lives on the matched default boards, with unequal spending in eight cases. These are tuning examples. Survival can saturate, and several sites can represent the same strategy. Test on new seeds and ask players whether a real choice was visible before making claims about adaptation or fairness.

**Why replay first?** Once an opponent remembers previous matches, a seed alone cannot explain a loss. Record the model and policy versions, starting weights, seed, difficulty, computation budget, tick-indexed inputs and control transfers. Checkpoint the recurrent state and random streams for branching. A scripted defender is enough to test isolation before building the first neural defender. Do not wait for a population of evolved agents to try a playable fork.

Use [compare.mjs](compare.mjs) as a baseline. Its purchase policies have different capabilities. A stronger shopping script beating Basic alone does not isolate adaptation. Compare equally capable fixed and responsive strategies on matched starts, keep tuning seeds separate, and report survival curves, lives, offer diversity and failure cases. Verify comprehension and enjoyment with people.

**2e historical rationale, superseded by private preparation.** The director was hard to notice and the score table was hard to interpret. Show the incoming formation before launch and keep the full replays for after play. Never animate invented deliberation, recommend a purchase or present a preferred move as inevitable. The mobile takeover test caught the board shifting when Iris appeared on first launch. Show the panel from the initial forecast so the board stays in place at launch. Human comprehension is still an open question.

**2e follow-up playtest.** The player missed the formation cards, could not decode the lights or brief purple planning state, and saw ordinary previews followed by armored enemies. They wanted the preview to stay until dismissed. The revised view keeps the decision visible, gives inherited rules their source wave and matches enemy markers across forecast and combat. Every completed wave offers three comparisons. Preserve the distinction between trials that informed a decision and simulations generated after play. In the next unaided playtest, ask the player to find an earlier trial, describe the arrival change and explain why Armor persists after another discovery. Check whether they can tell which comparisons Iris actually used.

**2e placement feedback.** The delayed start and “standard” label left the player unable to tell what Iris changed. Reconsider the next formation after every clear, independently of discovery cadence. Show changes relative to the previous wave and the no-purchase result against the actual layout. Keep the three-way comparison optional. Separate spawn timing from movement speed and distinguish budget growth from allocation. Never invent a motive for a tie.

**Placement regression.** On Normal seed 3 with full lives after wave one, a single Basic at C3 leads to Spaced while E2 leads to Regular. Compare the finalists and purchase scores when explaining this choice. A new layout can change both the proposals and their ranking.

**2e wave budget.** A player noticed Rush could simply add HP and close the gap at the same time. Keep the adaptive allowance separate from the choice of attack. Every trial must spend exactly the same points. [The current prices](DISCOVERY.md#adaptive-director) and three mixes are experimental. Count affects kill income, armor applies per enemy and tick, and fixed movement fees buy a larger relative advantage at high HP. Measure those effects before assuming equal points imply equal difficulty. Test independently generated mixes in the lab against the same saved layouts. Preserve the discovery gate for runners and keep the breakdown optional.

**2e runner playtest.** The player read the wave 3 unlock as a promise of runners and saw them on wave 4. With opening search, Normal seed 0 and Responsive produce four runners on wave three and six on wave four. Other seeds can unlock runners without sending any. Keep the unlock date in history, label the upcoming wave consistently and show the actual roster independently of discovery timing.

**2e readability playtest.** The player found constant reading got in the way of play. Keep the road, roster, build cards and launch control together on a phone. The player found the arrival dots beside Iris sufficient. Keep the road clear until launch and preserve the range preview while placing towers. Keep short labels for active rules, unlocks and warnings. Put explanations, budgets and trial results behind a tap. Show the drag cue only before the first build. When adding a mechanic, first ask what the player can see happen on the board. Test whether players can follow a wave without opening details and still find an explanation when they want one.

**Coverage gesture.** The filter panel was confusing. A stationary card hold reveals every matching tower’s radius and road coverage. Dragging out of the card takes priority over the hold, including after the ranges appear. Keep tap selection, drag placement and cancellation immediate. Releasing a hold must never buy a tower.

**Wave 11 touch report.** Sniper stayed selected when the player tapped Basic or Splash. A simulated tap with 10 pixels of drift reproduced the symptom. Allow movement inside the original card and recover from a missed release on the next primary press. Check on a phone that tapping each card turns it green, holding leaves selection unchanged and dragging back from the board cancels.

### Architect timelines

A timeline asks what would have happened if the player had acted differently against Iris’s committed formation. Start from the original wave snapshot, reconstruct orders and human learning through the selected frame in a private cell, then hand control to the player. Comparison boards insert waits to align orders. Always use the recorded input position underneath those waits. Every new order runs through the existing model. Keep the live cell, its history and both shared memory profiles out of the experiment.

Finish at the first clear or loss. Verify the new recording against its ending snapshot and show changes in lives and gold spent. No overall score or recommended purchase. An expensive rescue and a cheaper hold answer different questions. Attempts belong to the original wave for its lifetime in the eight-wave session history. Branching from another attempt, continuing through later waves and exporting lineages remain open work.

### Two playable sides

**Echo on defense in Attacker mode.** Give Echo the same legal purchases from wave one at every difficulty. Scale how many ways it considers spending the gold. Easy uses its usual profile-informed policy. Normal also tries early coverage and upgrades. Hard adds wider coverage and extra builds. Extreme adds reinforcement near the exit and specialist upgrades. Each policy shops until it would launch. Policies can agree, especially when gold is scarce.

Run each order sequence on private copies against three independent hypothetical attacks, for 3/6/9/12 trials. The compiled selector rewards surviving the worst attack first, then weighs total core health and the weakest progress score. Earlier policies win ties. The compiler encodes purchase preferences, search width and ranking in weights. The runtime advances copies and restores writable weights before yielding. Hold one sequence privately through all player edits. A custom attack can exploit a blind spot. Never rerun shopping in response to edits.

Check deeper search on matched boards with identical gold and unlocks. Its best score should never decrease as policies are added. That guarantee applies only to the three simulated lineups on that board. Measure actual win rates separately. Preserve Defender Autoplay and recorded defenses as independent comparisons.

The player wanted to start on offense without having to build a defense first. Lead with the roles. Keep **?** available wherever Iris or Echo is named. Use a shared explanation in the Observatory. Each side gets a separate recurrent cell, so switching can preserve both runs. Only human defense orders teach the local profile.

Echo shops from public history and hypothetical threats. Keep its purchases fixed while the player experiments. The same compiled allocator powers live attacks and recorded alternatives. Attack mode changes who chooses the lineup. Both roles use the same allowance at equal wave and pressure. Difficulty still sets discovery pace.

**Initial simulation evidence.** The defense budget left Echo with all six lives after 35 repeated Rush waves in a browser test. With the revised attack allowance, a fresh Echo on Normal seed 0 lost on wave four against repeated Spaced and wave six against Rush. These are examples from one seed. Test for dominant lineups across seeds, learned profiles and difficulty settings before calling this balanced.

### Replay as attacker

Offer the three finalists from the recorded decision. The compiled model retains the two original budget factors at commitment and reuses the shared allocation circuit on a private snapshot. Hold the recorded sites and defense orders fixed so the player can attribute a change in outcome to the attack. The human sees the recorded purchases before choosing, so this is a hindsight puzzle. Iris had to predict those purchases. Avoid claiming this measures who is smarter.

The defense can win every trial. When neither attack breaches, show the farthest occupied tile from the network as a second comparison. Test whether players can predict which tower stopped the leading enemy. Keep new controls available to the neural opponent too.

**Shared formation controls.** From wave one Iris searches each base rhythm and can vary its individual intervals. Seeded variation and the pre-shopping defense shape those proposals. Snipers bias toward more bodies, Splash toward fewer and a reinforced enemy, and Flak reduces the chance of runners. Each proposal goes through the existing matched defense trials and safety checks. Iris samples this space, so she can miss a better lineup the player discovers.

**Individual spacing and solo attackers.** The player wanted to spend a full allowance on one attacker or stagger specific arrivals. Expose 1–16 slots and one paid interval before each entrant after the first. The model computes cumulative arrival ticks, prices gaps, checks runner unlock timing and rejects an unaffordable edit as a whole. The maximum solo HP of 50,400 requires the larger 65,536 state gate. Test the actual spawn and movement through every road cell. A solo breach still costs one life. Measure whether denying kill income makes solo attacks dominant over several waves.

A player can customize any completed wave. The compiled network sets count bounds, speed eligibility, movement costs, HP transfers and ordered arrivals for both roles. See [the roster rules](DISCOVERY.md#adaptive-director). The private editor applies input tokens before replaying the recorded purchases. Its saved start snapshot holds the resulting lineup. Keep edits isolated from live weights and learning. Next, measure whether players can exploit a different runner order at fixed headcount, speed spend and HP. Test how much the advantage persists when Echo can change orders.

## Keeping context across sessions

Update the [atom discovery tracker](ROADMAP.md#atom-discovery-tracker) when a constraint changes. Preserve stable IDs and add newly identified assumptions.

When resuming, identify the next numbered milestone and relevant [parallel tracks](#parallel-research-tracks). When work lands, update both where needed and link the evidence or record the open question. When direction changes, record the decision, its reason, and what evidence would change it. Keep shipped behavior in [DISCOVERY.md](DISCOVERY.md), update this roadmap when priorities change, and keep [README.md](README.md) short. Preserve the distinction between a player request, an agreed principle and a proposed experiment. If code and intent diverge, describe both before deciding which to change.

### Iris vs Echo balance baseline

At 7eca469, [duel.mjs](duel.mjs) ran seeds 0–15 with fresh profiles for up to 20 waves. Iris commits first. Echo can use the forecast and evaluates its shopping plans against the three lineup alternatives. Switch the live budget curve alone to measure the effect of role economics. This is a lab matchup. The human attacker usually sees Echo shop first. Survival at the cutoff leaves the endless game unresolved.

| Difficulty | Defender budget, cores destroyed | Mean lives left of six | Attacker budget, cores destroyed | Median wave of destruction on Attacker budget |
| --- | ---: | ---: | ---: | ---: |
| Easy | 0/16 | 6.00 | 16/16 | 6.5 |
| Normal | 0/16 | 3.06 | 16/16 | 7.5 |
| Hard | 1/16 | 1.69 | 16/16 | 9.5 |
| Extreme | 0/16 | 1.69 | 16/16 | 10.5 |

Hold Hard rules and the Defender curve fixed. With one proposal per rhythm for Iris, expanding Echo from one to three shopping policies changed mean remaining lives from 2.81 to 2.25. Against three proposals per rhythm, the same expansion improved lives from 1.31 to 1.69. These are paired starts. Later pressure, income and unlocks can diverge. More one-wave search gives no guarantee of better long-run decisions.

**Next experiment.** Separate the director's teaching goals from adversarial play. Use shared economic rules across roles, swap who commits first and give each side a measured simulation budget. Compare survival, time to breach, remaining lives and diversity across held-out seeds. Keep costs, legality and bounded simulation fixed. Let learned proposal weights spend attack points on individual units and timing, or gold on sites, upgrades and saving. Compare those proposals against the current hand-authored scores and check whether gains survive a change of opponent. Keep human pacing as a separate playtest question.

### Shared economy pilot

[balance.mjs](balance.mjs) ran 160 matches over 2,715 waves on seeds 0–9. Each scenario used the same fresh profiles, Iris-first initiative, unchanged discovery rules and equal resource formula for both roles. The four rates are increases in the HP multiplier per cleared wave in consecutive blocks of five. The smooth comparison uses a quadratic converted to integer weights. Both middle schedules give 40,040 total points at zero pressure and 5,264 on wave 20. Actual budgets respond to combat.

| Schedule | Iris wins / 40 | Cores down by wave 10 | By wave 15 |
| --- | ---: | ---: | ---: |
| 6, 12, 18, 24 | 7 | 1 | 4 |
| 8, 16, 24, 32 | 24 | 2 | 13 |
| Smooth middle | 23 | 2 | 10 |
| 10, 20, 30, 40 | 36 | 10 | 23 |

Switching timing changed nine paired outcomes. Four went to Iris and five to Echo. Neither cadence has a demonstrated advantage. Prefer smooth growth for the next experiment to avoid arbitrary jumps. Keep every-wave feedback separate from the baseline.

The neutral fit on seeds 0–5 chose the middle stepped curve. Iris won 10/16 on seeds 6–9. Fitting each role separately to the former 90/50/25/10 targets produced only 1/3/2/0 Defender wins and 3/1/2/1 Attacker wins out of four per difficulty on those check seeds. Both readouts use the same Iris-first matches. This small grid overfits. Keep it offline. Next, fit a continuous growth scale across more seeds, swap initiative, and compare independent opponents with assistance off before changing live economics.

### Director victory prediction

**Shipped experiment.** The director estimates whether the core will fall by wave 20. It reports the probability for the chosen side. At wave 20 that result is known. After wave 20 it estimates the outcome over the next five waves, updating after every wave. This rolling horizon has no connection to how often growth or pressure changes. The estimate stays fixed until combat ends again. The allocator reads estimates from private simulations of the next wave.

The first offline trainer fit 81 parameters in a ten-unit ReLU network from completed self-play matches. Its inputs were wave, surviving lives, difficulty, the completed attack's point budget, points relative to wave and distance to the checkpoint. It sees no future purchases or seeds. The compiler emits a piecewise linear sigmoid and stores the side-specific probability in recurrent state. The browser only formats that output. Wave scaling stops at 35, the last fully observed five-wave window. Later estimates are extrapolations.

**Historical validation before shared play.** 288 matches across 32 seeds, 200 training matches and 88 held out. All variants of each seed stay together. Seeds 28–31 extended late validation after the initial test on 26–27. The fitted weights stayed unchanged. Each eligible completed wave is one observation. Repeated observations within a match are correlated. The table reports mean squared probability error (Brier score, lower is better) against the training frequency for the same group.

| Checkpoint and economy | Test waves | Director | Constant |
| --- | ---: | ---: | ---: |
| Wave 20, pooled | 1420 | .121 | .209 |
| Wave 20, shared | 530 | .198 | .258 |
| Wave 20, Defender | 758 | .076 | .046 |
| Wave 20, Attacker | 132 | .068 | .000 |
| Next five after 20, Defender only | 340 | .084 | .085 |

A pooled improvement can hide worse estimates in the shipped economies. All Attacker-economy test matches ended in a breach. No late Attacker examples were available. The reference opponent commits first as Iris in both economic settings. No human matches trained this model. Before using the forecast to steer difficulty, test richer board observations, initiative and opponent diversity. Evaluate reliability by probability band, economy and wave against fresh opponents. Keep the 90/50/10/1 player targets separate from outcome labels. A target must never be an input telling the predictor what to report.

### Shared economy in play

**Decision.** The role flag used to select such different budgets that knowing the environment nearly determined the winner. Retire both curves. Use the smooth middle schedule from the pilot in Defender, Attacker and default self-play. The first wave costs 40. Each cleared wave advances growth, then pressure modifies the next allowance. At equal wave and pressure the budget is identical across roles and difficulties. The final marginal increase of 33 HP per budget unit continues past wave 20 until the existing cap. Tower rules and earned income remain intact. This choice removes the five-wave jumps. The pilot did not establish an optimal growth rate.

**Self-play check.** Reused the 40 smooth pilot matches and added 88 matches on seeds 10–31 up to wave 40. Iris committed first. Across 32 seeds per mode, wave-20 core losses were Easy 19, Normal 20, Hard 21 and Extreme 24. These are bot outcomes. They cannot establish the 90/50/10/1 human targets, especially with a different commitment order in playable Attacker mode.

**First shared forecast.** Refit on 80 matches from this curve only and held out 48 by seed. On 792 unresolved test waves before wave 20, Brier error was .2551 versus .2548 for the training frequency. On 70 late observations the rolling forecast scored .2066 versus .2518. Keep it observational. See the [board input comparison](#director-board-inputs) for the follow-up. Compare initiative orders and intelligence budgets before authorizing the director to allocate future resources. Keep one common law in both roles.

### Director board inputs

**Why.** The first shared forecast struggled to distinguish defenses with equal lives and different ability to stop the next attack. Estimate the value of deployed resources separately from unspent gold. The director now has ten inputs, ten hidden units and 121 fitted parameters. Only training and evaluation use external tools. The compiled ReLU rows compute the following quantities from the board at the close of combat.

- Coverage is the fraction of the active path within at least one tower's range. Overlap counts once.
- Investment sums purchase and upgrade costs for towers still on the board. Sales remove the investment. Repairs and refund discounts are excluded.
- Available gold includes the wave's earnings.
- Projected damage sums reachable tiles times current shot power divided by firing interval for each tower. Overlapping towers can both contribute. This estimates sustained damage against a single unarmored walker. It ignores cooldown phase, competing targets, armor, runner speed and area damage against groups.

**Protocol.** Run all 64 seeds in all four modes through defeat or wave 40 with fresh profiles. Training uses 144 matches. The remaining 112 include all earlier holdouts and 64 games on seeds 32–47 absent from the earlier dataset. Preserve every difficulty and wave of each seed in the same split. Never train on the previous forecast. Exclude terminal outcomes, the already resolved wave 20 and any rolling window ending beyond wave 40. Report mean squared probability error per forecast, with paired uncertainty from resampling whole seeds.

Compare with the shipped director and a second fit using the same data, standardization, hidden width, optimization steps, initial predictions and minibatches but only the original six inputs. Fold training-set scaling into the first layer. No live normalization statistics, UI arithmetic or future opponent choices enter the network.

**Paired comparison.** The original-input retrain scored .2191 before wave 20 and .1593 afterward. The expanded fit scored .2113 and .1303. These are full-precision training-tool evaluations on held-out outcomes. The added inputs reduced error by 3.6% and 18.2% over matched retraining. The approximate 95% seed bootstrap intervals for absolute error reduction were −.0101 to .0243 and .0078 to .0521. The early gain is uncertain. The late result has fewer observations. This measures computer matches with Iris committing first, not human win rates.

**Leave-one-out check.** Run the trainer with `--ablate` to refit with one signal masked at a time. Removing investment increased Brier error by .0070 early and .0133 late. Removing projected damage raised late error by .0118. Coverage was nearly redundant here, and omitting available gold slightly improved late results. These signals are correlated. Keep the full preselected model and test whether these associations survive opponents who save, reposition or specialize differently. Do not use these observations to force a target outcome.

**Compiled replay against 141b2d2.** Across 256 matches and 5,149 waves, 112 held-out matches were replayed with the final weights. Orders by policy index, attack points, board signals and life totals matched wave by wave. On 1,840 forecasts before wave 20 the previous and new builds scored .23334 and .21126 (9.5% lower error). On 238 late forecasts they scored .19358 and .13028 (32.7% lower). On seeds 32–47 alone the reductions were 12.1% and 23.4%. The shipped comparison includes both extra training data and the four new observations.

### Counterfactual allocation

Let the forecast influence which opportunities appear. Keep the opening, shared resource curve, pressure updates, tower behavior, placement costs and player edits intact. A difficulty target expresses a preference across a population. Never schedule wins, penalize a streak or rewrite a published lineup.

Before the deal, take each finalist from the existing search and test three allocations. The first uses the original proposal. The others enter the same roster generator on separate deterministic streams without consuming live randomness. They can vary count, gaps, speed and health concentration. Every roster must conserve the same point total. A private copy of the ordinary Echo policy shops until launch, plays the proposed wave and returns the resulting probability for the player's role. It approximates a response. The real defender remains free to play differently.

For each formation the compiled selector minimizes distance to the 90/50/10/1 target, in whole percentage points. Give the original a two-point preference. It wins ties. Exclude immediate core destruction when another trial survives. If all three destroy the core, retain the original. Zero encodes a destroyed core internally, while 1–101 encode 0–100 percent. Reuse the selected stream for Iris's existing safety checks, purchases, the hidden roster and Attacker cards. Edits remain under human control.

Run this comparison when preparing waves 2–19 and 21–35. Simulating wave 20 would expose a resolved checkpoint. After wave 35 the rolling forecast extrapolates. Neither should direct play. The current estimate and the nine hypothetical estimates cover different starting states and can have different horizons.

**Matched pilot.** Seeds 32–47, 20 waves, fresh profiles. Echo defended as a proxy player against Iris. In a second pilot on seeds 32–39, a fixed Attacker script cycled Spaced, Regular and Rush against Echo. Each comparison holds initial seed and difficulty fixed. Purchases, pressure and subsequent boards may diverge.

| Difficulty | Defender survives, off → on | Scripted Attacker wins, off → on |
| --- | ---: | ---: |
| Easy | 10/16 → 15/16 | 8/8 → 8/8 |
| Normal | 9/16 → 7/16 | 8/8 → 8/8 |
| Hard | 7/16 → 4/16 | 5/8 → 2/8 |
| Extreme | 3/16 → 1/16 | 5/8 → 1/8 |

The selector replaced the original in 339 of 1,020 eligible played Defender lineups. The samples cannot resolve a 1% rate. The scripted attacker still sweeps Normal. Compare adaptive purchases and customized rosters with fixed play across more seeds. Recheck calibration on the selected distribution before extending the intervention to economic growth or other systems.

### Two-sided self-play

**Historical baseline at 681b4a4.** The measurements and sequence below predate private preparation. Reproduce them at that revision. Current runs use simultaneous hidden plans.

The fixed cycle isolated the effect of allocation steering by holding attack choices constant. It missed the value of seeing the defense and responding. Run `matchups.mjs` to pair the same fresh starts with steering off and on. Other difficulty settings and pressure adaptation stay active. Outcomes can change later budgets.

Each match has one player target. Defender asks Echo to hold through wave 20 against Iris. Attacker asks Iris to destroy the core by wave 20 against Echo. Echo still searches one to four shopping policies by difficulty in either seat. These are different play orders and capabilities, so the two rates need not sum to 100%.

In Attacker, Echo commits once against the three offers. A lab-only compiled Iris head scores those outcomes against the chosen defense, favoring lost lives then route progress. As the player she always tries to win. The custom condition also runs Iris’s roster generator on the committed board for three more candidates under the same points cap. This samples a small part of the editor. Echo cannot shop again. The director chooses allocations before seeing the final edits. No browser rules or weights change.

**Matched simulation evidence.** Seeds 32–47, 384 matches. Each cell counts player wins out of 16 with allocation steering off → on.

| Difficulty | Target | Echo defends | Iris attacks with offers | Iris can also edit |
| --- | ---: | ---: | ---: | ---: |
| Easy | 90% | 10 → 15 | 16 → 16 | 16 → 16 |
| Normal | 50% | 9 → 7 | 16 → 15 | 16 → 16 |
| Hard | 10% | 7 → 4 | 16 → 10 | 16 → 15 |
| Extreme | 1% | 3 → 1 | 14 → 9 | 15 → 13 |

On the earlier eight Extreme starts with steering, the cycle won once, Iris choosing among offers won six times and Iris with edits won seven. Across the full steered custom experiment Iris chose edits on 437 of 762 waves. The director has limited control over the strongest response to a locked defense. These are proxy strategies. Sixteen starts cannot measure a 1% rate or establish human difficulty.

### Private preparation results

At d2c0c2c, reran `node matchups.mjs` on the same 384 combinations as 681b4a4. Fresh profiles, seeds 32–47, wave 20 checkpoint. Each cell counts player wins out of 16 with allocation steering off → on. Pressure adaptation remains active in both conditions.

| Difficulty | Target | Echo defends | Iris attacks with offers | Iris can also edit |
| --- | ---: | ---: | ---: | ---: |
| Easy | 90% | 11 → 15 | 16 → 15 | 16 → 16 |
| Normal | 50% | 4 → 9 | 16 → 13 | 16 → 16 |
| Hard | 10% | 7 → 1 | 16 → 11 | 16 → 15 |
| Extreme | 1% | 2 → 2 | 16 → 9 | 16 → 14 |

With steering, Echo held 27/64 in both versions. Iris with offers went from 50 to 48 wins, and Iris with edits from 60 to 61. She chose custom proposals in 410 of 748 waves. The earlier attribution of attacker strength to seeing purchases was too strong. Both sides lost information and guided site selection changed. This comparison cannot isolate any one cause. The two player roles use different policies. These small self-play samples cannot establish human rates or resolve the 1% target.

For steered matches, mean squared probability error against the final outcome (Brier score, lower is better) went from 0.143 to 0.137 for Defender, 0.343 to 0.327 for offers and 0.381 to 0.252 with edits. Each unresolved wave counts once, so longer games contribute more. The mix of trajectories changed and the predictor weights stayed fixed.

**Next experiment.** The forecast estimates core destruction and uses its complement for Defender. Difficulty enters the predictor but role does not. Compare adding the player role and past editing behavior on held-out seeds using the same trajectories. Keep current orders private. Separately test whether any legal allocations can reach the desired rates against adaptive attackers. Better prediction alone does not guarantee control.

### Energy price experiments

**Measured in local self-play.** All 304 matches use fresh profiles, Normal and Hard, a 20-wave horizon and private preparation. Half use the Defender seat with Iris as opponent, half use the Attacker seat with custom proposals available to Iris. A breach always means Iris destroyed the defending core. The two seats have different policies. Never use pooled breach rates as a player difficulty estimate.

**Pilot.** Seven batches of 32 games on seeds 32–39 with allocation steering disabled. At the initial conversion of 100, generator prices of 30, 50 and 70 all yielded 32 breaches. Echo bought an average of 2.16, 0.88 and 0.38 generator upgrades respectively. With generator price 50 the initial mean duration was 7.3 waves. Disabling Iris's investment cut breaches to 26 and raised mean duration to 9.6. Disabling Echo's investment still yielded 32 breaches and 7.8 waves. Lowering conversion to 75 or raising it to 125 kept all 32 breaches at each price. Price affects planning as well as purchasing power. These are policy comparisons, not pure estimates of generator value.

**Exchange sweep.** Turn steering on and test seeds 32–35. The point multiplier per energy is the rounded value of wave number raised to 1.5 times the conversion parameter divided by 140, with a minimum of one and wave capped at 41. This is a provisional curve. A conversion parameter of 40 does not mean 40 points per energy.

| Conversion | Breaches against Defender proxy | Breaches with custom Attacker proxy |
| --- | ---: | ---: |
| 25 | 0/8 | 2/8 |
| 40 | 0/8 | 8/8 |
| 55 | 4/8 | 8/8 |

**Separate check.** Selected 40 as a playable middle candidate with 50 per generator, then measured seeds 40–47. Echo held 5/8 Normal and 8/8 Hard as Defender. Custom Iris won 8/8 on both difficulties as Attacker. In all 32 matches Iris reached 80 generation, bought a battery and deployed more than 120 at least once. Echo never bought storage. The programmed saving and investment policies produced a recurring burst. There is no evidence of autonomous policy learning here.

**Next.** Compare first-order opportunity costs and multi-wave returns on the same boards. Why does Echo pass up batteries, and can it anticipate a burst using only the public reserve? Separate spending policy from price by replaying a fixed investment from the same state and measuring future outcomes. Vary battery price, generator timing and exchange curvature, then test unseen starts. Include Easy and Extreme before drawing difficulty conclusions. Retain both roles and report their outcomes separately.
