import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { expect } from '@playwright/test';

import { accept } from './accepted';

// Outside the checkout, so every worktree of this repo compares against the
// same recording.
export const PARITY_DIR =
  process.env.PARITY_DIR ?? join(homedir(), '.cache', 'portfolio-parity');
export const RECORD = process.env.PARITY === 'record';

const ACTUAL_DIR = join('test-results', 'parity-actual');

function write(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function fileName(name: string) {
  return name === '/' ? 'index' : name.replace(/^\//, '').replace(/\//g, '__');
}

/**
 * Saves numbers that are expected to move (payload sizes) without comparing
 * them; tests/parity/metrics.mjs prints the recording next to the latest run.
 */
export function report(name: string, metrics: Record<string, number>) {
  write(
    join(
      RECORD ? join(PARITY_DIR, 'data') : ACTUAL_DIR,
      'metrics',
      `${fileName(name)}.json`,
    ),
    `${JSON.stringify(metrics, null, 2)}\n`,
  );
}

/**
 * Records `actual` under `group/name` when PARITY=record, otherwise compares
 * it with the recording. The actual value is always written to
 * test-results/parity-actual so two files can be diffed outside the report.
 */
export function check(group: string, name: string, actual: unknown) {
  const text =
    typeof actual === 'string'
      ? actual
      : `${JSON.stringify(actual, null, 2)}\n`;
  const extension = typeof actual === 'string' ? 'txt' : 'json';
  const relative = join(group, `${fileName(name)}.${extension}`);
  const baseline = join(PARITY_DIR, 'data', relative);

  if (RECORD) {
    write(baseline, text);
    return;
  }

  write(join(ACTUAL_DIR, relative), text);
  let expected: string;
  try {
    expected = readFileSync(baseline, 'utf8');
  } catch {
    throw new Error(
      `No recording for ${group}/${name}. Record one from the pre-change commit with PARITY=record.`,
    );
  }
  expect
    .soft(
      accept(group, name, text),
      `${group}/${name} differs from the recording (${baseline})`,
    )
    .toBe(accept(group, name, expected));
}
