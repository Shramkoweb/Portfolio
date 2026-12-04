# AGENTS.md

`shramko.dev`: personal portfolio and blog on Next.js 16 with the **Pages Router**, deployed on Vercel. Humans should start with [README.md](README.md).

## Ownership

You are the owner and long-term maintainer of this codebase, and its design is up to you. Consolidate duplication in code you touch, but don't change existing behaviour or add docs unless the task needs it, and list every change, however small, in your summary. A worker given a scoped piece of a task keeps to that piece.

## Done means

`pnpm verify:full` exits 0. CI also runs two checks that it skips:

- `pnpm csp:check` after a build. Run it when you add or change an inline script.
- The Playwright suite with screenshot comparison. Baselines render only in the pinned Linux image, so run it with `pnpm verify:all` (Docker must be running). After an intentional UI change, regenerate with `pnpm test:visual:update` and review the image diffs. Never generate baselines on the host.

## Conventions

- **Commit messages** are linted by commitlint. PR titles are not, but `main` squash-merges them, so a PR title follows the same rules: `type: lowercase subject`, whole header ≤ 50 characters.
- **Commit bodies:** default to none. Add one only for what the diff can't show: a non-obvious reason for the approach, a rejected alternative, a link to the upstream issue.
- **Code comments:** comment the _why_, not the _what_: a constraint, a workaround, a gotcha the next reader would otherwise "clean up".
- Don't add a dependency without a clear justification; this repo deliberately stays lean.
- Don't bypass git hooks with `--no-verify`.
- Secrets live in Vercel project settings and are read-only for agents. `NEXT_PUBLIC_SENTRY_DSN` is public by Sentry's design, not a leak.
- Don't run `pnpm build` while `pnpm dev` is running: they fight over `.next` and the build dies on a missing `_app.js`.
- `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md`.

## Content

Nothing fails if you skip these:

- **`public/llms.txt`:** add the post. Entries are sorted alphabetically by title; the text after the colon is the frontmatter `description`. No post counts.
- **`public/llms-full.txt`:** same, under the matching topic section. Its `Keywords:` line is curated search phrases the post covers, not a copy of the frontmatter `keywords`.
- Text added after publishing goes in `<Update date="YYYY-MM-DD">…</Update>`; set the frontmatter `updateDate` to match.
- Some pages under `pages/quizlet-list/` and `pages/udemy-reset-progress/` have a hand-written Markdown copy at `public/<path>.md`. Update it when you change the page.

Also:

- A new category needs both a `PostCategory` member (`lib/types.ts`) and a `categoryToSeoData` entry (`lib/utils.ts`), or the build fails with `Cannot read properties of undefined`.
- Images live in `public/static/images/` and are referenced by file name: `<Image src="name.png" alt="..." />`.
- `public/sitemap.xml` is regenerated on build. Don't edit it.

## Article illustrations

Diagrams, tables and covers share one hand-drawn look so every post is recognisable.

- **Tools:** Excalidraw's own stack: [rough.js](https://roughjs.com) at roughness 1, Excalifont for text and Comic Shanns for code (both ship in `@excalidraw/excalidraw`). Drawing in excalidraw.com and exporting works too.
- **Canvas:** transparent PNG, 1536 px wide, always with `inverted` on the `<Image>`. Dark mode flips lightness; the `hue-rotate` in `styles/globals.css` keeps the hues.
- **Shapes:** sharp-cornered rectangles, outlines only. Fills turn into dark blocks once inverted.
- **Signature:** `SHRAMKO.DEV` in Excalifont, Light gray: bottom-right under diagrams, top-right on covers.
- **Legibility:** images render at most 768 px wide, so keep text at least ~14 px at that size.
- **Palette:** accessible light variants of Apple's HIG colours, which keep WCAG contrast on the light page and inverted on the dark one. One or two accents per image.

| Colour | Hex       | Use for                                     |
| ------ | --------- | ------------------------------------------- |
| Ink    | `#1d1d1f` | text, outlines                              |
| Gray   | `#6e6e73` | captions, secondary text                    |
| Light  | `#8e8e93` | placeholders, quiet arrows, untouched nodes |
| Orange | `#c93400` | primary accent, the result                  |
| Red    | `#d70015` | the problem, errors, what re-renders        |
| Blue   | `#0066cc` | process, tools, code keywords               |
| Green  | `#248a3d` | after / fixed; large text only (4.2:1)      |

When a post's code examples change, check its diagrams still use the same component and state names.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
