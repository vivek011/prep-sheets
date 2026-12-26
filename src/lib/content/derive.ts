import type { Sheet } from './schema';

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** 200 words or 30 lines of code a minute, rounded up. */
export function readingMinutes(sheet: Sheet): number {
  let prose = 0;
  let lines = 0;
  for (const section of sheet.sections) {
    prose += words(section.summary);
    for (const block of section.blocks) {
      prose += words(block.summary) + block.notes.reduce((n, note) => n + words(note.text), 0);
      lines += block.quick.code.split('\n').length + (block.detailed?.code.split('\n').length ?? 0);
    }
  }
  return Math.max(1, Math.ceil(prose / 200 + lines / 30));
}

export const blockIdsOf = (sheet: Sheet) => sheet.sections.flatMap((s) => s.blocks.map((b) => b.id));
