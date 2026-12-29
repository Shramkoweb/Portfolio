import { spawnSync } from 'node:child_process';

import { fetchGitHubStats } from '@/lib/github';
import prisma from '@/lib/prisma';

import * as dashboard from '../../app/api/dashboard/route';
import * as reactions from '../../app/api/reactions/[slug]/route';
import * as views from '../../app/api/views/[slug]/route';
import * as viewsIndex from '../../app/api/views/route';
import { createContext, createRequest } from '../helpers/api-mocks';

jest.mock('@/lib/github');

const slug = 'react-useref';
// Writes are accepted only from a page of the site.
const fromPage = { 'sec-fetch-site': 'same-origin' };

async function body(response: Promise<Response>) {
  const { status } = await response;
  return { status, body: await (await response).json() };
}

const getViews = (of = slug) =>
  body(
    views.GET(createRequest(`/api/views/${of}`), createContext({ slug: of })),
  );
const addView = (of = slug) =>
  body(
    views.POST(
      createRequest(`/api/views/${of}`, { method: 'POST', headers: fromPage }),
      createContext({ slug: of }),
    ),
  );
const getReactions = (of = slug) =>
  body(
    reactions.GET(
      createRequest(`/api/reactions/${of}`),
      createContext({ slug: of }),
    ),
  );
const react = (type: string, of = slug) =>
  body(
    reactions.POST(
      createRequest(`/api/reactions/${of}`, {
        method: 'POST',
        headers: { ...fromPage, 'content-type': 'application/json' },
        body: JSON.stringify({ type }),
      }),
      createContext({ slug: of }),
    ),
  );
const getAllViews = () =>
  body(viewsIndex.GET(createRequest('/api/views'), undefined));
const getDashboard = () =>
  body(dashboard.GET(createRequest('/api/dashboard'), undefined));

beforeEach(async () => {
  await prisma.views.deleteMany();
  await prisma.reactions.deleteMany();
  jest
    .mocked(fetchGitHubStats)
    .mockResolvedValue({ stars: 42, followers: 100 });
});

afterAll(() => prisma.$disconnect());

it('has a migration for everything in schema.prisma', () => {
  const { status, stdout, stderr } = spawnSync(
    'pnpm',
    [
      'exec',
      'prisma',
      'migrate',
      'diff',
      '--exit-code',
      '--from-config-datasource',
      '--to-schema',
      'prisma/schema.prisma',
    ],
    { encoding: 'utf8' },
  );

  expect({ status, stderr, stdout }).toMatchObject({ status: 0 });
});

describe('views', () => {
  it('counts from zero, separately for every slug', async () => {
    expect(await getViews()).toEqual({ status: 200, body: { total: 0 } });

    expect(await addView()).toEqual({ status: 200, body: { total: 1 } });
    expect(await addView()).toEqual({ status: 200, body: { total: 2 } });
    expect(await addView('debounce')).toEqual({
      status: 200,
      body: { total: 1 },
    });

    expect(await getViews()).toEqual({ status: 200, body: { total: 2 } });
    expect(await getAllViews()).toEqual({
      status: 200,
      body: { views: { [slug]: 2, debounce: 1 } },
    });
  });

  it('loses no view when the first readers arrive together', async () => {
    const responses = await Promise.all(
      Array.from({ length: 20 }, () => addView()),
    );

    expect(new Set(responses.map(({ status }) => status))).toEqual(
      new Set([200]),
    );
    expect((await getViews()).body).toEqual({ total: 20 });
  });
});

describe('reactions', () => {
  it('counts every type separately, and separately for every slug', async () => {
    const none = { heart: 0, beer: 0, trophy: 0 };
    expect(await getReactions()).toEqual({
      status: 200,
      body: { reactions: none },
    });

    await react('heart');
    await react('heart', 'debounce');
    expect(await react('heart')).toEqual({
      status: 200,
      body: { reactions: { ...none, heart: 2 } },
    });
    expect(await react('trophy')).toEqual({
      status: 200,
      body: { reactions: { ...none, heart: 2, trophy: 1 } },
    });

    expect((await getReactions()).body).toEqual({
      reactions: { ...none, heart: 2, trophy: 1 },
    });
  });

  it('loses no reaction when the first ones arrive together', async () => {
    const responses = await Promise.all(
      Array.from({ length: 20 }, () => react('beer')),
    );

    expect(new Set(responses.map(({ status }) => status))).toEqual(
      new Set([200]),
    );
    expect((await getReactions()).body.reactions.beer).toBe(20);
  });
});

describe('dashboard', () => {
  it('sums the views of every slug', async () => {
    expect((await getDashboard()).body.totalViews).toBe(0);

    await addView();
    await addView();
    await addView('debounce');

    expect(await getDashboard()).toEqual({
      status: 200,
      body: { totalViews: 3, stars: 42, followers: 100 },
    });
  });
});
