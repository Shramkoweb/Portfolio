import { collectHeadings, type HastNode } from '@/lib/scripts/collect-headings';

const text = (value: string): HastNode => ({ type: 'text', value });

const element = (
  tagName: string,
  children: HastNode[],
  properties: Record<string, unknown> = {},
): HastNode => ({ type: 'element', tagName, children, properties });

describe('collectHeadings', () => {
  it('reads the level, rendered text and id of nested headings in order', () => {
    const tree: HastNode = {
      type: 'root',
      children: [
        element('h2', [text('🍭 The new look')], { id: '-the-new-look' }),
        element('p', [text('Not a heading')]),
        element('blockquote', [
          element(
            'h3',
            [text("What's "), element('code', [text('use_effect')])],
            { id: 'whats-use_effect' },
          ),
        ]),
      ],
    };

    expect(collectHeadings(tree)).toEqual([
      { text: '🍭 The new look', level: 2, id: '-the-new-look' },
      { text: "What's use_effect", level: 3, id: 'whats-use_effect' },
    ]);
  });

  it('returns nothing for a tree without headings', () => {
    expect(collectHeadings({ type: 'root' })).toEqual([]);
    expect(
      collectHeadings({ type: 'root', children: [element('header', [])] }),
    ).toEqual([]);
  });
});
