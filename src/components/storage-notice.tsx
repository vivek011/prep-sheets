'use client';
import { useProgress } from '@/lib/storage';

export function StorageNotice() {
  const { problem } = useProgress();
  if (!problem) return null;
  return (
    <div role="alert" className="border-b border-line bg-warning/10 py-3 text-sm text-warning">
      <div className="page">{problem}</div>
    </div>
  );
}
