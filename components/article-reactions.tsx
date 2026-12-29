'use client';

import dynamic from 'next/dynamic';

import { MEDIA_QUERIES } from '@/lib/breakpoints';
import { useMediaQuery } from '@/lib/use-media-query';

const FloatingReactions = dynamic(() =>
  import('@/components/floating-reactions').then(
    (mod) => mod.FloatingReactions,
  ),
);

/** Narrow screens neither show the reactions nor download them. */
export function ArticleReactions({ slug }: { slug: string }) {
  const showReactions = useMediaQuery(MEDIA_QUERIES.lg);

  return showReactions ? <FloatingReactions slug={slug} /> : null;
}
