// Runs the Java examples in a sheet, so a typing mistake never reaches the page.
// Detailed examples: run as programs and compared with their output.
// Quick references: fed to jshell, which reports anything that does not compile or throws.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readContent } from '../src/lib/content/read';

const imports = [
  'java.io.*', 'java.math.*', 'java.nio.file.*', 'java.time.*', 'java.time.format.*', 'java.time.temporal.*',
  'java.util.*', 'java.util.concurrent.*', 'java.util.concurrent.atomic.*', 'java.util.concurrent.locks.*',
  'java.util.function.*', 'java.util.stream.*',
].map((i) => `import ${i};`).join('\n');

const { content, errors } = readContent();
if (errors.length) throw new Error(errors.join('\n'));
const dir = mkdtempSync(path.join(tmpdir(), 'java-examples-'));
let failed = 0;
let passed = 0;

/** jshell reads line by line, so put chained calls and annotations on the line they belong to. */
const forJshell = (code: string) =>
  code.replace(/[ \t]*(\/\/[^\n]*)?\n(?=[ \t]*\.)/g, ' ').replace(/^(\s*@\w+)\n/gm, '$1 ');

function report(name: string, problem: string | undefined) {
  if (!problem) { passed++; return; }
  failed++;
  console.error(`✗ ${name}\n${problem.trim()}\n`);
}

try {
  for (const sheet of content.sheets) {
    for (const block of sheet.sections.flatMap((s) => s.blocks)) {
      if (block.detailed?.language === 'java') {
        const file = path.join(dir, 'Main.java');
        writeFileSync(file, block.detailed.code);
        const run = spawnSync('java', [file], { encoding: 'utf8', timeout: 60_000 });
        if (run.error) throw run.error;
        const actual = run.stdout.trimEnd();
        report(
          `${sheet.slug}/${block.id} (detailed)`,
          run.status !== 0 ? run.stderr
            : actual !== (block.detailed.output ?? '') ? `expected:\n${block.detailed.output}\nactual:\n${actual}`
            : undefined,
        );
      }
      if (block.quick.language === 'java') {
        const file = path.join(dir, 'quick.jsh');
        writeFileSync(file, `${imports}\n${forJshell(block.quick.code)}\n/exit\n`);
        const run = spawnSync('jshell', ['--startup', 'DEFAULT', file], { encoding: 'utf8', timeout: 60_000 });
        if (run.error) throw run.error;
        const text = run.stdout + run.stderr;
        report(`${sheet.slug}/${block.id} (quick)`, /Error:|Exception|cannot be/.test(text) ? text : undefined);
      }
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(`${passed} examples passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
