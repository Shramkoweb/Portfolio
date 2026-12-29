import { readdirSync } from 'node:fs';

import { categories, posts, snippets } from '../visual/routes';

// Every page the site serves. Kept as an explicit list rather than read from
// the sitemap: a route that silently drops out of the build must fail here.
const staticPages = [
  '/',
  '/about',
  '/blog',
  '/bookmarks',
  '/dashboard',
  '/gear',
  '/learning',
  '/snippets',
  '/quizlet-list',
  '/quizlet-list/privacy-policy',
  '/quizlet-list/quizlet-chrome-extension',
  '/quizlet-list/quizlet-import-csv',
  '/quizlet-list/to/anki',
  '/quizlet-list/to/quizlet',
  '/quizlet-list/to/remnote',
  '/udemy-reset-progress',
  '/udemy-reset-progress/progress-not-updating',
  '/udemy-reset-progress/troubleshooting',
];

export const pages = [
  ...staticPages,
  ...categories.map((category) => `/blog/category/${category}`),
  ...posts.map(({ slug }) => `/blog/${slug}`),
  ...snippets.map(({ slug }) => `/snippets/${slug}`),
];

export const notFoundPages = [
  '/missing-page',
  '/blog/missing-post',
  '/snippets/missing-snippet',
  '/blog/category/missing-category',
  '/quizlet-list/to/missing-app',
];

// Project pages whose Markdown twins are static files in public/.
export const projectMarkdownPages = readdirSync('public', { recursive: true })
  .map(String)
  .filter((file) => file.endsWith('.md'))
  .map((file) => `/${file.slice(0, -'.md'.length)}`)
  .sort();
