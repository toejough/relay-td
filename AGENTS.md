# Working on Relay

**Standing release instruction from Joe.** As part of each approved round that changes the playable game, redeploy the verified playable build to the Studio OrbStack td guest and https://td.toejough.dev/ unless Joe specifies otherwise. Include deployment in the round proposal. Verify both endpoints and record the release in ROADMAP.md. Keep lab-only experiments and documentation out of the public build. This does not require separate deployment approval after approval of that round.

On the Studio run `python3 ../release/deploy.py` from this repository. See `../ORBSTACK-HANDOFF.md`. This deploys the 22-armor build through the existing guest and tunnel. The static export alone uses baseline stats.

Read [ROADMAP.md](ROADMAP.md) first. Update that same file in place whenever priorities, experiments, playtest findings or shipped status change. Keep the current work, milestone summary and stable atom IDs aligned with DESIGN.md. Link evidence and distinguish lab results from live behavior. Check the track switch guide before changing direction. When a decision affects other tracks, update the shared decisions table with affected IDs, evidence and the condition for revisiting it.

For every round of project work, including successive rounds in one session, follow the [round log](ROADMAP.md#round-log).

1. Review the roadmap, previous outcomes, relevant design notes and linked evidence. Resume an existing planned or in-progress entry when appropriate.
2. State what the evidence supports, what remains uncertain and which other tracks or assumptions are affected.
3. Choose a proposed direction and identify the affected tracks.
4. Record the proposal, rationale, expected evidence and switch criteria in the round log. Update [Up next](ROADMAP.md#up-next) and the priority queue. Mark the round awaiting review. **Stop and check in with Joe in chat. Wait for his explicit go-ahead before step 5, every round, including after a handoff.** Offer to reorder or insert work. If the proposal changes, update the roadmap and check in on the revised direction.
5. After approval, mark the round in progress, execute and verify the agreed scope.
6. Record results, limitations and evidence links, including failed or blocked work. Reassess priorities and update Up next, current work and affected dependencies.
7. Repeat from step 1. Approval covers only the agreed round.

Read [README.md](README.md) for the project map and [DISCOVERY.md](DISCOVERY.md) for the current rules. At the start of a fresh or resumed session, read [DESIGN.md](DESIGN.md) for player feedback, architectural intent, open experiments and the roadmap. Check the current code before treating any proposal as implemented.

- For research work, read the [roadmap](DESIGN.md#roadmap) for build order and the [parallel tracks](DESIGN.md#parallel-research-tracks) for questions that span milestones. Keep both in sync when priorities change. Record human playtest evidence separately from simulations. Preserve the connection between [shadow defenders](DESIGN.md#shadow-defenders) and the [playable lab](DESIGN.md#playable-evolutionary-lab). Both should use the same simulation and replay format.
- Preserve [placement as neural network design](DESIGN.md#placement-as-neural-network-design). Test local intelligence and communication in isolated lab forks before introducing them to normal play. An adjacency bonus alone does not demonstrate communication.
- Keep game decisions in the compiled network. Change `compile.mjs` for rules, `cell.js` for generic inference, and `view.js` for display and input. Regenerate `weights.js` with `node compile.mjs` and run `node test.mjs`.
- Preserve the simple opening. Let players discover useful responses through visible consequences. Keep tower stats consistent across difficulties.
- For UI work, try touch and mouse placement, cancellation, and a live wave. Keep the static export self-contained. Update `export-site.mjs` if runtime files change.
- When a playtest or decision changes direction, update the relevant section of DESIGN.md with the rationale and next experiment. Keep DISCOVERY.md aligned with shipped behavior. Distinguish implemented behavior, agreed goals and speculative experiments.
