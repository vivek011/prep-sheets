import { z } from 'zod';

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lower-case words joined by hyphens');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use YYYY-MM-DD');

export const levelSchema = z.enum(['beginner', 'intermediate', 'advanced']);
export const noteKindSchema = z.enum(['tip', 'performance', 'remember', 'practice', 'warning']);

export const MAX_LINE = 80;
export const MAX_QUICK_LINES = 20;
export const MAX_DETAILED_LINES = 60;

const code = (maxLines: number) =>
  z.strictObject({
    language: z.string().min(1),
    code: z
      .string()
      .min(1)
      .transform((s) => s.trimEnd())
      .superRefine((s, ctx) => {
        const lines = s.split('\n');
        if (lines.length > maxLines) {
          ctx.addIssue({ code: 'custom', message: `${lines.length} lines; the limit is ${maxLines}` });
        }
        lines.forEach((line, i) => {
          if (line.length > MAX_LINE) {
            ctx.addIssue({ code: 'custom', message: `line ${i + 1} has ${line.length} characters; the limit is ${MAX_LINE}` });
          }
        });
      }),
    output: z.string().transform((s) => s.trimEnd()).optional(),
  });

export const blockSchema = z.strictObject({
  id: slug,
  title: z.string().min(1),
  summary: z.string().min(1),
  /** Version that introduced the feature, shown as a badge, e.g. "Java 16+". */
  since: z.string().optional(),
  quick: code(MAX_QUICK_LINES),
  detailed: code(MAX_DETAILED_LINES).optional(),
  notes: z.array(z.strictObject({ kind: noteKindSchema, text: z.string().min(1).max(120) })).max(4).default([]),
  tags: z.array(z.string()).min(1).max(6),
  pdf: z.boolean().default(true),
});

export const sectionSchema = z.strictObject({
  id: slug,
  title: z.string().min(1),
  summary: z.string().min(1),
  blocks: z.array(blockSchema).min(1),
});

export const questionSchema = z.strictObject({
  id: slug,
  question: z.string().min(1),
  answer: z.string().min(1),
  followUps: z.array(z.string()).max(3).default([]),
  level: levelSchema,
  blockIds: z.array(slug).default([]),
  tags: z.array(z.string()).default([]),
});

export const sheetSchema = z.strictObject({
  slug,
  title: z.string().min(1),
  technology: slug,
  description: z.string().min(80).max(160),
  level: levelSchema,
  version: z.string().optional(),
  tags: z.array(z.string()).min(3).max(8),
  related: z.array(slug).max(3).default([]),
  updatedAt: isoDate,
  sources: z.array(z.url()).min(1),
  sections: z.array(sectionSchema).min(1),
  questions: z.array(questionSchema).default([]),
});

export const categorySchema = z.strictObject({
  id: slug,
  name: z.string(),
  description: z.string(),
});

export const technologySchema = z.strictObject({
  id: slug,
  name: z.string(),
  /** Up to three characters, shown on the plain text tile. */
  short: z.string().min(1).max(3),
  category: slug,
  level: levelSchema,
});

export const noteSchema = z.strictObject({
  title: z.string().min(1),
  sheet: slug.optional(),
  tags: z.array(z.string()).default([]),
  updatedAt: isoDate,
});

export type Level = z.infer<typeof levelSchema>;
export type NoteKind = z.infer<typeof noteKindSchema>;
export type Code = z.infer<typeof blockSchema>['quick'];
export type Block = z.infer<typeof blockSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Sheet = z.infer<typeof sheetSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Technology = z.infer<typeof technologySchema>;
export type Note = z.infer<typeof noteSchema> & { slug: string; body: string };

export interface Content {
  categories: Category[];
  technologies: Technology[];
  sheets: Sheet[];
  notes: Note[];
}
