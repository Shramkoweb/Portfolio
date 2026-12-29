import { SITE_URL } from '@/lib/constants';
import { getPostsMetadata } from '@/lib/posts/api';
import { getSnippetsMetadata } from '@/lib/snippets/api';
import type { BaseFrontmatter } from '@/lib/types';

type Entry = {
  title: string;
  url: string;
  description: string;
  markdown?: boolean;
  keywords?: string[];
};

const INTRO = `# Serhii Shramko — Senior Software Engineer

> Personal portfolio, blog, and digital garden of Serhii Shramko, a Senior Software Engineer at BetterMe specializing in frontend development with React, TypeScript, and Next.js. Built with Next.js, TypeScript, and Tailwind CSS. Open source.

In-depth blog posts and production-ready code snippets covering JavaScript, TypeScript, React, Next.js, Node.js, CSS, developer tooling, and AI-assisted development.

Every blog post, snippet and project page is also served as Markdown: append \`.md\` to its URL, or request the page with \`Accept: text/markdown\`.`;

const PAGES: Entry[] = [
  {
    title: 'About',
    url: '/about',
    description:
      'Career, skills, and background of Serhii Shramko — Senior Software Engineer at BetterMe',
    markdown: true,
  },
  {
    title: 'Blog',
    url: '/blog',
    description:
      'Articles on JavaScript, TypeScript, React, Next.js, and web development',
    markdown: true,
  },
  {
    title: 'Snippets',
    url: '/snippets',
    description:
      'Copy-paste code snippets for JavaScript, TypeScript, React, Node.js, and CSS',
    markdown: true,
  },
  {
    title: 'Dashboard',
    url: '/dashboard',
    description:
      'Real-time GitHub and development stats built with Next.js API routes',
  },
  {
    title: 'Gear',
    url: '/gear',
    description: 'Hardware, software, and apps used daily for development',
  },
  {
    title: 'Bookmarks',
    url: '/bookmarks',
    description:
      'Curated open-source projects, engineering books, blogs, and tools',
  },
  {
    title: 'Learning',
    url: '/learning',
    description:
      'Chronological record of books, courses, and projects studied over the years',
  },
];

const PROJECTS: Entry[] = [
  {
    title: 'Quizlet QuickList',
    url: '/quizlet-list',
    description:
      'Browser extension that saves words from any page into lists and exports them for Quizlet, Anki or a spreadsheet',
    markdown: true,
  },
  {
    title: 'How to Import a CSV File into Quizlet',
    url: '/quizlet-list/quizlet-import-csv',
    description:
      'Quizlet has no CSV upload; how to paste a CSV, Excel or Google Sheets list into its Import box so each row becomes one card',
    markdown: true,
  },
  {
    title: 'Import a Word List into Anki',
    url: '/quizlet-list/to/anki',
    description:
      'Free formatter that turns a word list into an Anki text file with a #separator header, plus the import steps',
    markdown: true,
  },
  {
    title: 'Import a Word List into Quizlet',
    url: '/quizlet-list/to/quizlet',
    description:
      "Free formatter that turns a word list into Quizlet's tab-separated import format, plus the import steps",
    markdown: true,
  },
  {
    title: 'Import a Word List into RemNote',
    url: '/quizlet-list/to/remnote',
    description:
      'Free formatter that turns a word list into RemNote "term >> definition" flashcards, plus the paste steps',
    markdown: true,
  },
  {
    title: 'Is There a Quizlet Chrome Extension?',
    url: '/quizlet-list/quizlet-chrome-extension',
    description:
      'Quizlet makes no browser extension; what the Quizlet extensions in the Chrome Web Store do, and one that collects words for Quizlet sets',
    markdown: true,
  },
  {
    title: 'Udemy Progress Reset',
    url: '/udemy-reset-progress',
    description:
      'How to reset Udemy course progress by hand, and a free extension for Chrome, Firefox and Edge that clears every lecture checkbox in one click',
    markdown: true,
  },
  {
    title: 'Udemy Progress Not Updating?',
    url: '/udemy-reset-progress/progress-not-updating',
    description:
      'Why Udemy lectures stay unchecked, why the certificate does not appear, and what "Progress cannot be changed for this item" means',
    markdown: true,
  },
  {
    title: 'Udemy Reset Progress Troubleshooting',
    url: '/udemy-reset-progress/troubleshooting',
    description:
      'What each Udemy Reset Progress error means, and how to fix logouts and boxes that stay checked',
    markdown: true,
  },
];

const PROFILES: Entry[] = [
  {
    title: 'GitHub',
    url: 'https://github.com/shramkoweb',
    description: 'Source code and open-source projects',
  },
  {
    title: 'LinkedIn',
    url: 'https://www.linkedin.com/in/shramko-dev',
    description: 'Professional profile and recommendations',
  },
  {
    title: 'Product Hunt',
    url: 'https://www.producthunt.com/@shramko_dev',
    description: 'Product launches',
  },
];

const OPTIONAL: Entry[] = [
  {
    title: 'RSS Feed',
    url: '/feed.xml',
    description: 'Blog post feed for readers and aggregators',
  },
  {
    title: 'Sitemap',
    url: '/sitemap.xml',
    description: 'Complete URL listing for crawlers',
  },
  {
    title: 'Resume PDF',
    url: '/static/serhii_shramko_frontend.pdf',
    description: 'Downloadable resume',
  },
];

const LLMS_FULL: Entry = {
  title: 'llms-full.txt',
  url: '/llms-full.txt',
  description: 'The same index with the keywords of each article',
};

const toEntries = (
  type: 'blog' | 'snippets',
  items: { data: BaseFrontmatter }[],
) =>
  items
    .map(({ data: { title, slug, description, keywords } }) => ({
      title,
      url: `/${type}/${slug}`,
      description,
      keywords,
      markdown: true,
    }))
    .sort((first, second) => first.title.localeCompare(second.title, 'en'));

export async function renderLlms({ full = false } = {}): Promise<string> {
  const [posts, snippets] = await Promise.all([
    getPostsMetadata(),
    getSnippetsMetadata(),
  ]);

  const renderEntry = ({
    title,
    url,
    description,
    markdown,
    keywords,
  }: Entry) => {
    const href = new URL(markdown && !full ? `${url}.md` : url, SITE_URL).href;
    const line = `- [${title}](${href}): ${description}`;
    return full && keywords
      ? `${line}\n  Keywords: ${keywords.join(', ')}`
      : line;
  };

  const sections = Object.entries({
    Pages: PAGES,
    Projects: PROJECTS,
    'Blog Posts': toEntries('blog', posts),
    'Code Snippets': toEntries('snippets', snippets),
    'Social & Professional': PROFILES,
    Optional: full ? OPTIONAL : [LLMS_FULL, ...OPTIONAL],
  }).map(
    ([heading, entries]) =>
      `## ${heading}\n\n${entries.map(renderEntry).join('\n')}`,
  );

  return `${[INTRO, ...sections].join('\n\n')}\n`;
}
