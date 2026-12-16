# Working on Relay

Read [README.md](README.md) for the project map and [DISCOVERY.md](DISCOVERY.md) for the current rules.

- Keep game decisions in the compiled network. Change `compile.mjs` for rules, `cell.js` for generic inference, and `view.js` for display and input. Regenerate `weights.js` with `node compile.mjs` and run `node test.mjs`.
- Preserve the simple opening. Let players discover useful responses through visible consequences. Keep tower stats consistent across difficulties.
- For UI work, try touch and mouse placement, cancellation, and a live wave. Keep the static export self-contained. Update `export-site.mjs` if runtime files change.
- Keep docs current. Distinguish implemented behavior, agreed goals and speculative experiments.
