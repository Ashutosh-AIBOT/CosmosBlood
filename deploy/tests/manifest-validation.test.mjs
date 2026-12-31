import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..', '..');
const DEPLOY = join(ROOT, 'deploy');

function readDeploy(rel) {
  return readFileSync(join(DEPLOY, rel), 'utf8');
}

function listDeploy(dir) {
  const entries = readdirSync(join(DEPLOY, dir), { withFileTypes: true });
  return entries.filter((e) => e.isFile()).map((e) => e.name);
}

function assertNoMatch(content, regex, msg) {
  assert.ok(!regex.test(content), msg);
}

test('deploy/Dockerfile contains required instructions', () => {
  const content = readDeploy('Dockerfile');
  assert.match(content, /^FROM\s/m, 'Dockerfile must have FROM');
  assert.match(content, /^USER\s/m, 'Dockerfile must run as non-root USER');
  assert.match(content, /^EXPOSE\s/m, 'Dockerfile must EXPOSE a port');
  assert.match(content, /^HEALTHCHECK\s/m, 'Dockerfile must have HEALTHCHECK');
  assert.match(content, /^CMD\s/m, 'Dockerfile must have CMD');
  assertNoMatch(content, /COSMOS_AUTH_SECRET\s*[:=]\s*[A-Za-z0-9_]{8,}/m, 'Dockerfile must not hardcode auth secret');
});

test('deploy/docker-compose.yml defines required services', () => {
  const content = readDeploy('docker-compose.yml');
  assert.match(content, /cosmos-server:/m, 'compose must define cosmos-server');
  assert.match(content, /redis:/m, 'compose must define redis');
  assert.match(content, /postgres:/m, 'compose must define postgres');
  assert.match(content, /volumes:/m, 'compose must define volumes');
  assert.match(content, /COSMOS_AUTH_SECRET:.*\$\{COSMOS_AUTH_SECRET/m, 'compose must require COSMOS_AUTH_SECRET');
  assert.match(content, /REDIS_PASSWORD:.*\$\{COSMOS_REDIS_PASSWORD/m, 'compose must require COSMOS_REDIS_PASSWORD');
  assertNoMatch(content, /COSMOS_AUTH_SECRET:\s*"[A-Za-z0-9_]{8,}"/m, 'compose must not hardcode auth secret value');
});

test('deploy/k8s contains required manifest kinds', () => {
  const k8sDir = join(DEPLOY, 'k8s');
  const files = listDeploy('k8s');
  const allContent = files.map((f) => readDeploy(join('k8s', f))).join('\n---DOC---\n');
  assert.ok(allContent.includes('kind: Namespace'), 'k8s must define Namespace');
  assert.ok(allContent.includes('kind: ConfigMap'), 'k8s must define ConfigMap');
  assert.ok(allContent.includes('kind: Secret'), 'k8s must define Secret');
  assert.ok(allContent.includes('kind: Deployment'), 'k8s must define Deployment');
  assert.ok(allContent.includes('kind: Service'), 'k8s must define Service');
  assert.ok(allContent.includes('namespace: cosmos'), 'k8s must target cosmos namespace');
  assertNoMatch(allContent, /COSMOS_AUTH_SECRET:\s*[A-Za-z0-9]{8,}/m, 'k8s secrets must not hardcode auth secret');
});

test('deploy/systemd contains required unit files', () => {
  const files = listDeploy('systemd');
  assert.ok(files.includes('cosmos-server.service'), 'systemd must have cosmos-server.service');
  const serverContent = readDeploy('systemd/cosmos-server.service');
  assert.match(serverContent, /\[Unit\]/m, 'unit must have [Unit] section');
  assert.match(serverContent, /\[Service\]/m, 'unit must have [Service] section');
  assert.match(serverContent, /\[Install\]/m, 'unit must have [Install] section');
  assert.match(serverContent, /User=cosmos/m, 'unit must run as cosmos user');
  assert.match(serverContent, /ProtectSystem=strict/m, 'unit must have ProtectSystem=strict');
  assert.match(serverContent, /NoNewPrivileges=true/m, 'unit must have NoNewPrivileges=true');
});

test('deploy/ci contains GitHub Actions deploy workflow', () => {
  const content = readDeploy('ci/deploy.yml');
  assert.match(content, /name: Deploy/m, 'deploy workflow must have name');
  assert.match(content, /build-and-push:/m, 'deploy workflow must have build-and-push job');
  assert.match(content, /blood-check-lint:/m, 'deploy workflow must have blood-check-lint job');
  assert.match(content, /REGISTRY: ghcr.io/m, 'deploy workflow must use GHCR');
});

test('manifests reference env vars, not hardcoded values', () => {
  const paths = [
    'Dockerfile',
    'docker-compose.yml',
    join('k8s', 'configmap.yaml'),
    join('k8s', 'secret.yaml'),
    join('k8s', 'deployment.yaml'),
    join('systemd', 'cosmos-server.service'),
  ];
  const secretKeyRe = /^\s*(?:-?\s*)?COSMOS_AUTH_SECRET\s*[:=]/m;
  const hardcodedValRe = /[:=]\s*(?:["']?)([A-Za-z0-9_/.+-]{8,})(?:["']?)\s*$/;
  for (const rel of paths) {
    const content = readDeploy(rel);
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (secretKeyRe.test(line) && hardcodedValRe.test(line)) {
        assert.ok(/\$\{.*\}/.test(line) || line.includes('CHANGE_ME'), `line ${i + 1} in ${rel} may hardcode a secret: ${line.trim()}`);
      }
    }
  }
});

test('k8s kustomization.yaml references all resources', () => {
  const content = readDeploy('k8s/kustomization.yaml');
  assert.match(content, /namespace.yaml/m, 'kustomization must reference namespace');
  assert.match(content, /configmap.yaml/m, 'kustomization must reference configmap');
  assert.match(content, /secret.yaml/m, 'kustomization must reference secret');
  assert.match(content, /deployment.yaml/m, 'kustomization must reference deployment');
  assert.match(content, /service.yaml/m, 'kustomization must reference service');
});

test('docker-compose healthchecks are defined', () => {
  const content = readDeploy('docker-compose.yml');
  assert.match(content, /healthcheck:/m, 'compose must define healthchecks');
  assert.match(content, /pg_isready/m, 'postgres healthcheck must use pg_isready');
  assert.match(content, /redis-cli/m, 'redis healthcheck must use redis-cli');
});

test('docker-compose volumes are declared', () => {
  const content = readDeploy('docker-compose.yml');
  const volDeclared = [...content.matchAll(/^  ([a-z][a-z-]*):$/gm)].map((m) => m[1]);
  const volReferenced = [...content.matchAll(/- ([a-z][a-z-]*):\//gm)].map((m) => m[1]);
  for (const ref of volReferenced) {
    assert.ok(volDeclared.includes(ref), `volume '${ref}' referenced but not declared`);
  }
});
