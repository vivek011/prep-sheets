import { getContent } from '@/lib/content';
import { buildDocs } from '@/lib/search';

export const dynamic = 'force-static';

export function GET() {
  return Response.json(buildDocs(getContent()));
}
