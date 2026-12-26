import { existsSync, writeFileSync } from 'node:fs';
import { readContent } from '../src/lib/content/read';
import { today } from '../src/lib/dates';

const id = process.argv[2];
const technology = readContent().content.technologies.find((t) => t.id === id);
if (!technology) {
  console.error('Usage: npm run new:sheet -- <topic>, using an id from content/technologies.yaml');
  process.exit(1);
}
const file = `content/sheets/${id}.yaml`;
if (existsSync(file)) {
  console.error(`${file} already exists`);
  process.exit(1);
}
writeFileSync(file, `slug: ${id}
title: ${technology.name}
technology: ${id}
description: Replace this with 80 to 160 characters that say what the sheet covers and who it helps.
level: ${technology.level}
version: "1"
tags: [${id}, reference, interview]
related: []
updatedAt: ${today()}
sources:
  - https://example.com/official-docs
sections:
  - id: setup
    title: Setup
    summary: One sentence.
    blocks:
      - id: first-block
        title: First block
        summary: One sentence.
        quick:
          language: bash
          code: |
            echo "at most 20 lines of 80 characters"
        notes:
          - { kind: tip, text: "One fact, at most 120 characters." }
        tags: [setup]
questions:
  - id: q-first
    question: What would an interviewer ask?
    level: beginner
    blockIds: [first-block]
    answer: |
      An answer you can say aloud in about a minute.
`);
console.log(`Created ${file}`);
