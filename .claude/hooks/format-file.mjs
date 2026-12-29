import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SHOW_STDERR_TO_AGENT = 2;

const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));

let root = dirname(input.file_path);
while (!existsSync(join(root, '.oxfmtrc.json')) && root !== dirname(root)) {
  root = dirname(root);
}
const oxfmt = join(root, 'node_modules/.bin/oxfmt');

if (existsSync(oxfmt)) {
  const { status, stderr } = spawnSync(
    oxfmt,
    ['--write', '--no-error-on-unmatched-pattern', input.file_path],
    { cwd: root, encoding: 'utf8' },
  );
  if (status) {
    console.error(stderr);
    process.exitCode = SHOW_STDERR_TO_AGENT;
  }
}
