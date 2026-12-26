import { readContent } from '../src/lib/content/read';

const { content, errors } = readContent();
if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  console.error(`\n${errors.length} content problem${errors.length === 1 ? '' : 's'}`);
  process.exit(1);
}
for (const s of content.sheets) {
  const blocks = s.sections.flatMap((x) => x.blocks).length;
  console.log(`✓ ${s.slug}: ${s.sections.length} sections, ${blocks} blocks, ${s.questions.length} questions`);
}
console.log(`✓ ${content.sheets.length} of ${content.technologies.length} sheets, ${content.notes.length} notes`);
