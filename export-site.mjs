import { mkdir, copyFile, readFile, writeFile, appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const output = process.argv[2]
if (!output) throw new Error('Usage: node export-site.mjs NEW_DIRECTORY')
const root = fileURLToPath(new URL('.', import.meta.url))
await mkdir(output)
for (const file of ['index.html', 'cell.js', 'view.js', 'weights.js', 'lane-weights.js', 'lane.js', 'running-weights.js', 'running-config.js', 'running.js']) {
  await copyFile(join(root, file), join(output, file))
}
// Keep the existing nine-file OrbStack manifest. Raw checkout loads separate scripts.
const parts=['sandbox-weights.js','sandbox.js','sandbox-view.js']
let html=await readFile(join(output,'index.html'),'utf8')
for(const name of parts){
  html=html.replace(`<script defer src="${name}"></script>`,'')
  await appendFile(join(output,'view.js'),'\n;\n'+await readFile(join(root,name),'utf8'))
}
await writeFile(join(output,'index.html'),html)
