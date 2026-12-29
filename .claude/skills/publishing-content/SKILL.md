---
name: publishing-content
description: Use when adding, updating, renaming or removing a blog post or snippet in _posts/ or _snippets/ — the files that have to change together, which checks cover them, and what no check catches
---

# Publishing Content

A post is `_posts/<slug>.md`, a snippet `_snippets/<slug>.md`. The file name is the URL. Writing conventions for images and illustrations are in [.claude/rules/content.md](../../rules/content.md).

## Publish

1. Copy the frontmatter from a recent file of the same kind. `createDate` must not be in the future: the build fails on it.
2. For a new category add a `PostCategory` member in `lib/types.ts` and a `categoryToSeoData` entry in `lib/utils.ts`.
3. Add the entry to `public/llms.txt` (the link ends in `.md`) and to `public/llms-full.txt` (it does not), as `- [title](url): description` from the frontmatter, sorted by title within its section. No post counts.
4. In `llms-full.txt` pick the matching topic section and write the `Keywords:` line below the entry: search phrases the post answers, not a copy of the frontmatter `keywords`.
5. A post with `featured: true` that is newer than the other featured ones becomes the first card on the home page and changes the `featured-card*.png` baselines. Only the Docker suite notices: run `pnpm test:visual:update visual.spec.ts --grep 'featured card'` and commit the images.

The sitemap, the feed, the category pages and the social image need nothing.

## Update

- Text added after publishing goes in `<Update date="YYYY-MM-DD">…</Update>`, and `updateDate` in the frontmatter moves to that date.
- A changed `title` or `description` also changes in both `llms` files.
- When code examples change, check that the diagrams still use the same component and state names.

## Rename or remove

Add a permanent redirect in `next.config.js` and update both `llms` files. View and reaction counts are stored by slug, so a renamed post starts from zero: say so before doing it.

## Check

```bash
pnpm test __tests__/publishing.test.ts __tests__/llms.test.ts __tests__/content.test.ts
pnpm verify:full
```

Then open the page in `pnpm dev`, in both themes.
