import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui';
import { getContent, getSheet } from '@/lib/content';
import { renderMarkdown } from '@/lib/content/render';
import { formatDay } from '@/lib/dates';

type Props = { params: Promise<{ slug: string }> };

// A static export needs at least one path, so an empty notes folder gets a page that says "not found".
const NONE = 'none';
export const dynamicParams = false;
export function generateStaticParams() {
  const { notes } = getContent();
  return notes.length ? notes.map((n) => ({ slug: n.slug })) : [{ slug: NONE }];
}

const find = async ({ params }: Props) => {
  const { slug } = await params;
  return getContent().notes.find((n) => n.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props))?.title ?? 'Not found' };
}

export default async function NotePage(props: Props) {
  const note = await find(props);
  if (!note) notFound();
  const { html, headings } = await renderMarkdown(note.body);
  const sheet = note.sheet ? getSheet(note.sheet) : undefined;
  return (
    <>
      <PageHeader title={note.title}>
        <p className="mt-4 flex flex-wrap gap-x-4 text-sm text-muted">
          {sheet && <Link href={`/sheets/${sheet.slug}`} className="text-link hover:underline">{sheet.title} sheet</Link>}
          <span>Updated {formatDay(note.updatedAt)}</span>
          {note.tags.length > 0 && <span>{note.tags.join(', ')}</span>}
        </p>
      </PageHeader>
      <div className="page gap-10 py-8 lg:grid lg:grid-cols-[minmax(0,1fr)_220px]">
        <article className="prose-note max-w-3xl" dangerouslySetInnerHTML={{ __html: html }} />
        {headings.length > 1 && (
          <nav aria-label="On this page" className="hidden text-sm lg:block">
            <ul className="sticky top-[88px] space-y-1">
              {headings.map((h) => <li key={h.id}><a href={`#${h.id}`} className="block py-1 text-muted hover:text-text">{h.text}</a></li>)}
            </ul>
          </nav>
        )}
      </div>
    </>
  );
}
