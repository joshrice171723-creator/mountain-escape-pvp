import assert from 'node:assert/strict'
import {createRivalCaps} from './district-rival-caps.js'
import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}

const plans=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const rival=(i,districtId='01')=>({
  id:'r'+i,homeId:districtId+':A'+i,districtId,districtRole:'rival',
  x:-280,z:-80,dormant:true,hp:50,maxHp:50,aggro:{}
})
const hero=(id,x=-60,z=-30)=>({id,x,z,player:true})
const active=list=>list.filter(a=>!a.dormant).length
const briar=()=>Array.from({length:5},(_,i)=>rival(i))
const all=plans.flatMap(d=>d.survey.spawns.filter(s=>s.type==='rival')
  .map(s=>rival(s.id,d.routes[0].route_id.slice(0,2))))
assert.equal(plans.length,20)
assert.equal(all.length,96)
const populate=createRivalCaps()
assert.equal(populate(all,[],0),true)
assert.equal(active(all),70)
for(const d of plans){
  const id=d.routes[0].route_id.slice(0,2)
  const group=all.filter(a=>a.districtId===id)
  assert.equal(group.length,d.rival_cap,d.district)
  assert.equal(active(group),Math.round(.7*d.rival_cap),d.district)
}
assert.equal(populate(all,[],1),false)

const update=createRivalCaps(),west=briar(),east=Array.from({length:4},(_,i)=>rival(i+5,'02'))
const actors=[...west,...east]
function check(t,players,w,e){
  const before=actors.map(a=>a.dormant)
  const changed=update(actors,players,t)
  assert.equal(active(west),w,'Briar Vale at '+t)
  assert.equal(active(east),e,'Tusk Run at '+t)
  assert.equal(changed,actors.some((a,i)=>a.dormant!==before[i]),'change signal at '+t)
}
check(0,[],4,3)
check(5,[hero('p1'),hero('p1')],3,3)
check(10,[hero('p1',0,-30)],3,2)
check(20,[hero('p1')],3,2)
check(25,['p1','p2','p3','p4'].map(id=>hero(id)),0,2)
check(30,['p1','p2','p3','p4','p5'].map(id=>hero(id)),0,2)
check(90009,[],0,2)
check(90010,[],0,3)
check(90029,[],0,3)
check(90030,[],4,3)
check(90031,[hero('town',-1,0),hero('mine',500,-40),hero('south',-2,-112.01)],4,3)
check(90032,[hero('edge',-425,-112),hero('east',425,-112)],3,2)
check(90033,[hero('edge',-425,-112)],3,2)
assert.equal(createRivalCaps()(actors,[],90033),true,'realm isolation')

const viewers=['p1','p2','p3','p4'].map(id=>hero(id))
for(const lock of [{foe:'p1'},{attack:.2},{hurt:.2},{retreat:1},{moving:true},
  {aggro:{p1:.01}},{hp:0,dead:.1},{returning:true},{poison:1},{pickup:'pile'}]){
  const roster=briar(),tick=createRivalCaps()
  tick(roster,[],0)
  Object.assign(roster[0],lock)
  tick(roster,viewers,1)
  assert.equal(active(roster),1,JSON.stringify(lock))
  assert.equal(roster[0].dormant,false)
  Object.assign(roster[0],rival(0),{dormant:false,attack:0,hurt:0,foe:null,retreat:0,
    moving:false,dead:0,returning:false,poison:0,pickup:null})
  assert.equal(tick(roster,viewers,2),true)
  assert.equal(active(roster),0)
}
const roster=briar(),tick=createRivalCaps()
tick(roster,[],0)
const observer=hero('near',-236,-80)
tick(roster,[...viewers,observer],1)
assert.equal(active(roster),4,'visible at exactly 44')
observer.x+=.01
observer.foe=roster[0].id
tick(roster,[...viewers,observer],2)
assert.equal(active(roster),1,'target protected outside sight')
observer.foe=null
tick(roster,[...viewers,observer],3)
assert.equal(active(roster),0)
const ignored=[{...rival(1),species:'wolf'},{...rival(2),homeId:null},
  {...rival(3),districtRole:'boss'},{...rival(4),player:true},{...rival(5),districtId:'99'}]
assert.equal(createRivalCaps()(ignored,[],0),false)
assert.equal(active(ignored),0)
console.log('M10 rival caps: 20 districts, 96 homes, 70 empty-world rivals, identity, expiry, sight and combat passed')

