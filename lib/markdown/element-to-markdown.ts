import Image from 'next/image';
import { Fragment, isValidElement, type ReactNode } from 'react';

import { JsonLd } from '@/components/json-ld';
import { SITE_URL } from '@/lib/constants';
import { escapeLabel } from '@/lib/markdown/to-markdown';

type Props = Record<string, unknown> & { children?: ReactNode };
type Convert = (children: string, props: Props) => string;

const block: Convert = (children) => `\n\n${children.trim()}\n\n`;
const inline: Convert = (children) => children;

const heading =
  (level: number): Convert =>
  (children) =>
    block(`${'#'.repeat(level)} ${children.trim()}`, {});

function convertLink(children: string, { href }: Props): string {
  const label = children.trim();
  const url = new URL(String(href), SITE_URL).href;
  const [, hashes, title] = /^(#+ )(.+)$/.exec(label) ?? [];
  // Markdown has no link around a heading, only a link inside one.
  return title
    ? block(`${hashes}[${title}](${url})`, {})
    : `[${label}](${url})`;
}

const TAGS: Record<string, Convert> = {
  a: convertLink,
  abbr: inline,
  blockquote: block,
  cite: block,
  dd: block,
  div: block,
  dl: block,
  dt: block,
  em: inline,
  h1: heading(1),
  h2: heading(2),
  h3: heading(3),
  hr: () => block('---', {}),
  // Indented, so that blocks inside an item stay part of it.
  li: (children) => `- ${tidy(children).replace(/\n(?=[^\n])/g, '\n  ')}\n`,
  ol: block,
  p: block,
  section: block,
  span: inline,
  // Spaces belong outside the markers: `** 100 million**` is not bold.
  strong: (children) =>
    children.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1**$2**$3'),
  time: inline,
  ul: block,
};

function tidy(markdown: string): string {
  return markdown
    .replace(/ +\n/g, '\n')
    .replace(/(?<=\S) {2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function convertImage({ src, alt }: Props): string {
  const path =
    typeof src === 'string' ? src : (src as { src: string } | undefined)?.src;
  if (!path) throw new Error('<Image> without src');
  return `![${escapeLabel(typeof alt === 'string' ? alt : '')}](${new URL(path, SITE_URL).href})`;
}

async function convertChildren(children: ReactNode[]): Promise<string> {
  let result = '';
  let previous: ReactNode;
  for (const child of children) {
    // Styles, not text, keep neighbouring elements apart on the page.
    if (
      isValidElement(previous) &&
      isValidElement(child) &&
      !result.endsWith('\n')
    ) {
      result += ' ';
    }
    result += await convert(child);
    previous = child;
  }
  return result;
}

async function convert(node: ReactNode): Promise<string> {
  if (node == null || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return convertChildren(node);
  if (!isValidElement<Props>(node)) {
    if (typeof node === 'object') {
      throw new Error('A promise or an iterable has no Markdown conversion');
    }
    return String(node).replace(/\s+/g, ' ');
  }

  const { props } = node;
  // Not only what its type says: React's own components, such as Suspense, are
  // symbols.
  const type: unknown = node.type;
  if (type === JsonLd) return '';
  if (type === Image) return convertImage(props);
  if (type === Fragment) return convert(props.children);
  if (typeof type === 'function') {
    const component = type as (props: Props) => ReactNode | Promise<ReactNode>;
    return convert(await component(props));
  }
  if (typeof type === 'string' && Object.hasOwn(TAGS, type)) {
    return TAGS[type]!(await convert(props.children), props);
  }
  throw new Error(
    `<${String(type)}> has no Markdown conversion. Handle it in lib/markdown/element-to-markdown.ts.`,
  );
}

/**
 * Markdown for a page whose text lives in its JSX, so the page stays the only
 * copy. Only server components can be rendered this way; anything else throws
 * and fails the build.
 */
export async function elementToMarkdown(element: ReactNode): Promise<string> {
  return `${tidy(await convert(element))}\n`;
}
