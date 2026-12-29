---
paths:
  - '_posts/**'
  - '_snippets/**'
  - 'app/{quizlet-list,udemy-reset-progress}/**'
  - 'lib/flashcard-apps.ts'
  - 'components/udemy-pacing-modes.tsx'
  - 'public/**/*.md'
  - 'public/llms*.txt'
  - 'public/static/images/**'
---

# Content

To publish, update, rename or remove a post or snippet, follow [.claude/skills/publishing-content](../skills/publishing-content/SKILL.md).

- Pages under `app/quizlet-list/` and `app/udemy-reset-progress/` have a hand-written Markdown copy at `public/<path>.md`, except the privacy policy. Nothing fails when the two differ, so change them together, also when the text comes from `lib/flashcard-apps.ts` or `components/udemy-pacing-modes.tsx`.
- The store ratings in `lib/constants.ts` are copied by hand from the Chrome Web Store and go into structured data. Update both extensions together.

## Article illustrations

Diagrams, tables and covers share one hand-drawn look so every post is recognisable.

- **Tools:** Excalidraw's own stack: [rough.js](https://roughjs.com) at roughness 1, Excalifont for text and Comic Shanns for code (both ship in `@excalidraw/excalidraw`). Drawing in excalidraw.com and exporting works too.
- **Canvas:** transparent PNG, 1536 px wide, always with `inverted` on the `<Image>`. Dark mode flips lightness; the `hue-rotate` in `styles/globals.css` keeps the hues.
- **Shapes:** sharp-cornered rectangles, outlines only. Fills turn into dark blocks once inverted.
- **Signature:** `SHRAMKO.DEV` in Excalifont, Light gray: bottom-right under diagrams, top-right on covers.
- **Legibility:** images render at most 768 px wide, so keep text at least ~14 px at that size.
- **Palette:** accessible light variants of Apple's HIG colours, which keep WCAG contrast on the light page and inverted on the dark one. One or two accents per image.

| Colour | Hex       | Use for                                                                                        |
| ------ | --------- | ---------------------------------------------------------------------------------------------- |
| Ink    | `#1d1d1f` | text, outlines                                                                                 |
| Gray   | `#6e6e73` | captions, secondary text                                                                       |
| Light  | `#8e8e93` | placeholders, quiet arrows, untouched nodes; low contrast (3.3:1), never for text that matters |
| Orange | `#c93400` | primary accent, the result                                                                     |
| Red    | `#d70015` | the problem, errors, what re-renders                                                           |
| Blue   | `#0066cc` | process, tools, code keywords                                                                  |
| Green  | `#248a3d` | after / fixed; large text only (4.2:1)                                                         |
