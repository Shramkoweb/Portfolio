import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// Set only by record.mjs, to a directory that replaces the recording once
// every page is in it.
const recordDir = process.env.PARITY_RECORD_DIR;

export const RECORD = Boolean(recordDir);

// Outside the checkout, so every worktree of this repo compares against the
// same recording.
export const SHARED_DIR =
  process.env.PARITY_DIR ?? join(homedir(), '.cache', 'portfolio-parity');

export const PARITY_DIR = recordDir ?? SHARED_DIR;

const STAMP = 'recording.json';

/** @param {string[]} args */
export function git(...args) {
  // Piped, so that a failure carries git's own message and success is quiet.
  return execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' }).trim();
}

/** The commit this branch left main at, or null without an origin/main. */
export function branchPoint() {
  try {
    return git('merge-base', 'HEAD', 'origin/main');
  } catch {
    return null;
  }
}

/** @param {string} dir */
export function stampPath(dir) {
  return join(dir, STAMP);
}

/** Says what a comparison runs against; throws when there is nothing. */
export function describeRecording(dir = PARITY_DIR) {
  if (!existsSync(join(dir, 'data'))) {
    throw new Error(
      `No parity recording in ${dir}. Run \`pnpm parity:record\` first: it records the commit this branch left main at.`,
    );
  }
  if (!existsSync(stampPath(dir))) {
    return `Comparing with ${dir}, which does not say what commit it is.`;
  }
  const { commit, subject, recordedAt } = JSON.parse(
    readFileSync(stampPath(dir), 'utf8'),
  );
  const base = branchPoint();
  return [
    `Comparing with ${commit.slice(0, 9)} "${subject}", recorded ${recordedAt}.`,
    ...(base && base !== commit
      ? [
          `This branch left main at ${base.slice(0, 9)}, so changes between the two show up as differences too.`,
        ]
      : []),
  ].join('\n');
}
