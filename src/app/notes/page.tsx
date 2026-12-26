import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/ui';
import { NoteList } from '@/features/notes/note-list';
import { getContent } from '@/lib/content';

export const metadata: Metadata = { title: 'Notes' };

export default function NotesPage() {
  const { notes, sheets } = getContent();
  const items = notes
    .map(({ slug, title, tags, updatedAt, sheet }) => ({ slug, title, tags, updatedAt, sheet: sheets.find((s) => s.slug === sheet)?.title }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title));
  return (
    <>
      <PageHeader title="Notes" />
      <div className="page py-8"><Suspense><NoteList notes={items} /></Suspense></div>
    </>
  );
}
