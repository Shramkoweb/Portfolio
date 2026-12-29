import { apiRoute, text } from '@/lib/api/route';
import { SITE_URL } from '@/lib/constants';
import { toMarkdown } from '@/lib/markdown/to-markdown';
import { getPostBySlug, getPostSlugs } from '@/lib/posts/api';
import { getSnippetBySlug, getSnippetSlugs } from '@/lib/snippets/api';

const SOURCES = {
  blog: { getSlugs: getPostSlugs, getBySlug: getPostBySlug },
  snippets: { getSlugs: getSnippetSlugs, getBySlug: getSnippetBySlug },
};

type SourceType = keyof typeof SOURCES;
type Context = { params: Promise<{ type: string; slug: string }> };

function isSourceType(type: string): type is SourceType {
  return Object.hasOwn(SOURCES, type);
}

const handler = apiRoute<Context>(async (request, { params }) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return text(405, 'Method not allowed\n', { Allow: 'GET, HEAD' });
  }

  const { type, slug } = await params;

  // The slug allowlist is what keeps a crafted slug from reading other files.
  if (!isSourceType(type) || !(await SOURCES[type].getSlugs()).includes(slug)) {
    return text(404, 'Not found\n');
  }

  const { data, content } = await SOURCES[type].getBySlug(slug);
  const url = `${SITE_URL}/${type}/${slug}`;

  return new Response(toMarkdown({ ...data, url, content }), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Link: `<${url}>; rel="canonical"`,
      Vary: 'Accept',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
});

export {
  handler as DELETE,
  handler as GET,
  handler as HEAD,
  handler as OPTIONS,
  handler as PATCH,
  handler as POST,
  handler as PUT,
};
