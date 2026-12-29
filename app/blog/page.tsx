import { Rss } from 'lucide-react';

import { Categories } from '@/components/categories';
import { JsonLd } from '@/components/json-ld';
import { Link } from '@/components/link';
import { BlogSearch } from '@/components/post-search';
import { getBlogPosts } from '@/lib/posts/blog';
import {
  addYearSeparators,
  isYearSeparator,
  toPostPreview,
} from '@/lib/posts/utils';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Software Engineering Blog | Serhii Shramko',
  description:
    'Join me on a journey through the world of software engineering. Learn about TypeScript, JavaScript, and Next.js, and discover new ways to improve your code.',
  path: '/blog',
  keywords: `
          JavaScript blog,
          Tech Blog, Code snippets,
          Software blog,
          web dev blog`,
});

export default async function BlogPage() {
  const { posts, categories, jsonLd } = await getBlogPosts();
  const postsLength = posts.length;
  const items = addYearSeparators(posts).map((item) =>
    isYearSeparator(item) ? item : toPostPreview(item),
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <div className="flex flex-col items-start justify-center max-w-3xl mx-auto mb-16 w-full">
        <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white flex self-center w-full items-center">
          Blog
          <span className="ml-auto inline-block text-sm font-medium">
            {postsLength} {postsLength === 1 ? 'article' : 'articles'}
          </span>
        </h1>
        <p className="mb-4 text-gray-600 dark:text-gray-400">
          Guides and deep dives on JavaScript, TypeScript, React, and Next.js —
          from practical patterns to production pitfalls.{' '}
          <Link
            href="/feed.xml"
            // A Link in view is prefetched as a page, and this one is a file.
            prefetch={false}
            className="inline-flex items-center gap-1 text-gray-900 dark:text-white underline decoration-gray-300 decoration-1 underline-offset-[3px] hover:decoration-gray-500 dark:decoration-gray-600 dark:hover:decoration-gray-400 transition-[text-decoration-color] duration-150 ease-out-expo"
          >
            <Rss size={14} aria-hidden="true" />
            RSS
          </Link>
        </p>
        <BlogSearch items={items}>
          <Categories categories={categories} />
          <h2 className="mt-8 mb-4 text-2xl font-bold tracking-tight text-black md:text-4xl dark:text-white">
            Articles
          </h2>
        </BlogSearch>
      </div>
    </>
  );
}
