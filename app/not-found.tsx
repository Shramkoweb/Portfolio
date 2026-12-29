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
      <section className="flex flex-col justify-center items-start max-w-3xl mx-auto mb-16">
        <h1 className="font-bold text-3xl md:text-5xl tracking-tight mb-8 text-black dark:text-white">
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
          className="p-1 sm:p-4 w-64 font-bold mx-auto bg-gray-200 dark:bg-gray-800 text-center rounded-lg text-black dark:text-white transition-[background-color,transform] duration-200 ease-out-expo hover:bg-gray-300 dark:hover:bg-gray-700 active:scale-[0.97]"
        >
          Home
        </Link>
      </section>
    </>
  );
}
