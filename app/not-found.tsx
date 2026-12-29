import { Link } from '@/components/link';
import { LoopingVideo } from '@/components/looping-video';
import { NotFoundReport } from '@/components/not-found-report';
import { buildMetadata } from '@/lib/seo';

// No path: this document answers for every unknown URL, so it has no
// canonical of its own.
export const metadata = buildMetadata({
  title: '404 | Serhii Shramko',
  description:
    "Oops! The page you're looking for isn't here. But don't worry, we'll help you find your way back. Let's start by heading to the homepage.",
  robots: 'noindex, follow',
});

export default function NotFound() {
  return (
    <>
      <NotFoundReport />
      <section className="mx-auto mb-16 flex max-w-3xl flex-col items-start justify-center">
        <h1 className="mb-8 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white">
          YOU&apos;RE IN THE WRONG PLACE
        </h1>
        <LoopingVideo
          src="/static/images/404.mp4"
          poster="/static/images/404-poster.webp"
          width={614}
          height={368}
          aria-label="Animated illustration of a confused traveler, representing a page not found"
          className="mb-8 w-full"
        >
          Your browser does not support the video tag. The page you are looking
          for was not found.
        </LoopingVideo>
        <Link
          href="/"
          className="mx-auto w-64 rounded-lg bg-gray-200 p-1 text-center font-bold text-black transition-[background-color,transform] duration-200 ease-out-expo hover:bg-gray-300 active:scale-[0.97] sm:p-4 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
        >
          Home
        </Link>
      </section>
    </>
  );
}
