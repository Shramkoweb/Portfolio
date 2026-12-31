import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { parseFrontmatter } from '@/lib/frontmatter';
import type { Snippet, SnippetMetadata } from '@/lib/types';
import { extractMarkdownSlug } from '@/lib/utils';

const SNIPPETS_DIRECTORY = join(process.cwd(), '_snippets');

export async function getSnippetBySlug(slug?: string): Promise<Snippet> {
  if (!slug) {
    throw new Error('getPostBySlug: slug is required');
  }

  try {
    const fullPath = join(SNIPPETS_DIRECTORY, `${slug}.md`);
    const fileContents = await readFile(fullPath, 'utf8');

    const {
      data: { title, heading, description, createDate, updateDate, keywords },
      content,
    } = parseFrontmatter(fileContents);

    return {
      data: {
        slug,
        title,
        heading,
        description,
        keywords,
        createDate: new Date(createDate).getTime(),
        updateDate: updateDate ? new Date(updateDate).getTime() : null,
      },
      content,
    };
  } catch (err) {
    throw new Error(String(err), { cause: err });
  }
}

export async function getSnippetSlugs(): Promise<string[]> {
  const fileNames = await readdir(SNIPPETS_DIRECTORY);

  return fileNames
    .filter((fileName) => fileName.endsWith('.md'))
    .map(extractMarkdownSlug);
}

async function getSnippetMetadataBySlug(
  slug: string,
): Promise<SnippetMetadata> {
  const { data } = await getSnippetBySlug(slug);
  return { data };
}

export async function getSnippetsMetadata(): Promise<SnippetMetadata[]> {
  const slugs = await getSnippetSlugs();

  return Promise.all(slugs.map(getSnippetMetadataBySlug));
}
