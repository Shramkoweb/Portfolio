/** @jest-environment node */
import { spawnSync } from 'node:child_process';

// Runs the hook the way Claude Code does: the call on stdin, the decision on
// stdout.
function refusal(command: string) {
  const { stdout, stderr } = spawnSync(
    process.execPath,
    ['.claude/hooks/guard-bash.mjs'],
    { input: JSON.stringify({ tool_input: { command } }), encoding: 'utf8' },
  );
  if (stderr) throw new Error(stderr);
  return stdout
    ? JSON.parse(stdout).hookSpecificOutput.permissionDecisionReason
    : null;
}

describe('guard-bash hook', () => {
  it.each([
    ['git push --force', '--force-with-lease'],
    ['cd app && git push origin feat/x -f', '--force-with-lease'],
    ['git push origin +feat/x', '--force-with-lease'],
    ['git push --force-with-lease origin HEAD:main', 'main'],
    ['git push --no-verify', 'hooks'],
    ['git commit -anm "wip"', 'hooks'],
    ['git -c core.hooksPath=/dev/null commit -m x', 'hooks'],
    ['git -C ../other reset --hard HEAD~1', 'WIP commit'],
    ['git restore .', 'WIP commit'],
    ['git checkout -- .', 'WIP commit'],
    ['git checkout HEAD -- .', 'WIP commit'],
    ['git switch -f main', 'WIP commit'],
    ['git clean -fdx', 'git clean -n'],
    ['git stash', 'share one stash'],
    ['git stash -u && git pull; git stash pop', 'share one stash'],
    ['git stash clear', 'share one stash'],
    ['git stash 2>&1 | tail -3', 'share one stash'],
    ['git stash > /dev/null', 'share one stash'],
    ['git stash pop 2>/dev/null', 'share one stash'],
    ['pnpm exec prisma migrate deploy', 'DATABASE_URL'],
    ['npx --no -- prisma migrate dev --name x', 'DATABASE_URL'],
    ['pnpm prisma db execute --file x.sql', 'DATABASE_URL'],
    [
      'DATABASE_URL=postgres://u:p@db.example.com/x pnpm prisma db push',
      'DATABASE_URL',
    ],
    ['CI=1 pnpm exec playwright test -u', 'test:visual:update'],
    ['pnpm test:visual:native --update-snapshots', 'test:visual:update'],
    ['bash -c "git push --force"', '--force-with-lease'],
    ['timeout 60 git push -f', '--force-with-lease'],
    ['echo "$(git stash)"', 'share one stash'],
    ['git stash -- lib/utils.ts', 'share one stash'],
    ['if true; then git reset --hard; fi', 'WIP commit'],
    ["cat <<'EOF' > x\ntext\nEOF\ngit push -f", '--force-with-lease'],
  ])('refuses %s', (command, advice) => {
    expect(refusal(command)).toContain(advice);
  });

  it.each([
    'git push -u origin feat/x',
    'git push --force-with-lease origin feat/x',
    'git commit -m "docs: explain git push --force and --no-verify"',
    'git commit -m \'docs: warn about "git stash"\'',
    `git commit -m "$(cat <<'EOF'\ndocs: x\n\ngit reset --hard\nEOF\n)"`,
    'git commit -m "docs: explain \\`git stash\\`"',
    'git status 2>&1 | grep -v "git stash" > out.txt',
    'git restore --staged .',
    'git restore lib/utils.ts',
    'git checkout -b feat/x',
    'git clean -nd',
    'git stash list',
    'git stash push -u -m my-change && git stash apply abc123',
    'grep -rn "git stash" docs # git stash',
    'pnpm exec prisma generate',
    'DATABASE_URL=postgres://u:p@localhost:5432/x pnpm prisma migrate dev',
    'pnpm test:visual:update visual.spec.ts',
    'pnpm exec playwright test --ui',
    'pnpm exec playwright test -u --list',
  ])('allows %s', (command) => {
    expect(refusal(command)).toBeNull();
  });
});
