---
name: upgrading-dependencies
description: Use when bumping npm packages, Next.js, Playwright, Node or pnpm in this repo — what the version list misses, the release cooldown, and how to prove the site did not change
---

# Upgrading Dependencies

For an advisory, use [fixing-package-security](../fixing-package-security/SKILL.md) instead.

## 1. Pick versions

```bash
pnpm dlx npm-check-updates        # lists; add -u to write package.json
```

Read the changelog of every major and of Next.js, React and Prisma minors.

Bump Node and pnpm by hand. Node: `.nvmrc` and `engines.node`, on the same major as `@types/node`. pnpm: `packageManager` and `engines.pnpm`.

## 2. Install

For Next.js, React, Tailwind, MDX or Shiki, record the site before installing: `pnpm parity:record HEAD`.

When `pnpm install` refuses a version for its age or provenance, step back to the previous version rather than adding an exclusion.

The Next.js guides are in `node_modules/next/dist/docs/app/guides/upgrading/`. Run `pnpm dev` once after the bump and commit what it changes in `AGENTS.md`.

## 3. Playwright

The image carries the browser, so its tag and digest change with the package, in `tests/visual/docker.sh` and `.github/workflows/ci.yml`. The digest:

```bash
curl -sI "https://mcr.microsoft.com/v2/playwright/manifests/v<version>-noble" \
  -H 'Accept: application/vnd.oci.image.index.v1+json' | grep -i docker-content-digest
```

Then `pnpm exec playwright install chromium`, `pnpm test:visual` (Docker), and if only font rendering moved, `pnpm test:visual:update`. Look at every changed image.

## 4. Prove it

1. Re-test the `overrides` in `pnpm-workspace.yaml`: updated parents often make them unnecessary. Steps 3 and 4 of [fixing-package-security](../fixing-package-security/SKILL.md).
2. `pnpm verify:full`, `pnpm deps:audit`, and `pnpm test:db` for Prisma or `pg`.
3. `pnpm test:parity` if you recorded, otherwise `pnpm test:visual:native`.
4. `pnpm test:visual` for anything that renders.

Report the versions you held back, and why.
