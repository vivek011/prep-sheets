import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { writeContentVersion } from './content-version.mjs';

// Always the same port: browser storage, and so your progress, belongs to one address.
const next = spawn('next', ['dev', '-p', '3000'], { stdio: 'inherit', shell: process.platform === 'win32' });

let timer;
watch('content', { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(writeContentVersion, 100);
});

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => next.kill(signal));
next.on('exit', (code) => process.exit(code ?? 0));
