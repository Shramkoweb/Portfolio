// PostToolUse hook for Edit and Write: formats the file, so formatting never
// first fails at pre-push. oxfmt itself skips what .oxfmtrc.json ignores and
// the types it does not know.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));

// The checkout the file is in, which is not always the session's own: an agent
// may edit another worktree. Files outside any checkout are left alone.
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
  // Usually a syntax error; exit code 2 shows it to the agent.
  if (status) {
    console.error(stderr);
    process.exitCode = 2;
  }
}
