import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/ui';
import { SheetBrowser } from '@/features/sheet/sheet-browser';
import { getContent } from '@/lib/content';
import { getTopics } from '@/lib/content/topics';

export const metadata: Metadata = { title: 'Sheets' };

export default function SheetsPage() {
  return (
    <>
      <PageHeader title="All sheets" />
      <div className="page py-8">
        <Suspense><SheetBrowser topics={getTopics()} categories={getContent().categories} /></Suspense>
      </div>
    </>
  );
}
