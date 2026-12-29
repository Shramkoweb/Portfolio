import type { PostCard } from '@/components/post-grid';
import { getPostsMetadata } from '@/lib/posts/api';
import {
  filterByFeatured,
  filterByNotFeatured,
  getAdvancedReactSeries,
  isNewPost,
  sortByBirthtime,
} from '@/lib/posts/utils';
import type { PostMetadata } from '@/lib/types';
import { generateGradient } from '@/lib/utils';

const PLAIN_CARD =
  'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800';

// Only what a card shows crosses to the client, not the whole frontmatter.
function toCard(post: PostMetadata, classNames?: string): PostCard {
  const { slug, heading } = post.data;

  return {
    slug,
    heading,
    classNames: classNames ?? generateGradient(slug),
    // Decided on the server: a browser clock past the window would disagree
    // with the prerendered badge.
    isNew: isNewPost(post),
  };
}

export async function getHomePosts() {
  const posts = await getPostsMetadata();

  return {
    featuredPosts: posts
      .filter(filterByFeatured)
      .sort(sortByBirthtime)
      .map((post) => toCard(post)),
    advancedReactPosts: getAdvancedReactSeries(posts)
      .reverse()
      .map((post) => toCard(post)),
    otherPosts: posts
      .filter(filterByNotFeatured)
      .sort(sortByBirthtime)
      .slice(0, 3)
      .map((post) => toCard(post, PLAIN_CARD)),
  };
}
