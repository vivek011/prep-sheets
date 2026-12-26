'use client';
import Link from 'next/link';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="page max-w-2xl space-y-6 py-16">
      <h1 className="text-4xl font-bold">This page stopped working</h1>
      <p className="text-muted">Your saved progress has not been changed.</p>
      <div className="flex gap-3">
        <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
        <Link href="/" className="btn">Go to the home page</Link>
      </div>
    </div>
  );
}
