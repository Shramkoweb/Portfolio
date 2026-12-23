# AGENTS.md

`shramko.dev`: personal portfolio and blog on Next.js 16 with the **Pages Router**, deployed on Vercel. Humans should start with [README.md](README.md).

## Ownership

You are the owner and long-term maintainer of this codebase, and its design is up to you. Consolidate duplication in code you touch, but don't change existing behaviour or add docs unless the task needs it, and list every change, however small, in your summary. A worker given a scoped piece of a task keeps to that piece.

## Done means

`pnpm verify:full` exits 0. Run it once, at the end. Until then, test only what you changed with `pnpm test <file> --coverage=false`: without the flag, a partial run fails the global coverage threshold even when its tests pass.

CI also runs three checks that `verify:full` skips:

- `pnpm deps:audit`. Run it when you change dependencies.
- `pnpm csp:check` after a build. Run it when you add or change an inline script.
- The Playwright suite with screenshot comparison. Baselines render only in the pinned Linux image, so run it with `pnpm verify:all` (Docker must be running). After an intentional UI change, regenerate with `pnpm test:visual:update` and review the image diffs. Never generate baselines on the host.

## Conventions

- **Commit messages** are linted by commitlint. PR titles are not, but `main` squash-merges them, so a PR title follows the same rules: `type: lowercase subject`, whole header ≤ 50 characters.
- **Commit bodies:** default to none. Add one only for what the diff can't show: a non-obvious reason for the approach, a rejected alternative, a link to the upstream issue.
- **Code comments:** comment the _why_, not the _what_: a constraint, a workaround, a gotcha the next reader would otherwise "clean up".
- Don't add a dependency without a clear justification; this repo deliberately stays lean.
- Don't bypass git hooks with `--no-verify`.
- Secrets live in Vercel project settings and are read-only for agents. `NEXT_PUBLIC_SENTRY_DSN` is public by Sentry's design, not a leak.
- `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md`.

## Content

Posts, snippets, article images and the `quizlet-list` / `udemy-reset-progress` pages have manual steps that nothing checks, and a shared illustration style. Read [.claude/rules/content.md](.claude/rules/content.md) before changing any of them, unless it is already in your context: Claude Code loads it when you open one of those files.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
