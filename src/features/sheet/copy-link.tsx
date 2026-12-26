'use client';
import { useState } from 'react';

export function CopyLink() {
  const [label, setLabel] = useState('Copy link');
  return (
    <button type="button" className="btn" onClick={async () => {
      try {
        await navigator.clipboard.writeText(location.origin + location.pathname);
        setLabel('Link copied');
      } catch {
        setLabel('Copy blocked');
      }
      setTimeout(() => setLabel('Copy link'), 2000);
    }}><span aria-live="polite">{label}</span></button>
  );
}
