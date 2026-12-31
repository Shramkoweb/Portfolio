import { parseFrontmatter } from '@/lib/frontmatter';

describe('parseFrontmatter', () => {
  it('splits the data from the content', () => {
    expect(
      parseFrontmatter(
        "---\ntitle: 'A: b'\nkeywords: [a, b]\nfeatured: false\n---\n\nBody\n\n---\n\nMore\n",
      ),
    ).toEqual({
      data: { title: 'A: b', keywords: ['a', 'b'], featured: false },
      content: '\nBody\n\n---\n\nMore\n',
    });
  });

  it('keeps dates as they are written', () => {
    const { data } = parseFrontmatter(
      '---\ncreateDate: 2024-01-01T12:00:00.973Z\n---\n',
    );

    expect(data.createDate).toBe('2024-01-01T12:00:00.973Z');
  });

  it('reads dashes inside a value', () => {
    expect(parseFrontmatter('---\ntitle: a --- b\n---\nBody')).toEqual({
      data: { title: 'a --- b' },
      content: 'Body',
    });
  });

  it('accepts an empty block and Windows line endings', () => {
    expect(parseFrontmatter('---\r\n\r\n---\r\nBody')).toEqual({
      data: {},
      content: 'Body',
    });
  });

  it('rejects a file without frontmatter', () => {
    expect(() => parseFrontmatter('Body')).toThrow('Missing frontmatter');
  });
});
