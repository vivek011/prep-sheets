import 'server-only';
import type { Topic } from '@/components/sheet-grid';
import { getContent } from './index';
import { blockIdsOf, readingMinutes } from './derive';

/** Every topic in display order, with card details for the sheets that exist. */
export function getTopics(): Topic[] {
  const { technologies, sheets } = getContent();
  return technologies.map((t) => {
    const s = sheets.find((x) => x.technology === t.id);
    return {
      ...t,
      level: s?.level ?? t.level,
      sheet: s && {
        title: s.title, description: s.description, minutes: readingMinutes(s), tags: s.tags,
        blockIds: blockIdsOf(s), updatedAt: s.updatedAt,
      },
    };
  });
}
