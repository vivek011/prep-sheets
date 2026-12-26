import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '@/styles/globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Header } from '@/components/header';
import { StorageNotice } from '@/components/storage-notice';
import { getContent } from '@/lib/content';

export const metadata: Metadata = {
  title: { default: 'Prep Sheets', template: '%s · Prep Sheets' },
  description: 'Personal cheat sheets, interview questions and notes.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const { categories, sheets } = getContent();
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only z-50 rounded-lg bg-accent px-4 py-2 text-on-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
          Skip to content
        </a>
        <Header sheets={sheets.map((s) => ({ slug: s.slug, title: s.title, description: s.description }))} />
        <StorageNotice />
        <main id="main" className="flex-1">{children}</main>
        <footer className="mt-16 border-t border-line bg-surface py-8 text-sm text-muted">
          <div className="page flex flex-wrap items-center gap-x-6 gap-y-3">
            {categories.map((c) => (
              <Link key={c.id} href={`/categories/${c.id}`} className="py-1 hover:text-text">{c.name}</Link>
            ))}
          </div>
        </footer>
      </body>
    </html>
  );
}
