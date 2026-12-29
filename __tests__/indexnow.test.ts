/** @jest-environment node */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import matter from 'gray-matter';

type Workflow = { jobs: { submit: { steps: { run?: string }[] } } };

// gray-matter is the YAML parser this repo already has.
const workflow = matter(
  `---\n${readFileSync('.github/workflows/indexnow.yml', 'utf8')}\n---\n`,
).data as Workflow;
const script = workflow.jobs.submit.steps.find(({ run }) => run)!.run!;

/** Runs the workflow's own script and returns the URLs it would list. */
function submittedUrls(changedFiles: string[]): string[] {
  const { stdout, status } = spawnSync(
    'bash',
    [
      '-c',
      `git() { printf '%s\\n' "$CHANGED"; }\njq() { cat > /dev/null; }\ncurl() { cat > /dev/null; }\n${script}`,
    ],
    {
      encoding: 'utf8',
      env: { ...process.env, CHANGED: changedFiles.join('\n') },
    },
  );
  expect(status).toBe(0);
  return stdout.split('\n').filter((line) => line.startsWith('https://'));
}

describe('IndexNow submission', () => {
  it('submits posts, snippets, project pages and guides once each', () => {
    expect(
      submittedUrls([
        '_posts/introducing-the-new-shramko.dev.md',
        '_snippets/debounce.md',
        'app/quizlet-list/page.tsx',
        'public/quizlet-list.md',
        'app/udemy-reset-progress/troubleshooting/page.tsx',
        'public/quizlet-list/to/anki.md',
      ]),
    ).toEqual([
      'https://shramko.dev/blog/introducing-the-new-shramko.dev',
      'https://shramko.dev/quizlet-list',
      'https://shramko.dev/quizlet-list/to/anki',
      'https://shramko.dev/snippets/debounce',
      'https://shramko.dev/udemy-reset-progress/troubleshooting',
    ]);
  });

  it('ignores files that are not a page', () => {
    expect(
      submittedUrls([
        'README.md',
        'app/page.tsx',
        'app/quizlet-list/to/[app]/page.tsx',
        'lib/flashcard-apps.ts',
        'public/llms.txt',
        'public/static/images/quizlet-list/og-quizlet.jpg',
      ]),
    ).toEqual([]);
  });
});
