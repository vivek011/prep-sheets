'use client';
import { useEffect, useRef, useState } from 'react';
import { useLearning } from './learning';

export interface TocSection { id: string; title: string; blocks: { id: string; title: string }[] }

export function Contents({ sections }: { sections: TocSection[] }) {
  const { isShown, mode } = useLearning();
  const [active, setActive] = useState('');
  const sidebar = useRef<HTMLElement>(null);
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const visible = new Set<Element>();
    const items = [...document.querySelectorAll<HTMLElement>('[data-toc]')];
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      const first = items.find((el) => visible.has(el));
      if (first) setActive(first.dataset.toc!);
    }, { rootMargin: '-88px 0px -55% 0px' });
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Keep the active entry in view by scrolling the sidebar only, never the page.
  useEffect(() => {
    const nav = sidebar.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current]');
    if (!nav || !link) return;
    const top = link.offsetTop;
    if (top < nav.scrollTop + 40 || top > nav.scrollTop + nav.clientHeight - 80) nav.scrollTop = top - nav.clientHeight / 2;
  }, [active]);

  const entries = sections
    .map((s) => ({ ...s, blocks: s.id === 'questions' || s.id === 'notes' ? s.blocks : s.blocks.filter((b) => isShown(b.id)) }))
    .filter((s) => mode === 'all' || s.blocks.length > 0 || s.id === 'questions' || s.id === 'notes');

  const list = (onPick?: () => void) => (
    <ul className="space-y-3 text-sm">
      {entries.map((s) => (
        <li key={s.id}>
          <a href={`#${s.id}`} onClick={onPick} aria-current={active === s.id ? 'true' : undefined} className="block py-1 font-medium hover:text-accent aria-[current]:text-accent">{s.title}</a>
          <ul>
            {s.blocks.map((b) => (
              <li key={b.id}>
                <a href={`#${b.id}`} onClick={onPick} aria-current={active === b.id ? 'true' : undefined} className="block py-1 pl-3 text-muted hover:text-text aria-[current]:text-accent">{b.title}</a>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <nav ref={sidebar} aria-label="On this page" className="card sticky top-[88px] hidden max-h-[calc(100dvh-112px)] overflow-y-auto overscroll-contain p-5 lg:block">
        {list()}
      </nav>
      <details ref={details} className="card mb-6 lg:hidden">
        <summary className="min-h-11 px-4 py-3 font-medium">On this page</summary>
        <div className="border-t border-line p-4">{list(() => details.current?.removeAttribute('open'))}</div>
      </details>
    </>
  );
}
