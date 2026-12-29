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
  const responses = JSON.parse(text) as Record<string, Recorded>;
  for (const [label, response] of Object.entries(responses)) {
    if (!label.endsWith(' /sitemap.xml')) continue;
    const { headers } = response;
    delete headers['accept-ranges'];
    headers['cache-control'] = headers['cache-control']!.replace(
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

// The troubleshooting guide states in JSON-LD the update date it already shows.
const GUIDE_MODIFIED = /^ *"dateModified": "2026-11-05T00:00:00\.000Z",\n/m;

// Each entry rewrites the recorded form into the current one.
const DOM_CHANGES: [RegExp, string][] = [
  // `bg-opacity-60` does nothing in Tailwind 4, so it was removed.
  [/(<nav aria-label="Main" class="[^"]*bg-gray-50) bg-opacity-60(?= )/g, '$1'],
  // The menu button says whether the menu is open.
  [/<button (?=aria-label="Toggle menu")/g, '<button aria-expanded="false" '],
  // The theme button's label already changes with the theme; a pressed state on
  // top of it said the opposite.
  [
    /(<button aria-label="Switch to (?:dark|light) mode") aria-pressed="(?:true|false)"/g,
    '$1',
  ],
  // `inert` takes the collapsed table of contents out of the accessibility
  // tree, and replaces the two attributes that kept only pointer and Tab out.
  [
    /(<ul class="[^"]*" id="toc-list") style="opacity:\s?0;\s?pointer-events:\s?none;?"/g,
    '$1 inert="" style="opacity:0"',
  ],
  [/(<a class="block py-1 [^"]*" href="#[^"]*") tabindex="-1"/g, '$1'],
  // The scroll area of a code block takes focus, so a keyboard can scroll it in
  // Safari too.
  [
    /<div class="overflow-x-auto">/g,
    '<div aria-label="Code" class="overflow-x-auto" role="group" tabindex="0">',
  ],
  // The name of a reaction button says the count the badge shows.
  [/(<button aria-label="Champion, )123(?= reactions")/g, '$199+'],
  // Contrast of the badge in the dark theme, 4.43:1 before.
  [
    /(<span aria-live="polite" class="absolute [^"]* bg-gray-200 dark:bg-gray-)700(?= )/g,
    '$1800',
  ],
];

// The two syntax colors under 4.5:1 were replaced. A token's class is a hash
// of its colors, so the class changes with them.
const SYNTAX_COLORS: [RegExp, string][] = [
  [/\b_1jdh33\b/g, '_1rwuzr'],
  [/\b_21nrsd\b/g, '_egs09v'],
];
const SYNTAX_RULES: [RegExp, string][] = [
  [
    /^\._1jdh33\{--shiki-light:#E36209;--shiki-dark:#FFAB70\}$/,
    '._1rwuzr{--shiki-light:#c35408;--shiki-dark:#FFAB70}',
  ],
  [
    /^\._21nrsd\{--shiki-light:#6A737D;--shiki-dark:#6A737D\}$/,
    '._egs09v{--shiki-light:#6A737D;--shiki-dark:#757f8a}',
  ],
];

const PAGE_CHANGES: Record<string, [RegExp, string][]> = {
  // Contrast of the project titles in the light theme, 4.22:1 before.
  '/': [
    [
      /(<h3 class=")bg-gray-800( [^"]* tracking-tight)(?= dark:text-gray-100)/g,
      '$1bg-gray-900$2 dark:bg-gray-800',
    ],
  ],
  // Contrast of the job dates and places in the light theme, 2.72:1 before.
  '/about': [
    [
      /<em class="text-gray-300 text-xs">/g,
      '<em class="text-gray-500 dark:text-gray-300 text-xs">',
    ],
  ],
  // The role hid two screenshots, and their alt text, from screen readers.
  '/quizlet-list': [
    [/(<img alt="A screenshot [^\n]*) role="presentation"/g, '$1'],
  ],
};

// The clips no longer autoplay from markup: a script starts them in view unless
// the visitor prefers reduced motion. Controls pause them; the size and poster
// hold their place until then.
const VIDEO_CHANGES: [RegExp, string][] = [
  [
    /(<video aria-label="Animated illustration[^"]*") autoplay="" (class="[^"]*") loop="" muted="" playsinline="">/g,
    '$1 $2 controls="" height="368" loop="" muted="" playsinline="" poster="/static/images/404-poster.webp" preload="none" width="614">',
  ],
  [
    /(<video aria-label="Demo of Udemy[^"]*") autoplay="" (class="[^"]*") loop="" muted="" playsinline="">/g,
    '$1 $2 controls="" height="1080" loop="" muted="" playsinline="" poster="/static/images/udemy-progress-reset/video-poster.webp" preload="none" width="1664">',
  ],
];

const DASHBOARD_CHANGES: [RegExp, string][] = [
  // The label hid the number on the card from screen readers.
  [/<a aria-label="[^"]*" (class="flex w-full rounded-lg")/g, '<a $1'],
  // Cards that lead nowhere are not links.
  [
    /<a (class="flex w-full rounded-lg") rel="noopener" target="_blank">/g,
    '<div $1>',
  ],
];

function rewrite(text: string, changes: [RegExp, string][]): string {
  return changes.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    text,
  );
}

// The rules are listed in alphabetical order, which the new classes change.
function syntaxColors(text: string): string {
  const head = JSON.parse(text) as { inlineStyles: string[] };
  head.inlineStyles = head.inlineStyles
    .map((rule) => rewrite(rule, SYNTAX_RULES))
    .sort();
  return `${JSON.stringify(head, null, 2)}\n`;
}

// Inline event handlers are refused on top of the existing policy.
function addScriptSrcAttr(text: string): string {
  return text.replaceAll(
    "script-src 'self' 'unsafe-inline'; style-src",
    "script-src 'self' 'unsafe-inline'; script-src-attr 'none'; style-src",
  );
}

// /api/github had no caller and was removed, so it answers like any other
// unknown API path.
function removeGitHubRoute(text: string): string {
  const results = JSON.parse(text) as Record<string, { status: number }>;
  for (const method of ['POST', 'HEAD']) {
    const key = `${method} /api/github {}`;
    if (results[key]?.status === 405) {
      results[key] = results['GET /api/missing {}']!;
    }
  }
  return JSON.stringify(results, null, 2);
}

// oxfmt sorts Tailwind classes (`sortTailwindcss`) and drops repeated ones.
// Neither changes what applies: that follows the order of the stylesheet, and
// the screenshots must still match exactly. Both sides are put in one order, so
// an added or missing class still fails.
const DOM_CLASSES = /(?<= class=")(?:[^"\\]|\\.)*/g;
// The head checks also record the attributes of <body>.
const BODY_CLASSES = /(?<=^ *"body": "class=\\")[^"\\]*/m;

function sortClasses(text: string, classes: RegExp): string {
  return text.replace(classes, (value) =>
    [...new Set(value.split(' '))].sort().join(' '),
  );
}

/**
 * `group` is the kind of check (`http`, `html-head`, `html-dom`,
 * `rendered-head/<project>`, `rendered-dom/<project>`), `name` the page path
 * or the probe group, `text` the stored value: JSON for http and head checks,
 * an indented text tree for dom checks.
 */
export function accept(group: string, name: string, text: string): string {
  if (group === 'http') {
    let result = addScriptSrcAttr(text);
    if (name === 'api') result = removeGitHubRoute(result);
    if (name === 'bots') result = sitemapRoute(result);
    return http(result);
  }
  if (/^(html|rendered)-dom/.test(group)) {
    return sortClasses(
      rewrite(dom(text), [
        ...DOM_CHANGES,
        ...SYNTAX_COLORS,
        ...(PAGE_CHANGES[name] ?? []),
        ...VIDEO_CHANGES,
        ...(name === '/dashboard' ? DASHBOARD_CHANGES : []),
      ]),
      DOM_CLASSES,
    );
  }
  if (/^(html|rendered)-head/.test(group)) {
    const head = sortClasses(syntaxColors(text), BODY_CLASSES);
    if (name.startsWith('/snippets/')) return head.replace(SNIPPET_IMAGE, '');
    if (name === '/udemy-reset-progress/troubleshooting') {
      return head.replace(GUIDE_MODIFIED, '');
    }
    return head;
  }
  return text;
}
