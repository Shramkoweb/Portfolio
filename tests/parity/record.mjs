// Records what a commit serves and renders, for `pnpm test:parity` to compare
// with: `pnpm parity:record [commit]`. The default is the commit this branch
// left main at. The harness of this checkout does the recording and only the
// server comes from the commit, so both sides are read by the same code and
// the same browser.
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { branchPoint, git, SHARED_DIR, stampPath } from './recording.mjs';

/**
 * @param {string} command
 * @param {string[]} args
 * @param {import('node:child_process').SpawnSyncOptions} [options]
 */
function run(command, args, options) {
  const { status, signal, error } = spawnSync(command, args, {
    stdio: 'inherit',
    ...options,
  });
  if (error) throw error;
  if (status !== 0) {
    throw new Error(`${command} ${args.join(' ')}: ${signal ?? status}`);
  }
}

const target = process.argv[2] ?? branchPoint();
if (!target) {
  throw new Error('No origin/main to start from: name the commit to record.');
}
const commit = git('rev-parse', '--verify', `${target}^{commit}`);
const subject = git('log', '-1', '--format=%s', commit);
console.log(`Recording ${commit.slice(0, 9)} "${subject}"`);

// These also reach the running child. Without a listener they would stop this
// process too, before the cleanup below.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {});
}

const playwright = resolve('node_modules/@playwright/test/cli.js');
const config = resolve('tests/parity/playwright.config.ts');
// realpath: macOS reaches its temporary directory through a symlink, and
// Turbopack compares real paths.
const checkout = join(
  realpathSync(mkdtempSync(join(tmpdir(), 'parity-'))),
  'checkout',
);
// Its own directory, so that two runs at once cannot mix their pages.
const recording = `${SHARED_DIR}.new-${process.pid}`;

try {
  git('worktree', 'add', '--detach', checkout, commit);
  run('pnpm', ['install', '--frozen-lockfile'], { cwd: checkout });
  run(process.execPath, [playwright, 'install', 'chromium']);

  // The commit may be older than the current way of serving a frozen build.
  mkdirSync(join(checkout, 'tests/visual'), { recursive: true });
  for (const file of ['server.mjs', 'fixed-date.cjs']) {
    copyFileSync(
      join('tests/visual', file),
      join(checkout, 'tests/visual', file),
    );
  }

  // From the commit's checkout: the list of pages is read from its content.
  run(process.execPath, [playwright, 'test', '-c', config], {
    cwd: checkout,
    env: {
      ...process.env,
      PARITY_RECORD_DIR: recording,
      VISUAL_SKIP_BUILD: '',
    },
  });
  writeFileSync(
    stampPath(recording),
    `${JSON.stringify({ commit, subject, recordedAt: new Date().toISOString() }, null, 2)}\n`,
  );

  // The recording is shared by all worktrees, so the one it replaces is kept.
  const previous = `${SHARED_DIR}.previous`;
  if (existsSync(SHARED_DIR)) {
    rmSync(previous, { recursive: true, force: true });
    renameSync(SHARED_DIR, previous);
    console.log(`The recording this replaces is in ${previous}`);
  }
  renameSync(recording, SHARED_DIR);
  console.log(`Recorded. Compare with it: pnpm test:parity`);
} finally {
  // Not git(): a failure here would hide the one that led to it.
  spawnSync('git', ['worktree', 'remove', '--force', checkout]);
  rmSync(join(checkout, '..'), { recursive: true, force: true });
  rmSync(recording, { recursive: true, force: true });
}
