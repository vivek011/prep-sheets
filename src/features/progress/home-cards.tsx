'use client';
import Link from 'next/link';
import { useKnown, type Topic } from '@/components/sheet-grid';
import { Bar } from '@/components/ui';
import { formatDay } from '@/lib/dates';
import { buildQueue, nextDue } from '@/lib/progress';
import { useProgress } from '@/lib/storage';
import { useToday } from '@/lib/use-today';

export function TodayCard({ keys }: { keys: string[] }) {
  const { progress, ready } = useProgress();
  const day = useToday();
  const count = ready ? buildQueue(progress, keys, day).length : undefined;
  const next = ready ? nextDue(progress, keys) : undefined;
  return (
    <div className="card flex flex-col gap-4 p-5">
      <h2 className="text-lg font-semibold">Today</h2>
      <p className="text-muted">
        {count === undefined ? 'Checking your schedule…'
          : count > 0 ? <><strong className="text-text">{count} question{count === 1 ? '' : 's'}</strong> ready to practise.</>
          : next ? `All done for today. Next question on ${formatDay(next)}.`
          : 'No questions yet. Add some to a sheet to start practising.'}
      </p>
      {count ? <Link href="/practice" className="btn btn-primary mt-auto self-start">Start practice</Link> : null}
    </div>
  );
}

export function Continue({ topics }: { topics: Topic[] }) {
  const { progress } = useProgress();
  const recent = progress.recentSheets.flatMap((id) => topics.find((t) => t.id === id && t.sheet) ?? []).slice(0, 3);
  return (
    <div className="card flex flex-col gap-4 p-5">
      <h2 className="text-lg font-semibold">Continue</h2>
      {recent.length ? <ul className="space-y-4">{recent.map((t) => <ContinueRow key={t.id} topic={t} />)}</ul>
        : <p className="text-muted">Sheets you open will appear here.</p>}
    </div>
  );
}

function ContinueRow({ topic }: { topic: Topic }) {
  const { known, total, percent } = useKnown(topic);
  return (
    <li>
      <Link href={`/sheets/${topic.id}`} className="block space-y-2 hover:text-accent">
        <span className="flex justify-between gap-4">
          <span className="font-medium">{topic.name}</span>
          <span className="text-sm text-muted">{known} of {total} known</span>
        </span>
        <Bar value={percent} label={`${topic.name} known`} />
      </Link>
    </li>
  );
}
