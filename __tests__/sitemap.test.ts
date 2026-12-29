/** @jest-environment node */
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import sitemap from '@/app/sitemap';
import { SITE_URL } from '@/lib/constants';
import { FLASHCARD_APPS } from '@/lib/flashcard-apps';
import { getPostsMetadata } from '@/lib/posts/api';
import { getCategories } from '@/lib/posts/utils';
import { getSnippetsMetadata } from '@/lib/snippets/api';

// The sitemap reads the guides' dates from their pages, which import images.
jest.mock(
  '../public/static/images/quizlet-list/quizlet-quicklist-reading.png',
  () => ({}),
);
jest.mock(
  '../public/static/images/udemy-progress-reset/udemy-reset-progress-message.png',
  () => ({}),
);
jest.mock(
  '../public/static/images/udemy-progress-reset/udemy-reset-progress-popup.png',
  () => ({}),
);

async function lastModified(path: string) {
  const entries = await sitemap();
  const entry = entries.find(({ url }) => url === `${SITE_URL}${path}`);
  if (!entry) throw new Error(`${path} is not in the sitemap`);

  return entry.lastModified;
}

describe('sitemap content dates', () => {
  let directory: string;
  let cwd: jest.SpyInstance;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'portfolio-sitemap-'));
    mkdirSync(join(directory, '_posts'));
    mkdirSync(join(directory, '_snippets'));
    cwd = jest.spyOn(process, 'cwd').mockReturnValue(directory);
    jest.useFakeTimers({
      now: new Date('2026-11-18T12:00:00Z'),
      doNotFake: ['nextTick', 'setImmediate'],
    });
  });

  afterEach(() => {
    cwd.mockRestore();
    jest.useRealTimers();
    rmSync(directory, { recursive: true, force: true });
  });

  function writeContent(frontmatter: string, type = '_posts') {
    writeFileSync(
      join(directory, type, 'example.md'),
      `---\n${frontmatter}\n---\nArticle body`,
    );
  }

  it.each([
    ['2026-01-01T12:00:00.973Z', '2026-01-01T12:00:00.973Z'],
    ['"2026-01-01T12:00:00.973Z"', '2026-01-01T12:00:00.973Z'],
    ["'2026-01-01'", '2026-01-01T00:00:00.000Z'],
    ['2026-01-01 # published', '2026-01-01T00:00:00.000Z'],
    ['"2026-01-01T13:00:00.973+02:00"', '2026-01-01T11:00:00.973Z'],
  ])('reads YAML createDate %s', async (date, expected) => {
    writeContent(`createDate: ${date}`);

    expect(await lastModified('/blog/example')).toBe(expected);
  });

  it.each([
    ['_posts', '/blog/example'],
    ['_snippets', '/snippets/example'],
  ])('prefers updateDate in %s', async (type, path) => {
    writeContent(
      'createDate: 2026-01-01\nupdateDate: "2026-02-03T12:00:00.123Z" # updated',
      type,
    );

    expect(await lastModified(path)).toBe('2026-02-03T12:00:00.123Z');
  });

  it.each(['', 'null'])(
    'falls back for an empty updateDate: %s',
    async (value) => {
      writeContent(
        `createDate: 2026-01-01\nupdateDate: ${value}\ntitle: Example`,
      );

      expect(await lastModified('/blog/example')).toBe(
        '2026-01-01T00:00:00.000Z',
      );
    },
  );

  it.each([
    ['', 'createDate'],
    ['createDate: not-a-date', 'createDate'],
    ['createDate: 123', 'createDate'],
    ['createDate: false', 'createDate'],
    ['createDate: "2026-01-01T12:00:00"', 'timezone'],
    ['createDate: 2099-01-01', 'future'],
    ['createDate: 2026-01-01\nupdateDate: ""', 'updateDate'],
    ['createDate: 2026-01-01\nupdateDate: not-a-date', 'updateDate'],
    ['createDate: 2026-01-01\nupdateDate: 2099-01-01', 'future'],
    ['createDate: 2026-01-01\nupdateDate: 2025-12-31', 'precede'],
  ])('rejects invalid content dates: %s', async (frontmatter, reason) => {
    writeContent(frontmatter);

    await expect(sitemap()).rejects.toThrow('_posts/example.md');
    await expect(sitemap()).rejects.toThrow(reason);
  });
});

describe('published sitemap', () => {
  it('lists every page once', async () => {
    const [posts, snippets] = await Promise.all([
      getPostsMetadata(),
      getSnippetsMetadata(),
    ]);
    const categories = getCategories(posts);
    const dynamicPages: Record<string, string[]> = {
      '/blog/[slug]': posts.map(({ data }) => `/blog/${data.slug}`),
      '/blog/category/[category]': categories.map(
        (category) => `/blog/category/${category.toLowerCase()}`,
      ),
      '/snippets/[slug]': snippets.map(({ data }) => `/snippets/${data.slug}`),
      '/quizlet-list/to/[app]': Object.keys(FLASHCARD_APPS).map(
        (app) => `/quizlet-list/to/${app}`,
      ),
    };
    const pages = readdirSync('app', { recursive: true })
      .map(String)
      .filter((file) => /(^|\/)page\.tsx$/.test(file))
      .map((file) => `/${file}`.replace(/\/page\.tsx$/, ''))
      .flatMap((route) => dynamicPages[route] ?? [route]);

    const urls = (await sitemap()).map(({ url }) => url);

    expect(urls.sort()).toEqual(pages.map((page) => SITE_URL + page).sort());
  });

  it('matches the page metadata dates of every post and snippet', async () => {
    const [entries, posts, snippets] = await Promise.all([
      sitemap(),
      getPostsMetadata(),
      getSnippetsMetadata(),
    ]);
    const dates = new Map(
      entries.map((entry) => [entry.url, entry.lastModified]),
    );

    for (const [prefix, items] of [
      ['/blog', posts],
      ['/snippets', snippets],
    ] as const) {
      for (const { data } of items) {
        expect(dates.get(`${SITE_URL}${prefix}/${data.slug}`)).toBe(
          new Date(data.updateDate ?? data.createDate).toISOString(),
        );
      }
    }
  });

  it.each([
    ['/udemy-reset-progress/troubleshooting', '2026-11-05T00:00:00.000Z'],
    ['/udemy-reset-progress/progress-not-updating', '2026-11-05T00:00:00.000Z'],
    ['/quizlet-list/quizlet-chrome-extension', '2026-11-05T00:00:00.000Z'],
    ['/quizlet-list/quizlet-import-csv', '2026-11-05T00:00:00.000Z'],
    ['/quizlet-list/to/anki', FLASHCARD_APPS.anki.checkedAt],
  ])('dates the guide %s', async (path, expected) => {
    expect(await lastModified(path)).toBe(expected);
  });

  it('dates the privacy policy as the page does', async () => {
    const page = readFileSync(
      'app/quizlet-list/privacy-policy/page.tsx',
      'utf8',
    );

    expect(page).toContain(
      `dateModified: '${String(await lastModified('/quizlet-list/privacy-policy'))}'`,
    );
  });

  it.each(['', '/blog', '/snippets', '/blog/category/react', '/quizlet-list'])(
    'omits lastmod where the page has no date: %s',
    async (path) => {
      expect(await lastModified(path)).toBeUndefined();
    },
  );
});
