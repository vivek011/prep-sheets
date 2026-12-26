import type { ReactNode } from 'react';
import type { Level } from '@/lib/content/schema';

const levelStyle: Record<Level, string> = {
  beginner: 'bg-beginner/15 text-beginner',
  intermediate: 'bg-intermediate/15 text-intermediate',
  advanced: 'bg-advanced/15 text-advanced',
};

export function LevelBadge({ level }: { level: Level }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${levelStyle[level]}`}>{level}</span>;
}

/** Plain text tile used in place of technology logos. */
export function Tile({ short, small }: { short: string; small?: boolean }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-md border border-line-strong/50 bg-bg font-mono font-semibold text-accent ${small ? 'size-6 text-[10px]' : 'size-9 text-xs'}`}>
      {short}
    </span>
  );
}

export function PageHeader({ title, children, above }: { title: string; children?: ReactNode; above?: ReactNode }) {
  return (
    <div className="border-b border-line bg-surface">
      <div className="page py-8 md:py-10">
        {above}
        <h1 className="text-[32px] font-bold leading-9 tracking-tight md:text-5xl md:leading-[1.1]">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-2 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
    </div>
  );
}
