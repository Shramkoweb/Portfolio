import { getPostsMetadata } from '@/lib/posts/api';
import { getCategories, sortByBirthtime } from '@/lib/posts/utils';

export async function getBlogPosts() {
  const posts = await getPostsMetadata();
  // Before the sort, which would change the order they are listed in.
  const categories = getCategories(posts);
  posts.sort(sortByBirthtime);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': 'https://shramko.dev/blog/#blog',
    name: "Serhii Shramko's Blog",
    url: 'https://shramko.dev/blog',
    description:
      'A blog featuring articles on tech topics, including TypeScript, Astro.js, React, and more.',
    inLanguage: 'en',
    publisher: {
      '@type': 'Person',
      '@id': 'https://shramko.dev/#person',
      name: 'Serhii Shramko',
      url: 'https://shramko.dev/about',
    },
    blogPost: posts.slice(0, 25).map((post) => ({
      '@type': 'BlogPosting',
      headline: post.data.heading,
      description: post.data.description,
      url: `https://shramko.dev/blog/${post.data.slug}`,
      author: {
        '@type': 'Person',
        '@id': 'https://shramko.dev/#person',
        name: 'Serhii Shramko',
      },
    })),
  };

  return { posts, categories, jsonLd };
}
