// Apply to a local static export only. Retain the calibrated baseline in git.
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2])
assert.notEqual(dir,fileURLToPath(new URL('.',import.meta.url)).slice(0,-1))
const read=name=>readFileSync(join(dir,name),'utf8')
const index=read('index.html')
assert.ok(index.includes('src="running-config.js"'))
const config=JSON.parse(read('running-config.js').split('=')[1])
assert.equal(config.c.D,3)
Object.assign(config.c,{B:22,E:1})
writeFileSync(join(dir,'tower-trial.js'),'globalThis.runningConfig='+JSON.stringify(config)+'\n')
writeFileSync(join(dir,'index.html'),index.replace('src="running-config.js"','src="tower-trial.js"').replace('view.js?v=74','view.js?v=75').replace('The slider targets computer matchup results. Your odds depend on your play.','The income curve has not been recalibrated for these towers.'))
