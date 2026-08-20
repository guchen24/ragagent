import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const viteConfig = readFileSync('config/vite.config.ts', 'utf8');
const tsConfig = readFileSync('config/tsconfig.json', 'utf8');
const dockerfile = readFileSync('Dockerfile', 'utf8');
const nginxConfig = readFileSync('nginx/default.conf.template', 'utf8');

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
