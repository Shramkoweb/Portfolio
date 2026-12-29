import Image, { type ImageProps } from 'next/image';
import type { AnchorHTMLAttributes, ClassAttributes, JSX } from 'react';

import { Link } from '@/components/link';
import { Routes } from '@/lib/routes';

import { ArticleUpdate } from './article-update';
import { Code } from './code';

function CustomLink(
  props: JSX.IntrinsicAttributes &
    ClassAttributes<HTMLAnchorElement> &
    AnchorHTMLAttributes<HTMLAnchorElement>,
) {
  const { href, children, className } = props;
  const isInternalLink = href && (href.startsWith('/') || href.startsWith('.'));
  const isItLinkTree = href && href === Routes.LinkTree();

  if (isItLinkTree) {
    return (
      <a target="_blank" href={href} className={className} rel="noopener">
        {children}
      </a>
    );
  }
  if (href?.startsWith('#')) {
    // next/link would fetch the page that is already open.
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }
  if (isInternalLink) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <a target="_blank" rel="noopener" href={href} className={className}>
      {children}
    </a>
  );
}

// What an article writes: a file name, not next/image's `src`.
type RoundedImageProps = Omit<ImageProps, 'alt' | 'priority' | 'src'> & {
  src: string;
  alt?: string;
  priority?: boolean;
  inverted?: boolean;
};

function RoundedImage(props: RoundedImageProps) {
  const {
    alt = '',
    src,
    priority = false,
    inverted = false,
    ...restProps
  } = props;

  const concatenatedSrc = `/static/images/${src}`;

  return (
    <Image
      src={concatenatedSrc}
      alt={alt}
      className={`mt-4 mb-8 rounded-lg ${inverted ? 'inverted' : ''}`}
      width={768}
      height={300}
      preload={priority}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      unoptimized={concatenatedSrc.endsWith('.gif')}
      sizes="(max-width: 832px) calc(100vw - 4rem), 768px"
      style={{ width: '100%', height: 'auto' }}
      {...restProps}
    />
  );
}

export const MDXComponents = {
  Image: RoundedImage,
  Update: ArticleUpdate,
  a: CustomLink,
  pre: Code,
};
