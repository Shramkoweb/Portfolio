import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import matter from 'gray-matter';
import readingTime from 'reading-time';

import type { Post, PostMetadata } from '@/lib/types';
import { extractMarkdownSlug } from '@/lib/utils';

const POSTS_DIRECTORY = join(process.cwd(), '_posts');

async function readPostFile(slug: string) {
  const fullPath = join(POSTS_DIRECTORY, `${slug}.md`);
  const fileContents = await readFile(fullPath, 'utf8');
  const matterResult = matter(fileContents);

  if (!matterResult || !matterResult.data) {
    throw new Error(`Invalid markdown format for slug: ${slug}`);
  }

  return matterResult;
}

function buildPostMetadata(
  slug: string,
  matterResult: matter.GrayMatterFile<string>,
): PostMetadata {
  const {
    data: {
      heading,
      title,
      description,
      categories,
      featured,
      keywords,
      createDate,
      updateDate,
    },
    content,
  } = matterResult;

  const { text } = readingTime(content);

  return {
    data: {
      heading,
      slug,
      featured,
      keywords,
      title,
      categories,
      description,
      readTime: text,
      createDate: new Date(createDate).getTime(),
      updateDate: updateDate ? new Date(updateDate).getTime() : null,
    },
  };
}

async function getPostMetadataBySlug(slug: string): Promise<PostMetadata> {
  const matterResult = await readPostFile(slug);
  return buildPostMetadata(slug, matterResult);
}

export async function getPostBySlug(slug?: string): Promise<Post> {
  if (!slug) {
    throw new Error('getPostBySlug: slug is required');
  }

  try {
    const matterResult = await readPostFile(slug);
    const { data } = buildPostMetadata(slug, matterResult);

    return { data, content: matterResult.content };
  } catch (err) {
    throw new Error(String(err), { cause: err });
  }
}

export async function getPostSlugs(): Promise<string[]> {
  const fileNames = await readdir(POSTS_DIRECTORY);

  return fileNames
    .filter((fileName) => fileName.endsWith('.md'))
    .map(extractMarkdownSlug);
}

export async function getPostsMetadata(): Promise<PostMetadata[]> {
  const slugs = await getPostSlugs();

  return Promise.all(slugs.map(getPostMetadataBySlug));
}

export function filterPostsByCategory(
  posts: Post[] | PostMetadata[],
  category: string,
): Post[] | PostMetadata[] {
  return posts.filter((post) =>
    post.data.categories.some(
      (element) => element.toLowerCase() === category.toLowerCase(),
    ),
  );
}
