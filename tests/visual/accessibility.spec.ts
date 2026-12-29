import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test, visit } from './fixtures';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// One page per template; posts that between them have every kind of content:
// a table of contents, series links, an update note, tables, long code lines
// and both syntax colors that lib/scripts/compiler.ts replaces.
const article = '/blog/react-rerender';
const templates = [
  '/',
  '/about',
  '/blog',
  '/blog/category/advanced-react',
  article,
  '/blog/astro',
  '/blog/discriminated-unions',
  '/bookmarks',
  '/dashboard',
  '/gear',
  '/learning',
  '/snippets',
  '/snippets/debounce',
  '/quizlet-list',
  '/quizlet-list/privacy-policy',
  '/quizlet-list/quizlet-chrome-extension',
  '/quizlet-list/quizlet-import-csv',
  '/quizlet-list/to/anki',
  '/udemy-reset-progress',
  '/udemy-reset-progress/progress-not-updating',
  '/udemy-reset-progress/troubleshooting',
];

async function expectAccessible(page: Page) {
  const { violations, passes } = await new AxeBuilder({ page })
    .options({
      runOnly: { type: 'tag', values: WCAG_22_AA },
      // Not tagged WCAG, but it is what catches a role that hides alt text.
      rules: { 'aria-allowed-role': { enabled: true } },
    })
    .analyze();

  expect(
    violations.flatMap(({ id, nodes }) =>
      nodes.map(({ target, failureSummary }) => ({
        id,
        target: target.join(' '),
        failureSummary,
      })),
    ),
  ).toEqual([]);
  // Axe skips text whose background it can't work out, so a full-page overlay
  // would turn the contrast check off without failing it.
  expect(passes.map(({ id }) => id)).toContain('color-contrast');
}

for (const [path, status] of [
  ...templates.map((template) => [template, 200] as const),
  ['/missing-page', 404] as const,
]) {
  test(`accessibility of ${path}`, async ({ page }) => {
    await visit(page, path, status);
    await expectAccessible(page);
  });

  test(`keyboard focus on ${path}`, async ({ page, colorScheme }) => {
    test.skip(
      colorScheme === 'dark',
      'Focus order is the same in both themes.',
    );
    await visit(page, path, status);
    const stops = await page.evaluate(
      () =>
        [
          ...document.querySelectorAll<HTMLElement>(
            'a[href], button, input, select, textarea, summary, video[controls], [tabindex]',
          ),
        ].filter(
          (element) =>
            element.tabIndex >= 0 &&
            !element.closest('[inert]') &&
            element.checkVisibility({ visibilityProperty: true }),
        ).length,
    );
    expect(stops).toBeGreaterThan(0);

    const problems: string[] = [];
    let reached = 0;
    let previous = await page.evaluateHandle<Element | null>(() => null);
    while (reached < stops) {
      await page.keyboard.press('Tab');
      const current = await page.evaluateHandle(() => document.activeElement);
      const stop = await page.evaluate(
        ([element, before]) => {
          if (!element || element === document.body) return null;
          const { outlineStyle, outlineWidth } = getComputedStyle(element);
          const box = element.getBoundingClientRect();
          const found: string[] = [];
          // The player's own controls are several stops inside one element, and
          // the browser draws their focus ring.
          const same = before === element;
          if (!same && (outlineStyle === 'none' || outlineWidth === '0px'))
            found.push('has no focus outline');
          if (box.bottom <= 0 || box.top >= innerHeight)
            found.push('is focused off screen');
          if (
            before &&
            !same &&
            !(
              before.compareDocumentPosition(element) &
              Node.DOCUMENT_POSITION_FOLLOWING
            )
          )
            found.push('is focused out of order');
          return {
            same,
            found: found.map((what) => `${element.outerHTML} ${what}`),
          };
        },
        [current, previous] as const,
      );
      if (!stop) break;
      if (!stop.same) reached += 1;
      problems.push(...stop.found);
      previous = current;
    }
    expect(problems).toEqual([]);
    expect(reached, 'Tab must reach every control').toBe(stops);
  });
}

test('accessibility of the open mobile menu', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu is available below md.');
  await visit(page, '/');
  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await expect(
    page
      .getByRole('navigation', { name: 'Main', exact: true })
      .getByRole('link', { name: 'Resume' })
      .filter({ visible: true }),
  ).toBeVisible();
  await expectAccessible(page);
});

test('accessibility of the open table of contents', async ({ page }) => {
  await visit(page, article);
  const nav = page.getByRole('navigation', { name: 'Table of contents' });
  await nav.getByRole('button').click();
  // Axe leaves out transparent text, and the list fades in.
  await expect(nav.getByRole('list')).toHaveCSS('opacity', '1');
  await expectAccessible(page);
});

test('accessibility of an empty search', async ({ page }) => {
  await visit(page, '/blog');
  await page
    .getByRole('textbox', { name: 'Search articles' })
    .fill('no-such-article');
  await expect(
    page.getByRole('heading', { name: 'No articles found' }),
  ).toBeVisible();
  await expectAccessible(page);
});
