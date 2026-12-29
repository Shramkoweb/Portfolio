#!/usr/bin/env bash
set -euo pipefail

IMAGE='mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199'

cd "$(dirname "$0")/../.."

GIT_COMMON_DIR="$(git rev-parse --path-format=absolute --git-common-dir)"

VOLUME="portfolio-visual-$(printf %s "$PWD" | git hash-object --stdin | cut -c1-12)"
LABEL='dev.portfolio.checkout'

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
