'use client';

import dynamic from 'next/dynamic';

import { MEDIA_QUERIES } from '@/lib/breakpoints';
import { useStarfieldEnabled } from '@/lib/starfield-preference';
import { useMediaQuery } from '@/lib/use-media-query';

const Starfield = dynamic(
  () => import('@/components/starfield').then((m) => m.Starfield),
  { ssr: false },
);

export function StarfieldBackground() {
  const starfieldEnabled = useStarfieldEnabled();
  // Separate queries: a browser without forced-colors would fail a combined one.
  const wide = useMediaQuery(MEDIA_QUERIES.lg);
  const forcedColors = useMediaQuery('(forced-colors: active)');

  return starfieldEnabled && wide && !forcedColors ? <Starfield /> : null;
}
