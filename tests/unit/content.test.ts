import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readContent, splitFrontmatter } from '@/lib/content/read';
import { buildDocs, createIndex, search } from '@/lib/search';

const { content, errors } = readContent();

describe('content in the repository', () => {
  it('is valid', () => expect(errors).toEqual([]));
  it('can leave notes out', () => expect(readContent('content', false).content.notes).toEqual([]));
});

describe('content checks', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'content-'));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  it('gives a private note an address without dots', () => {
    mkdirSync(path.join(dir, 'notes'), { recursive: true });
    writeFileSync(path.join(dir, 'notes/offer.private.md'), '---\ntitle: Offer\nupdatedAt: 2026-12-26\n---\nText');
    expect(readContent(dir).content.notes.map((n) => n.slug)).toEqual(['offer-private']);
  });
  it('names the file and the problem', () => {
    mkdirSync(path.join(dir, 'sheets'), { recursive: true });
    mkdirSync(path.join(dir, 'notes'));
    writeFileSync(path.join(dir, 'categories.yaml'), '- { id: a, name: A, description: A }');
    writeFileSync(path.join(dir, 'technologies.yaml'), '- { id: git, name: Git, short: G, category: b, level: beginner }');
    const block = 'id: same, title: T, summary: S, tags: [t], quick: { language: bash, code: "' + 'x'.repeat(81) + '" }';
    writeFileSync(path.join(dir, 'sheets/git.yaml'), `slug: git\ntitle: Git\ntechnology: git\nlevel: beginner\ntags: [a, b, c]\nupdatedAt: 2026-12-26\nsources: ["https://git-scm.com"]\ndescription: ${'d'.repeat(90)}\nsections:\n  - { id: s, title: S, summary: S, blocks: [{ ${block} }] }\n`);
    writeFileSync(path.join(dir, 'notes/n.md'), '---\ntitle: N\nsheet: nope\nupdatedAt: 2026-12-26\n---\nText');
    const found = readContent(dir).errors.join('\n');
    expect(found).toContain('git.yaml: sections.0.blocks.0.quick.code: line 1 has 81 characters');
    expect(found).toContain('unknown category "b"');
    expect(found).toContain('n.md: unknown sheet "nope"');
  });
  it('reads notes saved with Windows line endings', () =>
    expect(splitFrontmatter('---\r\ntitle: A\r\n---\r\nBody')).toEqual({ data: { title: 'A' }, body: 'Body' }));
});

describe('search', () => {
  const index = createIndex(buildDocs(content));
  const first = (q: string) => search(index, q)[0]?.url;
  it.each(['java', 'docker', 'kubernetes'])('puts the %s sheet first for its own name', (name) => expect(first(name)).toBe(`/sheets/${name}`));
  it.each([
    ['records', '/sheets/java#records'],
    ['completablefuture', '/sheets/java#completable-future'],
    ['priorityqueue', '/sheets/java#queues'],
    ['virtual thr', '/sheets/java#virtual-threads'],
    ['deadlock', '/sheets/java#q-deadlock'],
    ['multi-stage', '/sheets/docker#multi-stage-builds'],
    ['entrypoint', '/sheets/docker#cmd-and-entrypoint'],
    ['exec format error', '/sheets/docker#common-errors'],
    ['crashloopbackoff', '/sheets/kubernetes#pod-problems'],
    ['hpa', '/sheets/kubernetes#autoscaling'],
    ['kubectl logs', '/sheets/kubernetes#debug-pods'],
  ])('finds %s', (q, url) => expect(search(index, q).slice(0, 3).map((h) => h.url)).toContain(url));
  it('accepts one typing mistake in longer words', () => expect(search(index, 'colectors').map((h) => h.url)).toContain('/sheets/java#collectors'));
  it('finds text inside code and notes', () => {
    expect(search(index, 'removeEldestEntry').map((h) => h.url)).toContain('/sheets/java#maps');
    expect(search(index, 'lookup step').map((h) => h.url)).toContain('/notes/hashmap-lookup-walkthrough');
  });
  it('returns nothing for nonsense and at most 20 results', () => {
    expect(search(index, 'zzqqxx')).toEqual([]);
    expect(search(index, 'a').length).toBeLessThanOrEqual(20);
  });
});
