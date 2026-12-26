import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { today } from '../src/lib/dates';

const title = process.argv.slice(2).join(' ').trim();
const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!slug) {
  console.error('Usage: npm run new:note -- "Title of the note"');
  process.exit(1);
}
const file = `content/notes/${slug}.md`;
if (existsSync(file)) {
  console.error(`${file} already exists`);
  process.exit(1);
}
mkdirSync('content/notes', { recursive: true });
writeFileSync(file, `---\ntitle: ${JSON.stringify(title)}\ntags: []\nupdatedAt: ${today()}\n---\n\n`);
console.log(`Created ${file}`);
