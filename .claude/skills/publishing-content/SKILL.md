---
name: publishing-content
description: Use when adding, updating, renaming or removing a blog post or snippet in _posts/ or _snippets/ — the files that have to change together, which checks cover them, and what no check catches
---

# Publishing Content

A post is `_posts/<slug>.md`, a snippet `_snippets/<slug>.md`. The file name is the URL. Writing conventions for images and illustrations are in [.claude/rules/content.md](../../rules/content.md).

## Publish

1. Copy the frontmatter from a recent file of the same kind.
2. Add the entry to `public/llms.txt` and `public/llms-full.txt`; the tests below print the exact line. No post counts.
3. In `llms-full.txt` pick the matching topic section and write the `Keywords:` line below the entry: search phrases the post answers, not a copy of the frontmatter `keywords`.
4. A post with `featured: true` that is newer than the other featured ones becomes the first card on the home page and changes the `featured-card*.png` baselines. Only the Docker suite notices: run `pnpm test:visual:update visual.spec.ts --grep 'featured card'` and commit the images.

## Update

- Text added after publishing goes in `<Update date="YYYY-MM-DD">…</Update>`.
- When code examples change, check that the diagrams still use the same component and state names.

## Rename or remove

Add a permanent redirect in `next.config.js`: nothing fails without it. View and reaction counts are stored by slug, so a renamed post starts from zero: say so before doing it.

## Check

```bash
pnpm test __tests__/publishing.test.ts __tests__/llms.test.ts __tests__/content.test.ts
pnpm verify:full
```

Then open the page in `pnpm dev`, in both themes.
