# Contributing

This is a personal, opinionated portfolio. Contributions are welcome but not the primary mode of development. If you're considering a non-trivial change, open an issue first to align on scope.

## Setup

See [README.md](README.md) for prerequisites and bootstrap steps.

## Commits

Conventional Commits (Angular convention) is enforced by `commitlint.config.ts`. Rules:

- Lowercase subject, no trailing period; the whole header (`type: subject`) ≤ 50 characters.
- PR titles follow the same rules, because `main` squash-merges them. CI checks the title with ` (#123)` appended.
- Type required (one of: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`).
- Imperative mood: `add`, not `added`.

Examples: `feat: add OG image generator`, `fix(api): correct slug normalization`.

## Pre-PR checks

Run `pnpm verify:full` locally and confirm it exits 0. This runs:

```
oxlint  →  fallow dead-code  →  oxfmt --check  →  tsc --noEmit  →  jest --ci  →  next build
```

The PR template has a checkbox for this. CI runs the same steps and adds a production
dependency audit, the database tests and the Playwright suite with screenshot comparison.
The last two need Docker locally: `pnpm test:db` and `pnpm test:visual`.

## Pull request description

- Explain the **why**, not just the what.
- Flag breaking changes explicitly.
- If the change has a spec under `docs/superpowers/specs/`, link it. Specs are local-only (gitignored), so paste the relevant excerpt rather than a path-only link.
