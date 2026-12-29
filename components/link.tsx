'use client';

import NextLink from 'next/link';
import { type ComponentProps, useState } from 'react';

type LinkProps = Omit<
  ComponentProps<typeof NextLink>,
  'onFocus' | 'onPointerEnter'
>;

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
