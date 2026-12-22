import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {openOwnerReview} from './owner-review.mjs'
import {Game} from './game.js'
import {walkable} from './navigation.js'

const folder=mkdtempSync(resolve(tmpdir(),'riftmarch-review-'))
const g=new Game({server:true,shared:true})
g.hero.id='p1'
const origin=structuredClone(g.hero)
let checkpoints=0,lock=0,authorized=true
const players=new Map([['p1',g]])
const realm={
  players,sim:{actors:[g.hero],pendingStrikes:[]},
  renown:{lockUntil:()=>lock},
  social:{trades:new Set(),parties:new Set(),invites:new Set(),duels:{busy:()=>false}},
  snapshot:id=>({hero:{...players.get(id).hero,id:'hero'},rivals:[{}],events:[{}],loot:[{}]}),
  leave:id=>players.delete(id),syncActors:()=>{}
}
const checkpoint=()=>{assert.equal(players.get('p1'),g);checkpoints++}
const config={enabled:true,external:false,folder,testerId:'p1',canTest:p=>authorized&&p===g,realm,checkpoint}
const coords=[]
for(let x=-20;x<=20;x++)if(walkable(x,-20)&&walkable(x+.4,-20))coords.push(x)
assert.ok(coords.length>=2)
const queue=coords.slice(0,2).map((x,i)=>({
  id:'test'+i,title:'Approach',zone:'06',change:'New route',revision:'A',checks:['Width','Slope'],x,z:-20,lookX:x+1,lookZ:-20
}))
const [a,b]=queue
let service
try{
  for(const disabled of [{enabled:false},{external:'https://example.org'},{testerId:''},{queue:[]}]){
    assert.equal(openOwnerReview({...config,queue,...disabled}),null)
  }
  const blocked={...a,id:'blocked',x:Array.from({length:841},(_,i)=>i-420).find(x=>!walkable(x,-200)),z:-200}
  assert.equal(walkable(blocked.x,blocked.z),false)
  service=openOwnerReview({...config,queue:[blocked,...queue]})
  const act=(action,stop,...args)=>service.command(g,['ownerReview',action,stop.id,stop.revision,...args])
  const visit=()=>act('visit',a)
  const state=()=>service.state(g)
  assert.equal(service.state({hero:{id:'p2'}}),undefined)
  authorized=false
  visit()
  assert.equal(service.detached('p1'),undefined)
  authorized=true
  g.combatTimer=8;g.targetId='enemy';g.hero.root=3
  realm.sim.pendingStrikes.push({b:g.hero})
  service.command(g,['ownerMap',a.x,a.z,false])
  assert.equal(g.hero.x,a.x);assert.equal(g.hero.z,a.z)
  assert.equal(g.targetId,null);assert.equal(realm.sim.pendingStrikes.length,0)
  for(const k of Object.keys(g.hero))if(!(k in origin))delete g.hero[k]
  Object.assign(g.hero,structuredClone(origin));g.combatTimer=0
  act('visit',blocked)
  act('visit',{...a,revision:'wrong'})
  act('visit',{...a,id:'unknown'})
  g.combatTimer=1;visit();g.combatTimer=0
  realm.social.trades.add('p1');visit();realm.social.trades.clear()
  lock=Date.now()+60000;visit();lock=0
  realm.sim.pendingStrikes.push({b:g.hero});visit();realm.sim.pendingStrikes=[]
  assert.equal(checkpoints,0)
  visit()
  assert.equal(checkpoints,1)
  assert.equal(players.size,0)
  assert.equal(service.detached('p1'),g)
  assert.equal(service.snapshot('p2'),undefined)
  const preview=()=>service.snapshot('p1')
  assert.deepEqual(preview().loot,[])
  assert.deepEqual(preview().rivals,[])
  assert.equal(preview().hero.x,a.x)
  assert.equal(preview().hero.yaw,Math.PI/2)
  act('visit',b)
  assert.equal(state().active,a.id)
  for(const op of ['drop','take','testItem','target','trade','follow','train','home','buy','renown','exchange']){
    assert.equal(service.command(g,[op,'other']),true)
  }
  service.command(g,['move',1,0]);service.step(.05);service.halt('p1')
  assert.ok(preview().hero.x>a.x&&preview().hero.x<a.x+.4)
  assert.deepEqual(g.hero,origin)
  for(const score of [0,11,1.5,'4'])act('save',a,score)
  act('save',a,7,'x'.repeat(241))
  act('save',b,8)
  assert.equal(state().stops[1].rating,null)
  for(let i=0;i<2;i++)act('save',a,7,'Widen path','north')
  assert.equal(state().stops[1].rating.disposition,'revise')
  act('next',a)
  assert.equal(state().active,b.id)
  act('save',b,8)
  assert.equal(state().stops[2].rating.disposition,'reviewed')
  act('later',b)
  assert.equal(state().active,null)
  assert.equal(players.get('p1'),g)
  assert.equal(g.hero.x,origin.x)
  assert.equal(g.hero.z,origin.z)
  assert.equal(g.hero.yaw,origin.yaw)
  assert.equal(service.command(g,['move',1,0]),false)
  visit();service.restore('p2');assert.equal(players.size,0)
  service.restore('p1');assert.equal(players.size,1)
  service.close()
  const revised={...a,revision:'B'}
  service=openOwnerReview({...config,queue:[revised]})
  assert.equal(state().stops[0].prior.score,7)
  assert.equal(state().stops[0].rating,null)
  act('visit',revised);act('save',revised,10)
  assert.equal(state().stops[0].rating.disposition,'reference')
  service.command(g,['ownerReview','return'])
  assert.equal(players.get('p1'),g)
  const db=new DatabaseSync(resolve(folder,'world-reviews.sqlite'),{readOnly:true})
  try{
    assert.equal(db.prepare('SELECT COUNT(*) n FROM world_reviews').get().n,3)
    const row=db.prepare("SELECT * FROM world_reviews WHERE feature='test0' AND revision='A'").get()
    assert.equal(row.note,'Widen path')
    assert.equal(row.view,'north')
    assert.ok(row.x>a.x)
  }finally{db.close()}
  console.log('Owner review fixtures passed. Access, travel, isolation, return, reconnect, score validation, retries and revisions.')
}finally{
  service?.close()
  rmSync(folder,{recursive:true,force:true})
}

