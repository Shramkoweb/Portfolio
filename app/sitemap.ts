import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Metadata, MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/constants';
import { FLASHCARD_APPS } from '@/lib/flashcard-apps';
import { parseFrontmatter } from '@/lib/frontmatter';
import { getPostsMetadata } from '@/lib/posts/api';
import { getCategories } from '@/lib/posts/utils';
import { Routes } from '@/lib/routes';

import { metadata as quizletChromeExtension } from './quizlet-list/quizlet-chrome-extension/page';
import { metadata as quizletImportCsv } from './quizlet-list/quizlet-import-csv/page';
import { metadata as udemyProgressNotUpdating } from './udemy-reset-progress/progress-not-updating/page';
import { metadata as udemyTroubleshooting } from './udemy-reset-progress/troubleshooting/page';

function parseContentDate(value: unknown, field: string) {
  if (!(value instanceof Date) && typeof value !== 'string') {
    throw new Error(`${field} must be a date`);
  }

  if (
    typeof value === 'string' &&
    !/^\d{4}-\d{2}-\d{2}(?:T.+(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)
  ) {
    throw new Error(
      `${field} must be YYYY-MM-DD or an ISO timestamp with a timezone`,
    );
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${field} is not a valid date`);
  }

  if (date.getTime() > Date.now()) {
    throw new Error(`${field} must not be in the future`);
  }

  return date;
}

function getContentDate(path: string) {
  const { data } = parseFrontmatter(readFileSync(path, 'utf8'));
  const created = parseContentDate(data.createDate, 'createDate');
  const updated =
    data.updateDate == null
      ? created
      : parseContentDate(data.updateDate, 'updateDate');

  if (updated < created) {
    throw new Error('updateDate must not precede createDate');
  }

  return updated.toISOString();
}

function contentEntries(directory: string, route: (slug: string) => string) {
  const root = join(/* turbopackIgnore: true */ process.cwd(), directory);

  return readdirSync(root)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => {
      const slug = file.slice(0, -'.md'.length);
      try {
        return entry(route(slug), getContentDate(join(root, file)));
      } catch (error) {
        throw new Error(
          `Cannot generate sitemap entry for ${directory}/${file}: ${(error as Error).message}`,
          { cause: error },
        );
      }
    });
}

function guideEntry(path: string, { openGraph }: Metadata) {
  if (!openGraph || !('publishedTime' in openGraph)) {
    throw new Error(`Cannot generate sitemap entry for ${path}: no date`);
  }

  return entry(path, openGraph.modifiedTime ?? openGraph.publishedTime);
}

function entry(path: string, lastModified?: string) {
  const url = `${SITE_URL}${path === '/' ? '' : path}`;

  return lastModified ? { url, lastModified } : { url };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = getCategories(await getPostsMetadata());

  return [
    entry(Routes.Home()),
    entry(Routes.About()),
    entry(Routes.Bookmarks()),
    entry(Routes.Dashboard()),
    entry(Routes.Gear()),
    entry('/learning'),
    entry(Routes.Blog()),
    ...contentEntries('_posts', Routes.BlogPost),
    ...categories
      .map((category) => category.toLowerCase())
      .sort()
      .map((category) => entry(`/blog/category/${category}`)),
    entry(Routes.Snippets()),
    ...contentEntries('_snippets', Routes.Snippet),
    entry(Routes.QuizletList()),
    entry('/quizlet-list/privacy-policy', '2024-10-30'),
    guideEntry(Routes.QuizletChromeExtension(), quizletChromeExtension),
    guideEntry(Routes.QuizletImportCsv(), quizletImportCsv),
    ...Object.values(FLASHCARD_APPS).map(({ slug, checkedAt }) =>
      entry(Routes.FlashcardImport(slug), checkedAt),
    ),
    entry(Routes.UdemyResetProgress()),
    guideEntry(Routes.UdemyProgressNotUpdating(), udemyProgressNotUpdating),
    guideEntry(Routes.UdemyTroubleshooting(), udemyTroubleshooting),
  ];
}
