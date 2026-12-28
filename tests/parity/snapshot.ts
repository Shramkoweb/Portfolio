// Runs inside the browser (page.evaluate), so it must stay self-contained:
// no imports, no closures over module scope.
//
// Everything that is allowed to differ between two builds of the same site is
// normalized here and nowhere else. Each rule says why the difference is not
// a regression; anything not listed is compared verbatim.
export function snapshotDocument(source: string | null) {
  const doc = source
    ? new DOMParser().parseFromString(source, 'text/html')
    : document;

  // React's useId output: the format and the counters depend on the router
  // and on the tree above the component, not on what the page shows.
  const generatedIds = new Map<string, string>();
  const GENERATED_ID =
    /^(?::[A-Za-z0-9]+:|_[rR]_[A-Za-z0-9]+_|«[A-Za-z0-9]+»)$/;
  const stableId = (value: string) => {
    if (!GENERATED_ID.test(value)) return value;
    if (!generatedIds.has(value))
      generatedIds.set(value, `generated-id-${generatedIds.size + 1}`);
    return generatedIds.get(value)!;
  };
  const ID_REFERENCES = new Set([
    'id',
    'for',
    'aria-controls',
    'aria-labelledby',
    'aria-describedby',
    'aria-owns',
  ]);

  const normalizeUrl = (value: string) =>
    value
      // Content hashes of bundled assets change with every build.
      .replace(
        /(\/_next\/static\/(?:media|chunks|css)\/[^\s"',)]*?)[.-][0-9a-f]{8,}(\.[a-z0-9]+)/g,
        '$1.HASH$2',
      )
      // Deployment id query parameter, present only on some builds.
      .replace(/([?&])dpl=[^&\s"']*&?/g, '$1')
      .replace(/[?&]$/, '');

  const attribute = (element: Element, name: string) => {
    let value = element.getAttribute(name) ?? '';
    if (ID_REFERENCES.has(name))
      value = value.split(/\s+/).map(stableId).join(' ');
    if (name === 'href' && value.startsWith('#'))
      value = `#${stableId(value.slice(1))}`;
    if (name === 'class') value = value.trim().split(/\s+/).join(' ');
    if (['src', 'srcset', 'href', 'imagesrcset', 'poster'].includes(name))
      value = normalizeUrl(value);
    return value;
  };

  const attributes = (element: Element, skip: string[] = []) =>
    [...element.attributes]
      .map(({ name }) => name)
      .filter((name) => !skip.includes(name))
      .sort()
      .map((name) => `${name}=${JSON.stringify(attribute(element, name))}`)
      .join(' ');

  const SKIPPED_TAGS = new Set([
    // Not rendered content. JSON-LD and inline styles are captured below.
    'script',
    'style',
    'template',
    // Each router has its own live region for route changes.
    'next-route-announcer',
    // Hoisted into <head> by the browser or by React; captured below.
    'title',
    'meta',
    'link',
  ]);

  const lines: string[] = [];
  const walk = (node: Node, depth: number) => {
    let text = '';
    const flush = () => {
      const collapsed = text.replace(/\s+/g, ' ').trim();
      if (collapsed)
        lines.push(`${'  '.repeat(depth)}${JSON.stringify(collapsed)}`);
      text = '';
    };

    for (const child of node.childNodes) {
      // Text split by React's <!-- --> markers is one run of text to a reader.
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent ?? '';
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;

      const element = child as Element;
      const tag = element.tagName.toLowerCase();
      if (SKIPPED_TAGS.has(tag)) continue;
      // The Pages Router mounts into <div id="__next">; the App Router mounts
      // into <body>. The wrapper has no styles of its own.
      if (tag === 'div' && element.id === '__next') {
        flush();
        walk(element, depth);
        continue;
      }
      // Streamed Suspense payloads and the wrappers React leaves around
      // streamed metadata: hidden, and moved into place before first paint.
      if (element.hasAttribute('hidden') && !element.textContent?.trim()) {
        continue;
      }
      if (tag === 'canvas') {
        flush();
        // The starfield sizes itself to the window after mount.
        lines.push(
          `${'  '.repeat(depth)}<canvas ${attributes(element, ['width', 'height', 'style', 'data-drawn'])}>`,
        );
        continue;
      }

      flush();
      const rendered = attributes(element);
      lines.push(
        `${'  '.repeat(depth)}<${tag}${rendered ? ` ${rendered}` : ''}>`,
      );
      walk(element, depth + 1);
    }
    flush();
  };
  walk(doc.body, 0);

  const meta = [...doc.querySelectorAll('meta')]
    .map((element) => {
      const key =
        element.getAttribute('name') ??
        element.getAttribute('property') ??
        element.getAttribute('http-equiv') ??
        (element.hasAttribute('charset') ? 'charset' : null);
      if (!key) return null;
      let content =
        element.getAttribute('content') ??
        element.getAttribute('charset') ??
        '';
      if (key === 'charset') content = content.toLowerCase();
      // "width=device-width , initial-scale=1.0" and
      // "width=device-width, initial-scale=1" are the same viewport.
      if (key === 'viewport')
        content = content
          .split(',')
          .map((part) => part.trim().replace(/=1\.0$/, '=1'))
          .join(', ');
      const media = element.getAttribute('media');
      return {
        key,
        content,
        ...(media && { media }),
        inHead: doc.head.contains(element),
      };
    })
    .filter((entry) => entry !== null)
    // Bookkeeping tags the routers add for themselves.
    .filter(({ key }) => !['next-head-count', 'next-size-adjust'].includes(key))
    .sort((a, b) =>
      `${a.key}\n${a.content}`.localeCompare(`${b.key}\n${b.content}`),
    );

  const links = [...doc.querySelectorAll('link')]
    .filter((element) => {
      const rel = element.getAttribute('rel') ?? '';
      // Which chunks and stylesheets a page loads is the bundler's business;
      // the rendered result is compared by the screenshots.
      if (['stylesheet', 'modulepreload', 'prefetch'].includes(rel))
        return false;
      if (rel === 'preload') return element.getAttribute('as') === 'image';
      return true;
    })
    .map((element) => ({
      link: attributes(element, ['data-precedence', 'nonce']),
      inHead: doc.head.contains(element),
    }))
    .sort((a, b) => a.link.localeCompare(b.link));

  // JSON-LD may sit in <head> or <body>: crawlers read both.
  const jsonLd = [...doc.querySelectorAll('script[type="application/ld+json"]')]
    .map((element) => JSON.parse(element.textContent ?? 'null') as unknown)
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

  // Inline styles carry the syntax-highlighting palette. The compiler emits
  // every class its build worker has seen so far, in the order it saw them,
  // so only the rules this document uses are comparable between builds.
  const inlineStyles = [...doc.querySelectorAll('style')]
    .map((element) => element.textContent ?? '')
    .filter((css) => css.trim() && !css.includes('next-route-announcer'))
    .flatMap((css) => css.match(/[^{}]+\{[^{}]*\}/g) ?? [css])
    .map((rule) => rule.trim())
    .filter((rule) => {
      const [, className] = /^\.([\w-]+)\{/.exec(rule) ?? [];
      return !className || doc.getElementsByClassName(className).length > 0;
    })
    .sort();

  const html = doc.documentElement;
  return {
    title: doc.title,
    // data-release is the build timestamp.
    html: attributes(html, ['data-release']),
    body: attributes(doc.body),
    meta,
    links,
    jsonLd,
    inlineStyles,
    dom: lines.join('\n'),
  };
}
