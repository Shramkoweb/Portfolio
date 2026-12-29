// Differences between the recording and the changed site that were reviewed
// and accepted. Each rule rewrites both sides to a common form before they
// are compared, so anything it does not name still has to match. The
// recording itself is never edited.
//
// Start every change with no rules. Add one only for a difference you have
// looked at and can explain, next to the reason, and delete the rules again
// once the change is merged and a new recording is made.

// useId output depends on the tree above the component.
const GENERATED_ID = /:[rR][0-9a-z]*:|_[rR]_[0-9A-Za-z]+_|«[rR][0-9a-z]*»/g;

function dom(value: string): string {
  const ids = new Map<string, string>();
  return value.replace(GENERATED_ID, (id) => {
    if (!ids.has(id)) ids.set(id, `generated-id-${ids.size + 1}`);
    return ids.get(id)!;
  });
}

// /sitemap.xml moved from a file next-sitemap wrote into public/ to the
// prerendered route app/sitemap.ts. Next serves a route without
// `accept-ranges` and adds `must-revalidate`, which max-age=0 implies here.
// The body lost `priority` and unused namespaces and gained `lastmod` on the
// guide pages, so its size and hash differ. __tests__/sitemap.test.ts checks
// the dates, and `sitemap lists the same pages` the URLs.
function sitemapRoute(text: string): string {
  const responses = JSON.parse(text);
  for (const [label, response] of Object.entries<any>(responses)) {
    if (!label.endsWith(' /sitemap.xml')) continue;
    const { headers } = response;
    delete headers['accept-ranges'];
    headers['cache-control'] = headers['cache-control'].replace(
      /^public, max-age=0, must-revalidate$/,
      'public, max-age=0',
    );
    delete response.bytes;
    delete response.sha256;
  }
  return JSON.stringify(responses, null, 2);
}

type Recorded = { headers: Record<string, string>; [field: string]: unknown };

// A page with a Markdown twin names it in a Link header. Only the header that
// belongs to the probed path is dropped: a wrong twin still fails.
function dropMarkdownAlternate(probe: string, { headers }: Recorded) {
  const [, twin] =
    /^<https:\/\/shramko\.dev(\/\S+)\.md>; rel="alternate"; type="text\/markdown"$/.exec(
      headers.link ?? '',
    ) ?? [];
  if (!twin) return;
  const path = twin === '/index' ? '/' : twin;
  if (probe.split(/[ ?]/).some((part) => part.toLowerCase() === path)) {
    delete headers.link;
  }
}

// /blog answers with Markdown now, and prerendered Markdown is served whatever
// the method, where the function answered 405. The content of these answers is
// covered by __tests__/api/markdown.test.ts and tests/visual/agents.spec.ts.
const NEW_MARKDOWN_ANSWERS = new Set([
  'Accept: text/markdown /blog',
  'Accept: text/markdown, text/html, */* /blog',
  'Accept: text/markdown, text/html;q=0.9 /blog',
  'Accept: text/markdown;q=1.0 /blog',
  'GET /api/markdown/blog {}',
  'POST /blog/react-useref.md {}',
  'POST /api/markdown/blog/react-useref {}',
]);

// Still a 404, but Next answers it with the site's page instead of the
// function's plain text: the prerendered route knows every path it has.
const MARKDOWN_NOT_FOUND = new Set([
  'GET /blog/react-useref.md.md {}',
  'GET /blog/missing-post.md {}',
  'GET /blog/missing-post {"accept":"text/markdown"}',
  'GET /snippets/missing-snippet.md {}',
  'GET /api/markdown/blog/missing-post {}',
  'GET /api/markdown/pages/react-useref {}',
  'GET /api/markdown/blog/..%2F..%2Fpackage {}',
]);

// robots.txt: training opt-out token, Content-Signal lines and new agents.
// llms.txt: links to Markdown twins. Only the bodies differ.
const CHANGED_FILE = /^(GET|Amazonbot|Googlebot) \/(robots|llms)\.txt( \{\})?$/;

function http(value: string): string {
  const probes = JSON.parse(value) as Record<string, Recorded>;
  for (const [probe, response] of Object.entries(probes)) {
    dropMarkdownAlternate(probe, response);
    if (NEW_MARKDOWN_ANSWERS.has(probe)) delete probes[probe];
    if (MARKDOWN_NOT_FOUND.has(probe)) {
      delete response.headers['content-type'];
      delete response.headers['cache-control'];
      delete response.body;
    }
    if (CHANGED_FILE.test(probe)) {
      delete response.body;
      delete response.bytes;
      delete response.sha256;
    }
  }
  return JSON.stringify(probes, null, 2);
}

// A snippet's TechArticle has an image, the social card posts already use.
const SNIPPET_IMAGE =
  /^ *"image": "https:\/\/shramko\.dev\/og\?title=[^"]+",\n/gm;

/**
 * `group` is the kind of check (`http`, `html-head`, `html-dom`,
 * `rendered-head/<project>`, `rendered-dom/<project>`), `name` the page path
 * or the probe group, `text` the stored value: JSON for http and head checks,
 * an indented text tree for dom checks.
 */
export function accept(group: string, name: string, text: string): string {
  if (/^(html|rendered)-dom/.test(group)) return dom(text);
  if (group === 'http') {
    return http(name === 'bots' ? sitemapRoute(text) : text);
  }
  if (/^(html|rendered)-head/.test(group) && name.startsWith('/snippets/')) {
    return text.replace(SNIPPET_IMAGE, '');
  }
  return text;
}
