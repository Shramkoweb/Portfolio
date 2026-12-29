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
      <article className="flex flex-col justify-center items-start max-w-3xl mx-auto mb-16 w-full">
        <div className="flex justify-between w-full mb-8">
          <div>
            <h1 className="font-bold text-3xl md:text-5xl tracking-tight mb-4 text-black dark:text-white">
              {heading}
            </h1>
            <ArticleDates createDate={createDate} updateDate={updateDate} />
          </div>
        </div>
        <div className="prose dark:prose-dark w-full max-w-none">{content}</div>
      </article>
    </>
  );
}
