'use client';

import NextLink from 'next/link';
import { type ComponentProps, useState } from 'react';

type LinkProps = Omit<
  ComponentProps<typeof NextLink>,
  'onFocus' | 'onPointerEnter'
>;

/**
 * next/link that prefetches a page once the visitor points at, touches or
 * focuses the link. On its own next/link fetches every static page in view, in
 * full, which on a list of posts is hundreds of kilobytes nobody asked for.
 * The header and its mobile menu keep next/link, so moving between sections
 * stays instant.
 */
export function Link({ prefetch = null, ...props }: LinkProps) {
  const [hasIntent, setHasIntent] = useState(false);

  return (
    <NextLink
      {...props}
      prefetch={hasIntent ? prefetch : false}
      onFocus={() => setHasIntent(true)}
      onPointerEnter={() => setHasIntent(true)}
    />
  );
}
