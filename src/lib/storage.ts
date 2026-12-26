'use client';
/** The only code that touches localStorage. */
import { useSyncExternalStore } from 'react';
import { emptyProgress, parseProgress, type Progress } from './progress';

const KEY = 'cheatsheets.progress';

export interface Snapshot {
  progress: Progress;
  /** False on the server and during the first render, so the HTML matches. */
  ready: boolean;
  /** Set when progress cannot be saved, or saved data could not be read. */
  problem?: string;
}

const initial: Snapshot = { progress: emptyProgress(), ready: false };
let snapshot = initial;
/** Unreadable data is left alone until the person restores or resets it. */
let locked = false;
const listeners = new Set<() => void>();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    try {
      snapshot = { progress: raw ? parseProgress(JSON.parse(raw)) : emptyProgress(), ready: true };
      locked = false;
    } catch {
      locked = true;
      snapshot = {
        progress: emptyProgress(),
        ready: true,
        problem: 'Saved progress could not be read. It has been left untouched; restore a backup or reset on the Progress page.',
      };
    }
  } catch {
    snapshot = { progress: emptyProgress(), ready: true, problem: 'This browser is blocking storage, so progress lasts only until you close the page.' };
  }
}

const emit = () => listeners.forEach((l) => l());
const onStorage = (e: StorageEvent) => {
  if (e.key !== KEY && e.key !== null) return;
  load();
  emit();
};

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    load();
    window.addEventListener('storage', onStorage);
    // load() ran after the first render, so tell React to look again.
    queueMicrotask(emit);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}

function commit(progress: Progress, unlock = false) {
  if (unlock) locked = false;
  let problem = snapshot.problem;
  if (!locked) {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
      problem = undefined;
    } catch {
      problem = 'Progress could not be saved in this browser. Download a backup before you close the page.';
    }
  }
  snapshot = { progress, ready: true, problem };
  emit();
}

export function updateProgress(change: (p: Progress) => Progress) {
  if (!snapshot.ready) load();
  const next = change(snapshot.progress);
  if (next !== snapshot.progress) commit(next);
}

/** Used by restore and reset, which the person has confirmed. */
export const replaceProgress = (progress: Progress) => commit(progress, true);

export const useProgress = () => useSyncExternalStore(subscribe, () => snapshot, () => initial);
