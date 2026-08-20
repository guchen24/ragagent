import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readFromRoot = (relativePath) => readFileSync(resolve(repositoryRoot, relativePath), 'utf8');

const viteConfig = readFromRoot('config/vite.config.ts');
const tsConfig = readFromRoot('config/tsconfig.json');
const dockerfile = readFromRoot('Dockerfile');
const nginxConfig = readFromRoot('nginx/default.conf.template');

for (const forbidden of ['repoRoot', '@repo', '@parent']) {
  assert.equal(
    viteConfig.includes(forbidden) || tsConfig.includes(forbidden),
    false,
    'Cross-repository alias remains: ' + forbidden,
  );
}

assert.equal(dockerfile.includes('COPY backend'), false);
assert.equal(dockerfile.includes('COPY ../'), false);
assert.match(dockerfile, /FROM nginx:alpine AS runtime/);
assert.match(nginxConfig, /BACKEND_API_URL/);
assert.match(nginxConfig, /BACKEND_ADMIN_URL/);
assert.match(nginxConfig, /location \^~ \/api\/v1\/admin/);
assert.match(nginxConfig, /location ~ \^\/\(api\|v1\)/);

console.log('Frontend repository boundary OK');
