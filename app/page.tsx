import { Atom, MoveRight } from 'lucide-react';

import { Avatar } from '@/components/avatar';
import { JsonLd } from '@/components/json-ld';
import { Link } from '@/components/link';
import { PostGrid } from '@/components/post-grid';
import { getHomePosts } from '@/lib/posts/home';
import { Routes } from '@/lib/routes';
import { generateWebSiteSchema } from '@/lib/schema';
import { buildMetadata, SITE_IMAGE } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Serhii Shramko – Developer, writer, creator.',
  description:
    'Senior Software Engineer sharing guides on JavaScript, TypeScript, React, and Next.js. Practical tutorials, code snippets, and tips for web developers.',
  path: '/',
  image: SITE_IMAGE,
  keywords: `
        dev engineer,
        Learn React,
        Learn JavaScript,
        Learn TypeScript,
        Technical Blog,
        software developer,
        front end developer,
        web dev,
        next js,
        react developer`,
});

// Drops an expired "New" badge without a deploy.
export const revalidate = 86_400;

export default async function HomePage() {
  const { featuredPosts, otherPosts, advancedReactPosts } =
    await getHomePosts();

  return (
    <>
      <JsonLd data={generateWebSiteSchema()} />
      <section className="mx-auto flex max-w-3xl flex-col items-start justify-center border-gray-200 pb-16 dark:border-gray-700">
        <div className="flex flex-col-reverse items-start sm:flex-row">
          <div className="flex flex-col pr-8">
            <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white">
              Serhii Shramko
            </h1>
            <h2 className="mb-4 text-gray-700 dark:text-gray-200">
              Senior Software Engineer at&ensp;
              <a
                href="https://betterme.world/"
                rel="noopener noreferrer"
                target="_blank"
                className="cursor-betterme underline decoration-gray-300 decoration-1 underline-offset-[3px] transition-[text-decoration-color] duration-150 ease-out-expo hover:decoration-gray-500 dark:decoration-gray-600 dark:hover:decoration-gray-400"
              >
                BetterMe
              </a>
            </h2>
            <p className="text-gray-600 dark:text-gray-400">Hi there 🖐 🇺🇦</p>
            <p className="text-gray-600 dark:text-gray-400">
              I am an experienced software engineer with extensive knowledge of
              front-end development, with laser-focus on &ensp;
              <abbr title="A JavaScript library for building user interfaces">
                React
              </abbr>
              &ensp;and&ensp;
              <abbr title="The React Framework for Production">Next.js</abbr>
            </p>
            <Link
              href="/about"
              className="group mt-6 mb-8 flex h-6 items-center gap-2 rounded-lg leading-7 text-gray-600 transition-[color,transform] duration-200 ease-out-expo hover:text-gray-800 active:scale-[0.97] dark:text-gray-400 dark:hover:text-gray-200"
            >
              Read more about me
              <MoveRight
                size={24}
                className="transition-transform duration-200 ease-out-expo group-hover:translate-x-1"
              />
            </Link>
          </div>
          <Avatar />
        </div>

        <h2 className="mb-6 text-2xl font-bold tracking-tight text-black md:text-4xl dark:text-white">
          Featured Posts
        </h2>
        <PostGrid posts={featuredPosts} />

        <div className="w-full">
          <h2 className="mt-12 mb-6 flex items-start gap-2 text-2xl font-bold tracking-tight text-black md:text-4xl dark:text-white">
            Advanced React{' '}
            <span aria-hidden="true" className="h-6 w-6">
              <Atom className="h-6 w-6" strokeWidth={1.5} />
            </span>
          </h2>

          <PostGrid posts={advancedReactPosts} />

          <Link
            href="/blog/category/advanced-react"
            className="group mt-6 flex h-6 items-center gap-2 rounded-lg leading-10 text-gray-600 transition-[color,transform] duration-200 ease-out-expo hover:text-gray-800 active:scale-[0.97] dark:text-gray-400 dark:hover:text-gray-200"
          >
            Read more about React
            <MoveRight
              size={24}
              className="transition-transform duration-200 ease-out-expo group-hover:translate-x-1"
            />
          </Link>
        </div>

        <div className="my-6 w-full">
          <h2 className="mb-6 text-2xl font-bold tracking-tight text-black md:text-4xl dark:text-white">
            Projects
          </h2>

          <div className="grid gap-8">
            <div className="flex flex-col gap-8 md:flex-row">
              <Link
                href={Routes.QuizletList()}
                className="w-full rounded-lg transition-transform duration-300 ease-out-expo hover:scale-[1.02] active:scale-[0.97]"
              >
                <div className="bg-pattern flex h-48 w-full items-end justify-start rounded-lg border border-gray-200 p-6 text-gray-100 md:h-64 dark:border-gray-800 dark:text-gray-900">
                  <h3 className="m-0 w-fit rounded-lg bg-gray-900 px-4 py-2 text-lg font-medium tracking-tight md:text-lg dark:bg-gray-800 dark:text-gray-100">
                    Quizlet QuickList
                  </h3>
                </div>
              </Link>

              <Link
                href={Routes.UdemyResetProgress()}
                className="w-full rounded-lg transition-transform duration-300 ease-out-expo hover:scale-[1.02] active:scale-[0.97]"
              >
                <div className="bg-pattern-waves flex h-48 w-full items-end justify-start rounded-lg border border-gray-200 p-6 text-gray-100 md:h-64 dark:border-gray-800 dark:text-gray-900">
                  <h3 className="m-0 w-fit rounded-lg bg-gray-900 px-4 py-2 text-lg font-medium tracking-tight md:text-lg dark:bg-gray-800 dark:text-gray-100">
                    Udemy Reset Progress
                  </h3>
                </div>
              </Link>
            </div>
          </div>
        </div>

        <h2 className="mt-16 mb-6 text-2xl font-bold tracking-tight text-black md:text-4xl dark:text-white">
          Latest posts
        </h2>
        <PostGrid posts={otherPosts} />

        <Link
          href="/blog"
          className="group mt-6 flex h-6 items-center gap-2 rounded-lg leading-10 text-gray-600 transition-[color,transform] duration-200 ease-out-expo hover:text-gray-800 active:scale-[0.97] dark:text-gray-400 dark:hover:text-gray-200"
        >
          Read more posts
          <MoveRight
            size={24}
            className="transition-transform duration-200 ease-out-expo group-hover:translate-x-1"
          />
        </Link>
      </section>
    </>
  );
}
