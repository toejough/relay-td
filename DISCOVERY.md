# Relay · Discovery

Open index.html. Choose **Duel**, **Defender** or **Attacker**. Switch roles at any time during play. Each board keeps its own wave, purchases, speed and pause state until reset or reload. Switching roles disengages Autoplay. **Reset** starts a new run in the selected role. Tap **?** beside a name or in the Observatory for a short explanation. Combat pauses while help is open.

## Frontier

Archived experiment, removed from the play menu. See [Duel](#duel) for the current mobile factory.

Eliminate every coral unit. The two sides begin with identical mobile factories on opposite sides of an open board. Your first factory can be destroyed without ending the game if another unit survives.

1. Pick a unit card. Mint dots show possible destinations and energy prices. Tap a dot to plan a move. For a first trip, move two spaces right from B5 to D5 and tap **Resolve round**.
2. Open **Design**. Reduce Movement to zero and add Mining. Tap **Build here** and resolve. Your new stationary unit shares D5 with the factory. To work the nearby D3 deposit, instead move the factory to D4 before building, or build a mobile miner and move it closer.
3. Select stacked units individually in the roster. One order per unit per round. Selecting a different destination replaces the order. **Clear order** releases its energy. Editing a blueprint leaves already planned builds unchanged.
4. Both sides act together. Existing units fire automatically at enemies within three spaces after movement. Newly produced units can take damage immediately and fire next round. The rings show weapon range and dark tiles hide opponents. Numbers on the board are total HP. A multiplier counts stacked units.
5. Tap **Watch self-play** to give Iris control of your side against Echo. This replaces pending orders at resolution. **Take over** resumes manual planning from the resulting position. Restart starts a fresh seed.

You start with 24 energy. Each round restores 5, plus 4 per gold deposit within one space of a surviving miner, up to 64 stored. Each side can earn once per deposit per round. Movement costs distance rounded up. A new unit costs 8 plus one energy per four design points rounded up, with a 32-point design budget.

| Part | Points | Effect |
|---|---:|---|
| Armor | 4 | Add four HP to a base of six |
| Movement | 4 | Stationary at zero, two spaces at one, three at two |
| Weapon | 4 | One damage per level, range three |
| Vision | 3 | One more space of sight per level beyond three |
| Production | 3 | Make mobile units at this unit's position |
| Mining | 4 | Work deposits within one space |
| Construction | 3 | Make stationary units at this unit's position |

## Duel

**Duel → Observatory** opens recorded lab matches. Start with **Target switch** and choose **Mute distance**. Watch the gold target ring move. The white ring marks the selected shooter and the larger tinted circle shows its sight. Tap a stack repeatedly or choose a unit from the list. M means mobile and T means tower. The table shows legal targets, allied damage reservations, three neuron activations and the resulting score. A change tests one tick, then playback follows the original recording.

Compare **Stalled armies** and **Assault fork** to see a longer intervention from the same round 55 planning state. The fork gives the parked units new orders. These examples are independent of your current game.

**Duel** is an experimental third mode. Select it at the top. The other modes retain their own preparation rules and boards. You play from the left against a weight-programmed rival. Eliminate every enemy tower and mobile unit. Simultaneous destruction draws. After the last volley, the result stays above the board. Fog lifts and only survivors remain. The counts include both towers and mobile units. Switching modes pauses the field. Restart starts over with a fresh rival decision seed.

**First round.** Tap the + at B3, then **Build at B3**, then **Fight now**. Watch Unit 1 follow the gold line. It builds from the road beside the site, then stays there. Its next trip starts there.

1. Each side gets an 18 HP mobile factory, 24 energy and 120 storage. Settings lock after the first purchase. Unspent energy carries over.
2. Select a builder card. Use the quick tower or choose **Tower** in the tech tree. Tap a site and confirm, or drag **Build tower** to a +. Red cancels. A gold diamond outline marks your order. Each build reserves 16 energy and its own design. **Cancel build** refunds it before combat.
3. The builder travels without firing and must survive the volley at the site. Death loses the investment. A blocked site or tied arrival refunds it. A finished tower fires independently. Gray means disconnected.
4. Tap a road point and choose **Fight to** or **Move to**. Armed units engage enemies in reach and hold the destination. On a builder with a pending job, that destination comes after construction. **Return home** sends it back explicitly. **Stay after build** removes the second leg.
5. **Queue unit** buys a mobile for 16. Tap a tower or choose a linked producer under **Launch from**. A missing link or Production part disables that tower’s queue. Selecting a mobile for orders leaves your launch choice alone. Each queued card shows its origin. Towers launch from their road entry. Mobile factories launch from their current location. Ordinary units without destinations patrol and return. Damage persists.
6. **Fight now** lets the rival finish spending and starts combat. When movement and fighting settle, stationary guards remain in place. Each surviving mobile costs 2 from round income. Upkeep never drains savings. Repair restores up to 12 HP for 20. Economy offers +10 generation for 50 or +80 storage for 30.

### Design a unit

At Design or Mining complexity, open **Design a unit · Tech tree**. Choose **Tower** or **Mobile** and follow the lines from left to right. Each step adds a part and shows the part you trade away or the points you spend. Tap any step to take the whole highlighted path. **Undo step** goes back one fork. **Base** returns all the way. Switching paths returns the old parts at full point value.

**Adjust parts** lets you sell one level with **−** and spend its points with **+**. Each manual edit starts a new tree. **Save design** stores one favorite on this device. **Load favorite** uses it as a new base. **Quick builds** restores both shortcuts.

Tap a linked tower or a card in the queue and choose **Tech tree** to change its equipment. Queued units use the producer’s link until they deploy. Refits preserve the launch assignment and cannot switch between mobile and stationary. Pick a step and press **Refit** to apply it for free. Damage stays with the tower, so its new health must cover its wounds. Queued units keep their existing parts.

Each design gets up to 32 points. You still pay 16 energy to place or deploy it.

| Part | Cost per level | Effect |
| --- | --- | --- |
| Armor | 4 | 6 starting HP plus 4 per level |
| Movement | 4 | Zero stays on a pad, one moves every other tick, two moves every tick |
| Weapon | 4 | One damage per level per shot within three spaces. Zero is unarmed |
| Vision | 3 | All units see three spaces plus one per level, up to five |
| Radio | 3 | Two spaces plus one per level. A link works if either endpoint reaches the other |
| Memory | 3 | Carry one observation for 64 steps per level. Zero sends only live information |
| Neurons | 3 | One prioritizes targets below half HP. Two skip enemies already covered by linked fire. Neurons also affect holding and retreat |
| Production | 3 | Launch purchased mobile units during preparation |
| Mining | 4 | Work gold within one space while linked, including on the road |
| Construction | 3 | Combine with Movement to travel to construction sites |

Your factory carries Production and Construction and deals 2 damage. The quick tower carries Production and Mining and deals 3 damage. Both have 18 HP.

Try **Mobile → Adjust parts**. Remove one Weapon and add Mining. The unit can earn energy as it passes a gold diamond while linked.

To try a fast observer, start from **Mobile**, remove all three Weapon levels and add one each to Movement, Memory and Neurons. The unit can be shot before it delivers its report.

### Duel settings

- **Difficulty** splits 80 base energy each round. Easy gives you 46 on odd rounds and 47 on even rounds. Normal gives 40. Hard gives 34 then 33 on alternating rounds. Extreme gives 30 then 29. The rival gets the remainder.
- **Intelligence** ranges from Rookie, who experiments often, to Veteran, who relies more on threat and position reports.
- **Complexity** gives both sides the same tools. Basic lets you build, deploy and hold. Each step adds another option. Lowering it preserves existing investments and pauses mining.
- **Mining** marks four sites with gold diamonds. Bring a linked miner within one space to earn +6 per deposit each round. Each side can work a deposit once, even if multiple miners pass it. Teal diamonds show covered or worked deposits. Earnings settle after combat.

### Reading the field

Each of the 104 tiles sharing an edge or corner with the road can hold a tower. Both starting positions stay clear. Tap a site or road point to read the key under the map.

- **+ Target** means the current builder can take an order there. A dim + in fog is still a target. Its occupant is unknown.
- **Teal sight** shows what any friendly unit sees now. A disconnected unit still sees and fights locally.
- **Gold ring** means a linked radio reaches that point. Radio can reach past sight without revealing enemies. A dashed gold circle previews one tower’s radio radius.

The switchback has 49 road positions. The teal circle shows firing range. A tower can cover several stretches of road. The dashed gold circle shows radio reach. Both measure straight-line distance, including across bends. Try building B3, then B4, then B6 to link across the middle road. Road circles show squad HP. Red heads toward you and teal heads toward the rival. Tap a road site to inspect it. Teal beams are yours. Coral beams come from the rival. The pulse travels toward the target. A fading burst marks destruction. A contact lost in fog leaves no burst. The report below the board lists lost structures through the next planning phase.

The moving teal glow shows what your mobile units see right now. Towers have the same live sight, even without radio. Sight reaches three spaces across bends, plus one per Vision point. When the last observer leaves or dies, the live view closes. Teal sites are live. Linked units share sight immediately. Tap a site to inspect it. Within sight you can see the opponent building and repairing. Badges on visible rival towers show the local queues. Outside sight a dark site is unknown. A dashed tower outline marks a past report. Its age counts both paired orders and combat ticks.

**Reports.** A disconnected unit with memory can record a rival structure. A surviving radio chain to your network sends the report, even through moving units. Losing the carrier loses its unsent observation. A newer direct observation always wins. Look for the return arrow, gray disconnected units and the round report. Road numbers sum the health at a position. Each unit still moves, fights and remembers separately.

## Private preparation

The following sections cover Defender and Attacker.

Both sides see the previous board and the opponent's energy before new spending. Tap **Core** below the board to invest. You can upgrade once per wave. Each side starts with 100 energy, earns 40 after a completed wave, and stores up to 120. Unspent energy carries over up to that limit.

- **Generator** costs 50 energy. Earn 10 more per completed wave, up to 80. Five payouts recover the cost if storage has room.
- **Battery** costs 30. Store up to 200. This increases capacity without filling it.
- **Defender** spends energy on towers, upgrades and repairs. Ordinary kills pay nothing. Harvest and Surge can earn extra energy.
- **Attacker** reserves at least 20 energy. Adjust deployment by 10 before sending. Lower deployment to free energy for investment. The attack spends its reservation at launch. Changing cards preserves core purchases. There is no damage to the attacking core.

Prepare independently. **Launch** or **Send** reveals new purchases and starts the attack. A player can infer likely responses from past waves. The director’s simulations stay private. Completed Defender waves can be studied in the Observatory.

## Attacker

From wave one, Echo tries one shopping plan on Easy, two on Normal, three on Hard and four on Extreme. Each gets the same energy and faces three hypothetical attacks generated independently of your cards and edits.

Break the core in as few waves as possible. Check the previous towers, compare the three lineups or tap **Customize**, then send your wave. The header shows stored energy. The formation panel shows points bought by the deployment. Every lineup spends the same allowance. Read the result under the board after combat. The next wave keeps the surviving core, the defenses and Echo’s economy. **Play again** starts a new attack after victory.

Energy buys more attack points in later waves as the defense accumulates towers. Difficulty still affects planning, discoveries and available sites. Echo starts with the local profile selected when you start that run. Attacking never trains the profile. Switch to Defender to manage memory or review recorded defenses in the Observatory.

### Custom attackers

Choose **Customize** and pick **1–16 attackers** from the count menu. **Solo · all HP** makes one walking enemy with the full wave budget. On wave one, that’s a single 40 HP attacker. Each enemy that reaches the core takes one life, regardless of HP.

The first attacker starts immediately. Tap any later tile to set the gap before it to **1–5 ticks**. Three ticks is free. Moving one tick in either direction costs one point per gap. A row of gaps reading +1t, +5t, +3t sends four attackers at ticks 0, 1, 6 and 9 for four spacing points. The three formation buttons in the editor overwrite all gaps at once.

The model spends remaining points on HP. It rejects edits that would leave less than one HP per enemy. Switch a runner back to walking or return a gap to three ticks to free up points. If a timing edit moves a runner ahead of its unlock, it walks and its speed points return to HP.

## Defender

Iris selects incoming attacks. Choose a pace, then drag the Basic card to a plus to preview range and release to build. A red preview cancels the drop. You can also tap a card to select it in green, then tap a plus to build. Hold a tower card still to show all matching towers’ ranges. Release to dismiss or slide onto the board to build. Build during combat. Select an existing tower to inspect it and, once research appears, buy upgrades. The discovery log keeps the last 16 announcements. Reset starts a new seed.

## Tower upgrades

Once Research unlocks, select a tower to see its choices and remaining slots. A dim card stays available while you save. Discoveries accumulate on each tower independently until you sell it or end the run. A purchase spends one of two slots. You can buy Impact twice and each other upgrade once.

| Upgrade | Discovery | Effect |
| --- | --- | --- |
| Impact | Always available after Research | +6 damage per hit |
| Harvest | Any group, overkill or runner experience | +1 energy per volley that hits |
| Fork | Fire with multiple enemies in range | A second target takes half base damage rounded down |
| Piercing | Base damage exceeds the target’s remaining HP | Pass excess base damage to the next target |
| Flak | Hit a runner | +15 damage against runners |

Splash can discover Harvest and Flak. Fork and Piercing are for single-target towers. A replacement tower starts with a clean history. Echo and replays use the exact upgrade name and site, so an alternate order cannot silently switch to a different upgrade.

## Neural autoplay

Press **Autoplay · Echo** to hand over between-wave shopping and launching. Press **Take over**, interact with the board or make a purchase to resume control. Opening the Observatory returns control too. Replay an Echo wave against Responsive to compare the learned policy with its starting point.

The defender is a compiled ReLU network. Steady prioritizes coverage and upgrades. Responsive also reacts to visible conditions such as armor, last wave’s enemy count and low lives. Echo starts with Responsive and adds personal preferences. All three can build, upgrade, repair and launch. They cannot sell or shop during combat.

## Local memory

New browsers start with profile A shared across difficulties. Existing A and B preferences and an explicit Off selection carry forward. Reset keeps the active profile. Open **Observatory → Iris & Echo** before the first wave or between waves.

- **Next move** compares Echo and fresh Responsive against the same human choices. Each gets one guess before learning. A correct purchase needs the exact action and site. Voluntary launches count. Forced launches and combat purchases are excluded from accuracy.
- **Apply & restart** switches profiles or selects **Off · Fresh** on the same seed. **Fork** copies a profile including scores. **Forget** deletes the selected profile’s learning and scores. Forgetting the active profile also clears this game and turns memory off.
- **Decisions and opportunities** shows each scored choice for the selected wave. **Director · Compare formations** shows Echo’s predicted first order and remaining lives for each trial after learning begins. The separate Echo replay plays the whole shopping phase.

Only accepted human purchases, upgrades, repairs and voluntary launches update the profile. Combat purchases contribute preferences. Rejected actions, selling, forced launches, Autoplay and private trials do not. Each update is available for the next decision. Profiles store 143 integer coefficients bounded from zero to six plus aggregate counts. These cover recent tower, specialization and site preferences, opening placement, context-dependent actions, a learning indicator and three discovery biases. Basic favors Armor, Sniper favors Menders and Splash favors Phase when eligible. No stats, resources or tower damage carry over.

Memory stays in this browser’s local storage. Public and tailnet origins have separate profiles. No input history is uploaded or saved across reloads. With storage unavailable, changes last until reload.

## Observatory

After a wave, open **Observatory** below the controls. Choose a completed wave, press Replay or drag the timeline. First difference jumps to the first different order. The two small boards label sites by column and row. The decisions list reconstructs your available energy, open sites, affordable tower types and upgrade counts from the recorded states.

**Play this wave** opens a separate timeline before shopping. Or drag the slider to any unfinished moment on the Recorded board and press **Take over recorded wave here**. Mid-combat starts paused. Press **Resume** when ready. **Retry** returns to your takeover point. **Exit** discards an unfinished attempt.

Clearing the wave or losing the core saves the attempt under **Compare your wave with** as Timeline 1, Timeline 2 and so on. The numbers show your attempt minus the recording. Negative spending means you spent less. Close the Observatory to return to live play. Attempts stay with their original wave in the eight-wave history until it rolls off, you reset or you reload. They never teach Iris or Echo.

**Replay as attacker** puts you on offense for one recorded wave. The board shows the defense after its recorded shopping. Pick Spaced, Regular or Rush and press **Send**. Every formation spends the same points. Changing gaps from three ticks and adding runners leave less for HP. Gold dots walk and coral dots run. Retry restarts the attack and Exit returns to the Observatory.

Use the same [custom attacker controls](#custom-attackers) on any completed wave. The tiles show arrival order and HP. Select an enemy and toggle **Runner** to change its speed once unlocked. **+HP** and **++HP** concentrate health on one enemy by taking a smaller or larger share from everyone else. **Even** redistributes it. **Reset lineup** restores the starting choice. **Retry** keeps your edits. Completed custom attempts appear separately in the comparison menu.

The defender retries recorded orders at the original ticks. A change in kill income can make a purchase fail. If the attack lasts longer, the towers keep firing without new orders. Aim to leave fewer core lives. When neither attack breaches the core, compare the farthest road tile reached. If the recording already destroyed the core, try to match it. The comparison menu keeps one attack per formation for that recorded wave. The formation cards elsewhere in the Observatory test the board before shopping.

Choose **Neural · Responsive** or **Neural · Steady** to simulate the entire wave from its initial planning state. Each uses its own decisions and the same engine as live play. The boards line up at launch and each clock pulse. Wait frames fill gaps between orders. The decisions list includes control changes at their recorded input positions.

The continuation shadow is a scripted comparison. It tries one purchase near the last tower built before this wave, using the same type, then waits. It holds the existing board if there was no prior build, eligible site or budget. On wave one that means an empty board. It has no learned preferences or access to future threats.

Select a purchase instead to skip or replace it. The fork retries later orders at the same input positions, so a later purchase may be blocked. Both sides begin with identical resources. Check final spending before interpreting the difference in lives. A single wave tests a decision and cannot establish player skill.

History stays in memory for the last eight completed waves. Reset or reload clears it. A recording contains the starting and ending recurrent state (including random state and the sources of all writable coefficients), model hash, schema, starting profile, human update positions, seed, previous build and ordered inputs. Clock pulses preserve timing within the simulation. The original replay reconstructs each weight update from the preceding board in isolation. Alternatives use the starting profile throughout. The replay engine reconstructs automatic planning calls and checks the original final state before comparison. Replays run on demand in private cells. No result feeds into live difficulty.

## How it runs

Run `node compile.mjs` here to regenerate weights.js. The compiler reads board geometry, tower stats and movement lanes from [board.mjs](board.mjs). Only index.html, view.js, cell.js and weights.js are required at runtime.

The sparse recurrent game model validates purchases, upgrades, sales, repairs and site availability. It handles combat, unlock eligibility, per-tower experience, discovery scheduling, site trials, opponent pressure, warnings, income, a rolling log and the lifetime of active modifiers. The engine writes upgrade and armor coefficients into private rows. The browser supplies a seed, action tokens, and clock pulses, dispatches model-requested planning inference, interpolates positions, and renders the readouts. The timing layer uses 12 quarter-second warning pulses at both 1× and 3×. Pausing stops those pulses.

The model estimates familiarity from player actions, containment and breaches. This is a heuristic. It does not establish whether a human understands a mechanic. At a discovery slot, eligibility and seeded scoring choose one rule. Combat performance and tower histories influence what comes next. One active environmental effect can replace another. Technology remains available. With eight possible permanent systems and one active modifier, the number of simultaneous rule families stays bounded. In Extreme, route changes and new building limits take effect at the next wave boundary. Other discoveries activate after the warning.

Easy keeps all sites. Normal sites last three waves and use simulated comparisons. Hard sites last through the current wave. Extreme sites close at launch after the restriction unlocks. Easy and Normal allow unlimited sales while planning once salvage is known. Hard and Extreme permit one sale each planning interval. Refund rates are 100%, 75%, 50% and 25% of the build and tier costs, rounded down. Relocation uses selling and rebuilding, so any tower-specific research is lost.

## Adaptive director

In Defender, Iris funds a custom opening before your first purchase. Changing the difficulty or settings before building runs the search again. After every clear, Iris tests the next wave against the towers you finished with. Iris cannot react to purchases made during preparation.

A new discovery can leave an earlier temporary rule active. The rule stays visible until replaced. Tap the rule for its source wave and effect. The white hexagon means Armor. Each tick it subtracts three from the combined incoming damage per enemy, down to zero. Two hits of five on the same tick deal seven together. A Phase ring instead disappears when it absorbs the first damaging volley. Menders carry a plus and Pack enemies carry a linked loop.

After **any** completed wave, tap **Observatory**. The three cards show arrival gaps, starting HP and lives left with the towers in place before shopping. Tap one to replay it alongside your recorded match. Changes in purchases and formation can both affect the result. Compare the three cards with each other to isolate formation effects.

- **Iris’s recorded trials** come from the decision before shopping. Look for **Iris trials** in the wave selector. The purchase trials are available as scores in the table.
- The three cards are the finalists.

Open **Settings** before the first build. Change pressure, site assistance and discovery cadence separately. Gentle pressure prioritizes keeping more lives without another purchase, with a preference for Spaced in close decisions. Guided sites favor useful positions when sites rotate. The default uses guidance on Easy and Normal and a seeded draw on Hard and Extreme. Easy always keeps its sites. An extra practice wave lengthens the interval by one wave except in Extreme, which keeps its mid-wave warning. The settings persist through resets on this page.

All difficulties allow the same counts, spacing and HP transfers. From wave one, Iris can send a single heavy enemy, a swarm or a group with uneven arrival times and a reinforced enemy. Runners still require discovery. A ring on the arrival strip marks a reinforced enemy among the first six. Expand Iris to see its position, HP and search size.

| Mode | Lineups considered | Preference |
| --- | ---: | --- |
| Easy | 3 | Fewer lives lost without new purchases |
| Normal | 6 | Close calls with several viable responses |
| Hard | 9 | Exploit weaknesses in the current and predicted defense |
| Extreme | 12 | Explore unusual counts and intervals and press for breaches |

Above Easy, Iris simulates one Echo order against each proposal and selects a finalist for each base rhythm. On eligible waves the director compares three allocations for each finalist. The three retained lineups then face the full defense tests. Spaced, Regular and Rush start from four, three and two ticks respectively. Individual gaps can vary. In Attacker, the opening cards keep simple starting patterns. You can customize any card immediately.

Each HP costs one point. Each runner costs three additional points. Each gap costs one point per tick of deviation from three. The model divides the remaining HP evenly, giving the first enemies one extra HP each until the remainder is gone. If reinforced, the chosen enemy then receives one eighth or one quarter of base HP from each other enemy, rounded down and bounded to 1–100 HP per donor. For example, with an even split at 90 points before Runners, Spaced spends three on timing and buys four enemies with 22, 22, 22 and 21 HP. Regular buys six with 15 HP each. Rush buys eight with 83 total HP and spends seven on timing.

**Runner unlocks.** The discovery log dates when Iris gained the option to send runners. A Spaced wave can unlock runners and send none. If runners unlock during combat on Extreme, only attackers scheduled at offset four or later can run. The unlock banner expires after that wave. Between waves the header, Iris and the launch button refer to the upcoming wave. The Observatory refers to completed waves.

The roster has at most 16 attackers. Armor and other rules apply separately. A trial that destroys the core can end before all scheduled enemies enter.

For each formation the model holds the board, tries the last built tower type at different sites and samples a second type if possible. Basic is the fallback if the previous type is unavailable. Each purchase starts with identical resources. Only affordable, unlocked purchases at vacant candidate sites count. With guidance the model can compare two competing sites and grant the better one when sites rotate.

A candidate passes if the unchanged board survives or at least two sampled purchases survive. Outside Easy, gentle pressure and the last life, Iris favors a survivable breach. Hard and Extreme also reward larger breaches against the current layout and Echo’s prediction. Ratings also favor alternative responses, a gain from changing placement, the pressure setting and some variety. A life dominates the score, with shorter enemy travel breaking ties. If every formation fails the check, the model commits Spaced. This fallback can still lose. Once the profile has observations, Iris also runs one Echo trial per formation. Echo gets that candidate’s visible roster and legal sites, predicts one order and then the trial launches. A survivable loss of one or two earns five rating points. On Easy, gentle pressure or the last life, preserving all lives earns the bonus instead. This bonus cannot qualify a rejected candidate. Echo can predict an upgrade, repair or immediate launch. Trials never search purchase combinations or mid-wave purchases.

Inspect **Observatory → Director · Compare formations** after a directed wave. Hold and purchase rows show projected remaining lives. Paths counts viable sampled purchases, counting competing sites once. A withheld site is marked with an asterisk. The table omits travel penalties, so identical life totals can have different ratings.

## Verification

- `node test.mjs` checks cadence, input legality, warning timing, combat history, branch effects, site rules, refunds and replay.
- `node compare.mjs` runs two scripted and two neural policies on held-out seeds 19 and 43 for up to 32 waves per difficulty. The Basic-only policy skips upgrades. The other policy uses path coverage, additional towers and upgrades. These comparisons describe policy performance. Human playtesting remains separate.
- `node compare.mjs --director` compares Hard defaults with each setting changed individually on seeds 19 and 43 over 12 waves. It tests Responsive and Steady on matching directed snapshots.
- `node compare.mjs --matched` replays both neural policies on each of 32 identical wave starts from the Hard seed 19 Responsive run. It reports divergent sequences and differences in lives and spending.
- For a longer run, use `node --input-type=module -e "import {play} from './play.mjs'; play('Normal',3,100)"`.

The planning counter and HP budget have finite caps. Endless play has no scripted victory. The wave display carries through nine digits. Individual discovery labels use the low three digits of the counter.
