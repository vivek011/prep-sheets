import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import {
  categorySchema, noteSchema, sheetSchema, technologySchema,
  type Content, type Note, type Sheet,
} from './schema';

/** Dates such as 2026-12-26 stay strings because YAML 1.2 has no date type. */
function parseWith<T>(schema: z.ZodType<T>, data: unknown, file: string, errors: string[]): T | undefined {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    errors.push(`${file}: ${issue.path.join('.') || '(top level)'}: ${issue.message}`);
  }
  return undefined;
}

function readYaml(file: string, errors: string[]): unknown {
  try {
    return parse(readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${file}: ${(error as Error).message}`);
    return undefined;
  }
}

export function splitFrontmatter(text: string): { data: unknown; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  return match ? { data: parse(match[1]!), body: match[2]!.trim() } : { data: {}, body: text.trim() };
}

function filesIn(dir: string, extension: string) {
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(extension)).sort() : [];
}

/** Reads and checks everything under content/. Never throws: problems are returned as messages. */
export function readContent(root = 'content', includeNotes = true): { content: Content; errors: string[] } {
  const errors: string[] = [];
  const list = <T,>(name: string, schema: z.ZodType<T>) => {
    const file = path.join(root, name);
    return parseWith(z.array(schema), readYaml(file, errors), name, errors) ?? [];
  };

  const categories = list('categories.yaml', categorySchema);
  const technologies = list('technologies.yaml', technologySchema);

  const sheets: Sheet[] = [];
  for (const file of filesIn(path.join(root, 'sheets'), '.yaml')) {
    const sheet = parseWith(sheetSchema, readYaml(path.join(root, 'sheets', file), errors), file, errors);
    if (!sheet) continue;
    if (`${sheet.slug}.yaml` !== file) errors.push(`${file}: slug "${sheet.slug}" does not match the file name`);
    sheets.push(sheet);
  }

  const notes: Note[] = [];
  if (includeNotes) {
    for (const file of filesIn(path.join(root, 'notes'), '.md')) {
      try {
        const { data, body } = splitFrontmatter(readFileSync(path.join(root, 'notes', file), 'utf8'));
        const note = parseWith(noteSchema, data, file, errors);
        // No dots in the address: servers would read "talks.private" as a file type.
        if (note) notes.push({ ...note, slug: file.slice(0, -3).replaceAll('.', '-'), body });
      } catch (error) {
        errors.push(`${file}: ${(error as Error).message}`);
      }
    }
  }

  const content = { categories, technologies, sheets, notes };
  errors.push(...findBrokenReferences(content));
  return { content, errors };
}

function duplicates(ids: string[]) {
  return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
}

/** Checks that need more than one record: unique IDs and links between files. */
export function findBrokenReferences({ categories, technologies, sheets, notes }: Content): string[] {
  const errors: string[] = [];
  const technologyIds = new Set(technologies.map((t) => t.id));
  const sheetSlugs = new Set(sheets.map((s) => s.slug));

  for (const t of technologies) {
    if (!categories.some((c) => c.id === t.category)) {
      errors.push(`technologies.yaml: ${t.id} has unknown category "${t.category}"`);
    }
  }
  for (const id of duplicates(technologies.map((t) => t.id))) errors.push(`technologies.yaml: duplicate id "${id}"`);

  for (const sheet of sheets) {
    const at = `${sheet.slug}.yaml`;
    // Home and category pages find a sheet by its topic, so the two share one name.
    if (sheet.technology !== sheet.slug) errors.push(`${at}: technology must equal the slug "${sheet.slug}"`);
    if (!technologyIds.has(sheet.technology)) errors.push(`${at}: unknown technology "${sheet.technology}"`);
    for (const slug of sheet.related) {
      if (!technologyIds.has(slug) || slug === sheet.slug) errors.push(`${at}: bad related sheet "${slug}"`);
    }
    // Sections, blocks and questions share one namespace, because each ID is also a page anchor.
    const ids = [
      ...sheet.sections.flatMap((s) => [s.id, ...s.blocks.map((b) => b.id)]),
      ...sheet.questions.map((q) => q.id),
    ];
    for (const id of duplicates(ids)) errors.push(`${at}: duplicate id "${id}"`);
    const blockIds = new Set(sheet.sections.flatMap((s) => s.blocks.map((b) => b.id)));
    for (const q of sheet.questions) {
      for (const id of q.blockIds) {
        if (!blockIds.has(id)) errors.push(`${at}: question "${q.id}" points to missing block "${id}"`);
      }
    }
  }
  for (const note of notes) {
    if (note.sheet && !sheetSlugs.has(note.sheet)) errors.push(`${note.slug}.md: unknown sheet "${note.sheet}"`);
  }
  return errors;
}
