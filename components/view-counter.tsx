'use client';

import { useEffect, useState } from 'react';
import { useSWRConfig } from 'swr';

import {
  formatViews,
  registerView,
  useViewCounts,
  whenVisible,
} from '@/lib/views';

interface ViewCounterProps {
  slug: string;
}

export function ViewCounter(props: ViewCounterProps) {
  const { slug } = props;
  const { mutate } = useSWRConfig();
  const { getViews } = useViewCounts();
  const [registered, setRegistered] = useState<{
    slug: string;
    total: number;
  }>();

  useEffect(() => {
    const seedListCardCount = (total: number) =>
      mutate(`/api/views/${slug}`, { total }, false);
    let stopWaiting = () => {};
    const register = () => {
      stopWaiting = whenVisible(() => {
        void registerView(slug).then((total) => {
          if (total === undefined) return;
          setRegistered({ slug, total });
          void seedListCardCount(total);
        });
      });
    };

    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(register);
      return () => {
        cancelIdleCallback(id);
        stopWaiting();
      };
    }

    const id = setTimeout(register, 150);
    return () => {
      clearTimeout(id);
      stopWaiting();
    };
  }, [mutate, slug]);

  const shared = getViews(slug);
  const views =
    registered?.slug === slug
      ? Math.max(shared ?? 0, registered.total)
      : shared;

  if (!views) return null;

  return (
    <>
      {' '}
      <span aria-hidden="true">•</span>{' '}
      <span className="tabular-nums">{formatViews(views)}</span>
    </>
  );
}
