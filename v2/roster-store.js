import {gridVersion} from './grid-version.js'
import {founderWorld} from './founder-court.js'
import {restoreRivals} from './npc-roster.js'

const count=10, interval=60000/count
export function openRoster(db,sim,legacy,now=Date.now()){
  db.exec('CREATE TABLE IF NOT EXISTS adventurers(id INTEGER PRIMARY KEY,state TEXT NOT NULL)')
  const rows=db.prepare('SELECT id,state FROM adventurers ORDER BY id').all()
  const saved=rows.length?rows.flatMap(row=>JSON.parse(row.state)):legacy
  if(saved)restoreRivals(sim,saved)
  const groups=Array.from({length:count},()=>[])
  for(const [i,a] of sim.roster.entries())groups[i%count].push(a)
  const write=db.prepare('INSERT INTO adventurers(id,state) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state WHERE state<>excluded.state')
  const save=i=>write.run(i+1,JSON.stringify(groups[i].map(a=>({...founderWorld(a),gridVersion}))))
  function saveAll(){for(let i=0;i<count;i++)save(i)}
  // Convert the old single row atomically before the first player joins.
  if(rows.length!==count){
    db.exec('BEGIN IMMEDIATE')
    try{
      db.exec('DELETE FROM adventurers')
      saveAll()
      db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  let next=now+interval,index=0
  return {saveAll,tick(time){
    if(time<next)return false
    save(index)
    index=(index+1)%count
    next=time-next>=interval?time+interval:next+interval
    return true
  }}
}
