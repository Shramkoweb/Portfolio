<h1 align="center">shramko.dev</h1>
<p align="center">Portfolio · blog · digital garden</p>
<p align="center"><a href="https://shramko.dev"><strong>Visit the site →</strong></a></p>

<p align="center">
  <a href="https://github.com/Shramkoweb/Portfolio/actions/workflows/ci.yml"><img src="https://github.com/Shramkoweb/Portfolio/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://qlty.sh/gh/Shramkoweb/projects/Portfolio"><img src="https://qlty.sh/gh/Shramkoweb/projects/Portfolio/maintainability.svg" alt="Maintainability"></a>
  <a href="https://qlty.sh/gh/Shramkoweb/projects/Portfolio"><img src="https://qlty.sh/gh/Shramkoweb/projects/Portfolio/coverage.svg" alt="Test Coverage"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
</p>

My personal site: long-form posts, a copy-paste snippet library, and the notes-in-public
part of a digital garden. One Next.js app, one deployment target, no CMS — content is MDX
in the repo, so a post ships through the same pipeline as a code change.

## What's inside

| Area           | Notes                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Blog           | MDX posts with category pages, reading time, a table of contents and Shiki-highlighted code                                   |
| Snippets       | Short copy-paste MDX snippets under `/snippets`                                                                               |
| Garden pages   | `/bookmarks`, `/learning`, `/gear` — curated lists that get edited rather than versioned as posts                             |
| Dashboard      | `/dashboard` aggregates total page views (Postgres) and GitHub stars/followers behind one cached API route                    |
| Engagement     | Per-slug view counter and heart / beer / trophy reactions, both backed by Prisma + Postgres                                   |
| Social images  | OG images rendered by `@vercel/og` at `/api/og`                                                                               |
| Syndication    | RSS at [`/feed.xml`](https://shramko.dev/feed.xml), sitemap from [`app/sitemap.ts`](app/sitemap.ts), JSON-LD on content pages |
| AI readability | Hand-maintained [`llms.txt`](public/llms.txt) / [`llms-full.txt`](public/llms-full.txt) for assistants that are welcome       |
| Side projects  | Landing pages for my browser extensions                                                                                       |

## Tech Stack

| Layer         | Tools                                                                |
| ------------- | -------------------------------------------------------------------- |
| Framework     | Next.js (App Router), React                                          |
| Language      | TypeScript (strict)                                                  |
| Styling       | Tailwind CSS, `@tailwindcss/typography`, `next-themes` for dark mode |
| Content       | MDX via `@mdx-js/mdx`, Shiki for syntax highlighting, `gray-matter`  |
| Data          | Prisma with `@prisma/adapter-pg`, Postgres (Neon in production)      |
| State / Fetch | SWR                                                                  |
| Monitoring    | Sentry, Checkly, UptimeRobot, Vercel Analytics                       |
| Testing       | Jest, Testing Library, Playwright (Chromium), axe                    |
| Tooling       | oxlint, Fallow, oxfmt, commitlint, pnpm                              |
| Hosting       | Vercel                                                               |

Versions are pinned in [`package.json`](package.json).

## Getting Started

### Prerequisites

- Node, at the version in [`.nvmrc`](.nvmrc)
- pnpm — any recent version (`npm install --global pnpm`); it switches itself to the one pinned in the `packageManager` field of [`package.json`](package.json)
- Postgres database (local or hosted, e.g. [Neon](https://neon.tech)) — only needed for the view counter, reactions and dashboard

### Setup

```bash
git clone https://github.com/Shramkoweb/Portfolio.git
cd Portfolio
pnpm install          # postinstall runs `prisma generate`
pnpm dev
```

App runs at http://localhost:3000.

No environment variables are required to browse the site locally. For the rest, copy
[`.env.example`](.env.example) to `.env`:

| Variable                 | Needed for                                                                | Where to get it                                                   |
| ------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `DATABASE_URL`           | View counter, reactions and dashboard                                     | Any Postgres, for example Neon                                    |
| `GITHUB_TOKEN`           | GitHub cards on the dashboard                                             | A fine-grained personal access token with public read-only access |
| `NEXT_PUBLIC_SENTRY_DSN` | Error reporting                                                           | Sentry project → Settings → Client Keys (DSN)                     |
| `SENTRY_AUTH_TOKEN`      | Source-map upload in `pnpm build`, with `SENTRY_ORG` and `SENTRY_PROJECT` | Sentry → User Settings → Auth Tokens, scope `project:releases`    |

## Project layout

| Path            | Purpose                                                    |
| --------------- | ---------------------------------------------------------- |
| `app/`          | Page routes, the root layout and the sitemap               |
| `app/api/`      | API endpoints (Route Handlers)                             |
| `components/`   | Shared React components, with unit tests alongside them    |
| `lib/`          | Utilities, JSON-LD schema, content loading, bot blocklist  |
| `_posts/`       | Blog post MDX sources                                      |
| `_snippets/`    | Code-snippet MDX sources                                   |
| `public/`       | Static assets, post images, `robots.txt`, `llms.txt`       |
| `prisma/`       | Schema and migrations                                      |
| `__tests__/`    | Page, API-route, content, tooling and database tests       |
| `tests/visual/` | Playwright behavior and visual regression tests            |
| `tests/parity/` | Compares the whole site with a recording of another commit |
| `.claude/`      | Hooks, rules and skills for coding agents                  |
| `styles/`       | Global CSS and Tailwind directives                         |

## Scripts

| Command              | Purpose                                             |
| -------------------- | --------------------------------------------------- |
| `pnpm dev`           | start the dev server                                |
| `pnpm verify`        | lint + format:check + typecheck + test:ci           |
| `pnpm verify:full`   | `verify` + production build                         |
| `pnpm verify:all`    | `verify:full` + `test:visual`                       |
| `pnpm test:visual`   | Playwright behavior and visual tests (Docker)       |
| `pnpm test:db`       | counters against a throwaway Postgres (Docker)      |
| `pnpm parity:record` | record a commit for `test:parity`                   |
| `pnpm test:parity`   | compare every page and response with that recording |

The rest is in the `scripts` field of [`package.json`](package.json).

Run `pnpm verify:full` before opening a PR. CI runs the same steps, plus the database tests,
a dependency audit and the Playwright suite. [AGENTS.md](AGENTS.md#checks) says which check
proves which kind of change and how long each takes.

## Testing

Jest with Testing Library covers units, components and API routes: `pnpm test`. Unit tests sit
next to the code, page and route tests in `__tests__/`. Coverage counts the logic layer only,
as set in [`jest.config.js`](jest.config.js), and goes to
[Qlty](https://qlty.sh/gh/Shramkoweb/projects/Portfolio).

Playwright checks behavior, accessibility (WCAG 2.2 AA) and small screenshots against a
production build. It needs no database or credentials:

```bash
pnpm test:visual                                    # in the Docker image CI uses
pnpm test:visual engagement.spec.ts --grep 'optimistic reaction'
pnpm test:visual:report                             # open the last report
pnpm test:visual:native --ui                        # on the host, without screenshots
```

Screenshots are compared only in Docker, because text depends on the system fonts. After an
intentional UI change, update the affected ones with `pnpm test:visual:update <spec>` and
review the image diff before committing.

For a change that should not alter the site, `pnpm parity:record` and then `pnpm test:parity`
compare every page and response with an earlier commit.

## Security

- **Response headers** — CSP, HSTS with preload, `X-Frame-Options: DENY`, `nosniff`,
  `Referrer-Policy` and a `Permissions-Policy` that denies camera, microphone and
  geolocation. All defined in [`next.config.js`](next.config.js).
- **CSP check** — the production CSP allows no `eval` and no foreign origin. The
  Playwright suite runs against a production build and fails any test whose page reports
  a CSP violation, in CI on every pull request.
- **AI crawler policy** — training and scraping crawlers are declined in
  [`robots.txt`](public/robots.txt) and get a 403 from edge middleware. Search engines,
  AI search, link previews and assistants fetching a page for a user are allowed. The
  middleware list lives in [`lib/bot-blocklist/tokens.ts`](lib/bot-blocklist/tokens.ts),
  and a test fails if `robots.txt` drifts from it. Reader exceptions in the Vercel
  firewall are managed directly in the Vercel dashboard, independently of deployments.
- **Supply chain** — a production dependency audit runs as its own CI job, and a weekly one
  covers dev dependencies too. pnpm refuses releases younger than 7 days.
- **Scanning** — GitHub secret scanning and CodeQL are enabled on the repo.

Vulnerability reports go through the process in [SECURITY.md](SECURITY.md) — please don't
open a public issue.

## Deployment

Deploys automatically to [Vercel](https://vercel.com) on push to `main`. After a production
deployment, [`indexnow.yml`](.github/workflows/indexnow.yml) submits the changed pages to
IndexNow.

## Monitors

- [UptimeRobot status page](https://stats.uptimerobot.com/8lYYzuXNM9/792406216) — public uptime monitor for the live site.

  ![UptimeRobot status page](docs/uptime-robot.png)

- [Checkly dashboard](https://portfolio-shramko.checkly-dashboards.com/?duration=30d) — browser check and availability over the last 30 days.

  ![Checkly monitor](docs/checkly.png)

## Writing a post

A post is `_posts/<slug>.md`. The files that change with it, and the steps nothing checks,
are in [.claude/skills/publishing-content](.claude/skills/publishing-content/SKILL.md); the
hand-drawn illustration guide is in [.claude/rules/content.md](.claude/rules/content.md).

## Contributing

This is a personal site, so open an issue before a non-trivial change. `pnpm install` sets up
git hooks that check the commit message, formatting, lint and types, and run `pnpm verify`
before a push. Coding agents start with [AGENTS.md](AGENTS.md).

## License

MIT — see [LICENSE](LICENSE).
