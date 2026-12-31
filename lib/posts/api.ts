import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { parseFrontmatter } from '@/lib/frontmatter';
import type { Post, PostMetadata } from '@/lib/types';
import { extractMarkdownSlug } from '@/lib/utils';

const POSTS_DIRECTORY = join(process.cwd(), '_posts');
const WORDS_PER_MINUTE = 200;

function readTime(content: string) {
  const words = content.split(/\s+/).filter(Boolean).length;
  const minutes = Number((words / WORDS_PER_MINUTE).toFixed(2));
  return `${Math.ceil(minutes)} min read`;
}

async function readPostFile(slug: string) {
  const fullPath = join(POSTS_DIRECTORY, `${slug}.md`);
  const fileContents = await readFile(fullPath, 'utf8');

  return parseFrontmatter(fileContents);
}

function buildPostMetadata(
  slug: string,
  file: ReturnType<typeof parseFrontmatter>,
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
  } = file;

  return {
    data: {
      heading,
      slug,
      featured,
      keywords,
      title,
      categories,
      description,
      readTime: readTime(content),
      createDate: new Date(createDate).getTime(),
      updateDate: updateDate ? new Date(updateDate).getTime() : null,
    },
  };
}

async function getPostMetadataBySlug(slug: string): Promise<PostMetadata> {
  return buildPostMetadata(slug, await readPostFile(slug));
}

export async function getPostBySlug(slug?: string): Promise<Post> {
  if (!slug) {
    throw new Error('getPostBySlug: slug is required');
  }

  try {
    const file = await readPostFile(slug);
    const { data } = buildPostMetadata(slug, file);

    return { data, content: file.content };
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
