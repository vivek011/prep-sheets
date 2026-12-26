import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LevelBadge, PageHeader, Tile } from '@/components/ui';
import { CodeTabs, type RenderedCode } from '@/features/sheet/code-tabs';
import { Contents } from '@/features/sheet/contents';
import { CopyLink } from '@/features/sheet/copy-link';
import { BlockShell, LearningProvider, SectionShell } from '@/features/sheet/learning';
import { getContent, getSheet, getTechnology } from '@/lib/content';
import { blockIdsOf, readingMinutes } from '@/lib/content/derive';
import { highlight, renderMarkdown } from '@/lib/content/render';
import type { Block, Code, NoteKind } from '@/lib/content/schema';
import { formatDay } from '@/lib/dates';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getContent().sheets.map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const sheet = getSheet((await params).slug);
  return { title: sheet?.title, description: sheet?.description };
}

const noteLabel: Record<NoteKind, string> = {
  tip: 'Tip', performance: 'Speed', remember: 'Remember', practice: 'Good practice', warning: 'Watch out',
};

const renderCode = async (id: string, label: string, c: Code): Promise<RenderedCode> => ({ id, label, ...c, html: await highlight(c.code, c.language) });

async function BlockCard({ block }: { block: Block }) {
  const tabs = [await renderCode('quick', 'Quick reference', block.quick)];
  if (block.detailed) tabs.push(await renderCode('detailed', 'Detailed example', block.detailed));
  return (
    <BlockShell id={block.id} title={block.title} summary={block.summary} since={block.since}>
      <CodeTabs tabs={tabs} />
      {block.notes.length > 0 && (
        <dl className="mt-5 grid gap-x-4 gap-y-2 text-[15px] leading-6 sm:grid-cols-[max-content_1fr]">
          {block.notes.map((n) => (
            <div key={n.text} className="contents">
              <dt className={`font-medium ${n.kind === 'warning' ? 'text-warning' : 'text-accent'}`}>{noteLabel[n.kind]}</dt>
              <dd className="mb-2 sm:mb-0">{n.text}</dd>
            </div>
          ))}
        </dl>
      )}
      <ul aria-label="Tags" className="mt-5 flex flex-wrap gap-1.5">{block.tags.map((t) => <li key={t} className="chip">{t}</li>)}</ul>
    </BlockShell>
  );
}

export default async function SheetPage({ params }: Props) {
  const sheet = getSheet((await params).slug);
  if (!sheet) notFound();
  const content = getContent();
  const technology = getTechnology(sheet.technology);
  const category = content.categories.find((c) => c.id === technology.category)!;
  const notes = content.notes.filter((n) => n.sheet === sheet.slug);
  const related = content.sheets.filter((s) => sheet.related.includes(s.slug));
  const answers = await Promise.all(sheet.questions.map((q) => renderMarkdown(q.answer)));

  const toc = [
    ...sheet.sections.map((s) => ({ id: s.id, title: s.title, blocks: s.blocks.map((b) => ({ id: b.id, title: b.title })) })),
    ...(sheet.questions.length ? [{ id: 'questions', title: 'Interview questions', blocks: [] }] : []),
    ...(notes.length ? [{ id: 'notes', title: 'My notes', blocks: [] }] : []),
  ];

  return (
    <>
      <PageHeader
        title={sheet.title}
        above={
          <div className="mb-5 flex flex-wrap items-center gap-3 text-sm">
            <Tile short={technology.short} small />
            <Link href={`/categories/${category.id}`} className="py-1 text-muted hover:text-text">{category.name}</Link>
            {sheet.version && <span className="rounded-md border border-line-strong px-2 py-0.5 font-mono text-xs">v{sheet.version}</span>}
            <LevelBadge level={sheet.level} />
          </div>
        }
      >
        <p className="mt-4 max-w-3xl text-lg leading-7 text-muted">{sheet.description}</p>
        <p className="mt-3 text-sm text-muted">{readingMinutes(sheet)} min read, updated {formatDay(sheet.updatedAt)}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {sheet.questions.length > 0 && <Link href={`/practice?sheet=${sheet.slug}`} className="btn btn-primary">Practise {sheet.questions.length} questions</Link>}
          <CopyLink />
        </div>
      </PageHeader>

      <LearningProvider slug={sheet.slug} blockIds={blockIdsOf(sheet)} contents={<Contents sections={toc} />}>
        {sheet.sections.map((s) => (
          <SectionShell key={s.id} id={s.id} title={s.title} summary={s.summary} blockIds={s.blocks.map((b) => b.id)}>
            {s.blocks.map((b) => <BlockCard key={b.id} block={b} />)}
          </SectionShell>
        ))}

        {sheet.questions.length > 0 && (
          <section aria-labelledby="questions" className="mb-12">
            <h2 id="questions" data-toc="questions" className="mb-6 text-[30px] font-bold leading-9">Interview questions</h2>
            <div className="card divide-y divide-line">
              {sheet.questions.map((q, i) => (
                <details key={q.id} id={q.id} className="group">
                  <summary className="flex min-h-14 items-center gap-4 px-4 py-3 marker:content-none hover:bg-raised md:px-6">
                    <span className="flex-1 font-medium">{q.question}</span>
                    <LevelBadge level={q.level} />
                  </summary>
                  <div className="space-y-4 px-4 pb-6 pt-2 md:px-6">
                    <div className="prose-note" dangerouslySetInnerHTML={{ __html: answers[i]!.html }} />
                    {q.followUps.length > 0 && (
                      <div>
                        <p className="font-medium">They may ask next</p>
                        <ul className="mt-1 list-disc pl-6 text-muted">{q.followUps.map((f) => <li key={f}>{f}</li>)}</ul>
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}

        {notes.length > 0 && (
          <section aria-labelledby="notes" className="mb-12">
            <h2 id="notes" data-toc="notes" className="mb-6 text-[30px] font-bold leading-9">My notes</h2>
            <ul className="card divide-y divide-line">
              {notes.map((n) => <li key={n.slug}><Link href={`/notes/${n.slug}`} className="block px-4 py-4 font-medium hover:bg-raised md:px-6">{n.title}</Link></li>)}
            </ul>
          </section>
        )}

        <section aria-labelledby="documentation" className="text-sm text-muted">
          <h2 id="documentation" className="mb-2 font-medium text-text">Official documentation</h2>
          <ul className="space-y-1">{sheet.sources.map((s) => <li key={s}><a href={s} className="break-all hover:text-text hover:underline">{s}</a></li>)}</ul>
          {related.length > 0 && <p className="mt-4">Related: {related.map((r) => <Link key={r.slug} href={`/sheets/${r.slug}`} className="mr-3 text-link hover:underline">{r.title}</Link>)}</p>}
        </section>
      </LearningProvider>
    </>
  );
}
