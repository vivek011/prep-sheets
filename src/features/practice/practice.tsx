'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LevelBadge } from '@/components/ui';
import type { Level } from '@/lib/content/schema';
import { formatDay, today } from '@/lib/dates';
import { buildQueue, nextDue, rate, type Rating } from '@/lib/progress';
import { updateProgress, useProgress } from '@/lib/storage';
import { useToday } from '@/lib/use-today';

export interface PracticeQuestion {
  key: string; sheet: string; sheetTitle: string; question: string; answerHtml: string; followUps: string[];
  level: Level; blocks: { id: string; title: string }[];
}
interface Session { queue: string[]; at: number; revealed: boolean; missed: string[]; gotFirstTime: number }

export function Practice({ questions, sheets }: { questions: PracticeQuestion[]; sheets: { slug: string; title: string }[] }) {
  const params = useSearchParams();
  const asked = params.get('sheet') ?? '';
  const askedLevel = params.get('level') ?? '';
  const { progress, ready } = useProgress();
  const day = useToday();
  const [sheet, setSheet] = useState(sheets.some((s) => s.slug === asked) ? asked : '');
  const [level, setLevel] = useState(['beginner', 'intermediate', 'advanced'].includes(askedLevel) ? askedLevel : '');
  const [size, setSize] = useState('10');
  const [session, setSession] = useState<Session>();

  const keys = questions.filter((q) => (!sheet || q.sheet === sheet) && (!level || q.level === level)).map((q) => q.key);
  const queue = buildQueue(progress, keys, day, size === 'all' ? Infinity : Number(size));

  if (session) {
    return <Run session={session} setSession={setSession} questions={questions} />;
  }

  const next = nextDue(progress, keys);
  return (
    <div className="card max-w-2xl space-y-6 p-5 md:p-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-2 text-sm text-muted">Sheet
          <select className="field block w-full" value={sheet} onChange={(e) => setSheet(e.target.value)}>
            <option value="">All sheets</option>
            {sheets.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}
          </select>
        </label>
        <label className="space-y-2 text-sm text-muted">Level
          <select className="field block w-full" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All levels</option>
            <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
          </select>
        </label>
        <label className="space-y-2 text-sm text-muted">Questions
          <select className="field block w-full" value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="10">Up to 10</option><option value="20">Up to 20</option><option value="all">All due</option>
          </select>
        </label>
      </div>
      <p role="status">
        {!ready ? 'Loading your schedule…'
          : queue.length ? `${queue.length} question${queue.length === 1 ? '' : 's'} ready.`
          : !keys.length ? 'No questions match these choices.'
          : next && next > day ? `Nothing due. The next question is on ${formatDay(next)}.`
          : 'You have started 10 new questions today. More will be ready tomorrow.'}
      </p>
      <button type="button" className="btn btn-primary" disabled={!queue.length}
        onClick={() => setSession({ queue, at: 0, revealed: false, missed: [], gotFirstTime: 0 })}>Start</button>
    </div>
  );
}

function Run({ session, setSession, questions }: { session: Session; setSession: (s: Session | undefined) => void; questions: PracticeQuestion[] }) {
  const { queue, at, revealed, missed } = session;
  const question = questions.find((q) => q.key === queue[at]);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [at]);

  const reveal = () => setSession({ ...session, revealed: true });
  const answer = (rating: Rating) => {
    if (!question) return;
    const repeat = missed.includes(question.key);
    // A repeat inside one session is extra practice; the first rating already set the schedule.
    if (!repeat) {
      updateProgress((p) => ({ ...p, practice: { ...p.practice, [question.key]: rate(p.practice[question.key], rating, today()) } }));
    }
    const again = rating === 'again' && !repeat;
    setSession({
      queue: again ? [...queue, question.key] : queue,
      missed: again ? [...missed, question.key] : missed,
      gotFirstTime: session.gotFirstTime + (rating === 'got-it' && !repeat ? 1 : 0),
      at: at + 1,
      revealed: false,
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!question || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (document.querySelector('[role="dialog"]')) return;
      const onControl = e.target instanceof HTMLElement && e.target.closest('button, a, input, select');
      if (e.key === ' ' && !revealed && !onControl) { e.preventDefault(); reveal(); }
      if (revealed && e.key === '1') answer('again');
      if (revealed && e.key === '2') answer('got-it');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!question) {
    const revise = questions.filter((q) => missed.includes(q.key));
    return (
      <div className="card max-w-2xl space-y-6 p-5 md:p-8">
        <h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">Session finished</h2>
        <p>{session.gotFirstTime} remembered, {missed.length} to revise.</p>
        {revise.length > 0 && (
          <ul className="space-y-4">
            {revise.map((q) => (
              <li key={q.key}>
                <p className="font-medium">{q.question}</p>
                <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                  <Link className="text-link hover:underline" href={`/sheets/${q.key.replace('/', '#')}`}>Answer</Link>
                  {q.blocks.map((b) => <Link key={b.id} className="text-link hover:underline" href={`/sheets/${q.sheet}#${b.id}`}>{b.title}</Link>)}
                </p>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="btn" onClick={() => setSession(undefined)}>Back to practice</button>
      </div>
    );
  }

  return (
    <div className="card max-w-3xl p-5 md:p-8">
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-muted">
        <span>{at + 1} of {queue.length}</span>
        <span>{question.sheetTitle}</span>
        <LevelBadge level={question.level} />
        <button type="button" className="ml-auto min-h-9 px-2 hover:text-text" onClick={() => setSession({ ...session, at: queue.length })}>End session</button>
      </div>
      <h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold leading-8 outline-none">{question.question}</h2>
      {!revealed ? (
        <div className="mt-8 space-y-4">
          <p className="text-muted">Say your answer aloud first.</p>
          <button type="button" className="btn btn-primary" onClick={reveal}>Show answer <kbd className="font-mono text-xs">Space</kbd></button>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="prose-note border-t border-line pt-6" dangerouslySetInnerHTML={{ __html: question.answerHtml }} />
          {question.followUps.length > 0 && (
            <div>
              <p className="font-medium">They may ask next</p>
              <ul className="mt-1 list-disc pl-6 text-muted">{question.followUps.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn" onClick={() => answer('again')}>Again <kbd className="font-mono text-xs text-muted">1</kbd></button>
            <button type="button" className="btn btn-primary" onClick={() => answer('got-it')}>Got it <kbd className="font-mono text-xs">2</kbd></button>
          </div>
        </div>
      )}
    </div>
  );
}
