'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { formatDay } from '@/lib/dates';

interface Item { slug: string; title: string; tags: string[]; updatedAt: string; sheet?: string }

export function NoteList({ notes }: { notes: Item[] }) {
  const router = useRouter();
  const tag = useSearchParams().get('tag') ?? '';
  const tags = [...new Set(notes.flatMap((n) => n.tags))].sort();
  const shown = notes.filter((n) => !tag || n.tags.includes(tag));
  return (
    <div className="max-w-3xl space-y-6">
      {tags.length > 0 && (
        <select aria-label="Tag" className="field" value={tag} onChange={(e) => router.push(e.target.value ? `/notes?tag=${encodeURIComponent(e.target.value)}` : '/notes', { scroll: false })}>
          <option value="">All tags</option>
          {tags.map((t) => <option key={t}>{t}</option>)}
        </select>
      )}
      {shown.length > 0 && (
        <ul className="card divide-y divide-line">
          {shown.map((n) => (
            <li key={n.slug}>
              <Link href={`/notes/${n.slug}`} className="block px-4 py-4 hover:bg-raised md:px-6">
                <span className="font-medium">{n.title}</span>
                <span className="mt-1 block text-sm text-muted">{[n.sheet, formatDay(n.updatedAt), n.tags.join(', ')].filter(Boolean).join(' · ')}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!shown.length && <p className="text-muted">{tag ? 'No notes have this tag.' : 'No notes yet.'}</p>}
      <p className="text-sm text-muted">Create one with <code className="rounded bg-raised px-1.5 py-0.5 font-mono">npm run new:note -- &quot;Title&quot;</code>, then write in your editor.</p>
    </div>
  );
}
