import { notFoundPages, projectMarkdownPages } from './routes';

// Differences between the recording (Pages Router) and the migrated site that
// were reviewed and accepted. Each rule rewrites both sides to a common form
// before they are compared, so anything it does not name still has to match.
// The recording itself is never edited.

type Head = {
  title: string;
  html: string;
  body: string;
  meta: { key: string; content: string; media?: string; inHead: boolean }[];
  links: { link: string; inHead: boolean }[];
  jsonLd: unknown[];
  inlineStyles: string[];
};

type Responses = Record<
  string,
  { status: number; headers: Record<string, string>; sha256?: string }
>;

const ROOT = 'https://shramko.dev';
const notFound = new Set(notFoundPages);

const IMAGE_PRELOAD = /^as="image" .*rel="preload"/;

function head(value: Head, name: string): Head {
  const links = new Map<string, boolean>();
  for (const entry of value.links) {
    const link = entry.link
      // The Pages Router marks the tags next/head manages.
      .replace(/(^| )data-next-head=""( |$)/, (_, before, after) =>
        before && after ? ' ' : '',
      )
      // Next's Metadata API prints the root URL without the trailing slash.
      // Both forms name the same resource.
      .replace(
        `href="${ROOT}/" rel="canonical"`,
        `href="${ROOT}" rel="canonical"`,
      );
    // The Pages Router preloads a priority image twice: once from next/head
    // and once from next/image itself, outside <head>. It also leaves the
    // preload React emits for an eager image in <body>, where the App Router
    // hoists it into <head>. A preload link works the same in either place.
    links.set(
      link,
      (links.get(link) ?? false) || entry.inHead || IMAGE_PRELOAD.test(link),
    );
  }

  return {
    ...value,
    meta: value.meta
      .map((entry) =>
        entry.key === 'og:url' && entry.content === `${ROOT}/`
          ? { ...entry, content: ROOT }
          : entry,
      )
      .filter(({ key, content }) => {
        if (!notFound.has(name)) return true;
        // The 404 document is one static file for every unknown URL. The
        // Pages Router gave it the canonical and og:url of /404 (and patched
        // them after hydration); the migrated one states neither.
        if (key === 'og:url') return false;
        // The App Router adds its own noindex next to the page's
        // "noindex, follow".
        return !(key === 'robots' && content === 'noindex');
      }),
    links: [...links]
      .filter(
        ([link]) => !(notFound.has(name) && link.includes('rel="canonical"')),
      )
      .map(([link, inHead]) => ({ link, inHead }))
      .sort((a, b) => a.link.localeCompare(b.link)),
  };
}

// useId output depends on the router and on the tree above the component.
const GENERATED_ID = /:[rR][0-9a-z]*:|_[rR]_[0-9A-Za-z]+_|«[rR][0-9a-z]*»/g;

function dom(value: string, name: string): string {
  const ids = new Map<string, string>();
  return (
    value
      // next/link printed a same-page "#id" href resolved against the page's
      // path; the App Router prints it as written. Both name the same target.
      .replaceAll(`href="${name}#`, 'href="#')
      .replace(GENERATED_ID, (id) => {
        if (!ids.has(id)) ids.set(id, `generated-id-${ids.size + 1}`);
        return ids.get(id)!;
      })
  );
}

// Statically prerendered App Router documents carry inline scripts that no
// fixed hash list can cover, so the policy allows inline scripts instead; in
// exchange nothing evaluates code in the browser any more, and 'unsafe-eval'
// is gone. See the comment on scriptSrc in next.config.js.
const RECORDED_SCRIPT_SRC =
  "script-src 'self' 'unsafe-eval' 'sha256-cd+HpnSsLaEz1lKWBNn+k+xOe1m2p5ZgfjoyNvHy9eU='";
const MIGRATED_SCRIPT_SRC = "script-src 'self' 'unsafe-inline'";
// Pages that had no getStaticProps. The Pages Router sent them without
// Cache-Control; the App Router sends every prerendered page with the value
// the pages that had getStaticProps already carried.
const AUTO_STATIC_PAGES = new Set([
  // The literal URL /404 is the prerendered not-found document itself.
  '/404',
  '/about',
  '/bookmarks',
  '/dashboard',
  '/gear',
  '/learning',
  '/quizlet-list',
  '/quizlet-list/privacy-policy',
  '/quizlet-list/quizlet-chrome-extension',
  '/quizlet-list/quizlet-import-csv',
  '/udemy-reset-progress',
  '/udemy-reset-progress/progress-not-updating',
  '/udemy-reset-progress/troubleshooting',
]);
const PRERENDER_CACHE_CONTROL = 's-maxage=31536000';
const markdownTwins = new Set(projectMarkdownPages);

function responses(value: Responses): Responses {
  for (const [probe, response] of Object.entries(value)) {
    const { headers } = response;
    const paths = probe.split(' ');
    // next-sitemap lists the pages in build order, which the router decides.
    // The entries are the same, priority and lastmod included; "sitemap lists
    // the same pages" in http.spec.ts still compares the URLs.
    if (paths.includes('/sitemap.xml')) delete response.sha256;
    if (headers['content-type']?.startsWith('text/html')) {
      if (
        headers['cache-control'] === PRERENDER_CACHE_CONTROL &&
        paths.some((path) => AUTO_STATIC_PAGES.has(path))
      )
        delete headers['cache-control'];
      // KNOWN LOSS, not a preference: next.config.js adds "Vary: Accept" to
      // the HTML of pages that also answer in Markdown, and a prerendered App
      // Router page replaces Vary with its own list, here and on Vercel
      // (production already shows it on the prerendered /quizlet-list/to/*
      // and on every post). No cache can mix the formats because of it: the
      // HTML is "max-age=0, must-revalidate", and the Markdown response
      // keeps its Vary.
      if (headers.vary && paths.some((path) => markdownTwins.has(path))) {
        const fields = headers.vary
          .split(', ')
          .filter((field) => field !== 'accept');
        if (fields.length) headers.vary = fields.join(', ');
        else delete headers.vary;
      }
    }
    const policy = headers['content-security-policy'];
    if (policy)
      headers['content-security-policy'] = policy.replace(
        RECORDED_SCRIPT_SRC,
        MIGRATED_SCRIPT_SRC,
      );
  }
  return value;
}

export function accept(group: string, name: string, text: string): string {
  const json = <T>(rule: (value: T, name: string) => T) =>
    `${JSON.stringify(rule(JSON.parse(text) as T, name), null, 2)}\n`;

  if (group === 'http') return json(responses);
  if (/^(html|rendered)-head/.test(group)) return json(head);
  if (/^(html|rendered)-dom/.test(group)) return dom(text, name);
  return text;
}
