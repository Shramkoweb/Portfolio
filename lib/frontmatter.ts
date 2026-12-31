import { parse } from 'yaml';

import type { PostCategory } from '@/lib/types';

type Frontmatter = {
  title: string;
  heading: string;
  description: string;
  keywords: string[];
  categories: PostCategory[];
  featured: boolean;
  createDate: string;
  updateDate?: string | null;
};

const FRONTMATTER = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$(?![\s\S]))/m;

export function parseFrontmatter(source: string) {
  const match = FRONTMATTER.exec(source);
  if (!match) throw new Error('Missing frontmatter');

  return {
    data: (parse(match[1]!) ?? {}) as Frontmatter,
    content: source.slice(match[0].length),
  };
}
