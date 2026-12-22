import assert from 'node:assert/strict'
import {DatabaseSync,backup} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,mkdirSync,copyFileSync,renameSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Realm} from './realm.js'
import {stageAssignments} from './district-assign.js'
import {buildHomeCatalog} from './district-homes.js'

// Exercise an isolated restore with real build bytes, map inputs and a consistent SQLite copy.
// Only the scratch selector can change. No write handle is opened on the source database.
const base=mkdtempSync(join(tmpdir(),'rift-rollback-'))
const path=(id,name)=>join(base,id,name)
const files=['Riftmarch.html','district-data.json','pilot-data.json','realm.sqlite']
const digest=b=>createHash('sha256').update(b).digest('hex')
const hashes=id=>files.map(name=>digest(readFileSync(path(id,name))))
const pointer=join(base,'active')
function select(id){
  writeFileSync(pointer+'.tmp',id)
  renameSync(pointer+'.tmp',pointer)
}
const active=()=>readFileSync(pointer,'utf8')
const source=process.env.RIFT_COPY_SOURCE
assert(source&&process.env.RIFT_BASE_BUILD&&process.env.RIFT_NEXT_BUILD)
try{
  for(const id of ['original','stage'])mkdirSync(join(base,id))
  const src=new DatabaseSync(source,{readOnly:true})
  try{await backup(src,path('original','realm.sqlite'))}finally{src.close()}
  copyFileSync(process.env.RIFT_BASE_BUILD,path('original',files[0]))
  for(const name of files.slice(1,3))copyFileSync(name,path('original',name))
  select('original')
  const expected=hashes('original')
  for(const name of files.slice(1))copyFileSync(path('original',name),path('stage',name))
  copyFileSync(process.env.RIFT_NEXT_BUILD,path('stage',files[0]))
  const next=hashes('stage')
  assert.notEqual(next[0],expected[0])
  assert.deepEqual(next.slice(1),expected.slice(1))
  const roster=new Realm().sim.rivals,homes=buildHomeCatalog()
  const plan=stageAssignments(roster,homes)
  assert.equal(plan.assignments.length,545)
  const bad=structuredClone(homes)
  bad[0].x=10000
  assert.throws(()=>stageAssignments(roster,bad),/Invalid home/)
  const protectedState=db=>digest(JSON.stringify(['players','world','art_reviews'].map(table=>
    db.prepare('SELECT * FROM '+table+' ORDER BY rowid').all())))
  const db=new DatabaseSync(path('stage','realm.sqlite'))
  const original=protectedState(db)
  function migrate(stop){
    db.exec('BEGIN IMMEDIATE')
    try{
      db.exec('CREATE TABLE staged_homes(actor TEXT PRIMARY KEY,home TEXT UNIQUE NOT NULL)')
      const save=db.prepare('INSERT INTO staged_homes VALUES(?,?)')
      for(const [i,{actorId,homeId}] of plan.assignments.entries()){
        save.run(actorId,homeId)
        if(i===stop)throw Error('Interrupted staging')
      }
      db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  try{
    assert.throws(()=>migrate(271),/Interrupted staging/)
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sqlite_schema WHERE name='staged_homes'").get().n,0)
    assert.equal(protectedState(db),original)
    assert.deepEqual(hashes(active()),expected)
    migrate(-1)
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM staged_homes').get().n,545)
    assert.equal(protectedState(db),original)
  }finally{db.close()}
  select('stage')
  assert.equal(hashes(active())[0],next[0])
  select('original')
  assert.deepEqual(hashes(active()),expected)
  const restored=new DatabaseSync(path(active(),'realm.sqlite'),{readOnly:true})
  try{
    assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
    assert.equal(protectedState(restored),original)
  }finally{restored.close()}
  console.log('Rejected bad home. Reverted 272 writes. Staged 545 unique assignments. Restored build, both map inputs and SQLite byte for byte. No player, world or review differences.')
}finally{rmSync(base,{recursive:true,force:true})}
