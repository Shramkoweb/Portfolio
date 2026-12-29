import clsx from 'clsx';
import { Eye } from 'lucide-react';

import { Badge } from '@/components/badge';
import { Link } from '@/components/link';
import { formatViewCount } from '@/lib/views';

interface BlogPostPreviewProps {
  heading: string;
  slug: string;
  classNames: string;
  views?: number;
  isLoading?: boolean;
  isNew?: boolean;
}

export function BlogPostSquarePreview(props: BlogPostPreviewProps) {
  const {
    heading,
    slug,
    classNames,
    views,
    isLoading = false,
    isNew = false,
  } = props;

  return (
    <Link
      key={slug}
      href={`/blog/${slug}`}
      className={clsx(
        'w-full rounded-lg bg-linear-to-r p-1 transition-transform duration-300 ease-out-expo hover:scale-[1.02] active:scale-[0.97]',
        classNames,
      )}
    >
      <div className="flex h-full flex-col justify-between rounded bg-white p-4 dark:bg-gray-900">
        <div className="mb-4 flex items-start justify-between gap-2 sm:mb-6">
          <h3 className="text-lg font-medium tracking-tight text-gray-900 dark:text-gray-100">
            {heading}
          </h3>
          {isNew && <Badge label="New" />}
        </div>
        {/* `invisible` keeps the row's height when there is no count to show. */}
        <div
          className={clsx(
            'flex items-center text-gray-500 dark:text-gray-400',
            !views && !isLoading && 'invisible',
          )}
        >
          <Eye size={24} aria-hidden="true" />
          <span className="ml-2 flex items-center tabular-nums">
            {views ? (
              <>
                {formatViewCount(views)}
                <span className="sr-only">
                  {views === 1 ? ' view' : ' views'}
                </span>
              </>
            ) : isLoading ? (
              <span
                className="block h-4 w-10 animate-pulse rounded bg-gray-200 dark:bg-gray-700"
                aria-hidden="true"
              />
            ) : null}
          </span>
        </div>
      </div>
    </Link>
  );
}
