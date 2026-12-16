# Relay

[Progression plan](EVOLUTION.md#progression-plan--next-release) covers the simple opening, difficulty cadence, tower discoveries and implementation milestones. The rules below describe the current build.

The tailnet now opens [Discovery](progression/README.md). This directory contains the preserved **Evolution** release. See [the design and playable rules](EVOLUTION.md) for the draft, combat modules, opponent search and tests. Choose Classic or Endless before purchasing to play the earlier rules.

Open index.html directly. Choose a tower and tap a plus to build. Tap a built tower to upgrade it regardless of the selected type. Each tier adds another multiple of base damage. Prices are in gold.

| Tower | Build / II / III | Damage | Manhattan range | Ticks between shots | Target |
| --- | --- | --- | --- | --- | --- |
| Basic | 50 / 60 / 80 | 10 | 3 | 2 | Furthest along |
| Sniper | 100 / 120 / 160 | 25 | 5 | 3 | Furthest along |
| Splash | 85 / 105 / 140 | 12 | 3 | 2 | All in range |

These are Urn classic tower rules, including cycling on empty shots. Classic keeps the original route and six waves. You start with 100 gold and six lives. Each completed wave pays 20 gold. Relay uses the classic Urn enemy stats with its own wave order.

| Enemy | HP | Cells per tick | Gold per kill |
| --- | --- | --- | --- |
| Runner | 10 | 2 | 8 |
| Soldier | 25 | 1 | 12 |
| Tank | 60 | 1 | 25 |

Runners use a dedicated passing track instead of Urn's dynamic lane changes. Both tracks share the range grid. If enemies are tied for the lead, single-target shots prefer the slow track. Splash hits both. Each escape costs one life.

## Endless mode

Choose Classic before launch for a six-wave match. Reset rolls a fresh seed and preserves mode and difficulty. The browser supplies one of 64 seed tokens. A recurrent generator advances once per clear with a period of 1,024, so a given seed and action sequence reproduce a run. The formation, map and event lock before you shop.

- Switchback, Cutoff and Narrows have 49, 45 and 39 cells. The shorter turns bypass some tower positions. Towers stay put and their usual ranges apply.
- Phase Runners absorb their first damaging volley. Menders replace soldiers and recover three health per tick after nonfatal damage, up to that wave's ordinary soldier HP. Gold rush doubles kill payouts.
- Spend gold between waves to repair the core up to six lives. The price rises with wave and difficulty. Gold caps at 3,000.
- Pressure ranges from zero to 12. Higher difficulty, more lives and later waves increase it. Recent breaches reduce it. Pressure affects route and event probabilities. The preview budgets count starting HP and movement speed, excluding healing and shields.
- The sixth roster tier repeats with adaptive formation selection and growing base health. Numeric difficulty scaling stops growing at wave 100. Routes, events and adaptation continue until defeat. The display counter rolls over after 999,999,999 waves.

Run `node endurance.mjs` to simulate eight seeds per difficulty with a placement heuristic and a 120-wave test limit. It prints the last wave launched in each run.

## How the opponent adapts

Wave one scouts with four runners, two soldiers and a tank. Every kill records the cell reached (1–49). A breach scores 80. For each class the model takes the integer mean across that wave, then averages it with the previous estimate, rounding down. The first observation initializes the estimate. A class with more spawns gets no automatic advantage.

To account for cost, Runner, Soldier and Tank estimates get multipliers of 3, 2 and 1. Each tier of Splash, Sniper or Basic adds 22 to the respective score, up to 132. These are hand-set preferences. Placement influences the scores through actual outcomes. Ties favor the earlier class. The next formation locks as soon as the wave ends. Shopping cannot change it.

The compiler enumerates legal mixes for each of six pairs of caps. Health is total starting HP. Speed is the sum of cells per tick across all spawns. Each mix includes every class and spends at least 86% of available HP. For each focus it maximizes that class’s count, then HP, then speed. The recurrent model selects among those three mixes and schedules each spawn. Its estimates live in match state and reset with the game. Classic and Endless keep the mutable coefficients at zero. Evolution writes a bounded subset of its parameters.

## Difficulty and counterplay

Select difficulty before launching the scout wave. Reset unlocks the selector and keeps the last choice in the browser. Standard is the default. Relaxed allows recovery waves without reinforcements, Standard sends at least one reinforcement after scouting, and Expert sends at least two. Higher difficulties also increase reinforcement HP. All modes use the same starting gold and lives.

Costs, attack timing, targeting and damage are identical across all waves and difficulty levels. The preview shows counts and budgets. You choose how to respond.

## Adaptive budgets

Runner groups enter every two ticks, soldier columns every tick, and heavy formations every three ticks. The wave number, lives and difficulty set a reinforcement allowance of zero to four groups. Each group contributes one runner in a runner wave, two soldiers in a soldier wave, or one unit alternating between runners and soldiers in a heavy wave. Their full HP and speeds count toward the displayed totals.

The model estimates exposure from tower tiers, reachable cells, damage and cooldowns. Splash contributes 10% more to this estimate for its ability to hit groups. The estimate is capped by wave and formation before adding a difficulty allowance. That cap lets strong placements outperform the enemy estimate. White outlines mark enemies above their class's usual starting health.

Run `node balance.mjs` for 216 tuning matches or `node balance.mjs --holdout` for 432 matches on 12 separate layouts. Fixed and cycle strategies follow a placement order. Blind and adaptive strategies both estimate damage per gold across candidate pads. Blind assumes the scout mix every time. Adaptive uses the displayed counts and values area attacks more against dense groups. Output gives wins, total remaining lives and one digit per layout for each opening type. These simulations compare specific policies, not human win rates.

## Where the game lives

Inspired by [Sparks of Weight-Space Programming](https://rikiyat.github.io/blog/weight-space-programming/). This standalone experiment shares no runtime with the Urn game. No training or language generation.

- compile.mjs constructs a sparse recurrent ReLU network offline. Each row contains a bias followed by source index and coefficient pairs. For integer x, ReLU(x+1) − ReLU(x) is an exact threshold at zero. Binary gates use a bound of 4096, above every reachable state value.
- weights.js holds the compiled network and display metadata. Range is baked into connectivity. A descending priority encoder picks the leading target. Splash uses independent gates for each reachable cell.
- cell.js feeds one of 183 tokens including internal actions plus 616 state values through the rows. The 616 readouts feed back into the next inference. Reset initializes a match.
- view.js sends tokens and renders state. It reads shot neurons for beam effects. Displayed prices and ranges are metadata. Changing the metadata alone cannot change gameplay.

Run `node compile.mjs && node test.mjs` here to rebuild and verify. The tests include controlled boards for all tiers and passing, simultaneous leaks, kill payouts and a complete mixed match.
