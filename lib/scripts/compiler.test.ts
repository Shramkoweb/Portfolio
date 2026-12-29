jest.mock('@mdx-js/mdx', () => ({ evaluate: jest.fn() }));
jest.mock('remark-gfm', () => jest.fn());
jest.mock('rehype-slug', () => jest.fn());
jest.mock('rehype-code-titles', () => jest.fn());
jest.mock('rehype-autolink-headings', () => jest.fn());
jest.mock('@/lib/scripts/rehype-image-size', () => ({
  rehypeImageSize: jest.fn(),
}));
jest.mock('@shikijs/rehype/core', () => ({ default: jest.fn() }));
jest.mock('@shikijs/transformers', () => {
  const mockTransformer = { getCSS: jest.fn() };
  return {
    mockTransformer,
    transformerStyleToClass: jest.fn(() => mockTransformer),
  };
});
jest.mock('shiki', () => ({
  getSingletonHighlighter: jest.fn(() => Promise.resolve({})),
}));

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import matter from 'gray-matter';
import { createElement } from 'react';
import * as runtime from 'react/jsx-runtime';

import type { HastNode } from '@/lib/scripts/collect-headings';
import { CODE_LANGUAGES } from '@/lib/scripts/compiler';

const HEADING = /^ {0,3}(#{1,6})[ \t]+\S/;
const FENCE = /^\s*(`{3,}|~{3,})([\w+-]*)(.*)$/;

function scanMarkdown(markdown: string) {
  const levels: number[] = [];
  const languages: string[] = [];
  let fence = '';
  for (const line of markdown.split('\n')) {
    const [, marker, language, rest] = FENCE.exec(line) ?? [];
    if (fence) {
      if (marker?.startsWith(fence) && !`${language}${rest}`.trim()) fence = '';
    } else if (marker) {
      fence = marker;
      if (language) languages.push(language);
    } else {
      const [, hashes] = HEADING.exec(line) ?? [];
      if (hashes) levels.push(hashes.length);
    }
  }
  return { levels, languages };
}

describe('published content', () => {
  // Shiki has no grammar for these, so they stay plain on purpose.
  const PLAIN_LANGUAGES = ['text', 'gitignore'];

  const files = ['_posts', '_snippets'].flatMap((directory) =>
    readdirSync(join(process.cwd(), directory))
      .filter((file) => file.endsWith('.md'))
      .map((file) => join(directory, file)),
  );

  const scan = (file: string) =>
    scanMarkdown(
      matter(readFileSync(join(process.cwd(), file), 'utf8')).content,
    );

  it.each(files)('%s nests headings without skipping a level', (file) => {
    const { levels } = scan(file);
    const misplaced = levels.filter(
      (level, index) => level < 2 || level > (levels[index - 1] ?? 1) + 1,
    );

    expect(misplaced).toEqual([]);
  });

  it.each(files)('%s only uses code languages Shiki loads', (file) => {
    const known = [...CODE_LANGUAGES, ...PLAIN_LANGUAGES];

    expect(
      scan(file).languages.filter((language) => !known.includes(language)),
    ).toEqual([]);
  });
});

describe('compileMDX', () => {
  const { evaluate } = jest.requireMock('@mdx-js/mdx');
  const { mockTransformer } = jest.requireMock('@shikijs/transformers');

  function rehypeOptions(call: number) {
    const { rehypePlugins } = evaluate.mock.calls[call][1];
    const [, highlighter, shiki] = rehypePlugins.find(
      (plugin: unknown) => Array.isArray(plugin) && plugin.length === 3,
    );
    return { highlighter, shiki, rehypePlugins };
  }

  const Content = ({ components }: { components: object }) =>
    Object.keys(components).join();

  beforeEach(() => {
    evaluate.mockResolvedValue({ default: Content });
  });

  it('returns the rendered MDX with the Shiki CSS', async () => {
    const { compileMDX } = await import('@/lib/scripts/compiler');
    mockTransformer.getCSS.mockReturnValue('.__shiki_1{color:red}');

    const components = { a: 'a' };

    const result = await compileMDX('# Title', components);

    expect(evaluate).toHaveBeenCalledWith(
      '# Title',
      expect.objectContaining({
        jsx: runtime.jsx,
        jsxs: runtime.jsxs,
        Fragment: runtime.Fragment,
        remarkPlugins: [jest.requireMock('remark-gfm')],
      }),
    );
    expect(result).toEqual({
      content: createElement(Content, { components }),
      shikiCSS: '.__shiki_1{color:red}',
      headings: [],
    });
  });

  it('returns headings with the ids rehype-slug rendered', async () => {
    const { compileMDX } = await import('@/lib/scripts/compiler');
    const rehypeSlug = jest.requireMock('rehype-slug');
    const tree: HastNode = {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'h2',
          properties: { id: 'whats-new' },
          children: [{ type: 'text', value: "What's new" }],
        },
      ],
    };
    evaluate.mockImplementation(async () => {
      const { rehypePlugins } = evaluate.mock.calls[0][1];
      rehypePlugins[rehypePlugins.indexOf(rehypeSlug) + 1]()(tree);
      return { default: Content };
    });

    const { headings } = await compileMDX("## What's new", {});

    expect(headings).toEqual([
      { text: "What's new", level: 2, id: 'whats-new' },
    ]);
  });

  it('shortens the Shiki class prefix', () => {
    const { transformerStyleToClass } = jest.requireMock(
      '@shikijs/transformers',
    );

    jest.isolateModules(() => require('@/lib/scripts/compiler'));

    expect(transformerStyleToClass).toHaveBeenCalledWith({ classPrefix: '_' });
  });

  it('sizes images before any other rehype plugin runs', async () => {
    const { compileMDX } = await import('@/lib/scripts/compiler');
    const { rehypeImageSize } = jest.requireMock(
      '@/lib/scripts/rehype-image-size',
    );

    await compileMDX('', {});

    expect(rehypeOptions(0).rehypePlugins[0]).toBe(rehypeImageSize);
  });

  it('reuses one transformer and cache so cached blocks keep their CSS', async () => {
    const { compileMDX } = await import('@/lib/scripts/compiler');

    await compileMDX('a', {});
    await compileMDX('b', {});

    const first = rehypeOptions(0);
    const second = rehypeOptions(1);
    expect(first.shiki.transformers).toEqual([mockTransformer]);
    expect(second.shiki.transformers).toEqual([mockTransformer]);
    expect(first.shiki.cache).toBeInstanceOf(Map);
    expect(second.shiki.cache).toBe(first.shiki.cache);
    expect(second.highlighter).toBe(first.highlighter);
  });
});
