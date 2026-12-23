import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test } from './fixtures';

const CHUNKS = '.next-visual/static/chunks';

// A release inside a chunk changes its hash, so every deploy would empty the browser cache.
test('client chunks do not contain the release', async ({ page }) => {
  const html = await (await page.request.get('/')).text();
  const [, release] = /data-release="([^"]+)"/.exec(html) ?? [];
  expect(release).toBeTruthy();

  const chunks = readdirSync(CHUNKS, {
    recursive: true,
    encoding: 'utf8',
  }).filter((file) => file.endsWith('.js'));
  expect(chunks).not.toHaveLength(0);
  expect(
    chunks.filter((file) => {
      const source = readFileSync(join(CHUNKS, file), 'utf8');
      return source.includes(release) || source.includes('visual-release');
    }),
  ).toEqual([]);
});
