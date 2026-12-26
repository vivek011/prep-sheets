import 'server-only';
import { contentVersion } from '@/generated/content-version';
import { readContent } from './read';
import type { Content } from './schema';

let cached: { version: number; content: Content } | undefined;

/** All content, read once per change. Throws with every problem listed when content is invalid. */
export function getContent(): Content {
  if (cached && cached.version === contentVersion) return cached.content;
  const { content, errors } = readContent('content', process.env.INCLUDE_NOTES !== 'false');
  if (errors.length) throw new Error(`Content problems:\n${errors.join('\n')}`);
  cached = { version: contentVersion, content };
  return content;
}

export function getSheet(slug: string) {
  return getContent().sheets.find((s) => s.slug === slug);
}

export function getTechnology(id: string) {
  const technology = getContent().technologies.find((t) => t.id === id);
  if (!technology) throw new Error(`Unknown technology ${id}`);
  return technology;
}
