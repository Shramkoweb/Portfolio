import { render, screen } from '@testing-library/react';

import { DashboardCard } from '@/components/dashboard-card/dashboard-card';

describe('DashboardCard', () => {
  it('names the link after everything the card shows', () => {
    render(<DashboardCard header="GitHub Stars" link="/stars" metric={2345} />);

    expect(screen.getByRole('link')).toHaveAccessibleName(
      /GitHub Stars\s*2,345/,
    );
  });

  it('is plain content without a link', () => {
    const { container } = render(
      <DashboardCard header="Monthly users" metric="2000+" />,
    );

    expect(container.querySelector('a')).toBeNull();
    expect(screen.getByText('2000+')).toBeInTheDocument();
  });
});
