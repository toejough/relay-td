# Relay

[Unified roadmap and atom discovery tracker](ROADMAP.md)

Relay is a two-sided tower defense game whose rules run inside a small recurrent neural network. **Open [index.html](index.html) in a browser to play.** The model is included. You need no server, install step, or API key.

**[Play Sandbox](https://td.toejough.dev/#sandbox)** to design a unit from components. Drag a card or a deployed unit onto a tile or another unit. Choose equipment for travel and arrival. Keep Movement to follow a target or spend it elsewhere to stop at first contact. Every deployed Strategic unit keeps your side alive and can launch reinforcements. Choose **Spawn from** before launch. Equip a capability for 1 energy, then power it for 1 per point. Yellow means equipped but inactive. Unequip for a full refund. Open **Blueprints** to design for free, organize your collection and pin cards. [Costs and controls](DISCOVERY.md#sandbox) · [Component model](DESIGN.md#player-designed-blueprint-sandbox).

**[Play Duel online](https://td.toejough.dev/#duel)** with 22-armor towers firing every tick. [The baseline checkout](index.html#duel) uses 12-armor towers firing every other tick. Drag a tower to a teal +, queue runners and start the wave. Runners fire on the move and both cores defend themselves. Destroy the coral core. Both sides bank credits. Difficulty only changes income. [Rules](DISCOVERY.md#duel) · [ECS and self-play findings](DESIGN.md#running-fire-balance-lab) · [All 101 difficulty results](running-balance.json).

### Defender and Attacker

Choose **Defender** or **Attacker** at the top. Switching roles pauses the other board until you return. Tap **?** to meet Iris, the attacker, and Echo, the defender.

**Plan in secret.** Both sides see the last wave and available resources. The opponent’s energy is shown before either side spends. New towers and incoming enemies stay hidden until launch.

**Tap Core** to invest in energy generation or storage. Each side starts with 100 energy, earns 40 per completed wave and can save up to 120. Attacker can change how much to deploy before sending. Defender can save simply by leaving energy unspent. [How the economy works](DISCOVERY.md#private-preparation).

**Attacker** — Break Echo’s core in as few waves as possible. Inspect the previous defense, choose a lineup or **Customize** it, then press **Send**. Choose **Solo · all HP** for a single heavy attacker, or send up to 16 and [set the gaps between them](DISCOVERY.md#custom-attackers). Each wave gives you a new point budget and Echo another chance to build. Higher difficulties let Echo compare more placements and upgrades privately.

**Defender** — Survive Iris’s waves for as long as possible. Drag the Basic tower card onto a **+** to preview its range. Release to build, or release on red to cancel. Hold a card still to see the firing ranges of all towers of that type. Start a wave and watch what gets through. Each tower keeps the upgrades it discovers in combat. Choose how to spend its two slots. Difficulty controls how quickly new mechanics appear.

Try **Autoplay · Echo** to let a neural defender build defenses and launch waves. Tap **Take over** or touch the board to resume control. After a wave, open the [Observatory](DISCOVERY.md#observatory) to compare neural strategies, a scripted shadow or a change to one purchase. Choose **Play this wave** to try your own defense, or scrub back and take over at a specific moment. Compare lives and spending side by side without changing your live game.

**Observatory → Replay as attacker** lets you attack your own recorded defense. Pick a formation or tap **Customize** to adjust headcount, spacing, runner positions and which enemy gets extra HP. Watch your towers replay their orders against the same wave budget. Can you get farther than Iris did?

[Iris and Echo share a player model](DISCOVERY.md#local-memory). Echo predicts your next order and Iris tests it against each possible formation. Human tower orders teach both immediately. Autoplay and replays never train them. Memory is local to this browser and enabled by default for new players. Open **Observatory → Iris & Echo** to see prediction accuracy, fork a profile, turn memory off or forget it.

In Defender, [Iris](DISCOVERY.md#adaptive-director) designs wave one before you build. Easy considers 3 lineups, Normal 6, Hard 9 and Extreme 12. Iris decides how much energy to deploy before seeing new purchases. Iris tests the three finalists and commits before you shop. Each formation spends the same wave budget on health, headcount, double-speed runners and arrival timing. After any wave, tap **Observatory** to replay three alternatives. The cards distinguish recorded trials from later what-if simulations.

## How can weights run a game?

The compiler turns rules into weighted connections. For example, it connects a tower to the road cells it can reach. At runtime a purchase, a launch, or a clock tick becomes an input token. One pass through the network produces the next game state, which feeds back into the next pass.

The network can also try a purchase on a copy of the board and simulate a wave before setting the next challenge. Some weights change during a match. Reset starts fresh. The experiment is whether these mechanisms can reward players for adapting while keeping their choices understandable.

Inspired by [Sparks of Weight-Space Programming](https://rikiyat.github.io/blog/weight-space-programming/). Relay uses a hand-programmed ReLU network and requires no training.

## Where to start

[Design intent and research roadmap](DESIGN.md) explains how Relay could evolve both threats and the tools players use to answer them, and how we could test whether adaptation pays off. The proposed playable lab connects shadow defenders, match replays and a question about [placement](DESIGN.md#placement-as-neural-network-design). Could arranging towers let players build a neural network whose members learn to cooperate?

The page offers Defender, Attacker and Duel. Frontier remains an archived open-map experiment outside the play menu. [The gameplay guide](DISCOVERY.md) covers difficulty, upgrades, planning limits and simulation experiments.

| Question | Files |
| --- | --- |
| Where are the rules defined? | [compile.mjs](compile.mjs) builds the network using the map and unit data in [board.mjs](board.mjs). |
| How does the model run? | [cell.js](cell.js) evaluates the generated `weights.js`, applies weight updates and runs trial simulations. |
| What does the player see? | [index.html](index.html) and [view.js](view.js) handle controls, animation and canvas rendering. |
| How do we test it? | [test.mjs](test.mjs) checks rules and replay. [play.mjs](play.mjs) runs headless games. [compare.mjs](compare.mjs) compares two purchase strategies. [duel.mjs](duel.mjs) pits Iris against Echo. |

## Change and test the game

Use Node.js from the repository root. All scripts use built-in modules.

```sh
node compile.mjs
node sandbox.test.mjs
node lane.test.mjs
node running-lab.test.mjs
node running-replay.test.mjs
node duel-network.test.mjs
node core.test.mjs
node test.mjs
```

The generated `weights.js` packages compact graph constructors and frozen inputs. Opening the page expands them into the sparse weights locally. Run `node core.test.mjs` to check the full graph and a resized Duel graph against the offline compiler.

Current Duel runs [the shared per-tick simulation](running.js). Use `node running-sweep.mjs browser` to regenerate the frozen opponent and income table from [the calibrated report](running-balance.json). A full offline sweep is optional.

Keep the generated weights with the source so a checkout is playable immediately. Run `node compare.mjs` for a longer balance experiment.

## Publish a static site

Export to a new directory and serve its contents. The example uses Python for a local preview at [localhost](http://127.0.0.1:8080/).

```sh
node export-site.mjs ../relay-site
python3 -m http.server 8080 --bind 127.0.0.1 --directory ../relay-site
```

To reproduce the public build with the [tower trial](DESIGN.md#local-tower-trial-and-controller-comparison), run `node tower-trial.mjs ../relay-site` on a fresh local export before serving. Open `/?tower=22#duel`. Run `node counter-train.mjs` separately to reproduce the offline controller comparison.

The export includes `index.html`, `cell.js`, `view.js`, `weights.js` and the Duel runtime in `lane.js`, `lane-weights.js`, `running.js`, `running-weights.js` and `running-config.js`.

The exporter bundles [Sandbox weights](sandbox-weights.js), [simulation](sandbox.js) and [interface](sandbox-view.js) into the exported `view.js`. Regenerate weights with `node sandbox-network.mjs` after modifying [the circuit source](sandbox-network.mjs). Run `node sandbox.test.mjs` and `node running-replay.test.mjs` before publishing. With Playwright and Chromium installed, run `node sandbox.browser.cjs` for touch, mouse and storage tests. Pass the deployed root URL as an optional argument.

## Archived experiments

[Workshop B · Design a unit](technology.html) compares five independent drafts. Try fitting Memory and watch the two scouts return with different information.

[Workshop A3 · Simpler units](workshop.html?simple) compares flat markers, shaded forms and activity cues. Inspect replay opens a repeatable encounter without spending your match’s energy or advancing its clock.

[Workshop A2 · Unit symbols](workshop.html?symbols) compares four icon styles on the quiet board. Use the six practice pieces to compare the same capabilities across styles without exposing rival equipment.

[Workshop A · Battlefield demos](workshop.html) compares four views of a single local Duel match. Open the page directly or serve the repository locally. Switch tabs without losing orders. Restart returns to the same opening. The comparison uses quick builds and stays outside the live export.

The following Frontier and `duel-*` experiments use earlier rules. The passive-core baseline remains available through `node lane-league.mjs`.

### Frontier self-play

[frontier-network.mjs](frontier-network.mjs) compiles the local game and both policies on first use. [frontier.test.mjs](frontier.test.mjs) checks placement, movement, fog, combat and replay. [frontier-league.mjs](frontier-league.mjs) compares all 64 paired starts and verifies seat symmetry.

```sh
node frontier.test.mjs
node frontier-league.mjs 30 > ../frontier-sites.jsonl
node frontier-league.mjs 60 > ../frontier-sites-long.jsonl
```

### Automatic orders experiment

Run `node duel-orders.test.mjs` to verify eligibility, manual controls, bounds, expansion and saved result symmetry. Run `node duel-orders.mjs` to repeat the [offline search](DESIGN.md#a04a-automatic-orders) and regenerate [duel-orders.json](duel-orders.json). This runs eight concurrent full-board simulations per batch. The live game uses the original order policy.

Run `node duel-transfer.mjs` to reverse the challenger and reproduce the [matched transfer evaluation](DESIGN.md#a04a-role-reversal-and-transfer). Then run `node duel-order-forks.mjs` to replay single-order interventions and `node duel-transfer.test.mjs` to verify the saved comparisons and baselines.

### Duel Observatory

The previous Duel Observatory showed [recorded decisions and matched interventions](DESIGN.md#causal-replay-inspector). The offline recorder reads compiled activations. The browser loads recordings only when opened. After changing the targeting model or saved genomes, regenerate and verify the examples.

```sh
node duel-replay.mjs
node duel-replay.test.mjs --full
node duel-diagnose.mjs
node duel-audit.mjs
```

The last two commands isolate the slot and parked-army cases and run the full 24-match control comparison respectively. Without `--full` the test runs the short encounter and checks the saved full-match totals.

### Local targeting lab

[Evolution results and limitations](DESIGN.md#evolving-local-targeting) cover three independent training runs. The browser keeps its existing behavior. The lab compiles per-unit targeting into the same Duel cell. Node runs the training and replay harnesses.

```sh
node duel-circuits.test.mjs
node duel-order-probe.mjs iris
node duel-circuit-probe.mjs
node duel-circuit-league.mjs iris echo 20
```

[Saved genomes and scores](duel-circuits.json) use seed 12973. Running `node duel-circuits.mjs` regenerates that file. Other seeds write separate files in the working directory. To reproduce the change in target preference when Echo gains its second Neuron, run the following commands.

```sh
node duel-circuits.mjs 12974
CIRCUITS=duel-circuits-12974.json node duel-order-probe.mjs echo
```

The league accepts two of `iris`, `echo`, `fixedIris`, `fixedEcho`, `original` and `initial`, followed by a round horizon. The probe prints wins, losses, draws and open bouts against the original after cutting each named channel. All three commands accept the `CIRCUITS` override.

### Duel self-play

Run `node duel-order-probe.mjs` for a one-volley test of whether storage order changes targeting. See [the atom audit](DESIGN.md#what-can-evolution-actually-change) for what can evolve today and what to test next.

[Shared computation and mobile upkeep](DESIGN.md#shared-computation-and-mobile-upkeep) explains the reusable neural kernels, growth of per-unit state and price trials. The bundled shape compiler generates larger weight graphs locally when requested by the model. Use `cell.graph.mobile` for the active dimensions after inference.

```sh
for pair in current mixed scout patrol; do
  node duel-maintenance.mjs search "$pair"
  node duel-maintenance.mjs check "$pair"
done
node duel-maintenance.mjs long patrol
```

[duel-network.mjs](duel-network.mjs) compiles both seats into a second recurrent graph inside `weights.js`. Both sides share [18 coefficients](duel-policy.mjs) evolved through [self-play](DESIGN.md#learning-by-self-play). The existing [duel.mjs](duel.mjs) command benchmarks the older Iris and Echo modes. For the shared battlefield use the following commands.

```sh
node duel-train.mjs   # regenerates duel-policy.mjs and duel-training.json
node compile.mjs
node duel-check.mjs audit
node duel-check.mjs confirm
node duel-check.mjs balanced
node duel-check.mjs pairs
node duel-prices.mjs search > ../price-search.jsonl
node duel-prices.mjs check > ../price-check.jsonl
node duel-prices.mjs mute > ../price-muted.jsonl
node duel-units.mjs 30 > ../duel-units.jsonl
node duel-selection.mjs > ../unit-selection.json
node duel-industry.mjs confirm > ../industry-confirm.jsonl
node duel-league.mjs 30 > ../duel-matches.jsonl
UNIT_PRICE=17 node duel-league.mjs 30 > ../duel-alternative.jsonl
```

[The pricing experiment](DESIGN.md#pricing-experiment) compares eight price lists and four spending policies. Run the three pricing commands against the same weights. The muted control cuts only the left side’s planned-shot communication.

[duel-calibrate.mjs](duel-calibrate.mjs) measures the compiled policies. Use `--sweep` for ten transfers across the 384 browser starts, `--presets` for named difficulties and `--physical-check` for the [Euclidean board check](DESIGN.md#economic-calibration-evidence) on four separate grids. Use `CORE_DAMAGE=2 node duel-league.mjs 30` to test changes to core firepower. The income presets were calibrated before universal units.

[duel-units.mjs](duel-units.mjs) records allocations, delivery, relay and return events. [duel-selection.mjs](duel-selection.mjs) compares seven small weight mutations against the baseline on matched starts, then tests the winner on a second set. Neither command writes to the game.

The limit applies to measurements only. Each league run checks all 64 ordered seed pairs and their mirrors. Read the [research and roadmap](DESIGN.md#duel-research) before interpreting equal seat totals as game balance.

### Iris vs Echo

Run a seeded match from a fresh profile. Arguments are seed (0–63), wave limit and optional difficulty names. Each output line reports one match. The arrays track lives after combat, attack points before combat and the index of the chosen shopping policy per wave.

```sh
node duel.mjs 0 20
IRIS_CAP=1 ECHO_CAP=1 node duel.mjs 0 20 Hard
```

The default duel uses both energy cores. The cores array records deployment, balances, regeneration, storage and Echo’s orders. Iris evaluates attacks against the prior board. Echo evaluates purchases against independent hypothetical attacks. Both lock before reveal. Each cap (1–4) limits proposals per formation or shopping policies within the selected difficulty. The process temporarily zeros surplus gate rows in memory. Neither setting changes the browser build.

### Compare the director with the original allocator

The director tests alternate ways to spend the same points. Estimates stay internal during play and are available in the match logs. [How the selector works](DESIGN.md#counterfactual-allocation).

```sh
node allocation.test.mjs
DIRECTOR=0 node duel.mjs 32 20 Easy
node duel.mjs 32 20 Easy
ROLE=attacker node duel.mjs 32 20 Easy
ROLE=attacker LINEUPS=custom node duel.mjs 32 20 Easy
node duel.test.mjs
JOBS=4 node matchups.mjs > ../matches.jsonl
node matchups.mjs --report < ../matches.jsonl
```

The default tests Defender with Echo as the player. In Attacker, Iris picks the strongest of three offers against the last revealed defense. With `LINEUPS=custom` she can also try three editor-legal rosters. Keep `LINEUPS=cycle` for the fixed Spaced, Regular, Rush control. Set `DIRECTOR=0` to disable only allocation steering.

The [paired benchmark](DESIGN.md#two-sided-self-play) runs all three adaptive scenarios with steering off and on for seeds 32–47. The CSV counts wins from the player’s seat. In the match logs, `lost` always means core destruction. Each nonempty `allocations` entry gives the one-based selection and three player win estimates in percent for the base formation before any edits. A value of −1 marks a simulated immediate breach. Attacker `replies` list pressure scores in formation order, offers first and custom variants second. Higher scores favor Iris.

### Discover energy prices

Run [the price experiment](DESIGN.md#energy-price-experiments) in three stages. Each command writes one match per line. Use the matching flags when reading a file.

```sh
JOBS=4 node core-lab.mjs > ../core-games.jsonl
node core-lab.mjs --report < ../core-games.jsonl
JOBS=4 node core-lab.mjs --sweep > ../core-sweep.jsonl
node core-lab.mjs --sweep --report < ../core-sweep.jsonl
JOBS=4 node core-lab.mjs --validate > ../core-validation.jsonl
node core-lab.mjs --validate --report < ../core-validation.jsonl
```

The historical control uses conversion 100. The playable candidate uses 40. Set `GENERATOR` or `CONVERSION` for individual energy duels. These parameters compile into weights. Reported breaches always mean the defending core fell, even when the player role is Defender.

### Historical shared budget experiment

Use `ECONOMY=shared` to reproduce the earlier allowance and kill-income rules. The original pressure curve, scripted fixtures and balance experiments remain regression controls. The browser selects energy cores in both roles.


[balance.mjs](balance.mjs) runs a 160-match pilot. Both sides plan privately. Compare three attack growth schedules and a smooth version of the middle schedule, all compiled in memory. Both roles use the same resource equation. Adaptive pressure still changes after each cleared wave. [DESIGN.md](DESIGN.md#competitive-equilibrium-and-player-difficulty) defines the 20-wave checkpoint and player targets.

```sh
node economy.test.mjs
ECONOMY=shared GROWTH=8,16,24,32 SMOOTH=1 node duel.mjs 0 20 Normal
JOBS=4 node balance.mjs > /tmp/relay-matches.jsonl
node balance.mjs --report < /tmp/relay-matches.jsonl
```

The four integers are marginal HP factor increases for successive blocks of five cleared waves. [economy.mjs](economy.mjs) fits an optional per-wave quadratic with the same final and cumulative neutral allowance. The sweep fits stepped schedules on seeds 0–5 and checks them on 6–9. The neutral fit minimizes squared error from 50% across difficulties. The two role fits are independent diagnostics of how much assistance might be needed. Four validation matches per mode are too few to certify a win rate. The browser uses the smooth middle schedule, with a shared 40-point opening and per-wave pressure feedback.

### Train the director

The internal [victory forecast](DESIGN.md#director-victory-prediction) uses [director.json](director.json) inside the compiled game. The trainer accepts one complete duel per line. Each row includes the model’s coverage, tower investment, cash and estimated walker damage at each wave end. The `holdOdds` series stores compiled Defender probabilities in per mille for future comparisons. To reproduce the historical budget setup, run all 64 seeds across all four difficulties.

```sh
for seed in {0..63}; do
  ECONOMY=shared DIRECTOR=0 node duel.mjs "$seed" 40
done > /tmp/director-games.jsonl
node train-director.mjs < /tmp/director-games.jsonl
node compile.mjs
node director.test.mjs
node test.mjs
```

Training replaces the director weights. Seeds 8–9, 16–19 and 26–47 are held out. The trainer also fits a comparison model with the original inputs and the same initialization and batches. The report breaks out seeds 32–47, which were absent from the previous experiment. If the archive includes `old` (previous Defender win estimates in per mille), it scores those alongside both fits. The [player targets](economy.mjs) guide live allocation choices and offline calibration. They never enter the predictor as outcome labels.

Add `--ablate` to the training command to measure how much error changes when each new input is left out in turn. The optional comparisons do not change which weights are exported.
