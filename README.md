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

| Variable                 | Needed for                            | Where to get it                                                      |
| ------------------------ | ------------------------------------- | -------------------------------------------------------------------- |
| `DATABASE_URL`           | View counter, reactions and dashboard | Any Postgres, for example Neon                                       |
| `GITHUB_TOKEN`           | GitHub cards on the dashboard         | A read-only personal access token; the `public_repo` scope is enough |
| `NEXT_PUBLIC_SENTRY_DSN` | Production builds                     | Sentry project → Settings → Client Keys (DSN)                        |
| `SENTRY_AUTH_TOKEN`      | Source-map upload in `pnpm build`     | Sentry → User Settings → Auth Tokens, scope `project:releases`       |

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

`pnpm verify` is the fast loop and what the pre-push hook runs. Run `pnpm verify:full`
before opening a PR. CI runs the same steps, plus the database tests, a dependency audit
and the Playwright suite. [AGENTS.md](AGENTS.md#checks) says which check proves which kind
of change and how long each takes.

## Testing

Unit, component and API tests use Jest with Testing Library. Run `pnpm test` for
the Jest suite or `pnpm test:coverage` for a coverage report.

Unit tests sit next to the code they cover (`components/**/*.test.tsx`, `lib/**/*.test.ts`);
page-level and API-route tests live in `__tests__/`. The tests in `__tests__/db/` run the
real Prisma client and migrations in a Postgres container: `pnpm test:db`.

Coverage is collected by `pnpm test:ci` and `pnpm test:coverage`, scoped by
`collectCoverageFrom` in `jest.config.js` to the logic layer — `lib/`, `app/api/` and
`middleware.ts`. Presentational pages and components render in the test suite but are not
counted, so the number reports how well the logic is exercised rather than how much JSX
was touched. Jest exits non-zero when coverage on that scope drops below the thresholds
set in `jest.config.js`.
CI publishes `coverage/lcov.info` to [Qlty](https://qlty.sh/gh/Shramkoweb/projects/Portfolio),
which backs the coverage badge above.

### Local visual regression tests

Start Docker, then run the harness:

```bash
pnpm test:visual
pnpm test:visual:report
```

[`tests/visual/docker.sh`](tests/visual/docker.sh) runs the suite in the pinned
Playwright Linux image that CI also uses, as `linux/amd64` even on Apple silicon.
Inside it, Playwright builds and starts an isolated production server on port 3100
using `.next-visual/`. No database, API credentials or CI setup is required.
Browser API requests use fixtures; external requests are blocked. Dates are fixed
in prerendering and the browser. Runtime errors fail the tests.

The harness covers behavior and UI states, not full-page screenshots of content. Visual
baselines capture small UI regions on mobile and desktop, in light and dark themes, plus
the Open Graph images. Behavior tests exercise interactive flows such as search, theme
switching, sharing, reactions and API loading and error states, and check redirects,
headers and API error responses. An accessibility spec runs axe against WCAG 2.2 AA on
every page template in both themes and checks keyboard focus. The specs in [`tests/visual/`](tests/visual) are the
full list.

For a shorter feedback loop, select a project, file or test:

```bash
pnpm test:visual --project=chromium-mobile-dark
pnpm test:visual content.spec.ts
pnpm test:visual --grep 'optimistic reaction'
```

`pnpm test:visual:native` runs the same specs on the host Chromium without Docker
(install it once with `pnpm exec playwright install chromium`). It skips screenshot
comparison and is the way to use `--ui`.

Baselines live in `tests/visual/__screenshots__/linux`, per project. They render
only inside the Docker image: text depends on the system font stack, and a macOS
update once shifted 26 macOS baselines with no code change. Missing baselines fail
ordinary runs; they are never silently accepted. After an intentional UI change,
update only the affected screenshots and review the image diff before committing:

```bash
pnpm test:visual:update visual.spec.ts --grep 'copy control'
```

Commit baseline PNGs with the corresponding change. Reports, traces, actual and
diff images remain local in `playwright-report/` and `test-results/`. CI runs the suite
on every pull request in the same image, screenshots included.

### Parity

For a change that should not alter the site, such as a refactor or a framework upgrade:

```bash
pnpm parity:record     # the commit this branch left main at, or pass one
pnpm test:parity
```

It compares the HTML, hydrated document, full-page screenshots and HTTP responses of every
page, and fails on any difference that [`tests/parity/accepted.ts`](tests/parity/accepted.ts)
does not name.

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

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs lint, format and type checks,
Jest, the database tests and a dependency audit on every push to `main` and every pull
request. Pull requests also build the site and run the Playwright suite with screenshot
comparison in the pinned Linux image, and [`pr-title.yml`](.github/workflows/pr-title.yml)
lints their titles. Test coverage goes to Qlty over OIDC.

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

- Commits follow [Conventional Commits](https://www.conventionalcommits.org) (Angular convention). Enforced by `commitlint.config.ts`.
- A pre-commit hook formats the staged files with `oxfmt`, then runs `pnpm lint` and `pnpm typecheck` (installed by `pnpm install` through the `prepare` script).
- A pre-push hook (`.git-hooks/pre-push`) runs `pnpm verify` automatically before each push. Run `pnpm verify:full` (adds `next build`) before opening a PR.
- See [AGENTS.md](AGENTS.md) if you're using an AI coding agent. Full policy in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).
