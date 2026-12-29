'use client';

import { BlogPostSquarePreview } from '@/components/blog-post-square-preview';
import type { PostLink } from '@/lib/posts/utils';
import { useViewCounts } from '@/lib/views';

export interface PostCard extends PostLink {
  classNames: string;
  isNew: boolean;
}

export function PostGrid({ posts }: { posts: PostCard[] }) {
  const { getViews, isLoading } = useViewCounts();

  return (
    <div className="grid w-full auto-rows-fr gap-6 md:grid-cols-3">
      {posts.map((post) => (
        <BlogPostSquarePreview
          heading={post.heading}
          slug={post.slug}
          classNames={post.classNames}
          views={getViews(post.slug)}
          isLoading={isLoading}
          isNew={post.isNew}
          key={post.slug}
        />
      ))}
    </div>
  );
}
