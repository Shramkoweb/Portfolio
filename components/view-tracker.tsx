'use client';

import { useEffect } from 'react';

import { registerView, whenVisible } from '@/lib/views';

/** Counts a view of a page that shows no counter of its own. Renders nothing. */
export function ViewTracker({ slug }: { slug: string }) {
  useEffect(
    () =>
      whenVisible(() => {
        void registerView(slug);
      }),
    [slug],
  );

  return null;
}
