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

const LANGUAGES_EMBEDDED_IN_OTHERS = ['html-derivative', 'ts-tags'];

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
  ...LANGUAGES_EMBEDDED_IN_OTHERS,
];

const highlighterPromise = getSingletonHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: CODE_LANGUAGES,
});

const SHORT_CLASS_PREFIX = '_';
const WCAG_AA_COLORS = {
  'github-light': { '#e36209': '#c35408' },
  'github-dark': { '#6a737d': '#757f8a' },
};

const highlightCache = new Map();
const transformerSharedWithCache = transformerStyleToClass({
  classPrefix: SHORT_CLASS_PREFIX,
});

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
          colorReplacements: WCAG_AA_COLORS,
          transformers: [transformerSharedWithCache],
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

  const shikiCSS = transformerSharedWithCache.getCSS();

  return {
    content: createElement(Content, { components }),
    shikiCSS,
    headings,
  };
}
