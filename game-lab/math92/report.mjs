// Run only from the pinned source directory. The controller supplies its source fingerprint.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
export const modules=['weapons','pvp','skills','monsters','rules']
export function revision(){
 const h=createHash('sha256')
 for(const file of ['report',...modules]){
   h.update(file+'\0'+fs.readFileSync(new URL(file+'.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n'))
 }
 return h.digest('hex')
}
export async function report(fingerprint,hash,code,stage){
 assert.equal(os.hostname(),'e65e68413c84')
 assert.equal(process.cwd(),'/workspace/mep/v2')
 assert(/^\.\.\/(?:outputs|graphics\/stage-[a-z0-9-]+)$/.test(stage))
 const marker=()=>fs.readFileSync(stage+'/private-build.txt','utf8').trim()
 const rev=marker()
 const build=Number(fs.readFileSync(stage+'/Riftmarch.html','utf8').match(/<!-- private-release: (\d+) -->\s*$/)?.[1])
 assert(Number.isInteger(build))
 function guard(){
   assert.equal(revision(),code)
   assert.equal(fingerprint(),hash)
   assert.equal(marker(),rev)
 }
 guard()
 const tables=[],seen=new Set()
 for(const name of modules){
   const {calculate}=await import('./'+name+'.mjs')
   const result=await calculate()
   assert(Array.isArray(result)&&result.length)
   for(const t of result){
     assert(/^[a-z0-9-]+$/.test(t.id)&&!seen.has(t.id),t.id)
     seen.add(t.id)
     assert(t.title&&t.description&&['Calculated','Verified','Needs review'].includes(t.status),t.id)
     assert(t.columns?.length&&t.rows.length&&t.rows.every(r=>r.length===t.columns.length&&r.every(x=>
       x===null||typeof x==='string'||typeof x==='boolean'||Number.isFinite(x))),t.id)
     assert(Array.isArray(t.notes)&&Array.isArray(t.problems),t.id)
     tables.push({...t,group:name})
   }
 }
 guard()
 const body={hash,code,build,rev,generatedAt:new Date().toISOString(),tables}
 process.stdout.write('\nMATH '+gzipSync(JSON.stringify(body),{level:4}).toString('base64')+'\n')
}
