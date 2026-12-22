// Run from v2 with the staged directory. The realm handles safe restart.
import {readFile,writeFile,rename,mkdir,rmdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const source=resolve(process.argv[2]),out=resolve('../outputs'),lock=out+'/.promoting'
const read=(dir,name)=>readFile(resolve(dir,name),'utf8')
const version=s=>Number(s.match(/<!-- private-release: (\d+) -->\s*$/)?.[1]??(s.includes('09.12A.61')?61:NaN))
await mkdir(lock)
try{
 const names=['Riftmarch-v2.html','Solo.html','Riftmarch.html','private-build.txt']
 const [alias,solo,realm,id]=await Promise.all(names.map(n=>read(source,n)))
 const current=await read(out,names[2]),previous=await read(out,names[3])
 assert.equal(version(realm),version(current)+1,'Stale stage. Rebuild from current source.')
 assert(realm.includes('09.12A.'+version(realm))&&id.length===36&&realm.includes(id)&&current.includes(previous)&&id!==previous)
 assert(alias===realm&&solo!==realm&&solo.replace(' data-mode="solo"','')===realm)
 const files=[alias,solo,realm,id]
 for(const [i,name] of names.entries())await writeFile(resolve(out,name+'.pending'),files[i])
 assert.equal(await read(out,names[3]),previous)
 for(const name of names)await rename(resolve(out,name+'.pending'),resolve(out,name))
 console.log('Private V.'+version(realm),id)
}finally{await rmdir(lock)}
