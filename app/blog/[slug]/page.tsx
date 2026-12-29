import type { Metadata } from 'next';

import { ArticleDates } from '@/components/article-dates';
import { ArticleReactions } from '@/components/article-reactions';
import { JsonLd } from '@/components/json-ld';
import { MDXComponents } from '@/components/mdx-components/mdx-components';
import { SeriesLabel, SeriesNav } from '@/components/series-nav';
import { FacebookShare } from '@/components/share-button/facebook-share';
import { LinkedInShare } from '@/components/share-button/linkedin-share';
import { TelegramShare } from '@/components/share-button/telegram-share';
import { TwitterShare } from '@/components/share-button/twitter-share';
import { TableOfContent } from '@/components/table-of-content';
import { Tag } from '@/components/tag';
import { ViewCounter } from '@/components/view-counter';
import { getPostBySlug, getPostSlugs, getPostsMetadata } from '@/lib/posts/api';
import { filterByAdvanceReact, getSeriesPosition } from '@/lib/posts/utils';
import {
  generateBlogPostingSchema,
  generateBreadcrumbSchema,
} from '@/lib/schema';
import { compileMDX } from '@/lib/scripts/compiler';
import { buildMetadata, getSocialImage } from '@/lib/seo';

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = await getPostSlugs();

  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await getPostBySlug(slug);

  return buildMetadata({
    title: data.title,
    description: data.description,
    path: `/blog/${slug}`,
    image: getSocialImage(data.heading),
    keywords: data.keywords.join(', '),
    markdown: true,
    article: {
      publishedTime: data.createDate,
      modifiedTime: data.updateDate,
      tags: data.categories,
    },
  });
}

function ShareItems() {
  return (
    <>
      <li>
        <TwitterShare />
      </li>
      <li>
        <LinkedInShare />
      </li>
      <li>
        <FacebookShare />
      </li>
      <li>
        <TelegramShare />
      </li>
    </>
  );
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const { data, content: source } = await getPostBySlug(slug);
  const { heading, updateDate, readTime, createDate, categories } = data;
  const { content, shikiCSS, headings } = await compileMDX(
    source,
    MDXComponents,
  );
  // Only series posts pay for reading every post's frontmatter.
  const series = filterByAdvanceReact({ data })
    ? getSeriesPosition(await getPostsMetadata(), slug)
    : null;

  return (
    <>
      {shikiCSS && <style dangerouslySetInnerHTML={{ __html: shikiCSS }} />}
      <JsonLd data={generateBlogPostingSchema(data)} />
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: 'Home', url: 'https://shramko.dev/' },
          { name: 'Blog', url: 'https://shramko.dev/blog' },
          { name: heading, url: `https://shramko.dev/blog/${slug}` },
        ])}
      />
      <article className="relative mx-auto mb-16 flex w-full max-w-3xl">
        <div className="hidden shrink-0 lg:block lg:w-11">
          <aside className="share hidden flex-col items-center justify-center text-gray-600 lg:flex dark:text-gray-400">
            <ul className="flex min-h-37 flex-col gap-2">
              <ArticleReactions slug={slug} />
            </ul>
            <div className="my-4 w-8 border-t border-gray-300 dark:border-gray-700" />
            <ul className="flex flex-col gap-2">
              <ShareItems />
            </ul>
          </aside>
        </div>

        <section className="w-full lg:-ml-11">
          {series && <SeriesLabel series={series} />}
          <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white">
            {heading}
          </h1>
          <TableOfContent headings={headings} />
          <ul className="mt-4 mb-4 flex flex-wrap gap-2 text-sm">
            {categories.map((category) => (
              <li key={category}>
                <Tag
                  variant="inline"
                  label={`#${category.toLowerCase()}`}
                  href={`/blog/category/${category.toLowerCase()}`}
                />
              </li>
            ))}
          </ul>
          <div className="mt-2 flex w-full flex-col items-start justify-between md:flex-row">
            <div className="flex flex-col items-start">
              <ArticleDates createDate={createDate} updateDate={updateDate} />
            </div>
            <p className="mt-2 min-w-32 text-xs text-gray-600 md:mt-0 dark:text-gray-400">
              {readTime}
              <ViewCounter key={slug} slug={slug} />
            </p>
          </div>
          <div className="prose mt-4 w-full max-w-none dark:prose-dark">
            {content}
          </div>
          {series && <SeriesNav series={series} />}

          <div className="mt-16 flex items-center text-gray-600 lg:hidden dark:text-gray-400">
            <p>Share it:</p>
            <ul className="flex gap-2">
              <ShareItems />
            </ul>
          </div>
        </section>
      </article>
    </>
  );
}
