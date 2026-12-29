import { SITE_URL, type StoreRating } from '@/lib/constants';
import { getSocialImage } from '@/lib/seo';
import type { BaseFrontmatter } from '@/lib/types';
const AUTHOR_ID = `${SITE_URL}/#person`;

const author = {
  '@type': 'Person' as const,
  '@id': AUTHOR_ID,
  name: 'Serhii Shramko',
  url: `${SITE_URL}/about`,
};

// Blocks a `</script>` breakout from the ld+json tag. Not sufficient for
// inlining into a JS bundle — that also needs U+2028/U+2029 escaped.
export function serializeJsonLd(schema: unknown): string {
  const json: string | undefined = JSON.stringify(schema);

  if (json === undefined) return 'null';

  return json.replace(/</g, '\\u003c');
}

function toIsoDate(value?: number | null): string | null {
  if (value == null) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function generateBlogPostingSchema(
  post: BaseFrontmatter & { categories?: string[] },
) {
  const datePublished = toIsoDate(post.createDate);

  if (!datePublished) {
    throw new Error(`Invalid createDate for blog post "${post.slug}"`);
  }

  const dateModified = toIsoDate(post.updateDate);

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${SITE_URL}/blog/${post.slug}/#article`,
    headline: post.heading,
    description: post.description,
    url: `${SITE_URL}/blog/${post.slug}`,
    datePublished,
    ...(dateModified && { dateModified }),
    author,
    publisher: author,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/blog/${post.slug}`,
    },
    image: getSocialImage(post.heading).url,
    keywords: post.keywords,
    articleSection: post.categories?.[0] ?? 'Technology',
    inLanguage: 'en',
  };
}

export function generateTechArticleSchema(
  snippet: BaseFrontmatter & { programmingLanguage?: string },
  proficiencyLevel: 'Beginner' | 'Expert' = 'Beginner',
) {
  const datePublished = toIsoDate(snippet.createDate);

  if (!datePublished) {
    throw new Error(`Invalid createDate for snippet "${snippet.slug}"`);
  }

  const dateModified = toIsoDate(snippet.updateDate);

  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    '@id': `${SITE_URL}/snippets/${snippet.slug}/#article`,
    headline: snippet.heading,
    description: snippet.description,
    url: `${SITE_URL}/snippets/${snippet.slug}`,
    datePublished,
    ...(dateModified && { dateModified }),
    author,
    publisher: author,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/snippets/${snippet.slug}`,
    },
    image: getSocialImage(snippet.heading).url,
    keywords: snippet.keywords,
    inLanguage: 'en',
    proficiencyLevel,
    about: {
      '@type': 'SoftwareSourceCode',
      programmingLanguage: snippet.programmingLanguage ?? 'JavaScript',
    },
  };
}

export function generateGuideSchema(guide: {
  path: string;
  heading: string;
  description: string;
  createDate: number;
  updateDate?: number | null;
  keywords: string[];
}) {
  const datePublished = toIsoDate(guide.createDate);

  if (!datePublished) {
    throw new Error(`Invalid createDate for guide "${guide.path}"`);
  }

  const dateModified = toIsoDate(guide.updateDate);

  const url = `${SITE_URL}${guide.path}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    '@id': `${url}/#article`,
    headline: guide.heading,
    description: guide.description,
    url,
    datePublished,
    ...(dateModified && { dateModified }),
    author,
    publisher: author,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    image: getSocialImage(guide.heading).url,
    keywords: guide.keywords,
    inLanguage: 'en',
  };
}

export function generateBreadcrumbSchema(
  items: Array<{ name: string; url: string }>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function generateWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: 'Serhii Shramko',
    description:
      'Senior Software Engineer sharing guides on JavaScript, TypeScript, React, and Next.js.',
    author,
    inLanguage: 'en',
  };
}

export function generateAggregateRatingSchema(rating: StoreRating) {
  return {
    '@type': 'AggregateRating',
    ratingValue: rating.ratingValue.toFixed(1),
    ratingCount: rating.ratingCount,
    bestRating: '5',
    worstRating: '1',
  };
}
