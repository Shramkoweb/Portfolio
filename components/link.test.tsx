import { fireEvent, render, screen } from '@testing-library/react';

const mockPrefetch = jest.fn();

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({
    prefetch,
    children,
    ...props
  }: React.ComponentProps<'a'> & { prefetch?: unknown }) => {
    mockPrefetch(prefetch);
    return <a {...props}>{children}</a>;
  },
}));

import { Link } from '@/components/link';

const prefetch = () => mockPrefetch.mock.lastCall?.[0];

describe('Link', () => {
  it('leaves a page alone until the visitor shows intent', () => {
    render(<Link href="/about">About</Link>);

    expect(prefetch()).toBe(false);
  });

  it.each([
    ['pointing at it', fireEvent.pointerEnter],
    ['focusing it', fireEvent.focus],
  ])('prefetches the page on %s', (_name, showIntent) => {
    render(<Link href="/about">About</Link>);

    showIntent(screen.getByRole('link'));

    expect(prefetch()).toBeNull();
  });

  it('never prefetches a link that opted out', () => {
    render(
      <Link href="/feed.xml" prefetch={false}>
        RSS
      </Link>,
    );

    fireEvent.pointerEnter(screen.getByRole('link'));

    expect(prefetch()).toBe(false);
  });
});
