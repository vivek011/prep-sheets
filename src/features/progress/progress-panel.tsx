'use client';
import Link from 'next/link';
import { AlertDialog } from 'radix-ui';
import { useRef, useState } from 'react';
import { Bar } from '@/components/ui';
import { formatDay, today } from '@/lib/dates';
import { countKnown, emptyProgress, needsBackup, nextDue, parseProgress, type Progress } from '@/lib/progress';
import { replaceProgress, updateProgress, useProgress } from '@/lib/storage';
import { useToday } from '@/lib/use-today';

interface SheetRow { slug: string; title: string; blockIds: string[]; questionKeys: string[] }
interface Pending { title: string; detail: string; action: string; progress: Progress; done: string }

const describe = (p: Progress) =>
  `${Object.values(p.known).reduce((n, b) => n + Object.keys(b).length, 0)} known blocks and ${Object.keys(p.practice).length} practised questions`;

export function ProgressPanel({ sheets }: { sheets: SheetRow[] }) {
  const { progress, ready, problem } = useProgress();
  const day = useToday();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<Pending>();

  const download = () => {
    const saved = { ...progress, lastBackupAt: today() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `progress-${today()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    updateProgress((p) => ({ ...p, lastBackupAt: today() }));
    setMessage('Backup downloaded.');
  };

  const pick = async (chosen: File | undefined) => {
    if (!chosen) return;
    setMessage('');
    try {
      let data: unknown;
      try { data = JSON.parse(await chosen.text()); } catch { throw new Error('This is not a progress file.'); }
      const restored = parseProgress(data);
      setPending({
        title: 'Replace your progress?', action: 'Replace progress', progress: restored, done: 'Progress restored.',
        detail: `The file has ${describe(restored)}. It replaces ${describe(progress)} in this browser.`,
      });
    } catch (error) {
      setMessage(`${(error as Error).message} Nothing was changed.`);
    } finally {
      if (file.current) file.current.value = '';
    }
  };

  return (
    <div className="space-y-10">
      <section aria-label="By sheet" className="card divide-y divide-line">
        {sheets.map((s) => {
          const known = countKnown(progress, s.slug, s.blockIds);
          const practised = s.questionKeys.filter((k) => progress.practice[k]).length;
          const due = nextDue(progress, s.questionKeys);
          const percent = Math.round((known / s.blockIds.length) * 100);
          return (
            <div key={s.slug} className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-[1fr_2fr] md:p-6">
              <Link href={`/sheets/${s.slug}`} className="self-center text-lg font-semibold hover:text-accent">{s.title}</Link>
              <div className="space-y-2">
                <Bar value={percent} label={`${s.title} known`} />
                <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
                  <span>{known} of {s.blockIds.length} blocks known</span>
                  <span>{practised} of {s.questionKeys.length} questions practised</span>
                  {due && <span>{due <= day ? 'Practice due now' : `Next practice ${formatDay(due)}`}</span>}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="max-w-2xl space-y-4">
        <h2 className="text-2xl font-bold">Backup</h2>
        <p className="text-muted">Progress is saved only in this browser. Download a backup to keep a copy or move it elsewhere.</p>
        {ready && needsBackup(progress, day) && (
          <p className="rounded-lg bg-warning/10 px-4 py-3 text-warning">{progress.lastBackupAt ? `Your last backup was on ${formatDay(progress.lastBackupAt)}.` : 'You have not made a backup yet.'}</p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" disabled={!ready || Boolean(problem?.includes('could not be read'))} onClick={download}>Download backup</button>
          <button type="button" className="btn" disabled={!ready} onClick={() => file.current?.click()}>Restore backup</button>
          <button type="button" className="btn" disabled={!ready} onClick={() => setPending({
            title: 'Reset all progress?', detail: `This removes ${describe(progress)} from this browser. It cannot be undone.`,
            action: 'Reset progress', progress: emptyProgress(), done: 'Progress reset.',
          })}>Reset</button>
          <input ref={file} type="file" accept="application/json,.json" aria-label="Backup file" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
        </div>
        <p role="status" className="min-h-6 text-sm">{message}</p>
      </section>

      <AlertDialog.Root open={Boolean(pending)} onOpenChange={(open) => { if (!open) setPending(undefined); }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-40 bg-bg/75" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-xl border border-line-strong bg-raised p-6">
            <AlertDialog.Title className="text-lg font-semibold">{pending?.title}</AlertDialog.Title>
            <AlertDialog.Description className="text-muted">{pending?.detail}</AlertDialog.Description>
            <div className="flex flex-wrap justify-end gap-3">
              <AlertDialog.Cancel className="btn">Cancel</AlertDialog.Cancel>
              <AlertDialog.Action className="btn btn-primary" onClick={() => { if (pending) { replaceProgress(pending.progress); setMessage(pending.done); } }}>{pending?.action}</AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
