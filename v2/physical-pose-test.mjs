import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {creatureArt} from './dungeon-creatures.js'
import {strikeDuration} from './strike-pose.js'
import {Game,ITEMS} from './game.js'
import {physicalStrike} from './attack-physical.js'
import {View} from './view.js'

const near=(a,b,label)=>assert(Math.abs(a-b)<1e-6,label+' '+a+' vs '+b)
const cases=[
  ['Wick slinger','wick'],['Rivet thrower'],['Bolt crews','bolt'],
  ['Gloom archer','arrow'],['Slag trolls','slag'],['Scavenger'],['Worker']
]
function actor(name){
  const mine=!['Bolt crews','Slag trolls'].includes(name)
  return {id:mine?'mine-1':'dungeon-1',mineSlot:mine?1:undefined,name,species:'wolf',form:mine?'skeleton':undefined,
    style:['Scavenger','Worker'].includes(name)?'melee':'ranged',x:4,z:-48,hp:100}
}
for(const [name,ammo] of cases){
  const a=actor(name),model=creatureArt(a,0)
  const joint=id=>model.root.getObjectByName(id)
  const duration=strikeDuration(undefined,a.style,a.style==='ranged'?.6:0,true)
  near(duration,a.style==='ranged'?.38:.36,name)
  function sample(elapsed,gait=0,moving=false){
    // Same remaining-time contract as View. Freeze idle breathing for comparisons.
    const attack=Math.max(0,1-elapsed/duration)
    model.update({...a,attack,time:1,dt:.1,moving,reviewGait:gait})
    model.root.updateMatrixWorld(true)
    model.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),name+' '+o.name))
    if(ammo)assert.equal(joint(ammo).visible,attack>=.5||attack<=.08,name+' release')
    if(ammo==='arrow'){
      const palm=joint('fore').localToWorld(new Vector3(0,0,1))
      const nock=joint('arrow').getWorldPosition(new Vector3())
      near(palm.distanceTo(nock),0,'draw hand')
      near(joint('draw').localToWorld(new Vector3(0,0,-.443)).distanceTo(nock),0,'bowstring')
    }
    if(ammo==='bolt'||name==='Rivet thrower')
      near(joint('arm1').rotation.x,joint('arm-1').rotation.x,name+' support hand')
    if(ammo==='wick')near(joint('sling').getWorldPosition(new Vector3()).distanceTo(
      joint('arm1').localToWorld(new Vector3(.328,-.054,.277))),0,'sling anchor')
    return joint(ammo==='arrow'?'fore':ammo==='wick'?'sling':'arm1').matrixWorld.clone()
  }
  const rest=sample(0)
  for(let i=1;i<40;i++)sample(i*duration/40)
  const posed=sample(duration*.5),recovered=sample(duration)
  const delta=m=>Math.max(...m.elements.map((v,i)=>Math.abs(v-rest.elements[i])))
  assert(delta(posed)>.015,name+' no attack')
  near(delta(recovered),0,name+' recovery')
  const stride=g=>{sample(duration,g,true);return joint('leg1').rotation.x-joint('leg-1').rotation.x}
  assert(stride(Math.PI/2)*stride(-Math.PI/2)<0,name+' legs must alternate')
}
console.log('Physical poses: countdown, release, grip anchors, recovery and stride passed',cases.length)

function event(type,a,props){
  const events=[]
  Game.prototype.emit.call({events},type,a,props)
  return events[0]
}
function check(name,outcome,flight,late=false){
  const a=actor(name),b={id:'hero',x:a.x+(flight?5:1),z:a.z,hp:100}
  const view={scene:new Scene(),effects:[]},actors=[a,b]
  const send=e=>physicalStrike(view,e,actors)
  const castId=7,style=a.style
  const launch=event('attack',a,{castId,style,flight,targetId:b.id,targetX:b.x,targetZ:b.z,targetUpper:false})
  b.z+=2
  View.prototype.event.call(view,launch,actors)
  assert.equal(view.effects.length,1)
  const [fx]=view.effects
  assert(fx.physical&&fx.castId===castId&&fx.obj.parent===view.scene)
  near(fx.target.x,launch.targetX,name+' launch x')
  near(fx.target.z,launch.targetZ,name+' launch z')
  near(fx.contact,flight||strikeDuration(undefined,style,0,true)/2,name+' contact')
  const contact=fx.obj.getObjectByName('contact')
  const projectile=fx.obj.getObjectByName('projectile')
  function frame(age){
    assert(age<fx.life,name+' prematurely expired '+age+' / '+fx.life)
    fx.age=age
    fx.step(age/fx.life)
    fx.obj.updateMatrixWorld(true)
    fx.obj.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite),name+' finite transform'))
  }
  frame(.01)
  assert(!contact.visible)
  assert.equal(send(event('damage',b,{amount:8,sourceId:a.id,style})),false)
  assert.equal(send(event('damage',b,{amount:8,sourceId:a.id,style,castId:8})),false)
  assert.equal(send(event('damage',a,{amount:8,sourceId:a.id,style,castId})),false)
  assert.equal(send(event('damage',b,{amount:8,sourceId:'other',style,castId})),false)
  assert(!fx.impact&&!fx.settled,name+' unrelated damage')
  if(flight){
    near(fx.release,strikeDuration(undefined,style,flight,true)/2,name+" pose and flight release")
    frame(fx.release-.005)
    assert(!projectile.visible,name+' premature release')
    frame(fx.release+.005)
    assert(projectile.visible,name+' projectile missing after release')
    b.x+=1
    frame(flight-.01)
    assert(!contact.visible)
    near(fx.target.z,launch.targetZ,name+' immutable launch mark')
    assert(projectile.getWorldPosition(new Vector3()).z>a.z+1,name+' moving target')
  }
  if(late){
    frame(fx.contact+.08)
    assert(!contact.visible,name+' speculative hit')
  }
  if(outcome==='fizzle'){
    assert.equal(send(event('fizzle',a,{castId})),true)
    assert(!contact.visible&&fx.life<=fx.age,name+' fizzle cleanup')
  }else{
    const amount=outcome==='hit'?9:0
    const damage=event('damage',b,{sourceId:a.id,castId,style,amount,outcome})
    assert.equal(send(damage),false,name+' keep damage text')
    if(!late){
      frame(fx.contact-.001)
      assert(!contact.visible,name+' early hit')
    }
    frame(Math.max(fx.contact,fx.age)+.04)
    assert.equal(contact.visible,amount>0,name+' '+outcome)
    if(flight)assert(!projectile.visible,name+' projectile outlived contact')
    if(!amount){
      const chips=fx.obj.getObjectByName('chips')
      assert(chips.visible)
      const p=chips.getWorldPosition(new Vector3())
      near(p.x,launch.targetX,name+' miss x')
      near(p.z,launch.targetZ,name+' miss z')
    }
    if(amount){
      const p=contact.getWorldPosition(new Vector3())
      near(p.x,damage.x,name+' actual hit x')
      near(p.z,damage.z,name+' actual hit z')
    }
  }
  const materials=new Set()
  fx.obj.traverse(o=>{if(o.material)materials.add(o.material)})
  assert(materials.size)
  for(const m of materials)m.addEventListener('dispose',()=>materials.delete(m))
  fx.obj.removeFromParent()
  fx.dispose()
  assert.equal(materials.size,0,name+' leaked materials')
  assert.equal(view.scene.children.length,0)
}
const supported=[...cases.map(([name])=>name),'Foam vipers','M2 Brass Widow']
for(const name of supported){
  const flight=actor(name).style==='melee'?0:.6
  for(const result of ['hit','miss','blocked','fizzle'])check(name,result,flight)
  check(name,'hit',flight?1.2:0,true)
}
console.log('Physical lifecycle: hit, miss, block, fizzle and delayed hit passed',supported.length)

// Player melee events carry flight:0. Cadence depends on the equipped item.
for(const [weapon,ratio] of [['sword1',.59],['greatSword1',.65]]){
  const a={id:1,x:0,z:-48},b={id:2,x:1,z:-48}
  const view={scene:new Scene(),effects:[]}
  const launch=event('attack',a,{style:'melee',weapon,flight:0,targetId:b.id,castId:18})
  for(const excluded of [{area:true},{hazard:true},{impactX:2,impactZ:3},{special:{}},{style:'magic'}])
    assert.equal(physicalStrike(view,{...launch,...excluded},[a,b]),false)
  assert.equal(view.effects.length,0)
  View.prototype.event.call(view,launch,[a,b])
  const [fx]=view.effects
  near(fx.contact,strikeDuration(ITEMS[weapon],'melee')*ratio,weapon+' player contact')
  fx.obj.removeFromParent()
  fx.dispose()
}
console.log('Physical dispatch: area exclusions and player strikes passed')

