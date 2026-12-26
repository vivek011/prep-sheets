// Writes a small module that changes whenever content changes.
// The content loader imports it, so `next dev` refreshes when a YAML or Markdown file is saved.
import { mkdirSync, writeFileSync } from 'node:fs';

export function writeContentVersion() {
  mkdirSync('src/generated', { recursive: true });
  writeFileSync('src/generated/content-version.ts', `export const contentVersion = ${Date.now()};\n`);
}

writeContentVersion();
