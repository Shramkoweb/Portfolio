#!/usr/bin/env bash
# Runs the Playwright suite in the pinned Linux image CI uses. Screenshots
# depend on the OS font stack, so baselines only hold inside this image: a
# macOS update once shifted text in 26 of them with no code change.
# amd64 even on Apple silicon, to render exactly like the CI runner.
set -euo pipefail

IMAGE='mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199'

cd "$(dirname "$0")/../.."

# In a git worktree `.git` is a file pointing into the main checkout, which
# the container cannot see unless it is mounted at the same path: without it
# the `prepare` script's `git config` fails the install.
GIT_COMMON_DIR="$(git rev-parse --path-format=absolute --git-common-dir)"

# Named volumes keep Linux node_modules, the Prisma client and the build
# separate from the host's macOS copies in the same checkout. The name carries
# the checkout's path, so that two worktrees can run the suite at once; only
# the pnpm store is shared.
VOLUME="portfolio-visual-$(printf %s "$PWD" | git hash-object --stdin | cut -c1-12)"
LABEL='dev.portfolio.checkout'

# Volumes outlive the worktree they belong to: drop those whose path is gone.
docker volume ls --filter "label=$LABEL" --format "{{.Name}} {{.Label \"$LABEL\"}}" |
  while read -r name checkout; do
    [ -d "$checkout" ] || docker volume rm "$name" >/dev/null || true
  done
for part in node-modules generated next; do
  docker volume create --label "$LABEL=$PWD" "$VOLUME-$part" >/dev/null
done

exec docker run --rm --init --ipc=host --platform linux/amd64 \
  -v "$PWD":/work -w /work \
  -v "$GIT_COMMON_DIR":"$GIT_COMMON_DIR" \
  -v "$VOLUME-node-modules":/work/node_modules \
  -v "$VOLUME-generated":/work/generated \
  -v "$VOLUME-next":/work/.next-visual \
  -v portfolio-visual-pnpm-store:/pnpm-store \
  -e VISUAL_DOCKER=1 \
  -e pnpm_config_store_dir=/pnpm-store \
  "$IMAGE" bash -c '
    git config --global --add safe.directory /work
    npm install --global --silent "$(node -p "require(\"./package.json\").packageManager")"
    pnpm install --frozen-lockfile --prefer-offline >/dev/null
    pnpm exec playwright test "$@"
  ' bash "$@"
