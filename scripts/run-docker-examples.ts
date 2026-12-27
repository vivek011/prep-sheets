// Runs the Docker sheet's examples with a real Docker, so a mistake never reaches the page.
// Containers, networks and volumes that the examples create are removed again. Images stay.
import { cpSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { check, checkCommands, checkOutput, finish, readExamples, sh, tempDir, type Example } from './examples';

const examples = readExamples('docker');
const find = (id: string, tab: Example['tab']) => examples.find((e) => e.id === id && e.tab === tab)!;

for (const example of examples.filter((e) => e.language === 'bash')) checkCommands('docker', example);
for (const example of examples.filter((e) => e.output !== undefined)) checkOutput(example);

// Dockerfiles: built with a small Spring Boot service.
const app = tempDir();
cpSync('tests/fixtures/orders', app, { recursive: true });
writeFileSync(path.join(app, 'settings.xml'), '<settings/>');
writeFileSync(path.join(app, 'orders.env'), '');

function build(example: Example, options: string) {
  check(`${example.name}: builds`, () => {
    writeFileSync(path.join(app, 'Dockerfile'), example.code);
    const problems = sh('docker build --check . 2>&1', { cwd: app, mayFail: true });
    if (!problems.includes('no warnings found')) throw new Error(problems);
    sh(`docker build --quiet ${options} .`, { cwd: app });
  });
}

const multiStage = find('multi-stage-builds', 'quick');
build(multiStage, '--target build --tag orders:build');
// The simpler Dockerfiles copy a finished jar, so take it from the build stage.
sh('id=$(docker create orders:build) && docker cp -q $id:/src/target ./target && docker rm $id', { cwd: app });
for (const example of examples.filter((e) => e.language === 'dockerfile' && e !== multiStage)) {
  build(example, `--secret id=maven,src=settings.xml --tag orders:${example.id}`);
}
build(multiStage, '--tag orders:multi-stage');
const layered = find('multi-stage-builds', 'detailed');
build(layered, '--tag registry.example.com/orders:1.4.0');

// Compose files: every file is checked, and the complete ones must start and answer.
for (const example of examples.filter((e) => e.language === 'yaml')) {
  check(`${example.name}: is valid`, () => {
    writeFileSync(path.join(app, 'compose.yaml'), example.code);
    sh('docker compose --profile "*" config --quiet', { cwd: app, env: { DB_PASSWORD: 'dev' } });
  });
}
for (const example of [find('compose-file', 'quick'), find('compose-file', 'detailed')]) {
  check(`${example.name}: starts`, () => {
    writeFileSync(path.join(app, 'compose.yaml'), example.code);
    writeFileSync(path.join(app, 'Dockerfile'), layered.code);
    const env = { DB_PASSWORD: 'dev', COMPOSE_PROGRESS: 'quiet' };
    try {
      sh('docker compose up -d --build --wait --wait-timeout 240 || { docker compose ps -a; docker compose logs --tail 40; exit 1; }', { cwd: app, env });
      sh('curl -fsS --retry 20 --retry-delay 2 --retry-all-errors http://127.0.0.1:8080/orders', { cwd: app });
    } finally {
      sh('docker compose down --volumes', { cwd: app, env });
    }
  });
}
finish();
