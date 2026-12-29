/** @jest-environment node */
import Image from 'next/image';
import { Suspense } from 'react';

import { DetailList } from '@/components/detail-list';
import { JsonLd } from '@/components/json-ld';
import { LinkedinFeedback } from '@/components/linkedin-feedback';
import { elementToMarkdown } from '@/lib/markdown/element-to-markdown';

describe('elementToMarkdown', () => {
  it('converts headings, prose, links and rules', async () => {
    expect(
      await elementToMarkdown(
        <>
          <JsonLd data={{ '@type': 'Person' }} />
          <section>
            <h1>About Me</h1>
            <p>
              I&apos;m from <span>Dnipro</span>, with{' '}
              <strong> 30 million</strong> users&ensp;and{' '}
              <a href="/feed.xml" target="_blank">
                posts
              </a>
              .
            </p>
            <hr />
            <h3>
              Engineer at&ensp;<a href="https://macpaw.com/">MacPaw</a>
            </h3>
          </section>
        </>,
      ),
    ).toBe(
      [
        '# About Me',
        "I'm from Dnipro, with **30 million** users and [posts](https://shramko.dev/feed.xml).",
        '---',
        '### Engineer at [MacPaw](https://macpaw.com/)\n',
      ].join('\n\n'),
    );
  });

  it('keeps apart what the page separates with styles', async () => {
    expect(
      await elementToMarkdown(
        <div className="flex">
          <em>
            <time dateTime="2025-01">January 2025</time>&ensp;–&ensp; Present
          </em>
          <em>Boston, MA</em>
        </div>,
      ),
    ).toBe('January 2025 – Present Boston, MA\n');
  });

  it('renders lists, images and nested components', async () => {
    const feedback = {
      author: {
        name: 'Ada',
        position: 'Engineer',
        avatar: '/static/images/about/ada.jpeg',
        linkedinLink: 'https://www.linkedin.com/in/ada/',
        company: { name: 'Engines', url: 'https://example.com/' },
      },
      postDate: 'May 7, 2021',
      text: 'Great to work with.',
    };

    expect(
      await elementToMarkdown(
        <>
          <ul>
            <li>One</li>
            <li>
              Two <strong>bold</strong>
            </li>
          </ul>
          <Image
            src={{ src: '/_next/static/media/car.jpg', width: 1, height: 1 }}
            alt="A [red] car"
          />

          <DetailList
            items={[
              {
                title: 'Kottans',
                href: 'https://kottans.org/',
                role: 'Mentor',
                description: 'Reviews.',
              },
            ]}
          />

          <LinkedinFeedback feedbackList={[feedback]} />
        </>,
      ),
    ).toMatchInlineSnapshot(`
"- One
- Two **bold**

![A \\[red\\] car](https://shramko.dev/_next/static/media/car.jpg)

[Kottans](https://kottans.org/) Mentor

Reviews.

## Feedback ❤️

- ![Ada avatar](https://shramko.dev/static/images/about/ada.jpeg)

  ### [Ada](https://www.linkedin.com/in/ada/)

  Engineer [@Engines](https://example.com/)

  Great to work with.
"
`);
  });

  it('awaits async components', async () => {
    async function Late() {
      return <p>Loaded</p>;
    }

    expect(await elementToMarkdown(<Late />)).toBe('Loaded\n');
  });

  it('refuses markup it cannot convert, so the build fails', async () => {
    await expect(elementToMarkdown(<table />)).rejects.toThrow(
      '<table> has no Markdown conversion',
    );
    await expect(elementToMarkdown(<Suspense>x</Suspense>)).rejects.toThrow(
      '<Symbol(react.suspense)> has no Markdown conversion',
    );
    await expect(
      elementToMarkdown(<Image src="" alt="" width={1} height={1} />),
    ).rejects.toThrow('<Image> without src');
    await expect(elementToMarkdown(Promise.resolve('text'))).rejects.toThrow(
      'no Markdown conversion',
    );
  });
});
