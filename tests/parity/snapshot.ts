// Playwright serializes this function, so it cannot use anything outside it: https://playwright.dev/docs/evaluating
export function snapshotDocument(source: string | null) {
  const doc = source
    ? new DOMParser().parseFromString(source, 'text/html')
    : document;

  const normalizeUrl = (value: string) =>
    value
      .replace(
        /(\/_next\/static\/(?:media|chunks|css)\/[^\s"',)]*?)[.-][0-9a-f]{8,}(\.[a-z0-9]+)/g,
        '$1.HASH$2',
      )
      .replace(/([?&])dpl=[^&\s"']*&?/g, '$1')
      .replace(/[?&]$/, '');

  const attribute = (element: Element, name: string) => {
    let value = element.getAttribute(name) ?? '';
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
    'script',
    'style',
    'template',
    'next-route-announcer',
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
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent ?? '';
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;

      const element = child as Element;
      const tag = element.tagName.toLowerCase();
      if (SKIPPED_TAGS.has(tag)) continue;
      if (element.hasAttribute('hidden') && !element.textContent?.trim()) {
        continue;
      }
      if (tag === 'canvas') {
        flush();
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
    .filter(({ key }) => !['next-head-count', 'next-size-adjust'].includes(key))
    .sort((a, b) =>
      `${a.key}\n${a.content}`.localeCompare(`${b.key}\n${b.content}`),
    );

  const links = [...doc.querySelectorAll('link')]
    .filter((element) => {
      const rel = element.getAttribute('rel') ?? '';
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

  const jsonLd = [...doc.querySelectorAll('script[type="application/ld+json"]')]
    .map((element) => JSON.parse(element.textContent ?? 'null') as unknown)
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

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
    html: attributes(html, ['data-release']),
    body: attributes(doc.body),
    meta,
    links,
    jsonLd,
    inlineStyles,
    dom: lines.join('\n'),
  };
}
