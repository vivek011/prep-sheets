// Shared by the scripts that run the Docker and Kubernetes examples with the real tools.
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readContent } from '../src/lib/content/read';
import type { Code } from '../src/lib/content/schema';

export interface Example extends Code { name: string; id: string; tab: 'quick' | 'detailed' }

export function readExamples(slug: string): Example[] {
  const { content, errors } = readContent();
  if (errors.length) throw new Error(errors.join('\n'));
  const sheet = content.sheets.find((s) => s.slug === slug)!;
  return sheet.sections.flatMap((s) => s.blocks).flatMap((block) =>
    (['quick', 'detailed'] as const).flatMap((tab) =>
      block[tab] ? [{ ...block[tab], name: `${slug}/${block.id} (${tab})`, id: block.id, tab }] : []));
}

export const tempDir = () => mkdtempSync(path.join(tmpdir(), 'examples-'));

/** Runs a shell script and returns what it printed. Throws when it fails, unless told otherwise. */
export function sh(script: string, options: { cwd?: string; input?: string; env?: Record<string, string>; mayFail?: boolean } = {}) {
  const run = spawnSync('bash', ['-c', script], {
    encoding: 'utf8', timeout: 15 * 60_000, maxBuffer: 64 * 1024 * 1024,
    cwd: options.cwd, input: options.input ?? '', env: { ...process.env, ...options.env },
  });
  if (run.error) throw run.error;
  if (run.status !== 0 && !options.mayFail) throw new Error(`${run.stdout}${run.stderr}`.trim().slice(-3000) || `exit code ${run.status}`);
  return run.stdout.trimEnd();
}

let passed = 0;
let failed = 0;

export function check(name: string, test: () => void) {
  const start = Date.now();
  try {
    test();
    passed++;
    console.log(`✓ ${name} ${Math.round((Date.now() - start) / 1000)} s`);
  } catch (error) {
    failed++;
    console.error(`✗ ${name}\n${(error as Error).message}\n`);
  }
}

export function finish() {
  console.log(`${passed} checks passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

/** Runs an example and compares what it prints with the output in the sheet. */
export function checkOutput(example: Example, cwd = tempDir()) {
  check(example.name, () => {
    const actual = sh(example.code, { cwd, mayFail: true });
    if (actual !== example.output) throw new Error(`expected:\n${example.output}\nactual:\n${actual}`);
  });
}

/** Command words that are followed by another command word, such as "compose" in "docker compose up". */
const groups: Record<string, string[]> = {
  docker: ['', 'buildx', 'buildx history', 'buildx imagetools', 'builder', 'compose', 'container', 'context', 'image', 'network', 'scout', 'system', 'volume'],
  kubectl: ['', 'auth', 'config', 'create', 'create secret', 'rollout', 'set', 'top'],
  helm: ['', 'get', 'registry', 'repo', 'show'],
  kind: ['', 'create', 'delete', 'get', 'load'],
};

/** The commands of one tool in a shell example, without comments, here-documents and other programs. */
export function commandsOf(tool: string, code: string): string[] {
  const text = code
    .replace(/<<'?(\w+)'?(.*)\n[\s\S]*?\n\1$/gm, '$2')
    .replace(/\\\n\s*/g, ' ')
    .replace(/(^|\s)#.*$/gm, '');
  // Split at line ends, pipes and separators that are not inside quotes.
  const parts = text.match(/(?:'[^']*'|"(?:\\.|[^"\\])*"|[^'"\n|;&]|&(?=\d)|(?<=>)&)+/g) ?? [];
  return parts.map((p) => p.trim()).filter((p) => p.startsWith(`${tool} `));
}

/**
 * Asks the tool for help on the full command. The tool then checks the command word and every option, but runs nothing.
 * An unknown command word gives the same general help as leaving it out.
 */
export function checkCommands(tool: string, example: Example) {
  const commands = commandsOf(tool, example.code).filter((c) => !c.startsWith('docker scout'));
  if (!commands.length) return;
  check(`${example.name}: ${commands.length} ${tool} commands`, () => {
    for (const command of commands) {
      const words = command.split(/\s+/).slice(1);
      let depth = 0;
      while (depth < words.length && !words[depth]!.startsWith('-') && groups[tool]!.includes(words.slice(0, depth).join(' '))) depth++;
      const known = [tool, ...words.slice(0, depth)];
      const options = command.replace(/\d?>+ ?(&\d|[^\s'"]+)/g, '').replace(/^\S+/, '').replace(new RegExp(`^(\\s+\\S+){${depth}}`), '');
      const help = sh(`${known.join(' ')} --help ${options}`, { cwd: tempDir() });
      if (depth && help === sh(`${known.slice(0, -1).join(' ')} --help`)) throw new Error(`unknown command: ${command}`);
    }
  });
}
