'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SearchDialog, type SheetSummary } from '@/features/search/search-dialog';

const links = [
  ['/sheets', 'Sheets'],
  ['/practice', 'Practice'],
  ['/notes', 'Notes'],
  ['/progress', 'Progress'],
] as const;

export function Header({ sheets }: { sheets: SheetSummary[] }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [pathname]);

  const nav = (className: string) =>
    links.map(([href, label]) => {
      const active = pathname.startsWith(href);
      return (
        <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`${className} ${active ? 'text-text' : 'text-muted hover:text-text'}`}>
          {label}
        </Link>
      );
    });

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="page flex h-16 items-center gap-2">
        <Link href="/" className="mr-6 flex items-center gap-2.5 whitespace-nowrap font-semibold tracking-tight">
          <svg aria-hidden viewBox="0 0 24 24" className="size-6 text-accent" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5h12M4 11h7M4 17h5" /><path d="m13 16 3 3 5-7" />
          </svg>
          Prep Sheets
        </Link>
        <nav aria-label="Main" className="hidden gap-1 md:flex">{nav('rounded-md px-3 py-2 text-[15px] transition-colors')}</nav>
        <div className="ml-auto flex items-center gap-2">
          <SearchDialog sheets={sheets} />
          <button type="button" className="btn md:hidden" aria-expanded={menuOpen} aria-controls="mobile-nav" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav id="mobile-nav" aria-label="Main" className="page flex flex-col border-t border-line py-2 md:hidden">{nav('py-3')}</nav>
      )}
    </header>
  );
}
