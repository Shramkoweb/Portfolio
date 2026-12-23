import { render, screen } from '@testing-library/react';

import { getPostsMetadata } from '@/lib/posts/api';
import { PostCategory, PostMetadata } from '@/lib/types';
import IndexPage, { getStaticProps } from '@/pages/index';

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

const toLink = (slug: string) => ({ slug, heading: `${slug} heading` });

const PROPS = {
  featuredPosts: [toLink('featured')],
  otherPosts: [toLink('latest')],
  advancedReactPosts: [toLink('series-2'), toLink('series-1')],
  newSlugs: ['latest'],
};

describe('Home page', () => {
  test('passes only the slug and heading of each post to the client', async () => {
    jest.mocked(getPostsMetadata).mockResolvedValue(POSTS);

    expect(await getStaticProps()).toEqual({
      props: PROPS,
      revalidate: 86_400,
    });
  });

  test('links every post by its heading', () => {
    render(<IndexPage {...PROPS} />);

    for (const slug of ['featured', 'latest', 'series-1', 'series-2']) {
      expect(
        screen.getByRole('link', { name: new RegExp(`${slug} heading`) }),
      ).toHaveAttribute('href', `/blog/${slug}`);
    }
  });
});
