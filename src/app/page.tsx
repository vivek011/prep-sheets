import Link from 'next/link';
import { Continue, TodayCard } from '@/features/progress/home-cards';
import { TopicTiles } from '@/features/progress/topic-tiles';
import { SearchPrompt } from '@/features/search/search-dialog';
import { getContent } from '@/lib/content';
import { getTopics } from '@/lib/content/topics';
import { formatDay } from '@/lib/dates';

export default function Home() {
  const { sheets, notes } = getContent();
  const topics = getTopics();
  const updated = [
    ...sheets.map((s) => ({ href: `/sheets/${s.slug}`, title: s.title, kind: 'Sheet', on: s.updatedAt })),
    ...notes.map((n) => ({ href: `/notes/${n.slug}`, title: n.title, kind: 'Note', on: n.updatedAt })),
  ].sort((a, b) => b.on.localeCompare(a.on)).slice(0, 4);

  return (
    <div className="page space-y-12 pt-10 md:pt-14">
      <section className="space-y-6">
        <h1 className="text-4xl font-extrabold leading-10 tracking-tight md:text-6xl md:leading-[64px]">Look it up. Say it aloud.</h1>
        <SearchPrompt />
        <div className="grid gap-4 md:grid-cols-2">
          <TodayCard keys={sheets.flatMap((s) => s.questions.map((q) => `${s.slug}/${q.id}`))} />
          <Continue topics={topics} />
        </div>
      </section>
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="text-2xl font-bold">Topics</h2>
          <p className="text-sm text-muted">{sheets.length} of {topics.length} written; the rest are planned</p>
        </div>
        <TopicTiles topics={topics} />
      </section>
      {updated.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-bold">Recently updated</h2>
          <ul className="card divide-y divide-line">
            {updated.map((u) => (
              <li key={u.href}>
                <Link href={u.href} className="flex flex-wrap items-baseline gap-x-4 px-4 py-3 hover:bg-raised">
                  <span className="flex-1 font-medium">{u.title}</span>
                  <span className="text-sm text-muted">{u.kind}, {formatDay(u.on)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
