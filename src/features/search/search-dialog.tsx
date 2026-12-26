'use client';
import { usePathname, useRouter } from 'next/navigation';
import { Dialog } from 'radix-ui';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { basePath } from '@/lib/base-path';
import { goToAnchor } from '@/lib/go-to';
import { createIndex, search, type Hit } from '@/lib/search';
import { useProgress } from '@/lib/storage';

export interface SheetSummary { slug: string; title: string; description: string }
type Index = ReturnType<typeof createIndex>;
type Row = Pick<Hit, 'url' | 'title' | 'summary' | 'label'>;

export const OPEN_SEARCH = 'open-search';

export function SearchDialog({ sheets }: { sheets: SheetSummary[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { progress } = useProgress();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [index, setIndex] = useState<Index>();
  const [failed, setFailed] = useState(false);
  const loading = useRef(false);
  /** What had focus before the dialog opened; cleared when a result is chosen. */
  const opener = useRef<HTMLElement | null>(null);
  const list = useRef<HTMLUListElement>(null);

  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    setFailed(false);
    try {
      const response = await fetch(`${basePath}/search-index.json`);
      if (!response.ok) throw new Error(String(response.status));
      setIndex(createIndex(await response.json()));
    } catch {
      loading.current = false;
      setFailed(true);
    }
  }, []);

  const show = useCallback(() => {
    const focused = document.activeElement;
    // Pressing the shortcut again inside the dialog must not replace the real opener.
    if (!focused?.closest('[role="dialog"]')) opener.current = focused instanceof HTMLElement ? focused : null;
    setOpen(true);
    void load();
  }, [load]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]');
      if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_SEARCH, show);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_SEARCH, show);
    };
  }, [show]);

  const recentSlugs = progress.recentSheets.filter((slug) => sheets.some((s) => s.slug === slug));
  const starters: Row[] = [...new Set([...recentSlugs, ...sheets.map((s) => s.slug)])].slice(0, 6).map((slug) => {
    const s = sheets.find((x) => x.slug === slug)!;
    return { url: `/sheets/${slug}`, title: s.title, summary: s.description, label: 'Sheet' };
  });
  const trimmed = query.trim();
  const hits: Row[] = trimmed && index ? search(index, trimmed) : [];
  const nothing = Boolean(trimmed && index && hits.length === 0);
  const rows = trimmed && !nothing ? hits : starters;

  const close = () => {
    setOpen(false);
    setQuery('');
    setActive(0);
  };
  const go = (row: Row | undefined) => {
    if (!row) return;
    opener.current = null;
    close();
    const url = new URL(row.url, location.origin);
    if (url.hash && url.pathname === pathname) goToAnchor(url.hash);
    else router.push(row.url);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!rows.length) return;
      const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      setActive(next);
      list.current?.children[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(rows[active]);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={(value) => (value ? show() : close())}>
      <Dialog.Trigger className="btn text-muted">
        <SearchIcon />
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd aria-hidden className="hidden rounded border border-line-strong/60 px-1.5 font-mono text-xs lg:inline">⌘K</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-bg/75" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => { e.preventDefault(); opener.current?.focus({ preventScroll: true }); }}
          className="fixed left-1/2 top-4 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 flex-col overflow-hidden rounded-xl border border-line-strong bg-raised md:top-20 md:max-h-[70dvh]"
        >
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-line pl-4 pr-2">
            <SearchIcon />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActive(0); }}
              onKeyDown={onKeyDown}
              role="combobox"
              aria-expanded
              aria-controls="search-results"
              aria-activedescendant={rows.length ? `hit-${active}` : undefined}
              aria-label="Search sheets, questions and notes"
              placeholder="Search sheets, questions and notes"
              autoComplete="off"
              spellCheck={false}
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
            />
            <Dialog.Close className="rounded-md px-3 py-2 text-sm text-muted hover:text-text">Close</Dialog.Close>
          </div>
          <div aria-live="polite" className="px-4 pt-3 text-sm text-muted">
            {failed ? (
              <p>Search could not load. <button type="button" onClick={() => void load()} className="text-link underline">Try again</button></p>
            ) : trimmed && !index ? <p>Loading search…</p>
              : nothing ? <p>Nothing matches “{trimmed}”. Check the spelling, or open a sheet:</p>
              : trimmed ? <p>{hits.length === 20 ? 'Top 20 results' : `${hits.length} result${hits.length === 1 ? '' : 's'}`}</p>
              : <p>{recentSlugs.length ? 'Recent sheets' : 'Sheets'}</p>}
          </div>
          <ul ref={list} id="search-results" role="listbox" aria-label="Results" className="min-h-0 overflow-y-auto p-2">
            {rows.map((row, i) => (
              <li
                key={row.url}
                id={`hit-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => { if (i !== active) setActive(i); }}
                onClick={() => go(row)}
                className={`flex cursor-pointer items-center gap-4 rounded-lg px-3 py-2.5 ${i === active ? 'bg-line' : ''}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{row.title}</span>
                  {row.summary && <span className="block truncate text-sm text-muted">{row.summary}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted">{row.label}</span>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
    </svg>
  );
}

/** The large search box on the home page; it opens the same dialog. */
export function SearchPrompt() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH))} className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-line-strong bg-raised px-4 text-left text-muted transition-colors hover:border-accent">
      <SearchIcon />
      <span className="flex-1">Search sheets, questions and notes</span>
      <kbd aria-hidden className="hidden rounded border border-line-strong/60 px-2 font-mono text-xs sm:inline">/</kbd>
    </button>
  );
}
