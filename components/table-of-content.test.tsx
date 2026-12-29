import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TableOfContent } from '@/components/table-of-content';

it('hides the collapsed list from everyone until it is opened', async () => {
  const user = userEvent.setup();
  render(
    <TableOfContent headings={[{ id: 'setup', text: 'Setup', level: 2 }]} />,
  );
  const button = screen.getByRole('button', { name: 'Table of Contents' });
  const list = document.getElementById('toc-list');

  // jsdom keeps inert content in its accessibility tree, so check the attribute.
  expect(list).toHaveAttribute('inert');

  await user.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(list).not.toHaveAttribute('inert');
});
