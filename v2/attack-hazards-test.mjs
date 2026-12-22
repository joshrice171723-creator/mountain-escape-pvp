import assert from 'node:assert/strict'
import {Scene,Vector3,Matrix4} from 'three'
import {iceAxis,volley} from './ice-volley.js'
import {showVolley} from './ice-volley-art.js'

import {updateAttackHazards} from './attack-hazards.js'
function visible(scene){
  scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(o=>{
    if(!o.isMesh&&!o.isLine&&!o.isPoints)return
    assert(o.matrixWorld.elements.every(Number.isFinite),'non-finite transform')
    if(o.material.opacity!==0)meshes.push(o.getWorldPosition(new Vector3()))
  })
  return meshes
}
function at(scene,x,z,label){
  assert(visible(scene).some(p=>Math.hypot(p.x-x,p.z-z)<.05),label+' at '+x+','+z)
}
function ice(mode){
  const hero={id:'runner',hp:160,maxHp:160,x:iceAxis(-918),z:-918}
  const game={hero,iceMember:true,combatTimer:0,emit(){}},view={game,scene:new Scene()}
  const draw=t=>showVolley(view,structuredClone(game.iceShot),t)
  volley(game,.05)
  const {marks,duration}=game.iceShot
  draw(0)
  for(const [x,z] of marks)at(view.scene,x,z,'ice warning')
  if(mode==='cancel'){
    hero.z=-880
    volley(game,.05)
    draw(.05)
    assert.equal(visible(view.scene).length,0,'cancelled volley')
    return
  }
  volley(game,1.55)
  draw(1.55)
  assert(view.iceArt.lanes.every(l=>l.bolt.visible),'missing ice flight')
  if(mode==='dodge')hero.x+=4
  volley(game,duration-1.55)
  draw(duration)
  assert.equal(hero.hp,mode==='hit'?128:160)
  for(const [x,z] of marks)at(view.scene,x,z,'ice fracture '+mode)
  draw(duration+.5)
  assert.equal(visible(view.scene).length,0,'ice cleanup')
}
for(const mode of ['cancel','hit','dodge'])ice(mode)
console.log('Ice volley: early cancellation, flight, hit, dodge, three fixed marks and expiry passed.')

function points(scene){
  const out=[],m=new Matrix4()
  scene.traverseVisible(o=>{
    if(!o.isInstancedMesh)return
    assert(o.count<=o.instanceMatrix.count)
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m)
      assert(m.elements.every(Number.isFinite))
      out.push(new Vector3().setFromMatrixPosition(m))
    }
  })
  return out
}
function cast(kind,mode){
  const mine=kind!=='bolt',line=kind==='line'||kind==='slam'
  const x=mine?1050:5030,z=mine?-128:30
  const hero={id:'hero',x,z,hp:100},a={id:'guard',x:x-5,z,hp:100,mineSlot:mine?'test':null}
  const game={hero,rivals:[a],fieldTraps:[],worldTick:0}
  const scene=new Scene(),view={scene,game}
  const frame={actors:[hero,a],warnings:[],eliteWarnings:[]}
  const w={kind,duration:1.8,remaining:1.8,due:3}
  if(line){
    a.mineWarning=Object.assign(w,{fromX:a.x,fromZ:z,x,z,radius:.65})
    frame.eliteWarnings.push(a)
  }else{
    a.warning=Object.assign(w,{circles:[{x:x-2,z,r:.65}]})
    frame.warnings.push(a)
  }
  let last=0
  function draw(t,events=[]){
    updateAttackHazards(view,frame,t,t-last,events)
    last=t
    return points(scene)
  }
  assert(draw(0).length,kind+' windup')
  if(mode!=='cancel'){
    w.remaining=.6
    game.worldTick=2
    if(!line)w.circles=[{x,z,r:.65}]
    draw(1.2)
    assert(draw(1.55).some(p=>p.x>x-4&&p.x<x-.7),kind+' flight')
    if(mode==='dodge')hero.z+=5
    game.worldTick=3
  }
  a.warning=a.mineWarning=null
  frame.warnings=[];frame.eliteWarnings=[]
  const t=mode==='cancel'?.2:1.8
  const land=draw(t,mode==='hit'?[{type:'damage',sourceId:a.id,x,z,amount:12}]:[])
  if(mode==='cancel')assert.equal(land.length,0,kind+' cancelled')
  else{
    assert(land.length&&land.every(p=>Math.hypot(p.x-x,p.z-z)<.65),kind+' fixed impact')
  }
  const burst=draw(t+.16)
  draw(t+.5)
  assert.equal(visible(scene).length,0,kind+' cleanup')
  return Math.max(...burst.map(p=>p.y))
}
for(const kind of ['bolt','slam','line','fan','strip']){
  cast(kind,'cancel')
  assert(cast(kind,'hit')>cast(kind,'dodge'),kind+' contact must exceed miss height')
}
console.log('Dungeon bolt, mine slam, line, fan and strip: windup, flight, cancel, dodge, hit and expiry passed.')

function rock(mode){
  const trap={id:'r',type:'rock',state:'warning',x:10,z:12,downhillX:14,downhillZ:12,radius:4,remaining:3}
  const hero={id:'runner',x:13,z:12,hp:100}
  const game={hero,fieldTraps:[trap],rivals:[]},scene=new Scene(),view={game,scene}
  const frame={actors:[hero],warnings:[],eliteWarnings:[]}
  let last=0
  function draw(t,events=[]){
    updateAttackHazards(view,frame,t,t-last,events)
    last=t
  }
  draw(0)
  at(scene,10,12,'release')
  if(mode!=='cancel'){
    trap.remaining=.6
    draw(2.4)
    hero.z+=mode==='dodge'?6:0
    draw(2.7)
    assert(Math.abs(scene.getObjectByName('Downhill rock release').children[0].position.x-11)<.01)
    draw(2.999)
    at(scene,14,12,'downhill destination')
  }
  game.fieldTraps=[]
  draw(mode==='cancel'?.1:3,mode==='hit'?[{type:'damage',style:'trap',amount:15,x:13,z:12}]:[])
  if(mode==='late'||mode==='expired')draw(mode==='late'?3.12:3.25,[{type:'damage',style:'trap',amount:15,x:13,z:12}])
  if(mode==='hit'||mode==='late')at(scene,13,12,'confirmed rock contact')
  else assert.equal(visible(scene).length,0,'rock '+mode)
  draw(3.5)
  assert.equal(visible(scene).length,0,'rock expiry')
}
for(const mode of ['cancel','dodge','hit','late','expired'])rock(mode)
console.log('Downhill rock: surveyed lane, acceleration, cancellation, dodge, confirmed contact and expiry passed.')
