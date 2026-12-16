// Assemble the three linked releases in a new directory outside the source tree.
import { mkdir, copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const output = process.argv[2]
if (!output) throw new Error('Usage: node neural/export-site.mjs NEW_DIRECTORY')
const root = fileURLToPath(new URL('.', import.meta.url))
await mkdir(output)
for (const [source, target] of [['progression', ''], ['', 'evolution'], ['original', 'original']]) {
  const directory = join(output, target)
  if (target) await mkdir(directory)
  for (const file of ['index.html', 'cell.js', 'view.js', 'weights.js']) {
    await copyFile(join(root, source, file), join(directory, file))
  }
}
