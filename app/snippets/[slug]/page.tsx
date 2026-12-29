import type { Metadata } from 'next';

import { ArticleDates } from '@/components/article-dates';
import { JsonLd } from '@/components/json-ld';
import { MDXComponents } from '@/components/mdx-components/mdx-components';
import { ViewTracker } from '@/components/view-tracker';
import {
  generateBreadcrumbSchema,
  generateTechArticleSchema,
} from '@/lib/schema';
import { compileMDX } from '@/lib/scripts/compiler';
import { buildMetadata, getSocialImage } from '@/lib/seo';
import { getSnippetBySlug, getSnippetSlugs } from '@/lib/snippets/api';

interface SnippetPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = await getSnippetSlugs();

  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: SnippetPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { data } = await getSnippetBySlug(slug);

  return buildMetadata({
    title: data.title,
    description: data.description,
    path: `/snippets/${slug}`,
    image: getSocialImage(data.heading),
    keywords: data.keywords.join(', '),
    markdown: true,
    article: {
      publishedTime: data.createDate,
      modifiedTime: data.updateDate,
    },
  });
}

export default async function SnippetPage({ params }: SnippetPageProps) {
  const { slug } = await params;
  const { data, content: source } = await getSnippetBySlug(slug);
  const { heading, createDate, updateDate } = data;
  const { content, shikiCSS } = await compileMDX(source, MDXComponents);

  return (
    <>
      <ViewTracker slug={slug} />
      {shikiCSS && <style dangerouslySetInnerHTML={{ __html: shikiCSS }} />}
      <JsonLd data={generateTechArticleSchema(data)} />
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: 'Home', url: 'https://shramko.dev/' },
          { name: 'Snippets', url: 'https://shramko.dev/snippets' },
          { name: heading, url: `https://shramko.dev/snippets/${slug}` },
        ])}
      />
      <article className="mx-auto mb-16 flex w-full max-w-3xl flex-col items-start justify-center">
        <div className="mb-8 flex w-full justify-between">
          <div>
            <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white">
              {heading}
            </h1>
            <ArticleDates createDate={createDate} updateDate={updateDate} />
          </div>
        </div>
        <div className="prose w-full max-w-none dark:prose-dark">{content}</div>
      </article>
    </>
  );
}
