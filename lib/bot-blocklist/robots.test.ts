/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { isBlockedUserAgent } from './matcher';
import { BLOCKED_BOT_TOKENS } from './tokens';

const robots = readFileSync(join(process.cwd(), 'public/robots.txt'), 'utf8');
const groups = robots
  .split(/\n\s*\n/)
  .map((group) => ({
    agents: [...group.matchAll(/^User-agent: (.+)$/gm)].map(
      (match) => match[1]!,
    ),
    disallow: [...group.matchAll(/^Disallow: (.+)$/gm)].map(
      (match) => match[1],
    ),
    signals: [...group.matchAll(/^Content-Signal: (.+)$/gm)].map(
      (match) => match[1],
    ),
  }))
  .filter(({ agents }) => agents.length > 0);

// Names a use of the content, not a crawler, so no request carries it.
const TRAINING_POLICY_TOKEN = '__usage_ai-training';

describe('robots.txt and request filtering agree', () => {
  const blocked = groups.filter(
    ({ agents, disallow }) =>
      disallow.includes('/') && !agents.includes(TRAINING_POLICY_TOKEN),
  );
  const allowed = groups.filter(({ disallow }) => !disallow.includes('/'));

  it('keeps the complete deny list synchronized in both directions', () => {
    const names = blocked.flatMap(({ agents }) =>
      agents.map((name) => name.toLowerCase()),
    );
    expect(names.sort()).toEqual(
      BLOCKED_BOT_TOKENS.map(({ value }) => value).sort(),
    );
    expect(new Set(names).size).toBe(names.length);
  });

  it.each(blocked.flatMap(({ agents }) => agents))(
    'enforces the robots exclusion for %s',
    (name) => {
      expect(isBlockedUserAgent(`${name}/1.0`).blocked).toBe(true);
    },
  );

  it.each(
    allowed.flatMap(({ agents }) => agents).filter((name) => name !== '*'),
  )('does not block explicitly allowed %s', (name) => {
    expect(isBlockedUserAgent(`${name}/1.0`)).toEqual({ blocked: false });
  });

  it('opts out of AI training with the shared policy token', () => {
    expect(
      groups.filter(({ agents }) => agents.includes(TRAINING_POLICY_TOKEN)),
    ).toEqual([
      { agents: [TRAINING_POLICY_TOKEN], disallow: ['/'], signals: [] },
    ]);
  });

  it('states the usage preferences in every allowed group', () => {
    for (const { agents, signals } of allowed) {
      expect([agents[0], signals]).toEqual([
        agents[0],
        ['search=yes, ai-input=yes, ai-train=no'],
      ]);
    }
  });

  it('keeps API crawling excluded for every allowed group', () => {
    for (const { disallow } of allowed) expect(disallow).toContain('/api/');
    expect(allowed.some(({ agents }) => agents.includes('*'))).toBe(true);
  });
});
