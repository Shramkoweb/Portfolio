import { render, screen } from '@testing-library/react';

import HomePage from '@/app/page';
import { getPostsMetadata } from '@/lib/posts/api';
import { getHomePosts } from '@/lib/posts/home';
import { PostCategory, type PostMetadata } from '@/lib/types';

jest.mock('@/lib/posts/api');
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/lib/views', () => ({
  ...jest.requireActual('@/lib/views'),
  useViewCounts: () => ({ getViews: () => 0, isLoading: false }),
}));

const createPost = (
  slug: string,
  overrides: Partial<PostMetadata['data']> = {},
): PostMetadata => ({
  data: {
    slug,
    title: `${slug} title`,
    heading: `${slug} heading`,
    description: `${slug} description`,
    readTime: '1 min read',
    featured: false,
    categories: [PostCategory.JS],
    keywords: [],
    createDate: 0,
    updateDate: null,
    ...overrides,
  },
});

const POSTS = [
  createPost('featured', { featured: true }),
  createPost('series-1', {
    categories: [PostCategory.AdvancedReact],
    createDate: 1,
  }),
  createPost('series-2', {
    categories: [PostCategory.AdvancedReact],
    createDate: 2,
  }),
  createPost('latest', { createDate: Date.now() }),
];

const card = (slug: string, isNew = false) => ({
  slug,
  heading: `${slug} heading`,
  classNames: expect.any(String),
  isNew,
});

describe('Home page', () => {
  beforeEach(() => {
    jest.mocked(getPostsMetadata).mockResolvedValue(POSTS);
  });

  test('passes only what a card shows to the client', async () => {
    expect(await getHomePosts()).toEqual({
      featuredPosts: [card('featured')],
      otherPosts: [card('latest', true)],
      advancedReactPosts: [card('series-2'), card('series-1')],
    });
  });

  test('links every post by its heading', async () => {
    render(await HomePage());

    for (const slug of ['featured', 'latest', 'series-1', 'series-2']) {
      expect(
        screen.getByRole('link', { name: new RegExp(`${slug} heading`) }),
      ).toHaveAttribute('href', `/blog/${slug}`);
    }
  });
});
