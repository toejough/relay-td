# Working on Relay

Read [README.md](README.md) for the project map and [DISCOVERY.md](DISCOVERY.md) for the current rules. The root is the active game. The design notes under `evolution/` describe an earlier release.

- Keep game decisions in the compiled network. Change `compile.mjs` for rules, `cell.js` for generic inference, and `view.js` for display and input. Regenerate `weights.js` with `node compile.mjs` and run `node test.mjs`.
- Preserve the simple opening. Let players discover useful responses through visible consequences. Keep tower stats consistent across difficulties.
- Both compilers use `board.mjs`. For shared changes, also run `node evolution/compile.mjs`, `node evolution/test.mjs` and `node evolution/evolution.mjs`. Check generated changes in both releases.
- For UI work, try touch and mouse placement, cancellation, and a live wave. Keep the static export self-contained. Update `export-site.mjs` if runtime files change.
- Keep docs current. Distinguish implemented behavior, agreed goals and speculative experiments.
