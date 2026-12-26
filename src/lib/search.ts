import MiniSearch, { type SearchResult } from 'minisearch';
import type { Content } from './content/schema';

export type HitKind = 'sheet' | 'section' | 'block' | 'question' | 'note';
export interface SearchDoc {
  id: string;
  kind: HitKind;
  /** Sheet titles rank above everything else, so they have a field of their own. */
  name: string;
  heading: string;
  technology: string;
  tags: string;
  summary: string;
  code: string;
  url: string;
  label: string;
}
export type Hit = SearchResult & Pick<SearchDoc, 'kind' | 'url' | 'label' | 'summary'> & { title: string };

export function buildDocs({ sheets, technologies, notes }: Content): SearchDoc[] {
  const docs: SearchDoc[] = [];
  const add = (doc: Partial<SearchDoc> & Pick<SearchDoc, 'kind' | 'url' | 'label'>) =>
    docs.push({ id: doc.url, name: '', heading: '', technology: '', tags: '', summary: '', code: '', ...doc });

  for (const sheet of sheets) {
    const technology = technologies.find((t) => t.id === sheet.technology)?.name ?? sheet.title;
    const url = `/sheets/${sheet.slug}`;
    add({ kind: 'sheet', url, label: 'Sheet', name: sheet.title, technology, tags: sheet.tags.join(' '), summary: sheet.description });
    for (const section of sheet.sections) {
      add({ kind: 'section', url: `${url}#${section.id}`, label: sheet.title, heading: section.title, technology, summary: section.summary });
      for (const b of section.blocks) {
        add({
          kind: 'block', url: `${url}#${b.id}`, label: sheet.title, heading: b.title, technology, tags: b.tags.join(' '),
          summary: b.summary, code: [b.quick.code, b.detailed?.code, ...b.notes.map((n) => n.text)].filter(Boolean).join('\n'),
        });
      }
    }
    for (const q of sheet.questions) {
      add({ kind: 'question', url: `${url}#${q.id}`, label: `${sheet.title} question`, heading: q.question, technology, tags: q.tags.join(' '), code: q.answer });
    }
  }
  for (const note of notes) {
    add({ kind: 'note', url: `/notes/${note.slug}`, label: 'Note', heading: note.title, tags: note.tags.join(' '), code: note.body });
  }
  return docs;
}

export function createIndex(docs: SearchDoc[]) {
  const index = new MiniSearch<SearchDoc>({
    fields: ['name', 'heading', 'technology', 'tags', 'summary', 'code'],
    storeFields: ['kind', 'name', 'heading', 'summary', 'url', 'label'],
    // Split camelCase as well, so "map" finds HashMap while "hashmap" still matches whole.
    tokenize: (text) => {
      const plain = text.split(/[^\p{L}\p{N}+#]+/u).filter(Boolean);
      return plain.flatMap((w) => {
        const parts = w.split(/(?<=[a-z0-9])(?=[A-Z])/);
        return parts.length > 1 ? [w, ...parts] : [w];
      });
    },
    searchOptions: {
      tokenize: (text) => text.split(/[^\p{L}\p{N}+#]+/u).filter(Boolean),
      boost: { name: 12, technology: 1, heading: 6, tags: 3, summary: 2, code: 1 },
      prefix: true,
      fuzzy: (term) => (term.length >= 5 ? 1 : false),
      combineWith: 'AND',
    },
  });
  index.addAll(docs);
  return index;
}

export function search(index: ReturnType<typeof createIndex>, query: string, limit = 20): Hit[] {
  return index
    .search(query)
    .slice(0, limit)
    .map((r) => ({ ...r, title: r.name || r.heading }) as unknown as Hit);
}
