# Relay roadmap

[Up next](#up-next) · [UX workshops](#ux-workshops) · [Round log](#round-log) · [Current work](#current-work) · [Track switches](#parallel-work) · [Shared decisions](#decisions-that-cross-tracks) · [Atoms](#atom-discovery-tracker)

## Up next

**Awaiting Joe’s review · Step 4 of 7**

**Revised round · Quick placement and corrections between waves.** Joe wants to place or queue without a mandatory editor and correct a misplaced destination directly on a small screen. Today a mobile card tap queues immediately, most drops open the journey dialog, and destination rings cannot be grabbed. Make a funded, legal drop commit the order directly, preserving source and both stages. Show a draggable ghost at the planned tile. Keep the path preview, tap a card then a tile as an alternative to dragging, and offer Undo and Edit in the command deck. Retain deliberate access to customization before purchase.

**Correction and cost** · Drag a ghost or select it then tap a tile to revise the same order free until launch. Drag an owned unit between waves to give a new destination. Preview the intended tile clearly. Real movement still happens during the wave. Use an explicit two-stage default Tower blueprint for both sides. Swap Attack power (1 equip + 1 power) for Movement (1 equip + 1 power) during travel, then swap back. Keep Armor, Reach and Shots/sec unchanged. Costs 9 ⚡ throughout, travels unarmed with 2 HP, lands armed and blocks. Reuse the preset for unchanged starter Towers moving again. Preserve custom loadouts and intentional refunds. For other unfunded relocations show the gap and let the player choose funding. Keep existing targets, dual-stage saves, refunds and model validation intact. Invalid or canceled drops leave state unchanged.

**Check** · Verify one-step placement, repeated corrections with unchanged queue and bank, undo, wrong-tile recovery, actual travel from a settled tower, overlap, low funds, cancellation, combat lockout and tap versus drag on phone and desktop. Verify the compiled invoice charges 9 with zero reserve or release, no firing before landing, restored Attack on arrival and no overwritten custom allocations. Verify and redeploy to OrbStack and td.toejough.dev.

**Priority queue** · Quick placement and corrections → phone playtest including blueprint stages → component-aware opponents → pricing and progression.

**Research queue** · [Seed and slot audit](#seed-and-slot-audit) parked during UX review. Preserve weapon and resource atom research, memory (A02), messages (A03) and individual movement (A04b). [Redeployment remains experimental](DESIGN.md#a04a-role-reversal-and-transfer).

**Goal ·** Discover strategies and technologies that players can understand, combine and counter. Keep gameplay in model weights. Preserve player orders, fair observation, accounted resources, physical travel, simultaneous resolution, deterministic replay and bounded execution.

## Round log

Review evidence, interpret it, choose a direction and record it here and in [Up next](#up-next). **Stop after step 4 and check in with Joe. Wait for his go-ahead before executing each round.** If priorities change, revise the proposal and queue first. After execution, add outcomes and limitations, reassess dependencies and repeat. Keep the newest round first.

### Sandbox shading shipped

fa83c2b deployed to Studio OrbStack and td.toejough.dev. Sandbox now uses Duel’s diagonal gradient through translucent tiles. No simulation changes. Local and public Chromium checks at 390 and 1280 pixels verified matching board and route preview samples and live combat. Sandbox regression checks also passed at 320 pixels. Release suite passed. No physical phone feedback yet.

### Sandbox shading proposed

Joe requested Duel’s board treatment. The two canvases share dimensions, so the same diagonal gradient can be used directly. Sandbox needs translucent tiles to reveal it. Pause the blueprint playtest for this visual change.

### Default Tower transfer revised

Joe wants default travel funded from Attack with no arrival refund. Attack power 1 has exactly the two energy needed when the slot is removed as well. This replaces the 11-up-front proposal. The rival currently borrows from Armor first, so align its default Tower with the same blueprint and check both sides. Other designs keep their own choices.

### Placement friction reported

Joe’s phone feedback shifts priority from the blueprint library to using the board. Separate correcting a pending destination from moving an already deployed unit. The former has no equipment cost. The latter must respect powered travel and player control over funding. Proposed for review.

### Blueprint stage tabs shipped

6fcea91 deployed to Studio OrbStack and td.toejough.dev. Paired library designs show persistent stage tabs with separate equipment totals. Single designs gain a second stage only on request. Live unit editing is labeled separately. No game rule change.

Public and local Chromium checks at 320, 390 and 1280 pixels passed for legacy conversion, cancel, sticky controls, inactive slots, save, reload and deployment. Local tests also passed for the 10-energy Tower, independent copies, drag and tap, quick launch and replay. Release regressions passed. Actual phone discoverability remains open.

### Blueprint stage ambiguity reported

Joe could see one equipment list and could not identify the stage. Code review confirms that only paired library records have the dropdown. Previous tests selected it by ID, which verified behavior but did not establish discoverability. The specific record type is unknown.

### Arrival inheritance shipped

fee57e1 deployed and verified on Studio OrbStack and td.toejough.dev. New trips carry transit power and slot ownership forward until a capability is edited on arrival. Back respects overrides. Reopened plans and paired blueprints keep explicit equipment. Blocking and pursuit consequences appear above arrival controls.

Public Chromium tests at 320, 390 and 1280 px verified Core → A3 with 38 left when bank-funded, 40 when funded from Armor, no initial deltas and refunds only after an explicit edit. Local browser suites verified saved Tower replay, pursuit, Back, inactive slots, touch and mouse. Release regressions passed. Physical phone feedback pending.

### Arrival defaults reconsidered

Joe reports the smaller warning reads better. New orders still seed arrival from the original equipment before transit changes. This makes the second screen look like an undo and preselects a refund. Propose carrying the player's choices forward while protecting deliberate two-stage designs.

### Movement warning narrowed

0e24073 shipped to Studio OrbStack and td.toejough.dev. Required Movement now highlights Equip, then + and the inactive zero, then neither. No model or price change. Local and public Chromium checks at 320, 390 and 1280 pixels with normal and enlarged text passed in both directions. At 390 px the highlighted button area fell from 6,986 to 2,046 square CSS pixels to zero. No horizontal overflow. Sandbox and release regressions passed. Native Safari text resizing remains unverified.

### Movement warning grows after Equip

Phone feedback. Both the requirement and inactive styles tint the entire control group. Equipping exposes more controls inside it, increasing the visual warning as the gap falls. Keep attention proportional to the remaining action. Blueprint fidelity feedback remains open.

### Two-stage blueprints shipped

3338962 deployed to Studio OrbStack and td.toejough.dev. Saved paired equipment from queued and arrived Towers survives reload, editing and reuse without retaining targets. Existing single-stage records keep their one snapshot. Unstored stages cannot be recovered.

Local and public Chromium tests at 320, 390 and 1280 pixels placed copies by tap and drag for 10 energy each. Both arrived stationary with Reach 2 and Shots/sec 2. All slot and power fields matched, including after editing a separate copy. No independent Reach remapping reproduced. Mirrored tests passed for unequal costs, insufficient funds, inactive slots and refunds. Existing browser and deployment suites passed. Physical phone usability remains open.

### Phone playtest exposed incomplete blueprint saves

The save path only serializes one equipment snapshot. This explains retained Movement. No evidence yet of a separate Reach remapping bug. Earlier tests covered saved single configurations and live journey edits separately. Add a combined save-to-arrival check before further opponent work.

### Player-directed Movement shipped

a4019e3 deployed to Studio OrbStack and td.toejough.dev. The compiled requirement and common order validator leave funding to the player. The rival submits an explicit funded trip. Signed equipment and power changes are visible together. Armor remains optional with intrinsic 1 HP.

Verified both armies, interrupted travel, refunds, mixed funding, cancellation and pursuit. Chromium tests passed at 320, 390 and 1280 pixels. Zero-bank Advance required manual reallocation. Public Core → A3 opened at 40, required 2 then 1, projected 38 with 2 back on arrival, and showed no charge after manually releasing two Armor. Release regressions and public file checks passed. Phone emulation does not establish usability on Joe’s device.

### Player-directed Movement proposed

Joe withdrew automatic borrowing. Showing both sides of a transfer remains necessary. The editor, card pricing and shared purchase path use the same automatic travel helper, so changing the Movement label alone would leave hidden allocations. This supersedes automatic donor selection for players. Awaiting review.

### Phone feedback on transfer equivalence

Joe spotted an invisible equip point during the Core move. The ledger balances but the rows do not explain it. Prioritize inline accounting before continuing the playtest. No evidence yet to change donor order or combat balance.

### Two-stage transfers shipped

3151d12 deployed to Studio OrbStack and verified on td.toejough.dev. B, C, H and K. The compiled transfer borrows safe power in display order and keeps installed slots. Both armies moved the Core with Armor 10 → 8 → 10 and 40 energy throughout without income. Armor 11 costs 1. Browser automation passed at 320, 390 and 1280 pixels including cancellation, Back, touch and mouse, wave play and pursuit. Regression suite passed. A fresh Tower costs 9 and spends its Armor and Attack power to travel, leaving 1 HP and no shot until arrival. This consequence needs human playtesting. No balance claim.

### Two-stage transfers proposed

Joe wants the first available capability in displayed order to fund Movement. This supersedes the receipt-only proposal and changes default allocations. B, C, H and K. Preserve the distinction between equipped and powered when borrowing. Awaiting review.

### Journey pricing clarification proposed

Joe’s two screenshots expose a distinction between energy needed now and energy still invested on arrival. The [invoice](sandbox-network.mjs) funds the higher configuration. The button only shows the upfront debit. B, C and H. Awaiting review.

### Optional capability playtest proposed

B, H and C. Test comprehension, trip prices and opening trades before spending time on opponent training. Awaiting Joe’s review.

### Optional capabilities shipped

[Live Sandbox](https://td.toejough.dev/#sandbox) published to Studio OrbStack and td.toejough.dev. All nine assets, root and versioned scripts verified. [Browser tests](sandbox.browser.cjs) passed on both endpoints at 320, 390 and 1280 pixels, including saving and reloading an inactive slot and both directions of arrival changes. The broader release suite and Duel 22-armor wave checks passed. Touch was emulated in Chromium. Physical phone play remains open.

B, C, H and K. [Player guide](DISCOVERY.md#sandbox) · [Design](DESIGN.md#refundable-equipment). All six slots can be absent, equipped at zero or powered. Yellow and zero identify inactivity. Arrival values show signed green and red changes in place of the extra summary. Charge 1 for the slot and 1 per point. Decreasing to zero keeps the slot, Unequip releases it. The first browser run caught a lost ownership bit on decrement. Corrected the compiled transition and checked saved designs, loading older saves and travel.

[Model checks](sandbox.test.mjs) passed for all 729 combinations of absent, inactive and level-one slots, all 64 on/off subsets, damage, firing, inactive Strategic, refunds, couriers, armor walls and stalled attackers. A blocked unarmed unit returns to planning and can breach after rearming. The archived bend lab retains its original HP and prices. Local Chromium checks passed at 320, 390 and 1280 pixels.

With 40 starting energy the existing rival ordered two Mobs and two Towers at 10 each. A Tower is worth 9 after arrival. A placed Core is worth 19 with 11 HP. Removing all starting Armor yields 11 energy. In a mirrored no-income test three empty Movement slots with one travel point each cost 6 up front and returned 3 after forming a three-tile wall. Repeated refits preserved the bank. These are functional checks only. The rival still uses fixed recipes, so cheap blockers and opener strength need a player check.

### Equipment ownership clarified during implementation

B, C, H and K. The local iteration made all capabilities removable and added intrinsic HP and non-firing units. Model tests passed for all 64 binary stat combinations, unarmed stalls and wall breaches. The local build still combines Equip with the first point. Joe clarified that the two actions must be independent. Stopped release during regression tests before publication. Both OrbStack and public HTML still reference version 85. Keep local code for revision. Revised proposal awaiting review.

### All capabilities removable confirmed

Joe confirmed removal down to zero. The previous proposal left survival without Armor and behavior without weapons undecided. B, C, H and K now depend on separating intrinsic HP from Armor and distinguishing active fire from merely having a target. Revised rules awaiting review before implementation.

### Capability pricing clarification

Joe rejected removing Equip and Unequip. The fee belongs to acquiring a capability. A one-step increase on an already equipped capability costs one. Preserve a visible action to release the entire slot. The current minimum of one on four stats leaves a design decision about removal and baseline pricing. B, C, H and K. Awaiting Joe’s review.

### Journey editor clarity proposed

H, B and C. The screenshot shows Movement 1 → 0 and Armor 9 → 10. The first modification adds 1 point and 1 unlock to the column value. “Equip” implies the underlying stat is absent. Make clear what changes, what each step costs and how much cash is actually due. Awaiting Joe’s review.

### Journey playtest proposed

B, C, H and A04b. Check whether the travel and arrival model is understandable in play. Awaiting Joe’s review.

### Journey editor shipped

[Live Sandbox](https://td.toejough.dev/#sandbox) deployed to Studio OrbStack and td.toejough.dev. Verified all nine assets, root and versioned scripts. [Chromium checks](sandbox.browser.cjs) passed locally and on both endpoints at 320, 390 and 1280 pixels including drag, both equipment columns, costs, reopening journeys and changing pursuit. The release suite and published 22-armor Duel checks passed. Touch was emulated. Physical phone usability remains open.

B, C, H, K and A04b. [Order rules](DESIGN.md#orders-on-any-unit) · [Player guide](DISCOVERY.md#sandbox). One tile destination replaces Hold and Settle. In transit and On arrival independently price all six stats. Reopen pending orders with Edit journey. First contact with a specific target uses transit Reach. The [compiled circuit](sandbox-network.mjs) decides refit and pursuit once. Zero Movement stops at contact. Retaining Movement tracks the same target using the new Reach. The [runtime](sandbox.js) supplies observations, handles simultaneous claims and reconciles commitments. Advance continues to seek objectives automatically.

[Mirrored checks](sandbox.test.mjs) passed for friendly and hostile mobile Strategic targets, changes in Reach, contact between tiles, movement on subsequent waves, two successive zero-cash trips funded from Armor and Attack power, death, lost locks, changed launch dependencies and refunds. Unsafe refits retain travel equipment and report why. Between centers the unit keeps its exact position but blocks the last tile it passed. Revisit if visual and physical blocking disagree in play.

An ad hoc stress run (seed 7053, 100 starts, up to six waves each) issued 1,728 mixed orders over 303 waves. Longest wave 911 ticks. No movement safeguard, invalid HP, duplicate fixed position or mispriced survivor. There were 174 end-of-wave observations of survivors carrying a notice, including retained notices. This is a reason to check how players understand interrupted plans, not a count of distinct refit failures.

### Existing units and moving targets clarified

Joe clarified that Movement governs immediate pursuit. Future reconfiguration is always available during planning. Live Sandbox already supports refitting and retargeting survivors in separate steps and following an individual. Extend the two-column proposal to first contact with a unit, including zero Movement on arrival. Revised proposal approved.

### Unified destination editor proposed

B, C, H, K and A04b. The previous playtest surfaced a conflict between order labels and equipment. A unit with Movement can be stationary. A destination is complete when reached. Replace the binary choice with independently editable travel and arrival values backed by one energy pool. This changes the direction of the playtest. Awaiting Joe’s review.

### Equipment and orders playtest proposed

B, C and H. Resume the interrupted playtest with the new prices. Check the receipts, arrival and opening trade before retraining. Awaiting Joe’s review.

### Refundable modifications shipped

[Live Sandbox](https://td.toejough.dev/#sandbox) deployed to Studio OrbStack and td.toejough.dev. Verified all nine assets, root and versioned scripts. [Browser tests](sandbox.browser.cjs) passed locally and at both endpoints at 320, 390 and 1280 pixels in Chromium with touch emulation and mouse. Checked the 5-energy refund, relocking, cancellation, saved prices, orders and source selection. The release suite and published 22-armor Duel checks passed. Physical phone usability is still open.

B, C, H and K. [Equipment rules](DESIGN.md#refundable-equipment) · [Player guide](DISCOVERY.md#sandbox). Replaced permanent edit fees with the cost of equipped points and unlocks. Blueprint prices, copy purchases, refunds, editing and the rival share price circuits. Source reassignment and explicit Hold warnings protect affected orders. Keep the four base points. A new Mob or Tower costs 6. The starting Core is worth 16 and a traveling copy costs 17 with 1 returned on normal settlement.

[Model checks](sandbox.test.mjs) passed. Movement 4 → 0 returned 5 and 4 → 3 returned 1. Tested 3 → 1 → 0 cash, unaffordable requests, net-zero edits, damaged Armor, loss of a source, reserve changes and split transfers. In 20,000 deterministic refits across both seats, cash plus independently computed equipped value stayed at 116, including 2,384 even exchanges and 7,302 refunds. The [archived breach experiment](breach-lab.mjs) retains its original point-only budget and passed its regression checks.

Unequipping initial Armor leaves 1 HP and frees 10 energy. The rival still buys basic recipes and cannot make that trade. Player understanding and opening balance need playtesting. No recalibration or new opponent training this round.

### Refundable modifications proposed

B, C, H and K. Joe clarified that the unlock belongs to equipped points. This supersedes permanent per-unit unlocks and changes the proposed traveling Tower price from 7 to 6. Approved for execution.

### Sandbox unlock pricing proposed (superseded)

B, C, H and K. Joe’s first cost observation triggers the playtest’s switch criterion. The blueprint +1 label describes a point, the build bill omits fees and first edits charge for an unlock. Show a single itemized quote and equalize prices across creation paths. Awaiting Joe’s review before implementation.

### Shared orders playtest proposed

H, B and K. Confirm player understanding before extending opponent decisions. Record where an order produces a different outcome from Joe’s expectation. Awaiting review.

### Unified orders shipped

[Public Sandbox](https://td.toejough.dev/#sandbox) · [Controls](DISCOVERY.md#sandbox). Deployed to Studio OrbStack and td.toejough.dev. All nine files, root and versioned URLs verified. [Browser checks](sandbox.browser.cjs) passed on both endpoints at 320, 390 and 1280 pixels using Chromium touch emulation and mouse. This includes drag, split allocation, Follow, moving a second core, spawn attribution, blueprint migration and mode switching. Duel replay and the published 22-armor wave passed. Physical phone usability remains open.

B, H, K and A04b. [Orders](DESIGN.md#orders-on-any-unit) use the same 135-tile field for the starting core, purchases and survivors. Hold keeps Movement, explicit settlement moves it once into chosen combat stats, a lock follows one identity and Advance seeks the next objective. Every purchase travels. The order preview shows the source, estimated route, cost and final allocation. Dragging onto a friendly Strategic unit now defaults to Follow. Choose the source separately in the preview or deck.

[Model checks](sandbox.test.mjs) passed for both directions, all ten speeds, repeated movement, preserved damage and unlocks, split and canceled transfers, moving targets, target death, delayed launches, refunds, contested arrivals and sealed lines. The first stride implementation discarded part of a tick at tile centers. Carrying the remainder fixes the speed distinction. Preserved the original lab's mobile-only engagement rule in [its own circuit](breach-network.mjs) and reran [the bend checks](breach.test.mjs).

An ad hoc seeded check (284, 80 starts, up to eight waves, 80 initial energy and 35 income) produced 176 waves and 605 conversions. No duplicate fixed positions, invalid health or changed component totals. Longest wave was 1,003 ticks. No unit hit the 2,700 movement-tick safeguard. The checks establish execution and accounting only. The frozen rival still chooses basic designs and old site candidates. Its ability to counter a wall remains unmeasured.

### Unified orders proposed

Joe described direct manipulation of any unit. The bend lab proved one-way settlement only. Separate target tracking, holding and voluntary conversion so a unit can change jobs repeatedly. B, H, K and A04b must preserve identity, timing and accounting. This superseded the three-demo proposal. Approved.

### Deployment demos proposed (superseded)

H, B and A04b. The five-point conversion works in isolation. The player needs to see the journey, exposure and final allocation before spending. Compare three local controls and ask Joe to choose before replacing the live interface. Awaiting review.

### Offline bend experiment completed

[Results, replay instructions and limits](DESIGN.md#travel-and-breach-results). Across 840 distinct scenarios and seven repeated traces, 847 mirrored pairs agreed and none timed out. With 12 attackers from the middle lane, the sealed bend lost its first defender at 11.05 s and took 3 core damage. The lone divider-side defender on a straight took none. Shifting the attacking start changed those results. A traveler can be killed at launch when starts face each other across a divider. Keep the reference starts separated.

Verified arrival, cost, damage, contested sites, graph connectivity and mirrored paths. Replayed the seven traces at 390 and 1200px in Chromium. These are fixed-speed lab scenarios with one stationary objective per side. No deployment or playable game changes.

### Travel and breach proposal

Joe likes the deployed-source mechanic. The new priority is unifying placement and movement. Today zero Movement bypasses the queue and creates a unit at a fixed site. A single route coordinate also lets units overlap. B, H, K and A04b need evidence on movement, conversion and occupancy before expanding the board. Proposed first round is offline. Awaiting review.

### Strategic spawning playtest proposed

B, C, H and K. Correct order attribution and timing passed automated checks. Whether the control is legible and forward deployment is worth the risk needs player feedback. Keep the shared cadence during this comparison. Awaiting review.

### Strategic spawn sources shipped

[Live Sandbox](https://td.toejough.dev/#sandbox) · [Source rules](DESIGN.md#strategic-spawn-sources). Each mobile purchase links to an eligible Strategic unit. The selector sets the default and dragging overrides one purchase. Sources release from their current position. Losing a source cancels its waiting orders and refunds the full spend before checking victory. Other slots retain team-wide spacing.

[Model tests](sandbox.test.mjs) verified mirrored eligibility, identical names, connector and moving launches, cancellation with upgrades, last-source defeat and the release boundary. Seeded stress check completed 2,907 waves. Both Duel replay baselines and the release suite passed. Verified nine files, placement and a Duel wave on OrbStack and public HTTPS. [Browser checks](sandbox.browser.cjs) passed on the checkout, local export and both deployments at 320, 390 and 1280px including switching, attribution, drag override and tap editing. Touch was emulated. The basic rival can use a forward source but does not design new ones.

### Strategic spawn selection proposed

B, C, H and K. Joe wants placement to shape reinforcement routes. The fixed entry survived the objective refactor. A living source per order would remove that exception. Confirm the proposed timing and refund rules before execution.

### Unified blueprints and Strategic shipped

[Sandbox](https://td.toejough.dev/#sandbox) has one four-point starting blueprint, a 14-point editable starting objective and per-unit Strategic. A surviving backup keeps a side alive. Entry is still fixed. Attackers hold after clearing an objective, finish active engagements and can resume next wave. [Rules](DESIGN.md#one-blueprint-and-strategic-objectives).

Model tests covered all 24 sites, reverse movement, mobile-only survival, delayed reserves, simultaneous losses and both Duel replay baselines. A seeded local stress check completed 2,823 waves, longest 951 steps. Release suite passed and all nine assets matched. [Browser tests](sandbox.browser.cjs) passed on checkout, local export, OrbStack and public HTTPS at 320, 390 and 1280px including editing the starter, saving a Strategic design, changing movement and preserving older blueprints. Touch was emulated in Chromium. The rival still buys only basic units.

### Unified blueprints and Strategic proposed

Joe’s first playtest exposed a class choice in the editor. B, H and K also depend on replacing the single core HP check. The engine currently uses objective status to spawn at home and to stop runners, so a checkbox alone would break movement. Separate placement, targeting and loss conditions. Awaiting review of cost and survival rules.

### Sandbox playtest proposed

B, C and H. Compare the two routes to a reusable design. Do players know what changes on an individual, what a copy costs and what produced the combat outcome? Awaiting review. No implementation proposed in the feedback round.

### Blueprint sandbox shipped

[Public Sandbox](https://td.toejough.dev/#sandbox) · [Guide](DISCOVERY.md#sandbox) · [Design and provisional bounds](DESIGN.md#player-designed-blueprint-sandbox). Both sides start with a 13-point core and adjustable 40 starting energy plus 15 per wave. Five-point mobs and towers, individual upgrades, free local blueprint library, deck pins, mixed queues and 20 simulation steps per second. The rival buys basic units. Library data stays in the current browser origin. No Duel balance changes.

[Model checks](sandbox.test.mjs) covered 1–20 shots per second, all ten speeds in both directions, interception, simultaneous defeat, activation fees and banking. An additional local sweep resolved 281 waves across 100 starting budgets. The release suite passed both Duel replay baselines. All nine exported files matched on the Studio guest and public HTTPS. [Browser checks](sandbox.browser.cjs) passed on the raw checkout, local export, OrbStack and public site at 320, 390 and 1280px. Verified Roadrunner for 15, copies for 14, canceled edits, independent saved stats, reload, search, filter, sorting, duplication, deletion, drag cancellation, placement, wave resolution and role switching. Mobile touch was emulated in Chromium. No human playtest or physical iPhone result yet.

### Core budget correction

Joe confirmed the core spends one point to fire once per second. The starting budgets are 13 for the core and five each for towers and mobs. Revised sandbox round awaiting review.

### Blueprint sandbox proposal

Joe confirmed per-entity unlocks and free named saves. B, C and H take priority over specialized controller training. Price thresholds moved with purchasing behavior, while a player sandbox can reveal whether invention itself is enjoyable. The current queue and timing model cannot represent the Roadrunner example directly. Use mixed-order tests and both Duel replay baselines as release checks. Awaiting review.

### Counterattack investigation proposed

B, C, E and K. Stalls persisted despite attacks. The browser rival skipped the upgraded tower entirely at 15 credits. Check what was achievable with the same resources before adding policy inputs or labeling unit prices fair. Awaiting review.

### Independent price trials completed

[32 and 128 round evidence](DESIGN.md#independent-roster-price-trials). All 65 matching policies passed replay parity before sweeps. At 128 rounds the 21-credit runner recorded 17 wins, 17 losses and 31 open. Tower results flipped above the first grant when 27 policies never bought one. These are trial thresholds only. Shipped prices and both sites unchanged.

### Independent roster and price trial proposal

B, C, E and K need separate rosters to attribute gains to one player. A fixed price lets larger stats win without sacrificing purchases. Use matched credit budgets to expose the trade-off before learning prices. Awaiting review.

### Offline recipe evolution completed

[Experiment and limits](DESIGN.md#offline-recipe-evolution) · [Results](recipe-report.json). Six seeds per slot, 96 candidates per method and seed. All 34,968 simulated matches passed paired side checks. Rerun matched byte for byte and both replay controls passed. Evolution beat random outright in three seeds for towers and two for runners on the primary metric. Lower requirements sometimes matched maximum core results. A weaker runner stalled every scenario despite active orders. Both sides shared runner changes. Shipped game unchanged.

### Recipe evolution proposal

A, G and K now have replay controls. Label independence makes bounded searches possible. It does not establish fair prices or interesting diversity. Use offline comparisons first and separate repeatable trade-offs from artifacts of particular placements. Awaiting review.

### Duel recipes shipped

Core, tower and runner use [shared components](DESIGN.md#minimal-ecs-duel). Target weights read the objective flag and movement reads actor speed. The historical lab digest and pre-refactor 22-armor tick traces matched for all distinct income pairs and 13 openings through up to three rounds. Identical labels passed with two speeds and a changed purchase price in the lab. Fixed objective, site and route slots remain. No balance or controller change.

Local Chromium checks passed at 320, 390 and 1280px. Release tests passed. Verified nine files, placement, 22 armor and a wave on Studio OrbStack and [public Duel](https://td.toejough.dev/#duel). Touch was emulated.

### Composable Duel proposal

Joe wants to explore whether familiar archetypes emerge from a few shared capabilities. Entity creation currently derives mobility from kind and the simulation treats cores separately. Separate those assumptions first so experiments can vary capabilities while retaining the game Joe likes. The existing replay digest covers the lab baseline, leaving the shipped stronger towers in need of their own comparison. Awaiting review.

### Difficulty slider shipped

At 320px the slider width varied from 120 to 168px. Moving live labels above the track kept it fixed across 101 settings at 320, 390 and 1280px. Local and public Chromium checks passed for mouse and simulated touch sweeps, midpoint taps and keyboard steps. The release suite passed, including wave checks on OrbStack and public HTTPS. Physical phones remain untested. No rules or input reset changes. Resume counterattack diagnosis pending review.

### Difficulty slider feedback

Joe reported jitter. The slider shares a flexible row with changing numbers and resets the game on each input. Measure track movement first. This usability fix takes priority over offline counterattack tests. Awaiting review.

### Studio and public release

**Published · [Play Duel](https://td.toejough.dev/#duel).** The Studio td guest and public endpoint serve the tested local build with tower armor 22, damage 3 every tick and the larger core destruction effect. Browser opponent and income table unchanged. Training results remain offline. The release helper, guest allowlist and verification now cover all nine files. Verified exact content through the guest ingress socket and public HTTPS including versioned URLs. Both browser checks confirmed tower placement, undo and a completed wave. Mouse, touch, beam, replay, game tests and retired route checks passed. The guest retains the prior release at `/app/repo/.td.xgZqFhU0`. See the Studio handoff for future deployments.

### Standing release request

Joe requested publication of the current local game and subsequent playable updates. Recorded in AGENTS.md. Existing Studio handoff is in ../ORBSTACK-HANDOFF.md. Reuse ../release/deploy.py after reconciling the export and verification manifest. No publication yet.

### Core destruction animation

**Local build complete.** Destroyed cores lose their marker and queue label. The tower death ring plays at twice the radius and stroke width in the owning side’s color. Verified growth, fade, end state and reset at 390 and 1280 px in Chrome at 1× and 3× for wins, losses and simultaneous destruction. The draw fixture used mirrored purchases. Lab replay and running-fire tests passed. No gameplay or public site changes.

### Tower trial feedback

Joe enjoyed the stronger towers. The requested change is visual only. Reuse the existing tower destruction animation at core scale. Park the counterattack investigation during this round.

### Local tower trial and offline training

**Complete · [Results and replays](DESIGN.md#local-tower-trial-and-controller-comparison).** Opened the separate 22-armor, every-tick local trial before training. The browser rival and income table stayed fixed. Touch and desktop checks passed for the active stats, placement, undo and a live wave. Original lab replays and rush audit reproduced. Two offline training runs gave identical output. No public changes.

Diverse policies won all 32 steady-rush and 32 burst tests. Against other seeds, 49/192 peer games were open at wave 128 versus 24/192 in control. Six active cycles were certified versus two. Do not adopt those weights yet. Human feedback pending.

### Playtest and training sequence

Joe requested the two-stat local trial before training starts. The prior lab-only proposal is superseded. The browser keeps the original rival throughout the trial to isolate the tower changes. No trial or training has started.

### Sustained rush audit

**Lab complete · [Findings](DESIGN.md#sustained-rush-audit) · [Data](rush-report.json).** All current replacement pairs lost by wave two. At 22 armor and one shot per tick, 23 of 66 pairs held 32 waves and all 23 could win by switching to offense on wave four. A delayed burst beats the example pivot but loses to the steady rush. One active cycle confirmed. 46 of 190 learned matchups remained open at 128. No live changes or calibration. The former curve does not establish strategic balance.

### Sustained rush feedback

**Joe’s playtest.** At 50, repeatedly buying only runners reliably beats the fixed rival. Higher settings feel decided by runner count. Joe wants a well-placed full defense to hold an equal-budget attack until the defender chooses to counterattack. The earlier opening comparison forced just one wave before returning control to the bots. Mirrored equal-income win rates measure seat symmetry. Neither checks sustained rush dominance. The browser rival was selected for a mixed opening and near-even aggregate results. No balance change made.

### Running fire local playtest build

**Ready locally · [Rules](DISCOVERY.md#duel) · [Shared runner](running.js).** Browser playback and the lab share tick transitions. Reproduced pre-integration combat traces across all 73 income pairs and 13 openings. Browser rival selected from fitting group 10462 for a mixed opening and near-even results. Income alone varies with difficulty. The public site was not changed.

**Checks.** The first reset check exposed stale controls after a new duel. Restored redraw and passed Chrome at 390 and 1280 px including drag, cancellation, queue, undo, speed, difficulty, reset, role switching, victory, defeat and persistent core damage. At 50 the first and fourth top-row sites fired two versus six shots with two runners. Static export, baseline, running-fire replay and full existing suite passed. These are automated observations. Human feedback pending.

### Reconsider the unit of design

**Discussion · H, L, E and simulation.** The factory and memory proposals lacked a clear player payoff. Joe proposed ECS as a vocabulary for composing the battlefield. A component stores state, a system gives that state consequences and an entity gives a player something to affect. Keep the [factory evidence](DESIGN.md#learned-factory-allocation). No ECS implementation approved.

**Parked proposal** · Does the training signal hide good factory decisions? · A16–18, A23.** [Imitation results](DESIGN.md#learned-factory-allocation) showed rare useful splits and costly waiting. Compare single-plan imitation with training on the attainable score of every legal action from the same training states. Keep the architecture, information, objective, seeds and update budgets matched. Before cutoff evaluate shared commitments across both futures. Measure lost deliveries, costly waits, strict split gains and fixed baselines. Reserve new timing cases for confirmation. If results still trail mine-first, park factory training and move to memory. No live changes.

### Playtest priority

Joe is comfortable ignoring deliberate non-engagement. The recorded loop involves repeated attacks that cancel out, so intentional inactivity does not explain every case. Keep that distinction visible during playtesting. The current browser still uses passive cores. The Node lab resolves whole waves and needs browser-compatible tick playback.

### Option 3 calibration

**Lab complete · integration blocked by stalemates.** [Findings and reproduction](DESIGN.md#running-fire-balance-lab) · [Full data](running-balance.json). Only armed cores with running fire were tested. After excluding a range shortcut that bypassed nine sites, a tower and two runners won 621 of 992 at the best site and 509 at the weakest. Four runners won 575. In 140,160 held-out difficulty starts, loss-rate error averaged 1.28 percentage points. 178 were still open after 32 rounds, including eight certified cycles. Reproduced unchanged combat for 40 waves. Full sweep rerun matched byte for byte. Lab and baseline tests passed. The playable game is unchanged.

### Option 3 scope revision

Joe chose armed cores with continuous running fire. The earlier three-way comparison stopped before simulation or implementation. Search parameters within the selected configuration only. The earlier passive-core calibration does not transfer.

### Running fire proposal

**Joe’s revision.** A firing core can end a siege by killing the attacker. A runner's speed should determine exposure to each tower. The current movement gate stops on any target. Split motion from weapon readiness. The earlier proposed attrition experiment remains unimplemented. A guaranteed match ending is still an open requirement.

### Opening feedback

**Joe’s review · H, E, A26.** Stalemates are unacceptable. The four-mob opening called tower value into question. In the earlier difficulty-50 opening check, one tower plus three mobs at the twelve sites yielded three immediate wins, five losses and four continuations against the selected rival. A free choice of an all-mob win undermines the incentive to learn placement. The measured income curve cannot establish strategic depth. A passive core permits indefinite attacks by a single surviving mob, while waves that leave cores intact can repeat forever. No gameplay changes this round.

### Minimal ECS Duel and calibration

**Built locally · [Rules](DISCOVERY.md#duel) · [Model and evidence](DESIGN.md#minimal-ecs-duel) · [Full report](lane-report.json).** The playable Duel and league share the ECS runner and compiled systems. No public deployment. Both seats bought towers and mobs and used all 12 available positions across validation. On 52,576 held-out games the 101 slider values mapped to 53 grant pairs. Mean absolute error was 1.93 percentage points, worst 6.79. No loss-rate reversals. At 50 each side won 478 of 992, with 36 open at round 32 including 20 certified cycles. The fixed browser rival lost to a four-mob opener. Human feedback pending.

**Checks.** Recompilation, deterministic report regeneration, mirrored matches, `node lane.test.mjs`, existing `node test.mjs`, static export and local Chrome at 390 and 1280 px. Tested drag, invalid release, undo, queue, victory, defeat, reset, switching roles and a second round with banked credits. The league estimates computer matchups. Fixed-rival results differ.

### Minimal Duel brief

**Revised direction · approved.** One fixed symmetric S route between two cores, visible build sites and full public battlefield. Keep smooth movement, quiet board, drag placement with Euclidean range preview, queued mob count and Start wave. No fog, upgrades, randomized outcomes, mining, builders, tech tree or intelligence slider in Duel. Both human and computer players choose how many towers and mobs to buy, where to place each tower and how much to save. Iris and Echo must make these decisions from the observed board and budget each round through policy weights. Never prescribe a build order, purchase ratio or placement sequence. Log choices and verify both bots vary spending and sites across board states. Commit orders simultaneously from the same prior state. Bank unspent income. Give each side a fixed per-round grant from round one. Build towers immediately at free sites on its half, release purchased mobs from its core at fixed spacing and speed. Towers fire at mobs. Mobs engage enemy mobs, towers and core within reach, then advance. Use deterministic mirrored target ordering, simultaneous damage and persistent surviving structures. Resolve through the last mob or core loss. Mutual core loss draws. Detect stalemates and report unresolved simulation limits separately. These defaults were used in the baseline.

**ECS in weights.** Entity records for players, route/sites, cores, towers and mobs. Components for owner, position, route progress, armor (depletable HP), weapon (damage, interval, reach), cooldown, balance and queue. Compile income, purchasing, movement, targeting, combat, removal and victory systems into neural weights. Use identical transitions in browser and headless lab. Verify replay, economy, Euclidean coverage, mirrored outcomes and touch controls.

**Measurement.** Search base grant X, costs Y/Z, armor A/B/C and damage/rates D/E and F/G. Keep all rules fixed across slider positions except income. At 50 both earn X. Fit symmetric fixed grants X ± delta with the same combined income. Seek viable offense and defense and low stalemate rates. A deterministic fixture yields only one outcome. Vary strategies across fixtures using a matched pool of deterministic Iris/Echo policies with identical compute and information, swap seats, hold out policy pairings for validation. Include identical-policy mirrors as symmetry checks. Target actual player losses / all starts near d% at slider d, counting draws and unfinished games separately. Fit a monotone income table on training results. Validate 0–100 on held-out pairs, publish actual rates, error, plateaus, reversals, match lengths and attainable endpoints. Never force outcomes. Previous [Duel evidence](DESIGN.md#duel-research) includes stalled matchups, so decisive-only rates can mislead.

### Learned factory allocation

**Lab complete · [Scores and replays](DESIGN.md#learned-factory-allocation).** Across 78 held-out cases, seed 47 found three mixed outcomes alternating could not match. The best learned score in either mode was 508 versus 513 for mine-first and 558 attainable with mixed orders. A failed replay idled before cutoff. The teacher chose idle in 302 of 1,379 mixed decisions with alternatives. Test whether single-plan targets matter before adding controller complexity. All previous timing and transition checks passed. No deployment.

### Split work comparison

**Lab complete · [Results](DESIGN.md#split-work-results).** Mixed orders expanded attainable delivery options for job sizes 1, 2 and 4. Sizes 3, 5 and 6 showed no gain. Replays caught a branch restore error which was fixed before the sweep. All 228 comparisons and the previous 203,200 transition checks passed. Keep the controller option. No evidence yet for a player-facing slider or live balance changes.

### One factory, one stock

**Lab complete · [Results](DESIGN.md#factory-lab-results).** `node factory-audit.mjs` passed 203,200 transition checks across 91 settings. At full resources only one of 30 openings delivered early and a different one guaranteed two bodies after cutoff. Splitting matched neither advantage. Losing one storage or power erased the advantage of stockpiling. This makes the timing assumptions worth checking before training. No live integration or policy updates.

### Capacity and behavior review

**Design only · [Comparison and worked examples](DESIGN.md#capacity-and-behavior).** Separate computation and writable storage from prescribed behaviors. Treat mining, production and construction as competing uses of local work. Equal budgets can favor early delivery or stockpiling depending on access. A second material matters in the example only with differentiated demand and supply. No self-play or price changes. Existing switch prices do not establish marginal work costs. First test whether partial allocations erase the trade-off.

### Workshop B review

**All five rejected.** The layouts preserved the same arbitrary limits and bundled behaviors. Joe wants to understand why computation buys a specific target preference, why memory holds a specific report and why factories and miners cannot scale speed or vary materials. Reopen the assumptions behind the choices before drawing another tree. A01 lab results show varied targeting policies, with no clear advantage yet for mutable wiring. A02 is still pending. No gameplay changes.

### Workshop B

**Five local demos complete · H, L and E.** [Technology workshop](technology.html) passed Chrome checks at 1280 and 390 px for separate drafts, shortfalls, refunds, fitting, undo and discovery. The opening mobile has 1 of 32 points free. Memory costs 3. Removing Armor returns 4 and leaves 2 after fitting. In the paired Duel example only the scout with Memory returns a 14 HP tower report. Weapon extensions are illustrations. Usability awaits Joe’s feedback. No live changes.

**Original brief.** Compare a prerequisite tree, blueprint cards, a modular workbench, capability-first design and separate discovery and fitting. Use the same starting unit and budget. Test whether Joe can predict costs, removals, remaining choices and how to undo a change. Show what Memory does in a disconnected encounter. Label hypothetical weapon abilities. If pricing or prerequisites remain the blocker across designs, revisit A21 and A24 before implementation.

### A3 review

**Human feedback · Minimal selected.** Joe found Behavioral’s extra cues hard to recognize. Use circles for mobiles, squares for towers, health outlines and equipment in the deck. Keep animated order paths from Workshop A. Omit extra trails, hit effects and construction pulses. Live integration and advance label remain undecided.

### A3 simpler units

**Demos complete · H and G.** [Three views](workshop.html?simple) share one match. The separate replay runs fixed inputs through a second model instance. Friendly outlines show health. Rival markers show observed HP only because maximum health and equipment are private. Behavioral adds movement trails, shot effects and a construction pulse. Desktop and phone-sized touch tests covered switching, replay playback, scrubbing, returning to pending orders, construction, combat and undo. See [Joe’s decision](#a3-review).

**Plan.** Test whether people can read a busy board when markers show only team, mobility and health. Use the same playable match, optional overlays, animated routes and centralized deck. Compare circles and squares with health rings, shaded spheres and monoliths, and circles and squares with brief cues for observed activity. Show equipment on selection. Keep unknown rival capabilities private.

**Decision test.** At phone size, identify a damaged friendly mobile, distinguish it from a tower and follow what it does. Compare the plain and animated views during the same action. If effects obscure the action, simplify them or show them only on selection. No live changes.

### A2 comparison

**Human feedback · All four rejected.** Joe found the symbols too busy or unintuitive. Keep the [previous demos](workshop.html?symbols) for comparison. Test whether moving capability details off the board improves legibility.

### Workshop A2

**Four demos ready · H, L and P.** [Open the interactive comparison](workshop.html?symbols). Geometry and Industrial emphasize a primary capability. Modular and Tactical show multiple parts. The six fictional examples can show either team color and orientation. Live contacts expose no private equipment. Desktop and phone-sized browser tests covered interaction, build and movement orders, switching styles, undo and combat. See [human feedback](#a2-comparison).

**Scope.** Compare minimal geometry, industrial silhouettes, modular silhouettes assembled from installed atoms, and tactical symbols with capability badges. Keep the board state and controls identical. Try movement, construction, weapons, production, mining and radio in several combinations at phone scale. Use consistent forms across teams with color and orientation for allegiance. Rival equipment is private in the current model. Show only information available to the player during play. Use clearly labeled sample units for fully revealed comparisons.

**Decision test.** Can Joe distinguish teams, towers and mobile units, then identify a builder and predict what an unfamiliar combination does before checking the deck? If small attachments blur together, compare a simpler board marker with details in the deck. Review the result before scheduling a live change.

### Workshop A comparison

**Human feedback · Direction chosen.** Keep A’s quiet board with sites revealed on Build, B’s independent sight, radio and deposit toggles, and D’s animated paths and intentions. Keep commands in one deck. Drop C’s on-map command popups. Distinctive shapes helped, but the symbols were hard to interpret. Explore these in A2. The advance label and release timing remain open.

### Workshop A

**Demos complete · Track H.** The [standalone comparison](workshop.html) uses one shared Duel match and a repeatable opening. Desktop mouse and phone-sized touch automation exercised all four layouts, including construction, movement, undo, and advancing through combat. This verifies interaction mechanics only. Human comprehension is still untested. The prototypes use quick builds and leave the other workshops and live game untouched.

**Original feedback.** The opening board made the mobile factory look like an empty site. The legend omitted deposits, and the order labels implied combat even when a builder was only travelling. Start here because these problems occur before the first round.

**Proposed demos.** Use identical model states and orders in four isolated, switchable prototypes. Compare quiet sites revealed on Build, player-controlled tactical overlays, actions revealed by selecting an entity, and distinct silhouettes with animated intent. In each, compare “Start wave”, “Start round” and “Execute orders”. Identify home on the map, show the destination and distinguish moving, engaging along the way and holding on arrival.

**Playtest.** Without coaching, can Joe find the factory, a build site, home and a deposit, distinguish known terrain from sight and radio, order a build, and predict what happens next? Check touch and mouse. If a misunderstanding persists across treatments, revisit the order or information model with M and O. Record preferences before scheduling any live change.

### Seed and slot audit

**Parked for UX review · K and G.** Hold order weights, terrain and grants fixed. Replay the four paired starts, exchange player seeds and isolate seed-driven purchase noise from targeting tie keys. Independently permute storage slots without changing physical identity. Compare first actions and final outcomes on fresh pairs too.

**Exit criteria.** Reproduce the first physical divergence and show whether it changes outcomes. If purchase noise dominates, return to B and D for broader training. If ties or slot order dominate, keep the case in K. Leave balance and live behavior unchanged while diagnosing.

### A04a validation

**Complete · D and M.** [Results and replays](DESIGN.md#a04a-role-reversal-and-transfer) show the same weights in both searches. On fresh assignments the learned policy went 14 wins, zero losses and two open against original orders. Against always assault with the usual targeting pair it went 4 wins, 8 losses and 4 open. The five tested omissions changed finish times in three cases and never changed the winner. Check seed effects before attributing these results to targeting or movement.

**Why now.** The [pilot](DESIGN.md#a04a-automatic-orders) restored finishes, but the learned policy won three of four starts as Iris against always assault and only one of four as Echo. Training put the challenger on Iris. Swapping seats preserved that assignment, so the mirrors cannot resolve whether training favored one role.

**Decision before running.** Reverse the training roles. Compare both policies against the same archived opponents, unchanged orders and always assault on fresh starts. Hold prices and local execution fixed. Report outcomes by role, unfinished games separately and mirrors as symmetry checks.

**What changes direction.** If the advantage follows the training role, return to D for a mixed training population. If it follows particular positions, inspect paired replays with M and G. If losses are continually replaced despite contact, consult N and J. Keep the policy in the lab pending evidence and playtesting.

### A04a pilot · Complete · B

**Prior evidence.** In the [Observatory fork](DESIGN.md#causal-replay-inspector), new orders restored combat in one stalled game. [Prioritize player orders](#priority-change-after-the-observatory) before changing local intelligence.

**Result and implication.** All four learned-versus-learned starts finished. All four unchanged controls remained open. Against always assault, learned orders won four, lost two and left two open across both assignments. [Saved results](duel-orders.json) support testing transfer before changing prices or promoting the policy.

## Priority change after the Observatory

**A04a moves ahead of A02 and A03.** Issuing ordinary orders restarted combat without changing a single unit’s intelligence. Test the player’s decision to redeploy first. Keep A04b after memory and communication so the two decisions can evolve independently.

| Stage | Decision owner | What would change the plan |
| --- | --- | --- |
| A04a · B | Iris and Echo decide whether to give a parked unit a new destination. Keep execution fixed. | G verifies order effects in replay. M checks whether destinations restore contact. D compares mirrored outcomes and held-out opponents. |
| A04b · O | Each unit decides how to execute an existing order within the player’s intent. | Test navigation and regrouping separately once A02 and A03 supply memory and messages. |

Keep the manual hold after construction. If contact returns but casualties are continually replaced, switch to N and J before changing prices. K investigates slot order independently.

## UX workshops

**Human playtest · ten browser annotations.** Workshop letters indicate sequence. Track IDs refer to [parallel research](#parallel-work). For each proposed change, offer 3–5 interactive alternatives in isolation. Keep game state comparable. Label hypothetical mechanics. After Joe chooses, log the decision, rationale, dependencies and implementation priority. A design can be accepted and deferred. Check comprehension at every playable milestone.

| Workshop and comments | What Joe could not tell | Alternatives to compare | Tracks and consequences |
| --- | --- | --- | --- |
| [A · Battlefield](#workshop-a) · 4, 5, 6 | Which marker is mine? What are diamonds? Where is home? Does advancing require a fight? | Build-only sites, overlays, contextual selection, animated intent | H, M, O · Preserve sight, radio and map distinctions and explicit player orders. |
| B · Technology · 7, 8, 10 | Why do branches subtract parts? What can 32 points buy? What does Memory retain? Where are range, forks, chains, area and cooldown? | Prerequisite tree, blueprint cards, modular workbench, capability-first design, discovery plus separate fitting | L, E · A21/A24 budget and reversible fitting. Show a disconnected unit carrying one observation until reconnection or expiry. Explore A02 and A10/A11 independently. |
| C · Economy · 2, 9 | What pays +6? Where are the battery and generator? | Global dashboard, physical infrastructure, local grids, hybrid | N, L · Explain current side-wide purchases and six energy per worked deposit per round. Test variable yields and physical ownership separately under A16/A20. |
| D · Settings · 2, 3 | Why is Mining the highest complexity? What does each intelligence step add? | Progressive presets, independent toggles, behavior profiles, side-by-side demonstrations | C, B · Separate enabled systems from rival skill. Show differences in threat awareness, reports and randomness. Veteran currently reduces randomness. |
| E · Observatory · 1 | What am I watching and how can I use it? | Loss explanation, selected-unit thinking, what-if replay, evolutionary discovery | G, H · Identify recorded versus live play. Start with a question, reveal activations on demand and test whether the player can explain a changed target. |

## Current work

- [x] **Blueprint sandbox** [Released and verified](#blueprint-sandbox-shipped). [Unified editor and Strategic](#unified-blueprints-and-strategic-shipped) released. [Source selection](#strategic-spawn-sources-shipped) released. [Offline bend experiment complete](#offline-bend-experiment-completed). [Unified orders shipped](#unified-orders-shipped). [Refundable modifications shipped](#refundable-modifications-shipped). [Journey editor shipped](#journey-editor-shipped). [All capabilities removable](#all-capabilities-removable-confirmed) confirmed. [Optional capabilities shipped](#optional-capabilities-shipped). [Two-stage transfers shipped](#two-stage-transfers-shipped). Phone feedback exposed a hidden equip point. [Player-directed Movement shipped](#player-directed-movement-shipped). [Two-stage blueprints shipped](#two-stage-blueprints-shipped). [Movement warning narrowed](#movement-warning-narrowed). [Arrival inheritance shipped](#arrival-inheritance-shipped). [Blueprint stage tabs shipped](#blueprint-stage-tabs-shipped). [Sandbox shading shipped](#sandbox-shading-shipped).

- [x] **Duel recipes** Shipped with baseline and published replay controls. [Offline recipe exploration](DESIGN.md#offline-recipe-evolution) complete. [Price trials](DESIGN.md#independent-roster-price-trials) complete. Controller diagnostics parked for the player sandbox.

- [x] **Duel controls** Stable full-width difficulty slider shipped to both sites.

- [x] **Release** Published and verified the 22-armor build on Studio OrbStack and [the public game](https://td.toejough.dev/#duel).

**Active milestone** · [Minimal Duel](DESIGN.md#minimal-ecs-duel) is ready for review. Armed cores and running fire are locally playable. Joe deferred forced endings. The older Duel and workshop work below remains historical or parked.

- [x] **H · [Workshop A](#workshop-a)** Build four switchable battlefield demos.
- [x] **H · [Comparison](#workshop-a-comparison)** Record preferred interactions.
- [x] **H · [Workshop A2](#workshop-a2)** Build four symbol systems.
- [x] **H · [A2 comparison](#a2-comparison)** All four rejected.
- [x] **H · [A3](#a3-simpler-units)** Build simplified markers and activity cues.
- [x] **H · [A3 review](#a3-review)** Minimal selected.
- [x] **H + L · [Workshop B](#workshop-b)** Build five discovery and fitting demos.
- [x] **H + L · Workshop B review** All five rejected.
- [x] **L + E · [Capacity and behavior](DESIGN.md#capacity-and-behavior)** Compare scalable capabilities before another UI round.
- [x] **L + E · [Factory lab](DESIGN.md#factory-lab-results)** Verify timing and conservation with one stock.
- [x] **L + E · [Split work](DESIGN.md#split-work-results)** Compare mixed orders with alternating tasks across deadlines.
- [x] **L + E · [Factory policy](DESIGN.md#learned-factory-allocation)** Test learned decisions on held-out timing combinations.
- [x] **Minimal Duel** Playable local ECS baseline and income-only calibration.
- [x] **H · Opening feedback** Joe flagged tower relevance and stalemates.
- [x] **H + E · [Placement and endings](DESIGN.md#running-fire-balance-lab)** Balance sweep complete. No accepted configuration.
- [x] **H + E · Local build** Bring option 3 to the local browser.
- [x] **H · Playtest feedback** Joe reports repeatable runner rushes.
- [x] **H + E · Strategy matchups** Tested sustained defense and counterattacks.
- [x] **H + B + E · Local trial and training** Local trial running. Offline training complete.
- [x] **H · Tower trial feedback** Joe likes the trial.
- [x] **H · Core destruction** Scale up the tower death animation for fallen cores.
- [ ] **L + E · Training signal (parked)** Compare single-plan and all-action targets.

- [x] **A01 · Lab** Evolve targeting inputs, connections and weights. Three training seeds produced distinct policies. Mutable wiring has no clear advantage over fixed wiring yet.
- [x] **G · Replay inspector** Compare a target switch, a stalled match and a six-round assault fork in Duel → Observatory. [Reproduce](README.md#duel-observatory)
- [x] **A01 · Controls** Run original, fixed-wiring and evolved targeting on four mirrored starts. Locate a first-volley divergence against the original controller.
- [x] **B · A04a pilot** Evolve automatic orders and compare both seats with unchanged and always-assault controls. [Results](DESIGN.md#a04a-automatic-orders)
- [x] **D + M · A04a validation** [Role reversal, archived opponents and five replay interventions](DESIGN.md#a04a-role-reversal-and-transfer).
- [ ] **K + G · Parity** Separate seed-driven purchases, target ties and shooter reservation order in evolved matches. Vary one side at a time and trace the first physical divergence.
- [ ] **H · Playtest** Can a player explain why the selected target changed and why the armies stopped?
- [ ] **A02 · Memory** Give each unit one writable register. Clear it mid-replay to reveal what the unit remembered.
- [ ] **A03 · Messages** Send one bounded signal per hop. Shuffle its content without cutting the link. Does coordination break?
- [ ] **O · A04b movement execution** Let units choose when to advance, wait or retreat within their orders. Look for regrouping and escorts.

**Before promotion** require mirrored held-out matches, a replay showing what caused the behavior, a credible counter and a human playtest. The [live game](DISCOVERY.md#duel) retains its original targeting rules.

## One path through the design notes

The stage references connect [Duel](DESIGN.md#duel-milestones) and [Discovery](DESIGN.md#discovery-milestones). Later stages describe research goals. Small experiments can run earlier.

| Stage | What changes for the player | Evidence to advance |
| --- | --- | --- |
| Live · D1–D3c, 1–3a | Duel has physical builders, shared parts, reversible refits and radio. Attacker and Defender have private preparation, Iris, Echo and a shared economy. | Keep testing the opening, orders, tech choices, combat readability and victory on mobile. |
| Active · D3c, 4a | A purchased Neuron can change a decision through evolved wiring. | Retest targeting with the A04a order policy. Audit role exceptions, ordering and upkeep. |
| Next experiments · D3c–D3e, 4b–4c | Placement wires a team. Discover useful recipes and engineer reversible builds. | Test memory, communication and movement. Separately test one obstruction, one detector and one surface for signals and shields. |
| D4–D6, 3a–3b | Face varied opponents. Intelligence, opportunity quality and economic advantage can vary independently. | Play archived opponents, test learned messages at scale and price parts by measured value. Archive diverse viable solutions with MAP-Elites. |
| D7, 2–3a.5, 6 | Watch, challenge, take over, inspect, fork and share persistent opponents. | [Shadow defenders](DESIGN.md#shadow-defenders) and the [playable lab](DESIGN.md#playable-evolutionary-lab) reproduce the same match and counterfactuals from one replay. |
| D8, 4c | Discover technologies, save favorites and understand what each branch unlocks. | Show two useful combinations from shared primitives, each with readable costs, ancestry and counterplay. |
| D9, 5a–5c | Explore generated paths, terrain, economies, risks and optional objectives. | Test solvability, adaptation, recovery and pacing on unseen worlds. |
| D10, 7 | Co-evolving players and designers discover mechanics across generations. | Reproduce a novel behavior, its counter and its reuse in another lineage. |

## Parallel work

**Current handoff · H → L and E.** Minimal Duel supersedes the proposed general ECS walkthrough. Prior UX findings apply where the controls still exist. The ten annotations moved battlefield comprehension ahead of the seed audit. Use the [workshops](#ux-workshops) to distinguish unclear presentation from a missing capability. Keep K and G’s audit queued before promoting redeployment.

| If the replay shows… | Switch to | Return to targeting when… |
| --- | --- | --- |
| The same model, seed, state and orders diverge on repeat | A · Runtime | The first mismatched tick reproduces across the reference and candidate runtimes. |
| Reordering equivalent units changes who sees, fires or receives a message first | K · Parity and G · Replay | A minimal paired test identifies the ordering rule. Compare physical actions after mapping slot IDs back to units. |
| Only the evolved controller stalls under matched conditions | O · Duel local intelligence | Muting a signal or restoring the original circuit isolates the decision. Report victories, draws and unresolved games separately. |
| All controllers stall before making contact | M · Spatial strategy or B · Player policy | Compare a reachable encounter with identical forces and orders. Identify whether routing or the chosen orders prevent contact. |
| Armies make contact but replace losses indefinitely | N · Duel economy and J · Scaling | A ledger of production, losses, reserves and upkeep explains the loop. Change one variable in a matched fork. |

**How to use this section.** Start with the decision in front of us. Read its row and the rows named in the last column. Switch when a missing result could reverse the decision. Keep unrelated work moving. On return, record the evidence and reopen only the conclusions that depended on the changed assumption. A–I retain the design notes' IDs. J–P label the seven Duel tracks.

### Simulation and evidence

| Track | Switch here when | Next test and exit evidence | Decisions affected |
| --- | --- | --- | --- |
| **A · [Neural infrastructure](DESIGN.md#neural-execution-infrastructure)** | Mobile startup, tick time or numerical drift limits a proposed circuit. | Compare conditional execution, workers, batching and integer/Wasm paths against the compact reference. Record first divergence, startup, memory and tick cost on mobile. | J sets feasible army sizes. E sets neuron budgets. D and G need repeatable matches. |
| **G · [Interpretability](DESIGN.md#observatory)** | A win, stall or apparent discovery lacks a causal explanation. | Save model, seed, state and orders. Replay the first changed action with one input muted. Produce a short before/after clip or trace. | D decides what to archive. H chooses visible cues. B and C can inspect counterfactuals. |
| **J · Duel scaling** | More units, relays or shared computation slow inference or overwhelm upkeep. | Sweep army size with radio and upkeep varied separately. Record tick cost and whether a depleted side can recover. | A handles execution limits. E allocates shared computation. N prices usage. Avoid turning device limits into arbitrary tech caps. |
| **K · [Entity parity](DESIGN.md#one-entity-one-price-list)** | Identically equipped bodies behave differently by role, slot or owning seat. | Match position, gear, visibility and links. Swap slots and seats. Explain each difference by physical state or retain a failing regression case. | E revisits input legality. L revisits part definitions. N repeats affected price tests. |
| **P · [Constitution and emergence](DESIGN.md#constitution-and-freedom-to-discover)** | A mutation expands information access, energy sources, replication, victory rules or player authority. | Test hidden-state leaks, resource conservation, feedback bounds, simultaneous resolution and mirrored legality. Reject violating candidates before scoring. | D invalidates affected discoveries. F isolates alternative rules. G versions incompatible replays. |

### Players, entities and evolution

| Track | Switch here when | Next test and exit evidence | Decisions affected |
| --- | --- | --- | --- |
| **B · [Player intelligence](DESIGN.md#player-model-and-adaptive-director)** | Echo copies an unavailable action or Iris mistakes scarcity for preference. | Compare offered, affordable and observed actions with actual choices. Fork a [shadow defender](DESIGN.md#shadow-defenders) and test held-out prediction and human takeover. | C uses the revised observations. I repeats role comparisons. G preserves the opportunity history. |
| **D · [Evolution](DESIGN.md#playable-evolutionary-lab)** | A champion beats its parent but fails on new opponents, or lineages converge. | Compare live, fixed-wiring and mutable policies against archived rivals on mirrored unseen starts. Keep diverse viable strategies, ancestry and replayable challenges. | E chooses controllers. N and I select calibration opponents. L decides which recipes merit discovery. |
| **E · [Entity intelligence](DESIGN.md#placement-as-neural-network-design)** | A new memory, message or shared service needs a reusable circuit across modes. | Compare equal-compute controls. Clear a register, shuffle messages or cut a link separately. Show a change in behavior and its counter. | K checks access. M checks topology. J measures compute. L and N revisit unlocks and value. |
| **O · [Duel local intelligence](DESIGN.md#evolving-local-targeting)** | A01–A09 produce a surprising choice or fail to transfer from skirmishes to full Duel. | Replay the same encounter with live, fixed and evolved controllers. Swap slots and seats. Trace the first physical difference and test it against archived rivals. | E revises the shared circuit. D retests lineages. K checks slot dependence. N waits for evidence before repricing. |
| **L · [Technology and atoms](DESIGN.md#discovery-and-engineering)** | A proposed unlock needs an exception, a fixed role or a confusing trade-off. | Compose it from [physical operations](DESIGN.md#smallest-useful-vocabulary). Test one obstruction and detector, then one finite surface. Separate permanent discovery from reversible fitting. | E gains inputs or actions. P checks bounds. H tests legibility. N compares energy pricing with 32 points. |
| **M · [Spatial strategy](DESIGN.md#duel-physical-geography)** | Placement, relay coverage, travel or multi-pass fire appears to dominate. | Compare identical builds across bends. Sever a link while holding sight and fire coverage constant. Measure contact and delivery. | E separates coordination from geometry. F uses viable layouts. N rechecks site and mine value. |

### Balance, worlds and player experience

| Track | Switch here when | Next test and exit evidence | Decisions affected |
| --- | --- | --- | --- |
| **C · [Director and opportunities](DESIGN.md#a-testable-director-experiment)** | Helpful offers solve the wave for the player or random offers leave no viable response. | Vary offer quality at fixed resources and intelligence. Compare adaptive and static shadows with legal private observations. | B records opportunities. I checks forecasts. H checks whether players can infer a response. |
| **I · [Competitive equilibrium](DESIGN.md#competitive-equilibrium-and-player-difficulty)** | A win forecast, role advantage or difficulty target changes across seeds, seats or initiative. | Repeat paired Attacker and Defender runs. Separate economic grants, intelligence and complexity. Report calibration by role and unfinished outcomes. | C refits forecasts. D revisits opponent coverage. N borrows the method while keeping Duel results separate. |
| **N · [Duel economic calibration](DESIGN.md#duel-settings-and-economic-handicaps)** | A capability, map, opponent or upkeep rule changes the return on spending. | Hold tactics fixed for a marginal price test, then allow retraining. Measure recovery after losing mines and validate grants on unseen policies. | L revisits costs. J checks army growth. H compares human difficulty with self-play. |
| **F · [World generation](DESIGN.md#a-vocabulary-for-invention)** | A strategy works only on the switchback or a new objective changes what counts as success. | Vary one route, obstruction, resource or objective in an isolated fork. Verify reachability, counterplay and viable alternatives. | M retests placement. P reviews rules. C and N recalibrate only for admitted environments. |
| **H · [Human experience](DESIGN.md#recurring-human-playtests)** | A player cannot predict a cost, follow an order, explain a loss or see why a choice mattered. | Observe an unaided mobile opening, build, refit and result. Record confusion separately from simulation scores. Retest with the smallest visible cue. | G exposes missing evidence. L revises branches. C adjusts pacing. Recheck before each playable release. |

### Decisions that cross tracks

Keep this table short. Record the assumption that changed, the work it affects and what would reopen the decision. Link detailed results in DESIGN.md.

| Decision or finding | Carry forward | Reopen when |
| --- | --- | --- |
| [Journey editor](DESIGN.md#orders-on-any-unit) · B, C, H, K, A04b | Future refits remain available at zero Movement. First contact applies equipment once. Keep a target only with Movement. | Players misread between-tile blocking, changed Reach, or arrival failures. |
| [Optional capabilities](DESIGN.md#refundable-equipment) · B, C, H, K | Price ownership and level separately. No effects from an inactive slot. Preserve installed zeros across blueprints and journeys. | Inactive walls dominate, ownership disappears or color alone is needed to read changes. |
| [Refundable equipment](DESIGN.md#refundable-equipment) · B, C, H, K | Fund only current equipment and outstanding settlement commitments. Quote the net change before Apply. Keep historical point-only lab results separate. | Removing core Armor dominates openings, settlement surprises players or refunds create energy. |
| [Unified orders](DESIGN.md#orders-on-any-unit) · B, H, K, A04b | Preserve explicit target identity, deployment source, Movement budget and equipment value. Fixed-tile orders and tracking have distinct arrival behavior. | Play reveals ambiguous targets, repeated conversion, blocked arrivals or pursuit interruptions. |
| [Travel and settlement](DESIGN.md#travel-settlement-and-breach) · B, H, K, A04b | The five-point transfer preserves damage and cost. Coverage depends on the launch lane. Separate starts and preview the path. | Mixed speeds, multiple objectives or closing gaps break the observed reachability or timing. |
| [Strategic](DESIGN.md#one-blueprint-and-strategic-objectives) · B, C, H, K | Only deployed objectives can spawn. Refund lost-source orders before counting living objectives. | Playtests show source selection, timing or refunds create confusing outcomes. |
| [Blueprint sandbox](DESIGN.md#player-designed-blueprint-sandbox) · B, C, H, K | Save values for free. Every copy pays for its equipped modifications. Preserve Duel as the replay reference. | Playtests show that editing, energy accounting or reuse obscures the intended trade-offs. |
| [Independent rosters](DESIGN.md#independent-roster-price-trials) · B, C, E, K | Unit price affects whether controllers field a design at all. Separate non-purchases, active stalls and draws. | Forks or trained policies demonstrate repeatable counterattacks and robust price crossings. |
| [Recipe evolution](DESIGN.md#offline-recipe-evolution) · B, C, E, K | Fixed prices saturate core results. Shared runners confound attribution. Track attacked but undamaged cores separately. | Independent roster trials show stable trade-offs across mirrored policies and prices. |
| [Duel recipes](DESIGN.md#minimal-ecs-duel) · A, G, K, A04b | The same display label passed with different movement speeds. Keep both replay digests as controls when testing new recipes. | A new deployment rule or mixed roster needs a different order format or changes target tie order. |
| [Training](DESIGN.md#local-tower-trial-and-controller-comparison) · B, E, A23 | Scripted wins improved while more peer games stalled. Keep training separate from the local trial. | Replay evidence identifies a viable timing change or Joe suggests a different priority. |
| [Hold and pivot](DESIGN.md#sustained-rush-audit) · B, E, A23 | A winning pivot exists, but learned defenders often fail to finish. Keep the experimental stats isolated. | Matched controllers can exploit the pivot without frequent locks. |
| Strategic balance · H, E, A23, A26 | Test pure and mixed policies over whole matches before interpreting population loss curves. | Strong defense holds and can pivot against repeated attacks in mirrored trials. |
| [Option 3](DESIGN.md#running-fire-balance-lab) · A10, A11, A25, A26 | Range-two runners are playable locally. Forced endings are deferred. Parameter tuning cannot rule out repeated no-damage orders. | Local play shows that active combat stalls interfere with play. |
| [Baseline reset](DESIGN.md#minimal-ecs-duel) · A, H, L, E, A10–14, A21–26 | One fixed route and three blueprints. Income is the only difficulty input. The old atom tracker describes prior experiments. | Playtest identifies a specific missing decision or the loss curve fails on a new opponent pool. |
| [Order transfer](DESIGN.md#a04a-role-reversal-and-transfer) · D → K, G, B | Keep redeployment in the lab. Seed assignment predicted the winner in four paired starts. | Separate purchasing noise, targeting ties and storage order on fresh pairs. |
| [Parked builders](DESIGN.md#causal-replay-inspector) · G → B, O, H | New orders restored contact. The [learned policy](DESIGN.md#a04a-automatic-orders) finished four paired starts. Keep manual holds and check starting conditions. | Matched orders restore contact but losses still get replaced indefinitely. |
| [Targeting remains experimental](DESIGN.md#evolving-local-targeting) · O → G, D, N | Skirmish wins alone cannot justify a Neuron price change or a live controller swap. | Matched full games and slot tests explain the current failures. |
| [Sight, map targets and radio are distinct](DESIGN.md#duel-orders) · M → E, K, H | Preserve independent indicators. A known destination grants neither live vision nor an instant report. | A new detector or message channel changes who knows what and when. |
| [One entity, one price list](DESIGN.md#one-entity-one-price-list) · K → L, N, J | Compare equivalent parts across bodies before attributing value to mobility. | A service, upkeep or access rule depends on role instead of equipment and state. |
| [Private preparation](DESIGN.md#private-preparation) · P → B, C, I | Keep unavailable plans out of Discovery policy inputs and forecasts used to choose offers. | Observation timing changes. Audit archived training examples before reusing them. |
| [Frontier parked](DESIGN.md#frontier-milestones-parked) · H → F, M, L | Keep destination-first orders and physical builders in Duel. Open-world research stays isolated. | A playtest demonstrates clear orders and travel on a proposed new layout. |

## Atom discovery tracker

Track each decision separately, even when several belong to one purchasable part. **Lab** means we can vary at least part of it offline. **Next** numbers the three proposed intelligence experiments. The A04 orders pilot comes first. **Open** preserves a candidate for investigation without committing to ship it. Move a row to **Live** only when the shipped model can make the decision, link evidence and retain any remaining restriction. The live baseline is [the Duel compiler](duel-network.mjs). The examples are tests of what might emerge, never required behaviors.

### Intelligence and coordination

| ID · status | What we prescribe today | Freedom to test and evidence to look for |
| --- | --- | --- |
| A01 · Lab | Mobiles first, slot ties, wounded-target preference and allied damage reservations tied to neuron levels | [Evolve local scoring](DESIGN.md#evolving-local-targeting). Still limited to ten inputs, three hidden neurons and equipment gates. Resolve slot sensitivity and full-board stalls before promotion. |
| A02 · Next 1 | One occupied-site record, prescribed capture and delivery, 64 extra steps of retention per Memory level | Let a circuit write, retain and read one register. Clear it in a replay to test tracking or target persistence. Preserve source and age. |
| A03 · Next 2 | Shared observations and shot commitments have predefined meanings | Let a unit encode, forward or ignore one bounded message per hop. Shuffle payloads while retaining links to test learned coordination. |
| A04a · Lab | Automatic players lack follow-up orders for parked units | [Transfer tested](DESIGN.md#a04a-role-reversal-and-transfer). Isolate seed effects. Preserve existing execution. |
| A04b · Third local experiment | Sandbox has editable travel and arrival configurations, first-contact pursuit and deterministic breach paths. Learned execution remains open | Give both agents equivalent legal orders. Evolve advance, hold, return and speed choices within player instructions. Test regrouping under fire. |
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
