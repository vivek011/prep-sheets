import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/ui';
import { Practice, type PracticeQuestion } from '@/features/practice/practice';
import { getContent } from '@/lib/content';
import { renderMarkdown } from '@/lib/content/render';

export const metadata: Metadata = { title: 'Practice' };

export default async function PracticePage() {
  const { sheets } = getContent();
  const questions: PracticeQuestion[] = await Promise.all(
    sheets.flatMap((s) => {
      const titles = new Map(s.sections.flatMap((x) => x.blocks.map((b) => [b.id, b.title] as const)));
      return s.questions.map(async (q) => ({
        key: `${s.slug}/${q.id}`, sheet: s.slug, sheetTitle: s.title, question: q.question, level: q.level,
        followUps: q.followUps, answerHtml: (await renderMarkdown(q.answer)).html,
        blocks: q.blockIds.map((id) => ({ id, title: titles.get(id)! })),
      }));
    }),
  );
  return (
    <>
      <PageHeader title="Practice" />
      <div className="page py-8">
        <Suspense><Practice questions={questions} sheets={sheets.filter((s) => s.questions.length).map((s) => ({ slug: s.slug, title: s.title }))} /></Suspense>
      </div>
    </>
  );
}
