import { getMarkdownPaths, getMarkdownTwin } from '@/lib/markdown/documents';

type Context = { params: Promise<{ path: string[] }> };

// Written at build time, like the pages these are twins of. An unknown path is
// a 404 before the handler runs, so a crafted one never reaches the file system.
export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getMarkdownPaths()).map((path) => ({ path }));
}

export async function GET(_request: Request, { params }: Context) {
  const { url, markdown } = await getMarkdownTwin((await params).path);

  return new Response(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Link: `<${url}>; rel="canonical"`,
      Vary: 'Accept',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
