import {qualifyDungeon} from './dungeon-test-player.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {soloGame} from './solo-profiles.js'
import {Realm} from './realm.js'
import {DUNGEONS,dungeonFloor,dungeonLine} from './dungeons.js'
import {gridSweep,gridSize} from './navigation.js'
import {shotClear,combatDistance} from './combat-grid.js'
import {awardView} from './underground-awards.js'
import {capture} from './dungeon-proof.mjs'

const dest=resolve('../audit/dungeon-views')
mkdirSync(dest,{recursive:true})
const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
const realm=new Realm(null,()=>false,{iceMembers:new Set(['review']),fireKeys:new Set(['review'])})
const client=realm.join('review','Review')
client.icefallTime=()=>60000
const solo=soloGame()
solo.testUnlock=true
solo.save=()=>true
const views=[],records=[]
const pair=a=>[a.x,a.z]
const projection=a=>[a.name,a.x,a.z,a.maxHp,a.hp,a.level,a.style,a.form,a.species,gridSize(a)]
const publicCopy=a=>Object.fromEntries(['id','name','x','z','hp','maxHp','level','style','form','species','variant','biome','gridFootprint','boss','dragonType','equipped','kind'].map(k=>[k,a[k]]))
function aimAt(a,list){
  const radius=Math.ceil(gridSize(a)/2)+4
  for(const dev of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8]){
    const angle=dev*Math.PI/8,x=Math.floor(a.x+Math.sin(angle)*radius)+.5,z=Math.floor(a.z+Math.cos(angle)*radius)+.5
    const hero={x,z},end={x:x+(x-a.x)*.72,z:z+(z-a.z)*.72}
    if(dungeonFloor(x,z)!==a.floor||!gridSweep(null,x,z,x,z)||!shotClear(hero,a,9)||!dungeonLine(x,z,end.x,end.z))continue
    if(list.some(b=>combatDistance(hero,b)<2))continue
    return hero
  }
}
const targets={
 '4-1':[6640,-260],'4-2':[6764,-669],'4-3':[6643,-1045],
 '5-1':[7087,-211],'5-2':[7067,-627],'5-3':[7090,-959],
 '6-1':[7443,-235],'6-2':[7463,-629],'7-1':[8021,-242],
 '8-1':[8268,-214],'8-2':[8262,-596],'8-3':[8302,-1100]
}
for(const d of DUNGEONS){
  qualifyDungeon(client,d)
  const gate=d.gates[0]
  for(const g of [solo,client]){
    Object.assign(g.hero,{x:gate.x,z:gate.z})
    assert(g.dungeonGate(gate),d.name)
    Object.assign(g.hero,{x:gate.toX,z:gate.toZ})
  }
  realm.syncActors()
  const run=client.run,srun=solo.run
  assert.equal(run.monsters.length,srun.monsters.length)
  for(const f of [...new Set(run.monsters.map(a=>a.floor))].sort()){
    const actors=run.monsters.filter(a=>a.floor===f),locals=srun.monsters.filter(a=>a.floor===f)
    const key=d.index+'-'+f,focus=targets[key],seen=new Map(),mapped=new Set()
    const groups={}
    for(const [i,a] of actors.entries()){
      const local=locals[i]
      assert.deepEqual(projection(a),projection(local),a.encounterId)
      assert.equal(a.encounterId,local.encounterId)
      assert.equal(a.slot,local.slot)
      assert.equal(dungeonFloor(a.x,a.z),f)
      assert(gridSweep(a,a.x,a.z,a.x,a.z),a.id)
      if(!seen.has(a.id)){
        Object.assign(client.hero,a.home)
        const snapshot=realm.snapshot('review',0,true)
        assert.equal(snapshot.underground.dungeonIndex,d.index)
        for(const p of snapshot.rivals)if(p.species){seen.set(p.id,p);mapped.add(p.id)}
        for(const [id] of snapshot.distant)mapped.add(id)
      }
      assert.deepEqual(projection(seen.get(a.id)),projection(local),a.encounterId)
      assert(mapped.has(a.id))
      ;(groups[a.encounterId]??=[]).push({slot:a.slot,home:pair(a),size:gridSize(a),route:a.card.motion?.route})
    }
    const ordered=[...actors].sort((a,b)=>focus?
      Math.hypot(a.x-focus[0],a.z-focus[1])-Math.hypot(b.x-focus[0],b.z-focus[1]):
      Number(b.kind==='Boss')-Number(a.kind==='Boss')||Number(!!a.card.motion)-Number(!!b.card.motion))
    let hero,target
    for(const a of ordered){hero=aimAt(a,actors);if(hero){target=a;break}}
    assert(target,key)
    const prefix=target.encounterId.split('-G')[0],file=prefix+'.jpg'
    const record={index:d.index,dungeon:d.name,floor:f,actors:actors.length,groups,shot:{id:target.encounterId,slot:target.slot,
      hero:pair(hero),target:pair(target)},visual:'dungeon-views/'+file,parity:'Matching Solo actors and Realm packets',combat:{}}
    const params={file,index:d.index,floor:f,title:d.name+' · F'+f,target:pair(target),hero:pair(hero),group:target.encounterId,
      rooms:d.deckTiles.filter(t=>t.floor===f).map(({x,z,w,d})=>[x,z,w,d]),modes:[]}
    for(const [mode,g,list] of [['Solo',solo,locals],['Realm',client,actors]]){
      const t=list[actors.indexOf(target)]
      Object.assign(g.hero,hero)
      const nearby=mode==='Solo'?list:realm.snapshot('review',0,true).rivals.filter(a=>list.some(b=>b.id===a.id))
      const selected=nearby.filter(a=>Math.hypot(a.x-t.x,a.z-t.z)<36).map(publicCopy)
      params.modes.push({mode,nearby:selected,homes:list.map(pair),overlay:d.index===7?awardView(g).vaultSites:g.run.brokenCover})
      assert(shotClear(g.hero,t,9))
      const hp=t.hp
      g.resolveStrike({a:g.hero,b:t,rolled:6,style:'ranged',stance:'balanced'})
      record.combat[mode]={scriptedDamage:hp-t.hp,target:t.id,ray:true,selected:selected.length}
    }
    assert.deepEqual(params.modes[0].nearby.map(projection),params.modes[1].nearby.map(projection))
    records.push(record)
    views.push(params)
  }
  for(const g of [solo,client]){
    const exit=d.gates[1]
    Object.assign(g.hero,{x:exit.x,z:exit.z})
    assert(g.dungeonGate(exit))
    Object.assign(g.hero,{x:exit.toX,z:exit.toZ})
  }
}
assert.equal(records.length,19)
assert.equal(records.reduce((n,r)=>n+r.actors,0),778)
const write=()=>writeFileSync(resolve(dest,'../dungeon-parity.json'),JSON.stringify({captured:new Date().toISOString(),
  scope:'Isolated Solo and private Realm, including real snapped actors and network snapshots. Camera fixtures use the shared floor renderer. Scripted ranged contact, no grade. Excludes two conditional Vault guards.',floors:records},null,2)+'\n')
console.log('19 floors, '+records.reduce((n,r)=>n+r.actors,0)+' starting actors. Scripted hit pairs:',records.filter(r=>r.combat.Solo.scriptedDamage&&r.combat.Realm.scriptedDamage).length)
if(process.argv.includes('--check'))process.exit(0)
const selected=process.argv.slice(2)
if(selected.includes('--refresh')){
  const old=JSON.parse(readFileSync(resolve(dest,'../dungeon-parity.json'),'utf8')).floors
  for(const rec of records){
    const last=old.find(v=>v.index===rec.index&&v.floor===rec.floor)
    if(!last?.render||JSON.stringify(last.groups)!==JSON.stringify(rec.groups)||JSON.stringify(last.shot)!==JSON.stringify(rec.shot))
      selected.push(rec.index+'-'+rec.floor)
    else rec.render=last.render
  }
}
const shots=views.filter(v=>!selected.length||selected.includes(v.index+'-'+v.floor))
if(shots.length)await capture(shots,dest,(title,proof)=>{
  const record=records.find(r=>r.dungeon+' · F'+r.floor===title)
  record.render=proof
  console.log(title,proof.map(r=>r.count))
})
if(records.every(r=>r.render))write()
