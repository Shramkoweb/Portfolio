'use client';

import { type PropsWithChildren, useEffect, useState } from 'react';

import { BlogPostPreview } from '@/components/blog-post-preview';
import { NoResults } from '@/components/no-results';
import { SearchInput } from '@/components/search-input';
import { YearSeparator } from '@/components/year-separator';
import {
  filterByHeading,
  isYearSeparator,
  type PostPreview,
  type YearSeparator as YearSeparatorItem,
} from '@/lib/posts/utils';
import { useViewCounts } from '@/lib/views';

interface PostListProps {
  items: (PostPreview | YearSeparatorItem)[];
}

function PostList({ items }: PostListProps) {
  const { getViews } = useViewCounts();

  return (
    <ul className="w-full">
      {items.map((item) =>
        isYearSeparator(item) ? (
          <li key={`year-${item.year}`} className="mb-8">
            <YearSeparator year={item.year} />
          </li>
        ) : (
          <li key={item.data.slug} className="mb-8 last:mb-0">
            <BlogPostPreview
              slug={item.data.slug}
              heading={item.data.heading}
              excerpt={item.data.description}
              views={getViews(item.data.slug)}
            />
          </li>
        ),
      )}
    </ul>
  );
}

/** `children` is the server-rendered block between the input and the list. */
export function BlogSearch({
  items,
  children,
}: PropsWithChildren<PostListProps>) {
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearchValue, setDebouncedSearchValue] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchValue(searchValue);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchValue]);

  const isSearching = debouncedSearchValue.length > 0;
  const visibleItems = isSearching
    ? items.filter(
        (item) =>
          !isYearSeparator(item) && filterByHeading(item, debouncedSearchValue),
      )
    : items;

  return (
    <>
      <SearchInput value={searchValue} onChange={setSearchValue} />
      {children}
      {isSearching && !visibleItems.length ? (
        <NoResults searchValue={searchValue} />
      ) : (
        <PostList items={visibleItems} />
      )}
    </>
  );
}

interface CategorySearchProps {
  posts: PostPreview[];
}

/** `children` is the server-rendered block between the input and the list. */
export function CategorySearch({
  posts,
  children,
}: PropsWithChildren<CategorySearchProps>) {
  const [searchValue, setSearchValue] = useState('');
  const filteredPosts = posts.filter((post) =>
    filterByHeading(post, searchValue),
  );

  return (
    <>
      <SearchInput onChange={setSearchValue} />
      {children}
      {!filteredPosts.length ? (
        <NoResults searchValue={searchValue} />
      ) : (
        <PostList items={filteredPosts} />
      )}
    </>
  );
}
