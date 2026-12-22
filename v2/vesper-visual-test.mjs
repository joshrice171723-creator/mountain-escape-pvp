import assert from 'node:assert/strict'
import {Group,Scene,Vector3,Matrix4} from 'three'
import {makeVesper} from './vesper-motion.js'
import {aimVesper} from './vesper-patterns.js'
import {updateVesperAttacks,isVesperEffect} from './vesper-attacks.js'
import {combatDistance} from './combat-grid.js'

const scene=new Scene(),model=makeVesper(),hero={id:'hero',hp:50,x:-12.5,z:-860.5}
const player=new Group()
const dragon={id:'v',x:-13,z:-865,hp:3100,maxHp:3100,boss:'dragon',yaw:0}
model.root.scale.setScalar(6.2)
model.root.position.set(dragon.x,0,dragon.z)
player.position.set(hero.x,0,hero.z)
scene.add(model.root,player)
const view={scene,game:{hero},models:new Map([['v',model],['hero',{root:player}]])}
const frame={actors:[dragon,hero],warnings:[]}
let time=0,samples=0,casts=0
const get=label=>scene.getObjectByName('Vesper • '+label)
for(const hp of [3100,1200])for(let sequence=0;sequence<4;sequence++){
  Object.assign(dragon,{hp,sequence})
  const w=dragon.warning=aimVesper(dragon,hero)
  frame.warnings=[dragon]
  time+=2
  model.update({...dragon,aim:hero,time,dt:.05,prisonPhase:'ice'})
  updateVesperAttacks(view,frame,time)
  const tiles=get('danger tiles')
  assert(tiles.visible&&get('player position').visible)
  const p=tiles.geometry.attributes.position,c=tiles.geometry.attributes.color
  const filled=new Set()
  for(let i=0;i<p.count;i+=6){
    if(c.getW(i)>.5)continue
    filled.add([p.getX(i)+.5,p.getZ(i)+.5].join(','))
  }
  for(let i=-32;i<=32;i++)for(let j=-32;j<=32;j++){
    const tile={x:dragon.x+i+.5,z:dragon.z+j+.5}
    assert.equal(filled.has([tile.x,tile.z].join(',')),w.circles.some(m=>combatDistance(m,tile)<=m.r))
    samples++
  }
  if(w.name==='Dragonfire'){
    w.remaining=.6
    time+=w.duration-.6
    model.update({...dragon,aim:hero,time,dt:.05,prisonPhase:'ice'})
    updateVesperAttacks(view,frame,time)
    updateVesperAttacks(view,frame,time+.27)
    const m=new Matrix4(),flight=get('flight')
    flight.getMatrixAt(w.circles.length*8,m)
    assert(new Vector3().setFromMatrixPosition(m).distanceTo(model.mouth.getWorldPosition(new Vector3()))<.0001)
  }
  const e={type:'areaImpact',vesper:true,technique:w.name,actorId:'v',circles:structuredClone(w.circles)}
  assert(isVesperEffect(e,frame.actors))
  assert(!isVesperEffect({...e,vesper:false,actorId:'hydra'},frame.actors))
  dragon.warning=null
  frame.warnings=[]
  player.position.x+=12
  time+=.6
  updateVesperAttacks(view,frame,time,[e])
  assert(!tiles.visible&&!get('player position').visible)
  assert.deepEqual(get('impact').userData.circles,w.circles)
  assert(get('impact').visible)
  updateVesperAttacks(view,frame,time+1)
  assert(!get('impact').visible&&!get('flight').visible&&!get('radiance').visible)
  player.position.x=hero.x
  casts++
}
console.log('Vesper tile checks:',samples,'across',casts,'casts. Jaw, dodge, expiry and other boss isolation passed.')
