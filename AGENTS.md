# AGENTS.md

`shramko.dev`: personal portfolio and blog on Next.js 16 with the **App Router**, deployed on Vercel. Humans should start with [README.md](README.md).

## Setup

`pnpm install`, on the Node version in `.nvmrc`. That is all a fresh checkout or worktree needs, plus `pnpm exec playwright install chromium` once per machine and Playwright version. Every check below runs without a `.env`, and only views, reactions and the dashboard need its values in `pnpm dev`.

## Ownership

You are the owner and long-term maintainer of this codebase, and its design is up to you. Consolidate duplication in code you touch, but don't change existing behaviour or add docs unless the task needs it, and list every change, however small, in your summary. A worker given a scoped piece of a task keeps to that piece.

## Checks

Pick the check that proves your change, and run the slower ones once, at the end. Times are from a 14-core Mac with a warm cache.

| Change                               | Check                                    | Time      | Proves                                                                                                          |
| ------------------------------------ | ---------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------- |
| One module or component              | `pnpm test <file>`                       | 2 s       | Its unit tests                                                                                                  |
| Content, docs, config                | `pnpm verify`                            | 10 s      | Lint, unused code, format, types, all of Jest, coverage thresholds. The pre-push hook runs it                   |
| **Anything, before you finish**      | `pnpm verify:full`                       | 20 s      | `verify` and that the site builds and prerenders                                                                |
| Pages, routing, headers, client      | `pnpm test:visual:native [spec]`         | 2 min     | Behavior and accessibility (axe) in Chromium against a production build, CSP and console errors. No screenshots |
| Appearance                           | `pnpm test:visual [spec]` (Docker)       | 5 min     | The same suite plus screenshots, in the image CI uses                                                           |
| `prisma/`, `lib/prisma.ts`, counters | `pnpm test:db` (Docker)                  | 6 s       | Migrations and queries against a throwaway Postgres                                                             |
| Dependencies                         | `pnpm deps:audit`                        | 1 s       | No high-severity advisory in production dependencies                                                            |
| Refactor or framework upgrade        | `pnpm parity:record`, `pnpm test:parity` | 3 + 2 min | Every page and response is the same as before                                                                   |

Done means `pnpm verify:full` exits 0. Pull requests also run the Docker, database and audit checks.

- `VISUAL_PORT=3300` moves a native Playwright or parity run to a free port when another checkout is using the default one, and `VISUAL_SKIP_BUILD=1` reuses the last build.
- **Parity:** `parity:record [commit]` records a commit, by default the one this branch left main at, into `~/.cache/portfolio-parity`, which all worktrees share. Add the narrowest rule to `tests/parity/accepted.ts` for each difference you intended. Anything else it reports is a bug in the change. Files to diff are in `test-results/parity-actual/`.
- **Baselines:** after an intentional UI change run `pnpm test:visual:update <spec>` and review the image diffs. Never generate them on the host: the fonts differ.

## Chores

Follow the skill, also when your tool does not load skills by itself:

- Publish or update a post or snippet: [.claude/skills/publishing-content](.claude/skills/publishing-content/SKILL.md)
- Upgrade dependencies, Node or pnpm: [.claude/skills/upgrading-dependencies](.claude/skills/upgrading-dependencies/SKILL.md)
- Fix an audit finding, prune overrides: [.claude/skills/fixing-package-security](.claude/skills/fixing-package-security/SKILL.md)

[.claude/rules/content.md](.claude/rules/content.md) covers the content files, the `quizlet-list` / `udemy-reset-progress` pages and the illustration style. Read it before changing any of them, unless it is already in your context: Claude Code loads it when you open one of those files.

## Conventions

- **Commit messages** are linted by commitlint, and so are PR titles, which `main` squash-merges: `type: lowercase subject`, whole header ≤ 50 characters. A PR title also has to leave room for the ` (#123)` GitHub appends.
- **Commit bodies:** default to none. Add one only for what the diff can't show: a non-obvious reason for the approach, a rejected alternative, a link to the upstream issue.
- **Code comments:** the code explains itself without them. The only ones left are for behavior forced from outside this repo, with a link or an advisory ID that proves it.
- Don't add a dependency without a clear justification; this repo deliberately stays lean.
- Secrets live in Vercel project settings and are read-only for agents. `NEXT_PUBLIC_SENTRY_DSN` is public by Sentry's design, not a leak.
- `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md`.

## Don't

A hook refuses these in Claude Code and says what to do instead (`.claude/hooks/guard-bash.mjs`); other agents have to keep to them.

- Bypass git hooks, or force-push without `--force-with-lease`.
- Discard work wholesale: `git reset --hard`, `git restore .`, `git checkout -- .`, `git clean`. Use a WIP commit.
- Use `git stash` without a name: all worktrees share one stash.
- Run `prisma migrate` or `prisma db` commands that write, except against a local database named in the command.

## Next.js

- While `pnpm dev` runs, `/_next/mcp` on its port lists compile and runtime errors without a build. `.mcp.json` connects Claude Code to it as `next-devtools`.
- `pnpm dev` edits `next-env.d.ts`; `pnpm build` puts it back. Don't commit the `.next/dev` paths.
- If `next dev` or `next build` stops with an upgrade reminder, run the same command again: it continues. Finish your task and mention the reminder in your summary. Upgrade only if that is the task.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
