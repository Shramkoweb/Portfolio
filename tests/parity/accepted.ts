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
];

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
    if (results[key].status === 405) {
      results[key] = results['GET /api/missing {}'];
    }
  }
  return JSON.stringify(results, null, 2);
}

/**
 * `group` is the kind of check (`http`, `html-head`, `html-dom`,
 * `rendered-head/<project>`, `rendered-dom/<project>`), `name` the page path
 * or the probe group, `text` the stored value: JSON for http and head checks,
 * an indented text tree for dom checks.
 */
export function accept(group: string, name: string, text: string): string {
  if (group === 'http') {
    const policy = addScriptSrcAttr(text);
    return name === 'api' ? removeGitHubRoute(policy) : policy;
  }
  if (/^(html|rendered)-dom/.test(group)) {
    return rewrite(dom(text), [
      ...DOM_CHANGES,
      ...VIDEO_CHANGES,
      ...(name === '/dashboard' ? DASHBOARD_CHANGES : []),
    ]);
  }
  return text;
}
