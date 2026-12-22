import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {Game} from './game.js'
import {openOwnerReview} from './owner-review.mjs'
import {pilotDeck} from './pilot-ground.js'
import stops from './review-stops.json' with {type:'json'}

const g=new Game({server:true,shared:true})
const origin={x:254.5,z:-301.609,upper:true,yaw:1.25}
Object.assign(g.hero,origin,{id:'p1'})
const players=new Map([['p1',g]])
const realm={
  players,sim:{actors:[g.hero],pendingStrikes:[]},renown:{lockUntil:()=>0},
  social:{trades:new Set(),parties:new Set(),invites:new Set(),duels:{busy:()=>false}},
  snapshot:()=>({hero:{...g.hero,id:'hero'}}),leave:id=>players.delete(id),syncActors:()=>{}
}
const folder=mkdtempSync(resolve(tmpdir(),'riftmarch-demo-'))
let service,db
try{
  service=openOwnerReview({enabled:true,external:false,folder,testerId:'p1',canTest:p=>p===g,
    realm,checkpoint:()=>assert.equal(players.get('p1'),g)})
  db=new DatabaseSync(resolve(folder,'world-reviews.sqlite'),{readOnly:true})
  const ratings=()=>db.prepare('SELECT * FROM world_reviews ORDER BY feature').all()
  const state=()=>service.state(g)
  const pose=()=>{const {x,z,upper,yaw}=service.snapshot('p1').hero;return {x,z,upper,yaw}}
  const tick=(n=1)=>{for(let i=0;i<n;i++)service.step(.05)}
  const status=()=>state().demo.status
  assert.equal(stops.length,7)
  assert.deepEqual(state().stops.map(s=>s.id),stops.map(s=>s.id))
  for(const stop of stops){
    const act=(action,...args)=>service.command(g,['ownerReview',action,stop.id,stop.revision,...args])
    const expect=mode=>assert.equal(status(),mode,stop.id+' expected '+mode)
    const frozen=()=>{
      expect('paused')
      const at=pose()
      tick(8)
      assert.deepEqual(pose(),at,stop.id+' drifted while paused')
    }
    act('visit')
    assert.equal(state().active,stop.id)
    expect('ready')
    const before=ratings()
    const start=pose()
    act('start')
    expect('playing')
    tick(2)
    act('pause')
    frozen()
    act('resume')
    expect('playing')
    tick()
    service.halt('p1')
    frozen()
    act('resume')
    expect('playing')
    service.command(g,['move',1,0])
    expect('paused')
    service.command(g,['move',0,0])
    act('restart')
    expect('playing')
    assert.equal(pose().x,start.x)
    assert.equal(pose().z,start.z)
    let moved=false,deck=null
    for(let i=0;i<2400&&status()==='playing';i++){
      tick()
      const p=pose()
      if(Math.hypot(p.x-start.x,p.z-start.z)>.1)moved=true
      if(stop.id==='06-crownspan'&&!deck&&p.upper&&Math.hypot(p.x-start.x,p.z-start.z)>10){
        assert.deepEqual(ratings(),before)
        act('save',9,'Deck check','player')
        deck=ratings().find(r=>r.feature===stop.id)
        assert.equal(deck.note,'Deck check')
        assert.equal(deck.score,9)
        assert.equal(deck.y,pilotDeck(p.x,p.z))
      }
    }
    expect('done')
    assert(moved,stop.id+' never moved')
    assert.equal(state().active,stop.id)
    if(stop.id==='06-crownspan')assert(deck,'Missing upper deck sample')
    // Only explicit saves may change a score. Unsaved drafts live in the client.
    assert.deepEqual(ratings().filter(r=>r.feature!==stop.id),before)
    assert.deepEqual(ratings().filter(r=>r.feature===stop.id),deck?[deck]:[])
    act('return')
    assert.equal(players.get('p1'),g)
    for(const [key,value] of Object.entries(origin))assert.equal(g.hero[key],value,stop.id+' return '+key)
  }
  console.log('Seven review demos, pause, disconnect, manual control, deck score and upper return passed')
}finally{
  db?.close()
  service?.close()
  rmSync(folder,{recursive:true,force:true})
}
