# AGENTS.md — rules for anyone (human or AI) changing AlgoLens

## Summary
1. AlgoLens is a static React + TypeScript app that visualises 17 classic algorithms step by step.
2. Algorithms are pure trace generators in `src/algorithms/`; the UI only displays `frames[index]`.
3. Families: sorting, searching, graphs, grid pathfinding, error detection (checksum, CRC).
4. No backend, no database, no environment variables.
5. Correctness is defined by textbook references (CLRS 4e, RFC 1071, standard CRC catalogue) and enforced by Vitest.

## Sources of truth (in priority order)
1. `PRD.md` — what and why
2. `DESIGN.md` — every colour, font, size, radius, state
3. `ARCHITECTURE.md` — stack, folders, data flow, conventions
4. `DATABASE.md` — persisted keys and the domain model
5. `API.md` — routes and the algorithm module contract
6. `PLAN.md`, `FEATURES.md`, `TESTING.md` — what is done and how it is verified

## Do
- Follow the folder structure in ARCHITECTURE.md §2.
- Reuse components (`Workbench`, `PlayerBar`, `Panel`, `IconButton`, `Segmented`, `Field`) before writing new ones.
- Keep algorithm files pure: no DOM, no `Math.random` (use `core/random.ts` with a seed).
- Declare pseudocode line numbers as named constants beside the pseudocode.
- Keep functions small; comment invariants and textbook references.
- Handle every state: empty input, invalid input, unreachable target, no path, single element.
- Use only tokens from `tokens.css`; add a token to DESIGN.md first if one is missing.
- Add or update a test in `src/algorithms/**/*.test.ts` for every algorithm change.
- Respect `prefers-reduced-motion` and keyboard access for any new interaction.

## Don't
- Change the stack (React, Vite, TypeScript, plain CSS, Vitest).
- Add a dependency without asking the project owner first.
- Change a frame type or persisted key without updating API.md and DATABASE.md in the same change.
- Delete or rewrite working code unless asked.
- Hardcode secrets (there are none; keep it that way).
- Use `dangerouslySetInnerHTML` with anything derived from user input.
- Introduce colours, fonts or radii that are not in DESIGN.md.

## Workflow
1. **Plan**: state which files change and how the change will be verified.
2. **Code**: smallest change that satisfies the plan; keep the app runnable.
3. **Verify**: `npm run typecheck && npm test`, then check the screen in the browser (light + dark, 375 px).
4. **Summarise**: a short list of what changed and why; tick boxes in PLAN.md.

If a request conflicts with a source-of-truth file, stop and ask before coding.
Bugs follow the process in `DEBUGGING.md`.
