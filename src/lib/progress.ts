/** The shape and rules of saved progress. Pure functions: storage and React live elsewhere. */
import { addDays, daysBetween } from './dates';

export const INTERVALS = [1, 3, 7, 14, 30] as const;
export const NEW_PER_DAY = 10;
export const BACKUP_REMINDER_DAYS = 14;

export type Rating = 'again' | 'got-it';
export interface PracticeEntry {
  /** Index into INTERVALS. */
  step: number;
  due: string;
  lastRating: Rating;
  startedOn: string;
}
export interface Progress {
  version: 1;
  known: Record<string, Record<string, string>>;
  practice: Record<string, PracticeEntry>;
  recentSheets: string[];
  lastBackupAt?: string;
}

export const emptyProgress = (): Progress => ({ version: 1, known: {}, practice: {}, recentSheets: [] });

export function setKnown(p: Progress, sheet: string, ids: string[], known: boolean, day: string): Progress {
  const blocks = { ...p.known[sheet] };
  for (const id of ids) {
    if (known) blocks[id] ??= day;
    else delete blocks[id];
  }
  return { ...p, known: { ...p.known, [sheet]: blocks } };
}

export function countKnown(p: Progress, sheet: string, blockIds: string[]): number {
  const known = p.known[sheet] ?? {};
  return blockIds.filter((id) => Object.hasOwn(known, id)).length;
}

export function openedSheet(p: Progress, slug: string): Progress {
  if (p.recentSheets[0] === slug) return p;
  return { ...p, recentSheets: [slug, ...p.recentSheets.filter((s) => s !== slug)].slice(0, 6) };
}

export function rate(entry: PracticeEntry | undefined, rating: Rating, day: string): PracticeEntry {
  const step = rating === 'again' || !entry ? 0 : Math.min(entry.step + 1, INTERVALS.length - 1);
  return { step, due: addDays(day, INTERVALS[step]!), lastRating: rating, startedOn: entry?.startedOn ?? day };
}

/** Questions due now, oldest first, then new ones up to what is left of the daily allowance. */
export function buildQueue(p: Progress, keys: string[], day: string, size = Infinity): string[] {
  const due = keys
    .filter((k) => p.practice[k] && p.practice[k].due <= day)
    .sort((a, b) => p.practice[a]!.due.localeCompare(p.practice[b]!.due));
  const startedToday = Object.values(p.practice).filter((e) => e.startedOn === day).length;
  const fresh = keys.filter((k) => !p.practice[k]).slice(0, Math.max(0, NEW_PER_DAY - startedToday));
  return [...due, ...fresh].slice(0, size);
}

export function nextDue(p: Progress, keys: string[]): string | undefined {
  return keys.flatMap((k) => p.practice[k]?.due ?? []).sort()[0];
}

export function needsBackup(p: Progress, day: string): boolean {
  const dates = [
    ...Object.values(p.known).flatMap((blocks) => Object.values(blocks)),
    ...Object.values(p.practice).map((e) => e.startedOn),
  ].sort();
  const since = p.lastBackupAt ?? dates[0];
  return since !== undefined && daysBetween(since, day) >= BACKUP_REMINDER_DAYS;
}

// --- Reading data from storage or a backup file ---

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isDay = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

/** Checks unknown data. Throws a readable message instead of accepting half-valid progress. */
export function parseProgress(data: unknown): Progress {
  if (!isRecord(data)) throw new Error('This is not a progress file.');
  if (data.version !== 1) {
    throw new Error(
      typeof data.version === 'number' && data.version > 1
        ? 'This file was made by a newer version of the site.'
        : 'This is not a progress file.',
    );
  }
  const { known, practice, recentSheets, lastBackupAt } = data;
  const knownOk = isRecord(known) && Object.values(known).every((b) => isRecord(b) && Object.values(b).every(isDay));
  const practiceOk =
    isRecord(practice) &&
    Object.values(practice).every(
      (e) =>
        isRecord(e) && Number.isInteger(e.step) && (e.step as number) >= 0 && (e.step as number) < INTERVALS.length &&
        isDay(e.due) && isDay(e.startedOn) && (e.lastRating === 'again' || e.lastRating === 'got-it'),
    );
  const recentOk = Array.isArray(recentSheets) && recentSheets.every((s) => typeof s === 'string');
  if (!knownOk || !practiceOk || !recentOk || (lastBackupAt !== undefined && !isDay(lastBackupAt))) {
    throw new Error('This progress file is damaged.');
  }
  return data as unknown as Progress;
}
