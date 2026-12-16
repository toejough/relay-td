# Relay · Discovery

Open index.html. Choose a pace, then drag the Basic card to a plus to preview range and release to build. A red preview cancels the drop. Build during combat. Select an existing tower to inspect it and, once research appears, buy upgrades. The discovery log keeps the last 16 announcements. Reset starts a new seed.

## Neural autoplay

Press **Autoplay** to give control to Responsive. It shops between waves and launches them. Tap **Take over**, interact with the board or start a purchase yourself to regain control. A wave in progress keeps running. Pause still stops the clock. Re-enable autoplay whenever you like. Opening the Observatory between waves returns control to you.

The defender is a separate hand-programmed ReLU graph. Responsive and Steady choose among building, upgrading, repairing and launching. Steady prioritizes coverage and upgrade opportunities. Responsive adds bonuses for visible conditions including armor, enemy counts and low lives. Both use the same resources and legal actions as the human. They do not sell or shop during combat. Neither uses profile data. The optional Apprentice output uses the preferences described below.

## Local memory

Memory starts off. Open **Local memory**, select **A** and press **Restart same seed** to opt in. Selection takes effect at restart. Reset starts another seed with the active profile. Both restart actions clear the live board and replay history.

1. Make a few manual purchases. The panel shows the profile being prepared for your next run. The current match uses frozen starting weights.
2. Restart the same seed. Choose **Apprentice** as the autoplay policy or compare it privately in the Observatory. Its control is Steady, which uses the same scoring without imitation weights. Under Decisions and opportunities, compare how often each predicted your exact tower or upgrade and site before launch.
3. **Fork A to B** makes an independent copy of both sets of weights. Switch to B and restart to train it separately. Select **Off · Fresh** and restart to compare with no memory. **Forget** clears the selected profile and restarts if it is active.

The compiler emits a small learning circuit. Accepted human builds and upgrades reinforce the chosen action class and site and decay alternatives. Builds also reinforce three separate opponent biases. Basic favors Armor, Sniper favors Menders and Splash favors Phase when eligible. Each coefficient is capped at six. The director still enforces discovery slots and prerequisites. No attack damage, health, money or tower stats carry over. These are experimental associations. Even a forced Basic purchase counts, so treat them as recent behavior, not a reliable estimate of intent.

Only the selected slot, two order counts and 38 bounded coefficients per profile are saved in browser storage. No input log is uploaded or saved across reloads. Public and tailnet sites use separate storage. Autoplay, invalid orders, repairs, sales and replays never train profiles. If storage is unavailable, changes last only for this page session.

## Observatory

After a wave, open **Observatory** below the controls. Choose a completed wave, press Replay or drag the timeline. First difference jumps to the first different order. The two small boards label sites by column and row. The decisions list reconstructs your available gold, open sites, affordable tower types and upgrade counts from the recorded states.

Choose **Neural · Responsive** or **Neural · Steady** to simulate the entire wave from its initial planning state. Each uses its own decisions and the same engine as live play. The boards line up at launch and each clock pulse. Wait frames fill gaps between orders. The decisions list includes control changes at their recorded input positions.

The continuation shadow is a scripted comparison. It tries one purchase near the last tower built before this wave, using the same type, then waits. It holds the existing board if there was no prior build, eligible site or budget. On wave one that means an empty board. It has no learned preferences or access to future threats.

Select a purchase instead to skip or replace it. The fork retries later orders at the same input positions, so a later purchase may be blocked. Both sides begin with identical resources. Check final spending before interpreting the difference in lives. A single wave tests a decision and cannot establish player skill.

History stays in memory for the last eight completed waves. Reset or reload clears it. A recording contains the starting and ending recurrent state (including random state and the sources of all writable coefficients), model hash, schema, frozen profile, seed, previous build and ordered inputs. Clock pulses preserve timing within the simulation. The replay engine reconstructs automatic planning calls and checks the original final state before comparison. Replays run on demand in private cells. No result feeds into live difficulty.

## How it runs

Run `node compile.mjs` here to regenerate weights.js. The compiler reads board geometry, tower stats and movement lanes from [board.mjs](board.mjs). Only index.html, view.js, cell.js and weights.js are required at runtime.

The sparse recurrent game model validates purchases, upgrades, sales, repairs and site availability. It handles combat, unlock eligibility, per-tower experience, discovery scheduling, site trials, opponent pressure, warnings, income, a rolling log and the lifetime of active modifiers. The engine writes upgrade and armor coefficients into private rows. The browser supplies a seed, action tokens, and clock pulses, dispatches model-requested planning inference, interpolates positions, and renders the readouts. The timing layer uses 12 quarter-second warning pulses at both 1× and 3×. Pausing stops those pulses.

The model estimates familiarity from player actions, containment and breaches. This is a heuristic. It does not establish whether a human understands a mechanic. At a discovery slot, eligibility and seeded scoring choose one rule. Combat performance and tower histories influence what comes next. One active environmental effect can replace another. Technology remains available. With eight possible permanent systems and one active modifier, the number of simultaneous rule families stays bounded. In Extreme, route changes and new building limits take effect at the next wave boundary. Other discoveries activate after the warning.

Easy keeps all sites. Normal sites last three waves and use simulated comparisons. Hard sites last through the current wave. Extreme sites close at launch after the restriction unlocks. Easy and Normal allow unlimited sales while planning once salvage is known. Hard and Extreme permit one sale each planning interval. Refund rates are 100%, 75%, 50% and 25% of the build and tier costs, rounded down. Relocation uses selling and rebuilding, so any tower-specific research is lost.

## Adaptive director

Wave one opens with four enemies at 10 HP, three ticks apart. After every clear, Iris tests the next wave against the towers you finished with. The dots beside Iris sample the first six arrivals. Wider gaps mean slower arrivals. Coral diamonds mark runners. Tap the row for changes in spacing, count and HP since the last wave. The result is frozen before shopping. Tap **Iris** for the lives lost without buying anything in each test.

The road preview loops between waves until you toggle **Preview** off. The browser remembers that preference when local storage is available. Reduced motion shows a still. Dragging and live combat temporarily hide it. Hollow markers illustrate entry times and lanes from a no-purchase simulation. They show the rule at arrival, without forecasting hits or casualties. Extreme can change rules during combat.

A new discovery can leave an earlier temporary rule active. The rule stays visible until replaced. Tap the rule for its source wave and effect. The white hexagon means Armor. Each tick it subtracts three from the combined incoming damage per enemy, down to zero. Two hits of five on the same tick deal seven together. A Phase ring instead disappears when it absorbs the first damaging volley. Menders carry a plus and Pack enemies carry a linked loop.

After **any** completed wave, tap **Observatory**. The three cards show arrival gaps, starting HP and lives left with the towers in place before shopping. Tap one to replay it alongside your recorded match. Changes in purchases and formation can both affect the result. Compare the three cards with each other to isolate formation effects.

- **Iris’s recorded trials** come from the decision before shopping. Look for **Iris trials** in the wave selector. The purchase trials are available as scores in the table.
- **What if?** cards run the same three no-purchase branches on an isolated copy of the saved starting board when you open wave one. Regular matches the schedule. These comparisons never influence Iris or the live game.

Open **Settings** before the first build. Change pressure, site assistance and discovery cadence separately. Gentle pressure prioritizes keeping more lives without another purchase, with a preference for Spaced in close decisions. Guided sites favor useful positions when sites rotate. The default uses guidance on Easy and Normal and a seeded draw on Hard and Extreme. Easy always keeps its sites. An extra practice wave lengthens the interval by one wave except in Extreme, which keeps its mid-wave warning. The settings persist through resets on this page.

The model tests up to 15 copies of the board after each clear, even during extra practice. Discovery timing is independent. Wave progression, difficulty and recent performance set one point budget before Iris runs any trials. The panel shows how it changed since the last wave. Tap **Iris** to see how the alternatives spend exactly that amount.

| Formation | Gap | Count vs Regular | Double-speed slots after Runners unlock |
| --- | --- | --- | --- |
| Spaced | 4 ticks | Two fewer | None |
| Regular | 3 ticks | Baseline | Third, sixth, ninth and so on |
| Rush | 2 ticks | Two more | Third, fifth, seventh and so on |

Each HP costs one point. Each runner costs three additional points. Rush spends one extra point per enemy on its short gap. The model divides the remaining HP evenly, giving the first enemies one extra HP each until the remainder is gone. For example, at 90 points before Runners, Spaced buys four enemies with 23, 23, 22 and 22 HP. Regular buys six with 15 HP each. Rush buys eight with 82 total HP and spends eight on timing.

**Runner unlocks.** The discovery log dates when Iris gained the option to send runners. The forecast counts the runners in the committed formation, including zero. A Spaced wave can unlock runners and send none. The unlock banner expires after that wave. Between waves the header, Iris and the launch button refer to the upcoming wave. The Observatory refers to completed waves.

The baseline count caps at 14, allowing up to 16 attackers. The baseline HP factor caps at 3,600 for a maximum of 50,400 points. The budget covers the entry roster. Rules like Armor and rewards per kill apply separately. A trial that destroys the core can end before all scheduled enemies enter.

For each formation the model holds the board, tries the last built tower type at different sites and samples a second type if possible. Basic is the fallback if the previous type is unavailable. Each purchase starts with identical resources. Only affordable, unlocked purchases at vacant candidate sites count. With guidance the model can compare two competing sites and grant the better one when sites rotate.

A candidate passes if the unchanged board survives or at least two sampled purchases survive. Outside Easy, gentle pressure and the last life, a formation earns six extra rating points if it takes one or two lives from the unchanged layout while leaving the core intact. Ratings also favor alternative responses, a gain from changing placement, the pressure setting and some variety. A life dominates the score, with shorter enemy travel breaking ties. If every formation fails the check, the model commits Spaced. This fallback can still lose. Trials do not search combinations, upgrades or mid-wave purchases.

The forecast shows the committed formation and timing before shopping. Inspect **Observatory → Director · Compare formations** after a directed wave. Hold and purchase rows show projected remaining lives. Paths counts viable sampled purchases, counting competing sites once. A withheld site is marked with an asterisk. The table omits travel penalties, so identical life totals can have different ratings.

## Verification

- `node test.mjs` checks cadence, input legality, warning timing, combat history, branch effects, site rules, refunds and replay.
- `node compare.mjs` runs two scripted and two neural policies on held-out seeds 19 and 43 for up to 32 waves per difficulty. The Basic-only policy skips upgrades. The other policy uses path coverage, additional towers and upgrades. These comparisons describe policy performance. Human playtesting remains separate.
- `node compare.mjs --director` compares Hard defaults with each setting changed individually on seeds 19 and 43 over 12 waves. It tests Responsive and Steady on matching directed snapshots.
- `node compare.mjs --matched` replays both neural policies on each of 32 identical wave starts from the Hard seed 19 Responsive run. It reports divergent sequences and differences in lives and spending.
- For a longer run, use `node --input-type=module -e "import {play} from './play.mjs'; play('Normal',3,100)"`.

The planning counter and HP budget have finite caps. Endless play has no scripted victory. The wave display carries through nine digits. Individual discovery labels use the low three digits of the counter.
