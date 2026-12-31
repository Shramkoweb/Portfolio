import { readdir, readFile } from 'node:fs/promises';

import {
  filterPostsByCategory,
  getPostBySlug,
  getPostsMetadata,
  getPostSlugs,
} from '@/lib/posts/api';
import { type Post, PostCategory } from '@/lib/types';

const mockPosts: Post[] = [
  {
    data: {
      title: 'Test Post 1',
      description: 'Test description 1',
      categories: [PostCategory.TS, PostCategory.JS],
      slug: 'test-post-1',
      heading: 'Test Heading 1',
      readTime: '3 min read',
      createDate: 1234567890000,
      updateDate: 1234567890000,
      featured: true,
      keywords: ['typescript', 'javascript'],
    },
    content: 'Test content 1',
  },
  {
    data: {
      title: 'Test Post 2',
      description: 'Test description 2',
      categories: [PostCategory.JS],
      slug: 'test-post-2',
      heading: 'Test Heading 2',
      readTime: '2 min read',
      createDate: 1234567890000,
      updateDate: 1234567890000,
      featured: false,
      keywords: ['javascript'],
    },
    content: 'Test content 2',
  },
];

jest.mock('node:fs/promises', () => ({
  readFile: jest.fn(),
  readdir: jest.fn(),
}));

function markdown({
  body = 'Test content',
  dates = 'createDate: 2024-01-01\nupdateDate: 2024-01-01',
} = {}) {
  return `---
heading: Test Heading
title: Test Title
description: Test Description
categories: [JS]
featured: false
keywords: [test]
${dates}
---

${body}
`;
}

describe('Posts API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPostBySlug', () => {
    it('should throw error if slug is not provided', async () => {
      await expect(getPostBySlug()).rejects.toThrow(
        'getPostBySlug: slug is required',
      );
    });

    it('should return post data for valid slug', async () => {
      (readFile as jest.Mock).mockResolvedValueOnce(markdown());

      const post = await getPostBySlug('test-post');

      expect(post).toHaveProperty('data');
      expect(post).toHaveProperty('content');
      expect(post.data).toHaveProperty('slug', 'test-post');
      expect(post.data).toHaveProperty('readTime', '1 min read');
    });

    it.each([
      [200, '1 min read'],
      [202, '2 min read'],
      [601, '3 min read'],
    ])('reads %i words in %s', async (words, readTime) => {
      (readFile as jest.Mock).mockResolvedValueOnce(
        markdown({ body: 'word\n'.repeat(words) }),
      );

      const post = await getPostBySlug('test-post');

      expect(post.data.readTime).toBe(readTime);
    });

    it('should throw error for invalid file read', async () => {
      (readFile as jest.Mock).mockRejectedValueOnce(
        new Error('File not found'),
      );

      await expect(getPostBySlug('invalid-post')).rejects.toThrow(
        'File not found',
      );
    });
  });

  describe('getPostSlugs', () => {
    it('should return array of slugs', async () => {
      (readdir as jest.Mock).mockResolvedValueOnce(['post-1.md', 'post-2.md']);

      const slugs = await getPostSlugs();

      expect(slugs).toEqual(['post-1', 'post-2']);
    });
  });

  describe('filterPostsByCategory', () => {
    it('should handle empty posts array', () => {
      const result = filterPostsByCategory([], PostCategory.JS);
      expect(result).toHaveLength(0);
    });

    it('should handle case insensitive category matching', () => {
      const result = filterPostsByCategory(
        mockPosts,
        PostCategory.JS.toLowerCase(),
      );
      expect(result).toHaveLength(2);
    });
  });

  describe('getPostBySlug — buildPostMetadata edge cases', () => {
    it('preserves milliseconds', async () => {
      (readFile as jest.Mock).mockResolvedValueOnce(
        markdown({
          dates:
            'createDate: 2024-01-01T12:00:00.973Z\nupdateDate: 2024-02-01T12:00:00.123Z',
        }),
      );

      const post = await getPostBySlug('with-yaml-dates');

      expect(post.data.createDate).toBe(Date.parse('2024-01-01T12:00:00.973Z'));
      expect(post.data.updateDate).toBe(Date.parse('2024-02-01T12:00:00.123Z'));
    });

    it('should set updateDate to null when frontmatter omits it', async () => {
      (readFile as jest.Mock).mockResolvedValueOnce(
        markdown({ dates: 'createDate: 2024-01-01' }),
      );

      const post = await getPostBySlug('no-update');

      expect(post.data.updateDate).toBeNull();
    });

    it('should parse createDate string into a numeric timestamp', async () => {
      (readFile as jest.Mock).mockResolvedValueOnce(markdown());

      const post = await getPostBySlug('with-dates');

      expect(typeof post.data.createDate).toBe('number');
      expect(post.data.createDate).toBe(Date.parse('2024-01-01'));
    });

    it('should wrap underlying read errors with a cause', async () => {
      const original = new Error('ENOENT');
      (readFile as jest.Mock).mockRejectedValueOnce(original);

      await expect(getPostBySlug('missing')).rejects.toMatchObject({
        cause: original,
      });
    });

    it('should throw when the file has no frontmatter', async () => {
      (readFile as jest.Mock).mockResolvedValueOnce('garbage');

      await expect(getPostBySlug('broken')).rejects.toThrow(
        'Missing frontmatter',
      );
    });
  });

  describe('getPostsMetadata', () => {
    it('should return metadata-only entries (no content field)', async () => {
      (readdir as jest.Mock).mockResolvedValueOnce(['a.md', 'b.md']);
      (readFile as jest.Mock).mockResolvedValue(markdown());

      const metas = await getPostsMetadata();

      expect(metas).toHaveLength(2);
      metas.forEach((meta) => {
        expect(meta).not.toHaveProperty('content');
        expect(meta.data).toHaveProperty('slug');
      });
    });

    it('should ignore non-markdown files', async () => {
      (readdir as jest.Mock).mockResolvedValueOnce([
        'post.md',
        'image.png',
        'notes.txt',
      ]);
      (readFile as jest.Mock).mockResolvedValueOnce(markdown());

      const metas = await getPostsMetadata();

      expect(metas).toHaveLength(1);
      expect(metas[0]!.data.slug).toBe('post');
    });
  });

  describe('getPostSlugs', () => {
    it('should ignore non-markdown files', async () => {
      (readdir as jest.Mock).mockResolvedValueOnce([
        'one.md',
        '.DS_Store',
        'image.png',
        'two.md',
      ]);

      const slugs = await getPostSlugs();

      expect(slugs).toEqual(['one', 'two']);
    });
  });
});
