'use client';
import { Tabs } from 'radix-ui';
import { useEffect, useRef, useState } from 'react';

export interface RenderedCode { id: string; label: string; language: string; code: string; html: string; output?: string }

export function CodeTabs({ tabs }: { tabs: RenderedCode[] }) {
  if (tabs.length === 1) return <CodePanel {...tabs[0]!} />;
  return (
    <Tabs.Root defaultValue={tabs[0]!.id}>
      <Tabs.List aria-label="Example" className="mb-3 flex gap-2 border-b border-line">
        {tabs.map((t) => (
          <Tabs.Trigger key={t.id} value={t.id} className="-mb-px min-h-11 border-b-2 border-transparent px-3 text-sm font-medium text-muted hover:text-text data-[state=active]:border-accent data-[state=active]:text-accent">
            {t.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tabs.map((t) => <Tabs.Content key={t.id} value={t.id}><CodePanel {...t} /></Tabs.Content>)}
    </Tabs.Root>
  );
}

function CodePanel({ language, code, html, output }: RenderedCode) {
  return (
    <div className="code-panel overflow-hidden rounded-lg border border-line bg-raised/60">
      <div className="flex items-center justify-between border-b border-line bg-raised py-1.5 pl-4 pr-1.5 text-sm text-muted">
        <span className="font-mono">{language}</span>
        <CopyButton text={code} />
      </div>
      {/* Built from our own files by Shiki, which escapes the code. */}
      <div dangerouslySetInnerHTML={{ __html: html }} />
      {output && (
        <div className="border-t border-line">
          <p className="px-4 pt-3 text-xs text-muted md:px-6">Output</p>
          <pre className="!pt-2">{output}</pre>
        </div>
      )}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      // Clipboard blocked: select the code so that a manual copy works.
      const pre = button.current?.closest('.code-panel')?.querySelector('pre');
      if (pre) window.getSelection()?.selectAllChildren(pre);
      setState('failed');
    }
    timer.current = setTimeout(() => setState('idle'), 2000);
  };

  return (
    <button ref={button} type="button" onClick={copy} className="min-h-9 rounded-md px-3 text-sm font-medium text-text hover:bg-line">
      <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Selected, press copy' : 'Copy'}</span>
    </button>
  );
}
