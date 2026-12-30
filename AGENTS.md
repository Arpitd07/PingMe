# AGENTS.md

We are working to improve this codebase's health in every way we can. When you come across a way to
improve it, tell the developer, even if it falls outside the task in hand.

## Read before you work

The rules live beside what they govern. Read every file below whose condition your task meets,
before the first edit or review comment.

- Before writing or reviewing any code, read `CODING_STANDARDS.md`.
- Before introducing or renaming domain concepts, read `CONTEXT.md` (the canonical glossary).
- Before reading or changing anything in `server/`, read `server/AGENTS.md`.
- Before reading or changing anything in `client/`, read `client/AGENTS.md`.
- Before changing how the two apps are structured or deployed, read `docs/adr/`.

## Layout

- `server/`: the API and the realtime server.
- `client/`: the web app.

Each has its own `package.json` and deploys on its own. Neither imports from the other.

## Leave the code stricter than you found it

When a function you touch takes a wide type (`string | number`, `any`, `unknown` used as a shrug, an
unchecked cast), make it take the narrow one and move the parsing to the edge where the untyped
value arrives. Prefer a runtime guard plus a precise type over a lenient fallback, and a
discriminated union over a bag of nullable fields or a cast. Keep this to the code in your diff and
its direct callers; note larger clean-ups as follow-ups rather than widening the change.

## Dead plumbing

Dead plumbing is a field, parameter, branch or code path that is written or passed along but never
read, or that nothing can reach. When you come across any, raise it with the developer in your
summary. Remove it only if it is inside your diff; if it is persisted data or a public contract,
leave it and ask.

## Testing and validation

- When behaviour changes, test the success, failure and retry paths it affects.
- Run `pnpm typecheck`, `pnpm lint` and `pnpm test` in each app you changed. From the root,
  `pnpm check` runs everything.
- `pnpm format:check` runs from the root: one Prettier config covers the whole repo.

## Commits

- Work on a dedicated branch and commit after each small, green step.
- Keep each commit to one logical concern.
- Run `pnpm install` at the root once to turn the git hooks on. Commit checks size, format, types,
  lint and tests. Push runs `pnpm check`.
- Fix what a hook reports. Never pass `--no-verify`.
- Never commit a `.env` file or any other secret. This repository is public.

When you finish, report what changed, why it sits in that layer, which checks ran and their results,
and any remaining risks or follow-ups.
