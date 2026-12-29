/** @jest-environment node */
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { scripts } from '../package.json';

// Stands in for Docker: logs every call and lists one volume whose checkout is
// gone and one whose checkout exists.
const DOCKER = `#!/bin/sh
echo "$@" >> "$DOCKER_LOG"
[ "$1 $2" = "volume ls" ] && printf 'stale /missing/checkout\\nlive /\\n'
exit 0
`;

// `--update-snapshots <file>` would read the file as the update mode and fail.
it('test:visual:update can be given a file', () => {
  expect(scripts['test:visual:update']).toMatch(/ --update-snapshots=\w+$/);
});

describe('tests/visual/docker.sh', () => {
  let root: string;

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'visual-docker-')));
    writeFileSync(join(root, 'docker'), DOCKER);
    chmodSync(join(root, 'docker'), 0o755);
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  function calls(checkout: string) {
    const directory = join(root, checkout);
    const log = join(root, `${checkout}.log`);
    mkdirSync(join(directory, 'tests/visual'), { recursive: true });
    cpSync('tests/visual/docker.sh', join(directory, 'tests/visual/docker.sh'));
    execFileSync('git', ['init', '--quiet', directory]);
    execFileSync('bash', [join(directory, 'tests/visual/docker.sh')], {
      env: {
        ...process.env,
        PATH: `${root}:${process.env.PATH}`,
        DOCKER_LOG: log,
      },
    });
    return readFileSync(log, 'utf8');
  }

  function volumes(checkout: string) {
    const mounts = calls(checkout).matchAll(/-v (portfolio-visual-\S+):(\S+)/g);
    return Object.fromEntries(
      [...mounts].map(([, name, path]) => [path, name]),
    );
  }

  it('gives each checkout its own volumes and shares the pnpm store', () => {
    const { '/pnpm-store': storeA, ...a } = volumes('a');
    const { '/pnpm-store': storeB, ...b } = volumes('b');

    expect(Object.keys(a)).toEqual([
      '/work/node_modules',
      '/work/generated',
      '/work/.next-visual',
    ]);
    for (const path of Object.keys(a)) expect(a[path]).not.toBe(b[path]);
    expect(storeA).toBe(storeB);
  });

  it('removes only the volumes of checkouts that are gone', () => {
    const removed = calls('a').match(/^volume rm .*$/gm);

    expect(removed).toEqual(['volume rm stale']);
  });
});
