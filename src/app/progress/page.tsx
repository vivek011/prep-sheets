import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { ProgressPanel } from '@/features/progress/progress-panel';
import { getContent } from '@/lib/content';
import { blockIdsOf } from '@/lib/content/derive';

export const metadata: Metadata = { title: 'Progress' };

export default function ProgressPage() {
  const sheets = getContent().sheets.map((s) => ({
    slug: s.slug, title: s.title, blockIds: blockIdsOf(s), questionKeys: s.questions.map((q) => `${s.slug}/${q.id}`),
  }));
  return (
    <>
      <PageHeader title="Progress" />
      <div className="page py-8"><ProgressPanel sheets={sheets} /></div>
    </>
  );
}
