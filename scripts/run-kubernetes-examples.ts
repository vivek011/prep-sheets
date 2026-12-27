// Runs the Kubernetes sheet's examples on a local kind cluster, so a mistake never reaches the page.
// Run the Docker examples first: they build the image that the manifests use.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parse, parseAllDocuments, stringify } from 'yaml';
import { check, checkCommands, checkOutput, finish, readExamples, sh, tempDir, type Example } from './examples';

const context = sh('kubectl config current-context', { mayFail: true });
if (!context.startsWith('kind-')) {
  console.error(`The examples create and delete objects, so they run only on a kind cluster.\nCurrent context: ${context || 'none'}`);
  process.exit(1);
}

const examples = readExamples('kubernetes');
const find = (id: string, tab: Example['tab']) => examples.find((e) => e.id === id && e.tab === tab)!;
const template = (e: Example) => e.code.includes('{{ .');

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Merges a fragment into a manifest. List entries with the same name are merged, as kubectl patch does. */
function merge(base: unknown, change: unknown): unknown {
  if (isObject(base) && isObject(change)) {
    return Object.fromEntries([...new Set([...Object.keys(base), ...Object.keys(change)])]
      .map((key) => [key, key in change ? merge(base[key], change[key]) : base[key]]));
  }
  if (Array.isArray(base) && Array.isArray(change) && change.every((c) => isObject(c) && c.name)) {
    return [...base.map((b) => merge(b, change.find((c) => c.name === b.name) ?? b)), ...change.filter((c) => !base.some((b) => b.name === c.name))];
  }
  return change;
}

/** An example as it would be applied. The first comment of a fragment says where it belongs. */
function manifest(example: Example): string {
  const [first] = example.code.split('\n');
  const deployment = parse(find('deployment', 'quick').code);
  if (first === '# In the Deployment') return stringify(merge(deployment, parse(example.code)));
  if (first === '# In the pod template') return stringify(merge(deployment, { spec: { template: parse(example.code) } }));
  return example.code;
}

const apply = (yaml: string, options = '--dry-run=server') => sh(`kubectl apply -n shop --validate=strict ${options} -f -`, { input: yaml });

for (const example of examples.filter((e) => e.language === 'bash')) {
  for (const tool of ['kubectl', 'helm', 'kind', 'docker']) checkCommands(tool, example);
}

sh('kubectl create namespace shop --dry-run=client -o yaml | kubectl apply -f -');

// Manifests: the API server checks every field and value, without creating anything.
for (const example of examples.filter((e) => e.language === 'yaml' && e.id !== 'kustomize' && !template(e))) {
  check(`${example.name}: accepted`, () => { apply(manifest(example)); });
}

check('kubernetes/kustomize: accepted', () => {
  const dir = tempDir();
  mkdirSync(path.join(dir, 'base'));
  mkdirSync(path.join(dir, 'overlays/prod'), { recursive: true });
  writeFileSync(path.join(dir, 'base/kustomization.yaml'), 'resources: [deployment.yaml, service.yaml]');
  writeFileSync(path.join(dir, 'base/deployment.yaml'), find('deployment', 'quick').code);
  writeFileSync(path.join(dir, 'base/service.yaml'), find('services', 'quick').code);
  writeFileSync(path.join(dir, 'overlays/prod/kustomization.yaml'), find('kustomize', 'quick').code);
  writeFileSync(path.join(dir, 'overlays/prod/memory.yaml'), find('kustomize', 'detailed').code.split('# overlays/prod/memory.yaml\n')[1]!);
  const result = sh('kubectl kustomize overlays/prod', { cwd: dir });
  for (const expected of ['image: registry.example.com/orders:1.5.0', 'replicas: 5', 'memory: 1Gi', 'name: orders-config-']) {
    if (!result.includes(expected)) throw new Error(`"${expected}" is missing in:\n${result}`);
  }
  apply(result);
});

check('kubernetes/helm: accepted', () => {
  const dir = path.join(tempDir(), 'orders');
  mkdirSync(path.join(dir, 'templates'), { recursive: true });
  for (const file of find('helm', 'detailed').code.split('\n---\n')) {
    writeFileSync(path.join(dir, /^# (\S+)/.exec(file)![1]!), file);
  }
  sh('helm lint . && helm template orders .', { cwd: dir });
  apply(sh('helm template orders .', { cwd: dir }));
});

for (const example of examples.filter((e) => e.output !== undefined)) {
  checkOutput(example);
  // Deleted pods take a moment to stop. The next example must not see them.
  sh('kubectl wait --for=delete pod --all --timeout=2m', { mayFail: true });
}

// The complete Deployment, with its settings and its Service, must start and answer.
check('kubernetes/deployment (detailed): starts and answers', () => {
  for (const part of [find('config-and-secrets', 'detailed'), find('deployment', 'detailed'), find('services', 'quick')]) apply(part.code, '');
  sh('kubectl rollout status -n shop deploy/orders --timeout=4m || { kubectl describe pods -n shop; exit 1; }');
  sh(`kubectl run -n shop client --image=busybox:1.38 --restart=Never -- wget -qO- -T 5 http://orders/orders
    kubectl wait -n shop pod/client --for=jsonpath='{.status.phase}'=Succeeded --timeout=1m`);
});
sh('kubectl delete namespace shop --timeout=3m');
finish();
