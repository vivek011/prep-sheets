'use client';
import Link from 'next/link';
import { useKnown, type Topic } from '@/components/sheet-grid';
import { Tile } from '@/components/ui';

export function TopicTiles({ topics }: { topics: Topic[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      {topics.map((t) => <li key={t.id}><TopicTile topic={t} /></li>)}
    </ul>
  );
}

function TopicTile({ topic }: { topic: Topic }) {
  const { percent } = useKnown(topic);
  const inner = (
    <>
      <Tile short={topic.short} small />
      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{topic.name}</span>
      {topic.sheet ? <span className="text-xs text-muted">{percent}%</span> : <span className="sr-only">planned</span>}
    </>
  );
  const shape = 'flex min-h-12 items-center gap-2.5 rounded-lg border px-3';
  return topic.sheet
    ? <Link href={`/sheets/${topic.id}`} className={`${shape} border-line bg-raised transition-colors hover:border-line-strong`}>{inner}</Link>
    : <div className={`${shape} border-dashed border-line text-muted`}>{inner}</div>;
}
