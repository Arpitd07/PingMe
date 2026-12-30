# Coding standards

The reviewer's checklist: every diff must meet each rule.

## Naming

- Variables and object properties: camelCase.
- Schema names: camelCase with a `Schema` suffix.
- Constants: ALL_CAPS.
- Enum and outcome string values: kebab-case.
- File names: kebab-case. React component names: PascalCase.

## Modules

Extend an existing module before adding a parallel one. If you add one, say why the existing ones
were insufficient.

## Types

- No `any`, no `as` other than `as const`, no `!`.
- External data is `unknown` at the edge and narrowed by a guard or a schema.
- A result that comes in kinds is a discriminated union, not a bag of nullable fields.

## Comments

- Explain why: an invariant, a failure mode or a non-obvious tradeoff. Rewrite or delete a comment
  you touch that says what or how.
- Let types carry the rule. No JSDoc that restates a typed signature.
- Comment the rule as it stands, not its history.

## Banned patterns

- Silent catch blocks that swallow errors.
- Ad hoc retries or timeouts without a single stated policy.
- Duplicating a rule or constant across files instead of reusing one source.
