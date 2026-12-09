// Bundle the web layer for the browser. Output: web/dist/main.js (gitignored).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.dirname(fileURLToPath(import.meta.url));

await build({
  entryPoints: [path.join(root, 'web/main.ts')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2023'],
  outfile: path.join(root, 'web/dist/main.js'),
  logLevel: 'info',
});
