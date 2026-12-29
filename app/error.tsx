'use client';

import { Link } from '@/components/link';
import { useErrorReport } from '@/lib/use-error-report';

const ACTION_CLASS =
  'w-40 rounded-lg bg-gray-200 p-3 text-center font-bold text-black transition-[background-color,transform] duration-200 ease-out-expo hover:bg-gray-300 active:scale-[0.97] dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700';

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

/** Shown in place of a page that failed to render, inside the site's layout. */
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useErrorReport(error);

  return (
    <section className="mx-auto mb-16 flex w-full max-w-3xl flex-col items-start justify-center">
      <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white">
        Something went wrong
      </h1>
      <p className="mb-8 text-gray-600 dark:text-gray-400">
        This page failed to load. Try again, or go back to the homepage.
      </p>
      <div className="flex flex-wrap gap-4">
        <button type="button" className={ACTION_CLASS} onClick={() => retry()}>
          Try again
        </button>
        <Link href="/" className={ACTION_CLASS}>
          Home
        </Link>
      </div>
    </section>
  );
}
