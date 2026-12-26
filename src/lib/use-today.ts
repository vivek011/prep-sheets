'use client';
import { useSyncExternalStore } from 'react';
import { today } from './dates';

function subscribe(listener: () => void) {
  document.addEventListener('visibilitychange', listener);
  window.addEventListener('focus', listener);
  return () => {
    document.removeEventListener('visibilitychange', listener);
    window.removeEventListener('focus', listener);
  };
}

/** Today's date, refreshed when you return to the tab, so a page left open overnight is not a day behind. */
export const useToday = () => useSyncExternalStore(subscribe, today, today);
