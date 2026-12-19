import { mkdir, copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const output = process.argv[2]
if (!output) throw new Error('Usage: node export-site.mjs NEW_DIRECTORY')
const root = fileURLToPath(new URL('.', import.meta.url))
await mkdir(output)
for (const file of ['index.html', 'cell.js', 'view.js', 'weights.js', 'lane-weights.js', 'lane.js', 'running-weights.js', 'running-config.js', 'running.js']) {
  await copyFile(join(root, file), join(output, file))
}
