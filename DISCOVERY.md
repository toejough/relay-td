# Relay · Discovery

Open index.html. Choose **Sandbox**, **Duel**, **Defender** or **Attacker**. Switch roles at any time during play. Each board keeps its own wave, purchases, speed and pause state until reset or reload. Switching roles disengages Autoplay. **Reset** starts a new run in the selected role. Tap **?** beside a name or in the Observatory for a short explanation. Combat pauses while help is open.

## Sandbox

[Open Sandbox](index.html#sandbox). Destroy the last rival Strategic unit. Each gold ring marks one of these objectives. The scoreboard shows how many each side has and their combined health. You and the rival each get a 14-point core, 40 starting energy and 15 more after each wave. Change either budget under **Energy settings** to start a fresh match. Unspent energy carries over.

| Stat | Mob | Tower | Core |
|---|---:|---:|---:|
| Armor | 1 | 1 | 10 |
| Attack power | 1 | 1 | 1 |
| Reach in tiles | 1 | 2 | 1 |
| Shots per second | 1 | 1 | 1 |
| Movement in tiles per second | 1 | 0 | 0 |
| Strategic | 0 | 0 | 1 |
| Total points | 5 | 5 | 14 |
| HP | 2 | 2 | 11 |
| Equipped value | 10 | 9 | 19 |
| Movement energy needed | 0 | 2 | 2 |

Choose **Blueprints → + New blueprint** to start empty. Equip at least one capability. Every unit has 1 HP plus Armor. Power Attack power, Reach and Shots/sec together to fire. Unarmed units can still move or block. Without Reach, tracking uses a one-tile contact distance. Tower, Mob and Core are examples. Only the first core starts in place.

**Place or queue.** Tap an empty tile to send a Tower. Tap a Mob to queue it. Drag a card to aim or select a design and tap a tile. A funded order commits immediately. Choose **Customize** before placing to edit the trip first.

**Correct an order.** Drag the gold marker or select it and tap another tile. The destination changes for free. **Undo** reverses planning actions until the wave starts. Drag a deployed unit to move it next wave. Tap a unit or marker and choose **Edit** to change equipment. Queue entries also open the editor.

| Order | What happens |
|---|---|
| Move to | End the trip at the chosen tile. Movement 0 blocks enemies. With Movement remaining, the unit stops and lets them through. |
| Follow / Attack | On first entering range, change equipment once. Keep Movement to pursue when the target leaves the new range. Set Movement to zero to stay there. |
| Advance | Seek the nearest enemy Strategic unit and retarget if it falls. |

**Plan a journey.** Compare **Start** with **In transit**. If Movement is missing, equip it and press + to power it. Already equipped? Power alone is enough. Cover the cost with your bank, release energy from another row, or mix both. The game leaves those choices to you. Tap **Next** to compare **In transit** with **On arrival**. New trips keep your transit equipment on arrival. If you go Back and change transit, only capabilities you have not edited on arrival follow those changes. Saved pairs and reopened orders keep their separate arrival plans. Green + and red − show changes from the preceding stage. Only the final button commits the order. A signed slot label means only the equipment changes. Travel needs at least 1 Movement. Fund the higher of the two totals. Any excess comes back on arrival. Open the unit editor and choose **Edit journey** to revise the plan. Retarget to choose a different destination.

**Equip and power.** Equip costs 1 energy and leaves the slot yellow at zero. Press + to power it for another 1. Each point costs 1. Press − to release a point. At zero the slot stays equipped but inactive. Unequip returns the slot and any remaining points at once. Movement 4 returns 5. You can spend refunds in the same edit. Cancel discards changes.

**Try a moving tower.** The starter Tower costs 9. It travels unarmed with 2 HP, then swaps Movement back into Attack and blocks its tile. No refund is needed. Drag it again between waves to repeat the trip. To choose a different transfer, select **Customize** before placing a Tower.

**Move the Core.** Equip Movement and add one power. The starting bank goes from 40 to 38 on confirmation. The Core keeps Movement on arrival. To keep all 40 available, lower transit Armor from 10 to 8. It stays at 8 until you change it. The original Core starts on the board for free. Powering Strategic makes a unit both an objective and a spawn point.

Missing HP stays missing. You cannot remove lethal amounts of Armor or your last Strategic. Reassign waiting launches in their editors before removing their source. Keep Movement until launch and stop on an open tile before unequipping it. Destroyed equipment is lost.

**Block a lane.** Shots cross thin walls. Units must travel around them. Allies pass through settled units. Enemies seek a gap or attack the blocker. A destination marker leaves the tile open until arrival. If two units try to block the same tile at once, they keep their travel gear. If damage makes planned Armor unsafe, the same rule applies. Check the message below the board. Routes are estimates and can change during combat.

**Choose where to spawn.** Pick a numbered gold ring under **Spawn from**. Every order remembers its own source. Your team releases a unit every half second from its source’s current position. Losing a source refunds the current value of its waiting orders including reserves. Deployed Strategic units can spawn, queued ones cannot. Losing both sides’ last objectives simultaneously gives a draw.

**Try Roadrunner.** Queue a Mob for 10. Increase Movement from 1 to 10 and apply for 9. Name it Roadrunner and save for free. Its pinned card builds another for 19. Tap the speed button to cycle through 1×, 3× and 10× playback.

**Save a journey.** Name and save a queued unit or one that has arrived. Its card remembers both equipment stages. Tap the card and choose a new destination, or drag it there. The saved stages apply immediately unless you choose **Customize** first. The price covers the more expensive stage. Any excess returns on arrival. In **Blueprints → Edit**, the highlighted tab shows which stage you are editing. Each tab shows its energy value. Switch freely, then choose **Save both stages**. Component filters use arrival values.

**Add a second stage.** On a new or older blueprint labeled **Single configuration**, choose **Add arrival stage**. Both stages start as copies of the current design. Power Movement in transit and choose what to keep on arrival. Cancel discards the draft. On a live unit, **Current equipment** edits the unit itself. Use **Edit journey** to revise an active travel plan.

Use **Blueprints** to design and edit for free. Saving a blueprint never changes a purchase already made. Pin or unpin cards, search by name or stat, compare component values and sort. To rename, open **Edit**, change the name and save. To branch, change the name and choose **Save as copy**. The library lives in this browser on this site. Reset clears the match and keeps the library. Clearing site data removes saved designs.

## Frontier

Archived experiment, removed from the play menu. See [Duel](#duel) for the current rules.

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

The [public game](https://td.toejough.dev/#duel) and Studio preview use the [stronger towers](DESIGN.md#local-tower-trial-and-controller-comparison).

[Play Duel](index.html#duel). Protect your teal core and destroy the coral one. Both sides see the full road. Orders are revealed together at the start of each wave.

- **Core** has 40 armor and automatically hits an enemy runner within three spaces for 6 damage each tick.
- **Tower** costs 12 credits and has 22 armor in the public game. The baseline checkout has 12 armor and fires every other tick. Drag to a teal + or tap a site. Public towers hit a runner for 3 every tick within three spaces, including across bends. Tap a tower to inspect its range.
- **Runner** costs 7 and has 20 armor. Tap to queue one. They leave one tick apart and advance one step per tick while shooting enemy runners and towers. They stop within two spaces of the opposing core and prioritize it. Each shot deals 7 damage with four ticks between shots.
- **Undo** reverses the last planned purchase. **Start wave** commits the plan. Unspent credits carry over. When all runners fall, the next round begins with surviving structures still damaged. A destroyed core ends the duel. Simultaneous destruction is a draw.
- Set difficulty before placing the first order. Each side earns 28 credits per round at 50. The slider only shifts income. The [calibration](DESIGN.md#running-fire-balance-lab) measures a population of computer opponents. The local opponent is deterministic. There is no overtime or round limit.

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
