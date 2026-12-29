import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import FlashcardImportPage, {
  dynamicParams,
  generateStaticParams,
} from '@/app/quizlet-list/to/[app]/page';
import { FLASHCARD_APP_SLUGS, isFlashcardAppSlug } from '@/lib/flashcard-apps';

const importPage = (app: string) =>
  FlashcardImportPage({ params: Promise.resolve({ app }) });

describe('flashcard import pages', () => {
  test('builds one page per app', () => {
    expect(generateStaticParams()).toEqual(
      FLASHCARD_APP_SLUGS.map((app) => ({ app })),
    );
  });

  test('returns 404 for an app without a page', async () => {
    expect(dynamicParams).toBe(false);
    await expect(importPage('cram')).rejects.toThrow(
      'NEXT_HTTP_ERROR_FALLBACK;404',
    );
    expect(isFlashcardAppSlug('toString')).toBe(false);
  });

  test('formats pasted words into an Anki file', async () => {
    const user = userEvent.setup();
    render(await importPage('anki'));

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Import a Word List into Anki',
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'Ready for Anki' }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('textbox', { name: 'Your words, one per line' }),
    );
    await user.paste('apple - la manzana\nbanana');

    expect(screen.getByRole('textbox', { name: 'Ready for Anki' })).toHaveValue(
      '#separator:Tab\n#html:false\napple\tla manzana\nbanana\t',
    );
    expect(
      screen.getByText('1 word has no meaning yet.', { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Download .txt' }),
    ).toBeInTheDocument();
  });

  test('copies the Quizlet format and offers no file', async () => {
    const user = userEvent.setup();
    render(await importPage('quizlet'));

    await user.click(
      screen.getByRole('textbox', { name: 'Your words, one per line' }),
    );
    await user.paste('apple\tla manzana');
    await user.click(screen.getByRole('button', { name: 'Copy' }));

    await expect(navigator.clipboard.readText()).resolves.toBe(
      'apple\tla manzana',
    );
    expect(screen.getByText('Copied to clipboard')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Download .txt' }),
    ).not.toBeInTheDocument();
  });

  test('warns about RemNote card syntax inside a word', async () => {
    const user = userEvent.setup();
    render(await importPage('remnote'));

    await user.click(
      screen.getByRole('textbox', { name: 'Your words, one per line' }),
    );
    await user.paste('a == b - meaning');

    expect(
      screen.getByText('1 line contains RemNote card syntax', { exact: false }),
    ).toBeInTheDocument();
  });

  test('tags store links with the guide campaign', async () => {
    render(await importPage('remnote'));

    const chrome = new URL(
      screen
        .getByRole('link', { name: 'Quizlet QuickList on Chrome Web Store' })
        .getAttribute('href')!,
    );

    expect(chrome.searchParams.get('utm_medium')).toBe('guide');
    expect(chrome.searchParams.get('utm_campaign')).toBe('to-remnote');
  });
});
