'use client';

import { useEffect } from 'react';

import { registerView, whenVisible } from '@/lib/views';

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
