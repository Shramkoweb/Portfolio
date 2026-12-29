import { BlogViewsCard } from '@/components/dashboard-card/blog-views';
import { GithubFollowers } from '@/components/dashboard-card/github-followers';
import { GitHubStars } from '@/components/dashboard-card/github-stars';
import { MonthlyUsers } from '@/components/dashboard-card/monthly-user';
import { TimeAsSoftwareEngineer } from '@/components/dashboard-card/time-as-engineer';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Dashboard | Serhii Shramko',
  description:
    "My dashboard is built using Next.js API routes as serverless functions. It's personalized and easy to access.",
  path: '/dashboard',
  keywords: `
          github stars
          Serhii,
          Serhii Shramko,
          shramko,
          personal dashboard,
          next js api,
          github followers`,
});

export default function Dashboard() {
  return (
    <section className="mx-auto mb-16 flex max-w-3xl flex-col items-start justify-center">
      <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white">
        Dashboard
      </h1>
      <div className="mb-8">
        <p className="mb-4 text-gray-600 dark:text-gray-400">
          This is my personal dashboard, built with{' '}
          <a
            className="underline decoration-gray-300 decoration-1 underline-offset-[3px] transition-[text-decoration-color] duration-150 ease-out-expo hover:decoration-gray-500 dark:decoration-gray-600 dark:hover:decoration-gray-400"
            href="https://nextjs.org/docs/pages/building-your-application/routing/api-routes"
            rel="noopener"
            target="_blank"
          >
            Next.js API
          </a>{' '}
          routes deployed as serverless functions. I use this dashboard to track
          various metrics across platforms like GitHub, and more in the near
          future.
        </p>
      </div>
      <h2 className="mb-4 text-2xl font-bold tracking-tight text-black md:text-4xl dark:text-white">
        Statistics
      </h2>
      <div className="my-2 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
        <TimeAsSoftwareEngineer />
        <BlogViewsCard />
        <GithubFollowers />
        <GitHubStars />
      </div>
      <div className="my-2 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
        <MonthlyUsers />
      </div>
    </section>
  );
}
