# Relay · Discovery

Open index.html. Choose a pace, then drag the Basic card to a plus to preview range and release to build. A red preview cancels the drop. Build during combat. Select an existing tower to inspect it and, once research appears, buy upgrades. The discovery log keeps the last 16 announcements. Reset starts a new seed.

## Neural autoplay

Press **Autoplay** to give control to Responsive. It shops between waves and launches them. Tap **Take over**, interact with the board or start a purchase yourself to regain control. A wave in progress keeps running. Pause still stops the clock. Re-enable autoplay whenever you like. Opening the Observatory between waves returns control to you.

The defender is a separate hand-programmed ReLU graph with two outputs. Both policies choose among building, upgrading, repairing and launching. Steady prioritizes coverage and upgrade opportunities. Responsive adds bonuses for visible conditions including armor, enemy counts and low lives. Both use the same resources and legal actions as the human. They do not sell, shop during combat, imitate you or learn between matches.

## Observatory

After a wave, open **Observatory** below the controls. Choose a completed wave, press Replay or drag the timeline. First difference jumps to the first different order. The two small boards label sites by column and row. The decisions list reconstructs your available gold, open sites, affordable tower types and upgrade counts from the recorded states.

Choose **Neural · Responsive** or **Neural · Steady** to simulate the entire wave from its initial planning state. Each uses its own decisions and the same engine as live play. The boards line up at launch and each clock pulse. Wait frames fill gaps between orders. The decisions list includes control changes at their recorded input positions.

The continuation shadow is a scripted comparison. It tries one purchase near the last tower built before this wave, using the same type, then waits. It holds the existing board if there was no prior build, eligible site or budget. On wave one that means an empty board. It has no learned preferences or access to future threats.

Select a purchase instead to skip or replace it. The fork retries later orders at the same input positions, so a later purchase may be blocked. Both sides begin with identical resources. Check final spending before interpreting the difference in lives. A single wave tests a decision and cannot establish player skill.

History stays in memory for the last eight completed waves. Reset or reload clears it. A recording contains the starting and ending recurrent state (including random state and the sources of all writable coefficients), model hash, schema, seed, previous build and ordered inputs. Clock pulses preserve timing within the simulation. The replay engine reconstructs automatic planning calls and checks the original final state before comparison. Replays run on demand in private cells. No result feeds into live difficulty.

## How it runs

Run `node compile.mjs` here to regenerate weights.js. The compiler reads board geometry, tower stats and movement lanes from [board.mjs](board.mjs). Only index.html, view.js, cell.js and weights.js are required at runtime.

The sparse recurrent game model validates purchases, upgrades, sales, repairs and site availability. It handles combat, unlock eligibility, per-tower experience, discovery scheduling, site trials, opponent pressure, warnings, income, a rolling log and the lifetime of active modifiers. The engine writes upgrade and armor coefficients into private rows. The browser supplies a seed, action tokens, and clock pulses, dispatches model-requested planning inference, interpolates positions, and renders the readouts. The timing layer uses 12 quarter-second warning pulses at both 1× and 3×. Pausing stops those pulses.

The model estimates familiarity from player actions, containment and breaches. This is a heuristic. It does not establish whether a human understands a mechanic. At a discovery slot, eligibility and seeded scoring choose one rule. Combat performance and tower histories influence what comes next. One active environmental effect can replace another. Technology remains available. With eight possible permanent systems and one active modifier, the number of simultaneous rule families stays bounded. In Extreme, route changes and new building limits take effect at the next wave boundary. Other discoveries activate after the warning.

Easy keeps all sites. Normal sites last three waves and use simulated comparisons. Hard sites last through the current wave. Extreme sites close at launch after the restriction unlocks. Easy and Normal allow unlimited sales while planning once salvage is known. Hard and Extreme permit one sale each planning interval. Refund rates are 100%, 75%, 50% and 25% of the build and tier costs, rounded down. Relocation uses selling and rebuilding, so any tower-specific research is lost.

The planning search on discovery boundaries compares an unchanged board with a prospective Basic placement before publishing the next HP budget. It can soften likely losses or increase pressure on strong defenses. For rotating Normal sites, it also tests two positions per pool. These are short, single-action projections, not proofs of winnability. New rule selection uses scores rather than exhaustive counterfactual search over the catalog.

## Verification

- `node test.mjs` checks cadence, input legality, warning timing, combat history, branch effects, site rules, refunds and replay.
- `node compare.mjs` runs two scripted and two neural policies on held-out seeds 19 and 43 for up to 32 waves per difficulty. The Basic-only policy skips upgrades. The other policy uses path coverage, additional towers and upgrades. These comparisons describe policy performance. Human playtesting remains separate.
- `node compare.mjs --matched` replays both neural policies on each of 32 identical wave starts from the Hard seed 19 Responsive run. It reports divergent sequences and differences in lives and spending.
- For a longer run, use `node --input-type=module -e "import {play} from './play.mjs'; play('Normal',3,100)"`.

The planning counter and HP budget have finite caps. Endless play has no scripted victory. The wave display carries through nine digits. Individual discovery labels use the low three digits of the counter.
