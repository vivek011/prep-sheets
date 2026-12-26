'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Bar } from '@/components/ui';
import { today } from '@/lib/dates';
import { countKnown, openedSheet, setKnown } from '@/lib/progress';
import { updateProgress, useProgress } from '@/lib/storage';

type Mode = 'all' | 'unlearned' | 'known';
interface Learning { slug: string; mode: Mode; ready: boolean; isKnown: (id: string) => boolean; isShown: (id: string) => boolean }

const Context = createContext<Learning | null>(null);
export function useLearning() {
  const value = useContext(Context);
  if (!value) throw new Error('useLearning needs a LearningProvider');
  return value;
}

export function LearningProvider({ slug, blockIds, contents, children }: { slug: string; blockIds: string[]; contents: ReactNode; children: ReactNode }) {
  const { progress, ready } = useProgress();
  const [mode, setMode] = useState<Mode>('all');
  useEffect(() => updateProgress((p) => openedSheet(p, slug)), [slug]);

  // Links to an anchor must reach it, even when it is a closed question or hidden by the filter.
  const [target, setTarget] = useState<{ id: string }>();
  useEffect(() => {
    const element = () => document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const onHash = () => {
      const el = element();
      if (!el) return;
      if (el.closest('[hidden]')) setMode('all');
      setTarget({ id: el.id });
    };
    // On first load the browser scrolls by itself; only a question needs help, because it starts closed.
    if (element() instanceof HTMLDetailsElement) onHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // Runs after the filter change above is on the page, when the element has a position to scroll to.
  useEffect(() => {
    const el = target && document.getElementById(target.id);
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    el.scrollIntoView();
  }, [target]);

  const isKnown = (id: string) => Object.hasOwn(progress.known[slug] ?? {}, id);
  const isShown = (id: string) => mode === 'all' || isKnown(id) === (mode === 'known');
  const known = countKnown(progress, slug, blockIds);
  const total = blockIds.length;
  const percent = Math.round((known / total) * 100);
  const options: [Mode, string, number][] = [['all', 'All', total], ['unlearned', 'Unlearned', total - known], ['known', 'Known', known]];

  return (
    <Context.Provider value={{ slug, mode, ready, isKnown, isShown }}>
      <div className="page gap-10 py-8 lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
        <div>{contents}</div>
        <div className="min-w-0">
          <div className="card mb-10 space-y-4 p-5">
            <div className="flex justify-between gap-4 font-medium">
              <span>{ready ? `You know ${known} of ${total}` : 'Loading your progress…'}</span>
              <span className="text-muted">{ready ? `${percent}%` : ''}</span>
            </div>
            <Bar value={percent} label="Blocks known" />
            <div role="group" aria-label="Show blocks" className="inline-flex rounded-lg border border-line p-1">
              {options.map(([value, label, count]) => (
                <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
                  className={`min-h-9 rounded-md px-3 text-sm font-medium transition-colors ${mode === value ? 'bg-accent text-on-accent' : 'text-muted hover:text-text'}`}>
                  {label} {count}
                </button>
              ))}
            </div>
          </div>
          {mode !== 'all' && !blockIds.some(isShown) && (
            <p className="card mb-12 p-6 text-muted">{mode === 'known' ? 'Nothing marked as known yet.' : 'You know every block in this sheet.'}</p>
          )}
          {children}
        </div>
      </div>
    </Context.Provider>
  );
}

const Check = () => (
  <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4L19 7" /></svg>
);

export function SectionShell({ id, title, summary, blockIds, children }: { id: string; title: string; summary: string; blockIds: string[]; children: ReactNode }) {
  const { slug, ready, isKnown, isShown } = useLearning();
  const all = blockIds.every(isKnown);
  return (
    <section hidden={!blockIds.some(isShown)} aria-labelledby={id} className="mb-12">
      <div className="mb-6 flex flex-wrap items-start gap-4">
        <div className="min-w-60 flex-1">
          <h2 id={id} className="text-[30px] font-bold leading-9">{title}</h2>
          <p className="mt-2 text-muted">{summary}</p>
        </div>
        <button type="button" disabled={!ready} aria-pressed={all} className={`btn btn-small ${all ? 'text-accent' : ''}`}
          onClick={() => updateProgress((p) => setKnown(p, slug, blockIds, !all, today()))}>
          <Check />{all ? 'Section known' : 'Mark section known'}<span className="sr-only"> {title}</span>
        </button>
      </div>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

export function BlockShell({ id, title, summary, since, children }: { id: string; title: string; summary: string; since?: string; children: ReactNode }) {
  const { slug, ready, isKnown, isShown } = useLearning();
  const known = isKnown(id);
  return (
    <article id={id} hidden={!isShown(id)} data-toc={id} aria-labelledby={`${id}-title`} className="card p-4 md:p-8">
      <div className="mb-5 flex flex-wrap items-start gap-4">
        <div className="min-w-52 flex-1">
          <h3 id={`${id}-title`} className="text-2xl font-semibold leading-8">{title}</h3>
          <p className="mt-1.5 text-muted">{summary}</p>
          {since && <p className="mt-3 inline-block rounded-md border border-line-strong px-2 py-0.5 font-mono text-xs">{since}</p>}
        </div>
        <button type="button" disabled={!ready} aria-pressed={known} className={`btn btn-small ${known ? 'text-accent' : ''}`}
          onClick={() => updateProgress((p) => setKnown(p, slug, [id], !known, today()))}>
          <Check />{known ? 'Known' : 'Mark known'}<span className="sr-only"> {title}</span>
        </button>
      </div>
      {children}
    </article>
  );
}
