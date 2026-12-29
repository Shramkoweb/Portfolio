import { renderLlms } from '@/lib/llms';

export const dynamic = 'force-static';

export async function GET() {
  return new Response(await renderLlms({ full: true }), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
