import type { Metadata } from 'next';

import { Categories } from '@/components/categories';
import { JsonLd } from '@/components/json-ld';
import { CategorySearch } from '@/components/post-search';
import { filterPostsByCategory, getPostsMetadata } from '@/lib/posts/api';
import {
  getCategories,
  sortByBirthtime,
  toPostPreview,
} from '@/lib/posts/utils';
import { generateBreadcrumbSchema } from '@/lib/schema';
import { buildMetadata } from '@/lib/seo';
import type { PostCategory, PostMetadata } from '@/lib/types';
import { categoryToSeoData, formatCategoryName } from '@/lib/utils';

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const categories = getCategories(await getPostsMetadata());

  return categories.map((category) => ({ category: category.toLowerCase() }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const seo = categoryToSeoData[category as PostCategory];

  return buildMetadata({
    title: `${seo.title} | Serhii Shramko`,
    description: seo.description,
    path: `/blog/category/${category}`,
    socialTitle: seo.title,
    keywords: seo.keywords,
  });
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const allPosts = await getPostsMetadata();
  const categories = getCategories(allPosts);
  const posts = (
    filterPostsByCategory(allPosts, category) as PostMetadata[]
  ).sort(sortByBirthtime);
  const postsLength = posts.length;
  // The URL is lowercase; the heading keeps the casing of the frontmatter.
  const displayCategory = formatCategoryName(
    categories.find((item) => item.toLowerCase() === category)!,
  );

  return (
    <>
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: 'Home', url: 'https://shramko.dev/' },
          { name: 'Blog', url: 'https://shramko.dev/blog' },
          {
            name: displayCategory,
            url: `https://shramko.dev/blog/category/${category}`,
          },
        ])}
      />
      <div className="flex flex-col items-start justify-center max-w-3xl mx-auto mb-16 w-full">
        <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white flex self-center w-full items-center">
          {displayCategory}
          <span className="ml-auto inline-block text-sm">
            {postsLength} {postsLength === 1 ? 'article' : 'articles'}
          </span>
        </h1>
        <div className="mb-4 text-gray-600 dark:text-gray-400">
          <p>{categoryToSeoData[category as PostCategory].description}</p>
        </div>
        <CategorySearch posts={posts.map(toPostPreview)}>
          <Categories categories={categories} />
          <h2 className="mt-8 mb-4 text-2xl font-bold tracking-tight text-black md:text-4xl dark:text-white">
            Articles
          </h2>
        </CategorySearch>
      </div>
    </>
  );
}
