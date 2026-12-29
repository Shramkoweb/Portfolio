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

/**
 * `group` is the kind of check (`http`, `html-head`, `html-dom`,
 * `rendered-head/<project>`, `rendered-dom/<project>`), `name` the page path
 * or the probe group, `text` the stored value: JSON for http and head checks,
 * an indented text tree for dom checks.
 */
export function accept(group: string, name: string, text: string): string {
  if (/^(html|rendered)-dom/.test(group)) return dom(text);
  if (group === 'http' && name === 'bots') return sitemapRoute(text);
  return text;
}
