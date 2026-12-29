# AGENTS.md

`shramko.dev`: personal portfolio and blog on Next.js 16 with the **App Router**, deployed on Vercel.

## Setup

`pnpm install`, on the Node version in `.nvmrc`. That is all a fresh checkout or worktree needs, plus `pnpm exec playwright install chromium` once per machine and Playwright version. Every check below runs without a `.env`, and only views, reactions and the dashboard need its values in `pnpm dev`.

## Ownership

You are the owner and long-term maintainer of this codebase, and its design is up to you. Consolidate duplication in code you touch, but don't change existing behaviour or add docs unless the task needs it, and list every change, however small, in your summary. Don't invent a lint, test or hook to enforce a rule from these docs: first ask whether the rule is still needed, and delete it if not. A worker given a scoped piece of a task keeps to that piece.

## Checks

Pick the check that proves your change, and run the slower ones once, at the end. Done means `pnpm verify:full` exits 0.

| Change                               | Check                                                 | Time      |
| ------------------------------------ | ----------------------------------------------------- | --------- |
| One module or component              | `pnpm test <file>`                                    | 2 s       |
| Content, docs, config                | `pnpm verify`                                         | 10 s      |
| **Anything, before you finish**      | `pnpm verify:full`                                    | 20 s      |
| Pages, routing, headers, client      | `pnpm test:visual:native [spec]`, without screenshots | 2 min     |
| Appearance                           | `pnpm test:visual [spec]` (Docker)                    | 5 min     |
| `prisma/`, `lib/prisma.ts`, counters | `pnpm test:db` (Docker)                               | 6 s       |
| Dependencies                         | `pnpm deps:audit`                                     | 1 s       |
| Refactor or framework upgrade        | `pnpm parity:record [commit]`, `pnpm test:parity`     | 3 + 2 min |

- `VISUAL_PORT=3300` moves a native Playwright or parity run to a free port when another checkout is using the default one, and `VISUAL_SKIP_BUILD=1` reuses the last build.
- **Parity:** add the narrowest rule to `tests/parity/accepted.ts` for each difference you intended. Anything else it reports is a bug in the change. Files to diff are in `test-results/parity-actual/`.
- **Baselines:** after an intentional UI change run `pnpm test:visual:update <spec>` and review the image diffs.

## Chores

Publishing content, upgrading dependencies and fixing audit findings each have a skill in [.claude/skills](.claude/skills). Follow it, also when your tool does not load skills by itself. The same goes for [.claude/rules/content.md](.claude/rules/content.md) before you change content files, the `quizlet-list` / `udemy-reset-progress` pages or an illustration.

## Conventions

- **Commit bodies:** default to none. Add one only for what the diff can't show: a non-obvious reason for the approach, a rejected alternative, a link to the upstream issue.
- **Code comments:** only for behavior forced from outside this repo, with a link or an advisory ID that proves it.
- Don't add a dependency without a clear justification; this repo deliberately stays lean.
- Secrets live in Vercel project settings and are read-only for agents. `NEXT_PUBLIC_SENTRY_DSN` is public by Sentry's design, not a leak.

## Don't

- Bypass git hooks, or force-push without `--force-with-lease`.
- Discard work wholesale: `git reset --hard`, `git restore .`, `git checkout -- .`, `git clean`. Use a WIP commit.
- Use `git stash` without a name: all worktrees share one stash.
- Run `prisma migrate` or `prisma db` commands that write, except against a local database named in the command.

## Next.js

- While `pnpm dev` runs, `/_next/mcp` on its port lists compile and runtime errors without a build.
- `pnpm dev` edits `next-env.d.ts`; `pnpm build` puts it back. Don't commit the `.next/dev` paths.
- When `next dev` or `next build` stops with an upgrade reminder, run it again, finish your task and mention the reminder in your summary. Upgrade only if that is the task.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
