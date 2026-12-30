# AGENTS.md: the server

Paths are relative to `server/`.

## Stack gotchas

- Native ESM: relative imports keep a `.js` extension even in `.ts` files.
- Jest compiles to CommonJS, so source files have no top-level `await`.
- Under Jest, connect with `runtimeAdapters: { os }`: the MongoDB driver loads `os` with a dynamic
  import that Jest's sandbox refuses.

## Architecture boundaries

- `src/routes/`: paths and middleware wiring only.
- `src/controllers/`: parse input, call a use case, map the outcome to the response.
- `src/use-cases/`: one application operation each, over ports.
- `src/domain/`: types, port declarations and pure rules. Ids are branded strings, minted by a guard
  and never by a cast.
- `src/db/`: Mongoose schemas and repositories.
- `src/services/`: provider integrations (passwords, tokens, image storage).
- `src/realtime/`: Socket.IO.
- `src/composition-root.ts`: the only file that wires repositories and services into use cases.
  Controllers import use cases only from it.

## Use cases

- Shape: `const doThing = (deps) => async (input) => …`, in `use-cases/do-thing.ts`.
- Return an outcome union. An expected refusal is an outcome, not a thrown error.
- The clock and randomness come in as dependencies.
- Tests use fakes of the ports, with no module mocking.

## Repositories

- Functions take one object of named parameters, are named for what they mean, and take and return
  domain types. Mappers between documents and domain types stay private to the repository.
- A write that must happen once is guarded in the database, and reported as an outcome.

## API response contract

Respond through `utils/response-handler.ts`, which keeps the `{ Status, Message, Response }`
envelope. A handled refusal is HTTP 200 with `Status: false`. `Response.outcome` names what
happened; clients branch on it, never on `Message`.

## Validating input

Input is validated at the controller into a `Validated<T>`, which returns a rejection instead of
throwing.
