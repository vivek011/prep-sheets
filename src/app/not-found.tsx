import Link from 'next/link';
import { SearchPrompt } from '@/features/search/search-dialog';

export default function NotFound() {
  return (
    <div className="page max-w-2xl space-y-6 py-16">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <p className="text-muted">The page may have been renamed or removed. Try searching for it.</p>
      <SearchPrompt />
      <Link href="/" className="btn">Go to the home page</Link>
    </div>
  );
}
