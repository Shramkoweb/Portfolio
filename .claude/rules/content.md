---
paths:
  - '_posts/**'
  - '_snippets/**'
  - 'pages/{quizlet-list,udemy-reset-progress}/**'
  - 'lib/flashcard-apps.ts'
  - 'components/udemy-pacing-modes.tsx'
  - 'public/**/*.md'
  - 'public/llms*.txt'
  - 'public/sitemap.xml'
  - 'public/static/images/**'
---

# Content

Nothing fails if you skip these:

- **`public/llms-full.txt`:** put the entry under the matching topic section and add a `Keywords:` line: curated search phrases the post covers, not a copy of the frontmatter `keywords`.
- Text added after publishing goes in `<Update date="YYYY-MM-DD">…</Update>`; set the frontmatter `updateDate` to match.
- Some pages under `pages/quizlet-list/` and `pages/udemy-reset-progress/` have a hand-written Markdown copy at `public/<path>.md`. Update it when you change the page, or the text those pages take from `lib/flashcard-apps.ts` and `components/udemy-pacing-modes.tsx`.

Also:

- Add every post and snippet to `public/llms.txt` and `public/llms-full.txt` as `- [title](url): description` from the frontmatter, sorted by title within its section. `__tests__/llms.test.ts` checks this. No post counts.
- The newest post with `featured: true` is the first card on the home page, so publishing one changes the `featured-card*.png` baselines. `verify:full` stays green and CI fails: run `pnpm test:visual:update visual.spec.ts --grep 'featured card'`.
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
