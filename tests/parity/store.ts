import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { expect, test } from '@playwright/test';

import { accept } from './accepted';
import { PARITY_DIR, RECORD } from './recording.mjs';

const ACTUAL_DIR = join('test-results', 'parity-actual');

function write(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function fileName(name: string) {
  return name === '/' ? 'index' : name.replace(/^\//, '').replace(/\//g, '__');
}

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
    test.skip(true, `the recorded commit does not serve ${name}`);
    return;
  }
  expect
    .soft(
      accept(group, name, text),
      `${group}/${name} differs from the recording (${baseline})`,
    )
    .toBe(accept(group, name, expected));
}

export function skipMissingWhenRecording(
  path: string,
  expected: number,
  actual: number,
) {
  test.skip(
    RECORD && expected === 200 && actual === 404,
    `the recorded commit does not serve ${path}`,
  );
}
