// Run privately with node ratings-report.mjs /path/to/realm.sqlite
import {DatabaseSync} from 'node:sqlite'

if(!process.argv[2])throw new Error('Usage: node ratings-report.mjs /path/to/realm.sqlite')
const db=new DatabaseSync(process.argv[2],{readOnly:true})
try{
  const rows=db.prepare(`
    SELECT asset, name, score, note, updated
    FROM art_reviews ORDER BY asset, updated DESC
  `).iterate()
  const summary=new Map()
  for(const {asset,name,score,note,updated} of rows){
    if(!summary.has(asset))summary.set(asset,{asset,name,count:0,total:0,scores:{},notes:[]})
    const item=summary.get(asset)
    item.count++
    item.total+=score
    item.scores[score]=(item.scores[score]||0)+1
    if(note?.trim())item.notes.push({score,note,updated})
  }
  const report=Array.from(summary.values(),({total,...item})=>({
    ...item,average:Number((total/item.count).toFixed(2))
  }))
  console.log(JSON.stringify(report,null,2))
}finally{
  db.close()
}
