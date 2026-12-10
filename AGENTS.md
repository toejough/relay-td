# Instructions for coding agents

This project keeps each domain in a contract, `<domain>.manifest.yaml`, with urn-forge.
`urn-forge.config.ts` lists the domains, and the shell of each one: the files that call its core.
The reference of urn-forge is `node_modules/urn-forge/AGENTS.md`: the manifest, the rule language, the steps and each code with its fix.
Read it before you change the contract.

## Large requests and progress tracking

When a request bundles several outcomes, break it into manageable parts before
trying to solve the whole bundle. Keep the user's overall goal, constraints,
priorities and approvals intact. A breakdown does not authorize more scope or
require the user to approve routine steps again.

Maintain a short, visible checklist using the session's task tracker when
available, or a concise progress note otherwise. Record each requested outcome,
its status (pending, in progress, blocked or done), the next concrete step, and
any unresolved question that actually affects the work. Preserve that checkpoint
across compaction and resumption. Mark an outcome done only when there is an
observable result appropriate to it; distinguish partial progress from completion.

Work on one manageable part at a time, or independent parts together when that
helps. A part may be exploration, a question, research, analysis, a proposal,
an implementation or verification. It need not involve changing files or running
tests. Produce something useful and inspectable before elaborating the next part,
and give a short update when the result, blocker or direction changes.

If a part consumes its response allowance without producing a useful response
or action, break that part down further. Use the existing checkpoint and findings
rather than restarting the whole request or repeating the same plan. Choose a
smaller next step, produce its result, and update the checklist. If a bounded
recovery still cannot progress, explain the specific blocker and what input or
change is needed; do not silently repeat the same attempt. Respect a request to
stay in discussion, wait for an answer, or stop at a checkpoint.

## The loop

1. Change the contract of the domain in its `<domain>.manifest.yaml`.
2. Run `npm run compile`.
It writes `src/generated/`.
3. Change the core, `src/core.ts`: one function for each operation, `satisfies DomainCore`.
4. Change the scenarios in `features/`: each operation, each output and each rule of a definition but `required` has one.
Add a scenario at each edge of each rule: the last value that the rule accepts, and the first value that it rejects.
5. Run `npm run verify`, then `npm run test:features`, which starts `urn-forge test`.
Repeat until both pass.

Run `npx urn-forge verify --format json` to get each problem as JSON, with its `code` and its `fix`.

## Rules of this project

- Do not edit `src/generated/`.
Change the manifest, and run `npm run compile`.
- Do not add `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`.
Correct the type error.
- Call the core only through `runOperation(core, operation, input)`.
- Add each file that imports the core, or its generated file, to `shell` of its domain in `urn-forge.config.ts`.
- Keep the business logic in `src/core.ts`.
The manifest says what must be true; the core decides.
- Do not remove or weaken a rule, an output or a scenario to make a check pass.
Correct the core or the scenario.

## Stop and ask a person

Do not continue on your own when:

- the only way to make a check pass is to remove or weaken a rule, an output or a scenario;
- the change needs a new `version` in the manifest;
- the change adds a file to the shell of a domain, and the request did not name that file;
- a rule of the request cannot be written in the rule language of urn-forge.

Say what you found, what you propose, and what the person must decide.

## Check-in questions

When the human asks a status or check-in question ("how's it going?", "what's pending?", "where are you?"), answer it directly and stop before starting new work. Confirm the state of each pending request and finish or report it before beginning the next phase.

If a user request arrives after the current turn, address it or report it before doing unrelated work.

## ui-sdk

The web shell uses ui-sdk (`@ui-sdk/web`, `@ui-sdk/core`) for its interactive controls. Before using ui-sdk, read `node_modules/@ui-sdk/web/docs/llms.txt`; to build a new component, search `node_modules/@ui-sdk/web/docs/core.md` by heading and read `rendering.md` next to it.
