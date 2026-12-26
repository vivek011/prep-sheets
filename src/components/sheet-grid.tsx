'use client';
import Link from 'next/link';
import type { Level } from '@/lib/content/schema';
import { countKnown } from '@/lib/progress';
import { useProgress } from '@/lib/storage';
import { LevelBadge, Tile } from './ui';

/** One topic. `sheet` is missing until its YAML file is written. */
export interface Topic {
  id: string;
  name: string;
  short: string;
  category: string;
  level: Level;
  sheet?: { title: string; description: string; minutes: number; tags: string[]; blockIds: string[]; updatedAt: string };
}

export function useKnown(topic: Topic) {
  const { progress, ready } = useProgress();
  const total = topic.sheet?.blockIds.length ?? 0;
  const known = ready ? countKnown(progress, topic.id, topic.sheet?.blockIds ?? []) : 0;
  return { known, total, percent: total ? Math.round((known / total) * 100) : 0 };
}

export function SheetCard({ topic }: { topic: Topic }) {
  const { known, total } = useKnown(topic);
  const heading = (
    <div className="flex items-center gap-3">
      <Tile short={topic.short} />
      <h2 className="flex-1 text-lg font-semibold">{topic.sheet?.title ?? topic.name}</h2>
      {topic.sheet ? <LevelBadge level={topic.level} /> : <span className="text-xs text-muted">Planned</span>}
    </div>
  );
  if (!topic.sheet) return <div className="card border-dashed bg-transparent p-4">{heading}</div>;
  return (
    <Link href={`/sheets/${topic.id}`} className="card flex flex-col gap-3 p-4 transition-colors hover:border-line-strong">
      {heading}
      <p className="line-clamp-2 text-sm leading-5 text-muted">{topic.sheet.description}</p>
      <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        <span>{topic.sheet.minutes} min read</span>
        <span>{known} of {total} known</span>
        <span className="ml-auto flex gap-1.5">{topic.sheet.tags.slice(0, 2).map((t) => <span key={t} className="chip">{t}</span>)}</span>
      </p>
    </Link>
  );
}

export function SheetGrid({ topics }: { topics: Topic[] }) {
  return <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">{topics.map((t) => <SheetCard key={t.id} topic={t} />)}</div>;
}
