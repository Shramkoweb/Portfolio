import type { Metadata } from 'next';

import { SITE_URL } from '@/lib/constants';

export interface SocialImage {
  url: string;
  width: number;
  height: number;
  alt: string;
  type: string;
}

export const SITE_IMAGE: SocialImage = {
  url: `${SITE_URL}/static/images/twittersite.png`,
  width: 2048,
  height: 1170,
  alt: 'Next.js, TypeScript and React — @shramkoweb',
  type: 'image/png',
};

export function getSocialImage(title: string): SocialImage {
  return {
    url: `${SITE_URL}/og?title=${encodeURIComponent(title)}`,
    width: 1200,
    height: 630,
    alt: title,
    type: 'image/png',
  };
}

interface ArticleDetails {
  publishedTime: number;
  modifiedTime: number | null;
  tags?: string[];
}

interface PageMetadata {
  title: string;
  description: string;
  /** Site-relative path, e.g. `/blog`. Omit only where the URL is unknown (404). */
  path?: string;
  socialTitle?: string;
  socialDescription?: string;
  image?: SocialImage;
  keywords?: string;
  robots?: string;
  /** The page has a Markdown twin at `${path}.md`. */
  markdown?: boolean;
  article?: ArticleDetails;
}

// Nested metadata fields replace their parent's instead of merging, so every
// page states the whole set through this builder rather than inheriting part
// of it from the root layout.
export function buildMetadata({
  title,
  description,
  path,
  socialTitle = title,
  socialDescription = description,
  image = getSocialImage(socialTitle),
  keywords,
  robots = 'follow, index',
  markdown = false,
  article,
}: PageMetadata): Metadata {
  // The home page is `${SITE_URL}/`; every other path has no trailing slash.
  const url = path === undefined ? undefined : `${SITE_URL}${path}`;

  return {
    title,
    description,
    keywords,
    robots,
    alternates: url
      ? {
          canonical: url,
          ...(markdown && { types: { 'text/markdown': `${url}.md` } }),
        }
      : undefined,
    openGraph: {
      title: socialTitle,
      description: socialDescription,
      url,
      siteName: 'Serhii Shramko',
      locale: 'en_US',
      images: [image],
      ...(article
        ? {
            type: 'article',
            publishedTime: new Date(article.publishedTime).toISOString(),
            ...(article.modifiedTime && {
              modifiedTime: new Date(article.modifiedTime).toISOString(),
            }),
            section: 'Technology',
            authors: [SITE_URL],
            tags: article.tags,
          }
        : { type: 'website' }),
    },
    twitter: {
      card: 'summary_large_image',
      creator: '@shramkoweb',
      site: '@shramkoweb',
      title: socialTitle,
      description: socialDescription,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}
