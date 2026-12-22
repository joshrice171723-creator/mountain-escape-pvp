import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=resolve(process.env.RIFTMARCH_DATA||fileURLToPath(new URL('../realm-data/',import.meta.url)))
const id=readFileSync(resolve(dir,'test-player.txt'),'utf8').trim()
if(!/^p[0-9]+$/.test(id))throw Error('No tester configured')
const db=new DatabaseSync(resolve(dir,'realm.sqlite'),{readOnly:true})
try{
  const rows=db.prepare('SELECT asset,name,score,note,paint,updated FROM art_reviews WHERE player=? ORDER BY updated DESC').all(Number(id.slice(1)))
  const reviewed=rows.filter(r=>r.score===8)
  const result={revise:rows.filter(r=>r.score<=7),references:rows.filter(r=>r.score>=9),reviewed:reviewed.length}
  if(process.argv.includes('--details'))result.reviewedItems=reviewed
  console.log(JSON.stringify(result,null,2))
}finally{db.close()}
