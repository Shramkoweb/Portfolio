import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

let mockPathname = '/';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

import { MobileMenu } from '@/components/mobile-menu/mobile-menu';

describe('MobileMenu', () => {
  beforeEach(() => {
    mockPathname = '/';
  });

  it('disables page scroll when menu opens', async () => {
    const user = userEvent.setup();
    render(<MobileMenu />);

    await user.click(screen.getByRole('button', { name: 'Toggle menu' }));

    expect(document.body.style.overflow).toBe('hidden');
  });

  it('restores page scroll when menu closes', async () => {
    const user = userEvent.setup();
    render(<MobileMenu />);
    const btn = screen.getByRole('button', { name: 'Toggle menu' });

    await user.click(btn); // open
    await user.click(btn); // close

    expect(document.body.style.overflow).toBe('');
  });

  it('closes the menu and restores page scroll on navigation', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<MobileMenu />);

    await user.click(screen.getByRole('button', { name: 'Toggle menu' }));
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();

    mockPathname = '/about';
    rerender(<MobileMenu />);

    expect(
      screen.queryByRole('link', { name: 'Home' }),
    ).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('stays closed when the visitor comes back to the page', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<MobileMenu />);

    await user.click(screen.getByRole('button', { name: 'Toggle menu' }));
    const openedOn = mockPathname;
    mockPathname = '/about';
    rerender(<MobileMenu />);
    mockPathname = openedOn;
    rerender(<MobileMenu />);

    expect(
      screen.queryByRole('link', { name: 'Home' }),
    ).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('closes the menu when the link to the current page is followed', async () => {
    const user = userEvent.setup();
    render(<MobileMenu />);

    await user.click(screen.getByRole('button', { name: 'Toggle menu' }));
    await user.click(screen.getByRole('link', { name: 'Home' }));

    expect(
      screen.queryByRole('link', { name: 'Home' }),
    ).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('tells whether the menu is open', async () => {
    const user = userEvent.setup();
    render(<MobileMenu />);
    const button = screen.getByRole('button', { name: 'Toggle menu' });

    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('mobile-menu')).toBe(
      screen.getByRole('list'),
    );
    expect(button).toHaveAttribute('aria-controls', 'mobile-menu');
  });

  it('closes on Escape and returns focus to the button', async () => {
    const user = userEvent.setup();
    render(<MobileMenu />);
    const button = screen.getByRole('button', { name: 'Toggle menu' });

    await user.click(button);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveFocus();
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('keeps the page it covers out of reach while open', async () => {
    const user = userEvent.setup();
    render(
      <>
        <MobileMenu />
        <main data-testid="main" />
        <footer data-testid="footer" />
      </>,
    );
    const button = screen.getByRole('button', { name: 'Toggle menu' });
    const covered = [screen.getByTestId('main'), screen.getByTestId('footer')];

    await user.click(button);
    for (const element of covered) expect(element).toHaveAttribute('inert');

    await user.click(button);
    for (const element of covered) expect(element).not.toHaveAttribute('inert');
  });
});
