jest.mock('next-mdx-remote/serialize', () => ({ serialize: jest.fn() }));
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
import { renderToStaticMarkup } from 'react-dom/server';
import * as runtime from 'react/jsx-runtime';

import { HastNode } from '@/lib/scripts/collect-headings';
import { CODE_LANGUAGES } from '@/lib/scripts/compiler';

// Real serialize output for a heading, inline code and an indented code block
// whose content holds a backtick inside a string literal.
const COMPILED_SOURCE = [
  '"use strict";',
  'const {Fragment: _Fragment, jsx: _jsx, jsxs: _jsxs} = arguments[0];',
  'const {useMDXComponents: _provideComponents} = arguments[0];',
  'function _createMdxContent(props) {',
  '  const _components = {',
  '    code: "code",',
  '    h1: "h1",',
  '    p: "p",',
  '    pre: "pre",',
  '    ..._provideComponents(),',
  '    ...props.components',
  '  };',
  '  return _jsxs(_Fragment, {',
  '    children: [_jsx(_components.h1, {',
  '      children: "Title"',
  '    }), "\\n", _jsxs(_components.p, {',
  '      children: ["Some ", _jsx(_components.code, {',
  '        children: "inline"',
  '      }), " code."]',
  '    }), "\\n", _jsx(_components.pre, {',
  '      children: _jsx(_components.code, {',
  '        className: "language-js",',
  '        children: "function greet(name) {\\n  return `Hello, ${name}`;\\n}\\n"',
  '      })',
  '    })]',
  '  });',
  '}',
  'function MDXContent(props = {}) {',
  '  const {wrapper: MDXLayout} = {',
  '    ..._provideComponents(),',
  '    ...props.components',
  '  };',
  '  return MDXLayout ? _jsx(MDXLayout, {',
  '    ...props,',
  '    children: _jsx(_createMdxContent, {',
  '      ...props',
  '    })',
  '  }) : _createMdxContent(props);',
  '}',
  'return {',
  '  default: MDXContent',
  '};',
].join('\n');

function renderCompiled(compiledSource: string) {
  const run = new Function(compiledSource);
  const { default: Content } = run({
    ...runtime,
    useMDXComponents: () => ({}),
  });
  return renderToStaticMarkup(createElement(Content));
}

const HEADING = /^ {0,3}(#{1,6})[ \t]+\S/;
const FENCE = /^\s*(`{3,}|~{3,})([\w+-]*)(.*)$/;

function scanMarkdown(markdown: string) {
  const levels: number[] = [];
  const languages: string[] = [];
  let fence = '';
  for (const line of markdown.split('\n')) {
    const [, marker, language, rest] = FENCE.exec(line) ?? [];
    if (fence) {
      if (marker?.startsWith(fence) && !(language + rest).trim()) fence = '';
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
  const { serialize } = jest.requireMock('next-mdx-remote/serialize');
  const { mockTransformer } = jest.requireMock('@shikijs/transformers');

  function rehypeOptions(call: number) {
    const { rehypePlugins } = serialize.mock.calls[call][1].mdxOptions;
    const [, highlighter, shiki] = rehypePlugins.find(
      (plugin: unknown) => Array.isArray(plugin) && plugin.length === 3,
    );
    return { highlighter, shiki, rehypePlugins };
  }

  beforeEach(() => {
    serialize.mockResolvedValue({ compiledSource: 'compiled' });
  });

  it('returns the serialized MDX with the Shiki CSS', async () => {
    const { compileMDX } = await import('@/lib/scripts/compiler');
    mockTransformer.getCSS.mockReturnValue('.__shiki_1{color:red}');

    const result = await compileMDX('# Title');

    expect(serialize).toHaveBeenCalledWith(
      '# Title',
      expect.objectContaining({
        mdxOptions: expect.objectContaining({ format: 'mdx' }),
      }),
    );
    expect(result).toEqual({
      mdx: { compiledSource: 'compiled' },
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
    serialize.mockImplementation(async () => {
      const { rehypePlugins } = serialize.mock.calls[0][1].mdxOptions;
      rehypePlugins[rehypePlugins.indexOf(rehypeSlug) + 1]()(tree);
      return { compiledSource: 'compiled' };
    });

    const { headings } = await compileMDX("## What's new");

    expect(headings).toEqual([
      { text: "What's new", level: 2, id: 'whats-new' },
    ]);
  });

  it('strips indentation without changing the rendered HTML', async () => {
    const { compileMDX } = await import('@/lib/scripts/compiler');
    serialize.mockResolvedValue({ compiledSource: COMPILED_SOURCE });

    const { mdx } = await compileMDX('');

    expect(mdx.compiledSource.length).toBeLessThan(COMPILED_SOURCE.length);
    expect(mdx.compiledSource).not.toMatch(/\n[ \t]/);
    expect(renderCompiled(mdx.compiledSource)).toBe(
      renderCompiled(COMPILED_SOURCE),
    );
    expect(renderCompiled(mdx.compiledSource)).toContain(
      'function greet(name) {\n  return `Hello, ${name}`;\n}',
    );
  });

  it('keeps indentation when a template literal could span lines', async () => {
    const { compileMDX } = await import('@/lib/scripts/compiler');
    const compiledSource = 'return {\n  text: `a\n  b`\n};';
    serialize.mockResolvedValue({ compiledSource });

    const { mdx } = await compileMDX('');

    expect(mdx.compiledSource).toBe(compiledSource);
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

    await compileMDX('');

    expect(rehypeOptions(0).rehypePlugins[0]).toBe(rehypeImageSize);
  });

  it('reuses one transformer and cache so cached blocks keep their CSS', async () => {
    const { compileMDX } = await import('@/lib/scripts/compiler');

    await compileMDX('a');
    await compileMDX('b');

    const first = rehypeOptions(0);
    const second = rehypeOptions(1);
    expect(first.shiki.transformers).toEqual([mockTransformer]);
    expect(second.shiki.transformers).toEqual([mockTransformer]);
    expect(first.shiki.cache).toBeInstanceOf(Map);
    expect(second.shiki.cache).toBe(first.shiki.cache);
    expect(second.highlighter).toBe(first.highlighter);
  });
});
