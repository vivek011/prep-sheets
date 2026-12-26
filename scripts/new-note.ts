import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { today } from '../src/lib/dates';

const args = process.argv.slice(2);
const isPrivate = args.includes('--private');
const title = args.filter((a) => a !== '--private').join(' ').trim();
const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!slug) {
  console.error('Usage: npm run new:note -- [--private] "Title of the note"');
  process.exit(1);
}
// Git ignores *.private.md, so a private note never leaves this computer.
const file = `content/notes/${slug}${isPrivate ? '.private' : ''}.md`;
if (existsSync(file)) {
  console.error(`${file} already exists`);
  process.exit(1);
}
mkdirSync('content/notes', { recursive: true });
writeFileSync(file, `---\ntitle: ${JSON.stringify(title)}\ntags: []\nupdatedAt: ${today()}\n---\n\n`);
console.log(`Created ${file}`);
