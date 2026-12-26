'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { SheetGrid, type Topic } from '@/components/sheet-grid';
import type { Category } from '@/lib/content/schema';

export function SheetBrowser({ topics, categories }: { topics: Topic[]; categories: Category[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const category = params.get('category') ?? '';
  const level = params.get('level') ?? '';
  const shown = topics.filter((t) => (!category || t.category === category) && (!level || t.level === level));

  const set = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    router.push(next.size ? `/sheets?${next}` : '/sheets', { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Category" className="field" value={category} onChange={(e) => set('category', e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Level" className="field" value={level} onChange={(e) => set('level', e.target.value)}>
          <option value="">All levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <p role="status" className="text-sm text-muted">
          {shown.length} topic{shown.length === 1 ? '' : 's'}, {shown.filter((t) => t.sheet).length} written
        </p>
      </div>
      {shown.length ? <SheetGrid topics={shown} /> : (
        <div className="card p-8 text-center">
          <p className="mb-4 text-muted">No topics match these filters.</p>
          <button type="button" className="btn" onClick={() => router.push('/sheets')}>Clear filters</button>
        </div>
      )}
    </div>
  );
}
