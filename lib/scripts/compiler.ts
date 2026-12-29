import { evaluate, type UseMdxComponents } from '@mdx-js/mdx';
import rehypeShikiFromHighlighter from '@shikijs/rehype/core';
import { transformerStyleToClass } from '@shikijs/transformers';
import { createElement } from 'react';
import * as runtime from 'react/jsx-runtime';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeCodeTitles from 'rehype-code-titles';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { getSingletonHighlighter } from 'shiki';

import {
  collectHeadings,
  type HastNode,
  type Heading,
} from '@/lib/scripts/collect-headings';
import { rehypeImageSize } from '@/lib/scripts/rehype-image-size';

// Shiki leaves code in any other language unhighlighted without an error; loading all of them adds ~2 s per build worker.
export const CODE_LANGUAGES = [
  'bash',
  'css',
  'diff',
  'groovy',
  'html',
  'ini',
  'javascript',
  'js',
  'json',
  'jsx',
  'markdown',
  'md',
  'scss',
  'shell',
  'sql',
  'ts',
  'tsx',
  'typescript',
  'yaml',
  // Never named in a fence: they highlight tags inside md blocks and html`` strings inside ts blocks.
  'html-derivative',
  'ts-tags',
];

const highlighterPromise = getSingletonHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: CODE_LANGUAGES,
});

// Singleton: highlightCache skips the transformer for cached blocks,
// so a per-call transformer would return empty CSS on subsequent runs.
// Module-level instance accumulates all class→variable mappings across calls.
// The default `__shiki_` prefix repeats on every highlighted token and bloats
// the page data. Nothing else on the site uses classes starting with `_`.
const transformer = transformerStyleToClass({ classPrefix: '_' });
const highlightCache = new Map();

/**
 * Compiles and renders MDX on the server, so the browser gets markup and never
 * the source or a compiler.
 */
export async function compileMDX(
  source: string,
  components: ReturnType<UseMdxComponents>,
) {
  const highlighter = await highlighterPromise;
  let headings: Heading[] = [];

  const { default: Content } = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [
      rehypeImageSize,
      rehypeSlug,
      () => (tree: HastNode) => {
        headings = collectHeadings(tree);
      },
      rehypeCodeTitles,
      [
        rehypeShikiFromHighlighter,
        highlighter,
        {
          themes: {
            light: 'github-light',
            dark: 'github-dark',
          },
          defaultColor: false,
          transformers: [transformer],
          cache: highlightCache,
        },
      ],
      [
        rehypeAutolinkHeadings,
        {
          behavior: 'wrap',
          properties: {
            className: ['anchor'],
          },
        },
      ],
    ],
  });

  const shikiCSS = transformer.getCSS();

  return {
    content: createElement(Content, { components }),
    shikiCSS,
    headings,
  };
}
