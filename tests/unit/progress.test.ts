import { describe, expect, it } from 'vitest';
import { addDays } from '@/lib/dates';
import { buildQueue, countKnown, emptyProgress, needsBackup, openedSheet, parseProgress, rate, setKnown, type Progress } from '@/lib/progress';

const day = '2026-12-26';
const entry = (due: string, startedOn = '2026-12-01') => ({ step: 0, due, startedOn, lastRating: 'got-it' as const });

describe('practice schedule', () => {
  it('moves through 1, 3, 7, 14 and 30 days, then stays at 30', () => {
    let e = undefined as ReturnType<typeof rate> | undefined;
    const gaps = Array.from({ length: 7 }, () => { e = rate(e, 'got-it', day); return e.due; });
    expect(gaps).toEqual([1, 3, 7, 14, 30, 30, 30].map((n) => addDays(day, n)));
  });
  it('goes back to one day after a miss and keeps the start date', () => {
    expect(rate({ step: 4, due: day, lastRating: 'got-it', startedOn: '2026-01-01' }, 'again', day))
      .toEqual({ step: 0, due: '2026-12-27', lastRating: 'again', startedOn: '2026-01-01' });
  });
  it('crosses months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('practice queue', () => {
  const keys = Array.from({ length: 15 }, (_, i) => `java/q${i}`);
  it('puts overdue questions first, oldest first, then ten new ones', () => {
    const p: Progress = { ...emptyProgress(), practice: { 'java/q3': entry('2026-12-26'), 'java/q9': entry('2026-12-20'), 'java/q1': entry('2026-12-27') } };
    const queue = buildQueue(p, keys, day);
    expect(queue.slice(0, 3)).toEqual(['java/q9', 'java/q3', 'java/q0']);
    expect(queue).toHaveLength(12);
    expect(queue).not.toContain('java/q1');
  });
  it('counts new questions already started today, in any sheet', () => {
    const practice = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`git/q${i}`, entry('2026-12-27', day)]));
    expect(buildQueue({ ...emptyProgress(), practice }, keys, day)).toHaveLength(2);
  });
  it('respects the session size', () => expect(buildQueue(emptyProgress(), keys, day, 4)).toHaveLength(4));
});

describe('known blocks', () => {
  it('keeps the first date, removes cleanly and ignores removed blocks when counting', () => {
    let p = setKnown(emptyProgress(), 'java', ['a', 'gone'], true, '2026-01-01');
    p = setKnown(p, 'java', ['a', 'b'], true, day);
    expect(p.known.java).toEqual({ a: '2026-01-01', gone: '2026-01-01', b: day });
    expect(countKnown(p, 'java', ['a', 'b', 'c'])).toBe(2);
    expect(countKnown(setKnown(p, 'java', ['a'], false, day), 'java', ['a', 'b', 'c'])).toBe(1);
  });
  it('lists the last six sheets, newest first, without repeats', () => {
    const p = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'c'].reduce(openedSheet, emptyProgress());
    expect(p.recentSheets).toEqual(['c', 'g', 'f', 'e', 'd', 'b']);
  });
});

describe('backup files', () => {
  it('restores exactly what was saved', () => {
    const p: Progress = { ...setKnown(emptyProgress(), 'java', ['a'], true, day), practice: { 'java/q1': rate(undefined, 'got-it', day) }, recentSheets: ['java'], lastBackupAt: day };
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
  it.each([
    [null], [[]], [{}], ['text'],
    [{ ...emptyProgress(), known: { java: { a: 'yesterday' } } }],
    [{ ...emptyProgress(), practice: { x: { step: 9, due: day, startedOn: day, lastRating: 'again' } } }],
  ])('rejects damaged data %#', (data) => expect(() => parseProgress(data)).toThrow());
  it('explains a file from a newer version', () => expect(() => parseProgress({ version: 2 })).toThrow('newer version'));
  it('reminds after 14 days, and never when there is nothing to lose', () => {
    const p = setKnown(emptyProgress(), 'java', ['a'], true, '2026-12-01');
    expect(needsBackup(emptyProgress(), day)).toBe(false);
    expect(needsBackup(p, '2026-12-14')).toBe(false);
    expect(needsBackup(p, '2026-12-15')).toBe(true);
    expect(needsBackup({ ...p, lastBackupAt: '2026-12-20' }, day)).toBe(false);
  });
});
