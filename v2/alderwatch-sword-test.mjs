// Exercise the live human rig, both before and after the Studio export loads.
// The old compact rig has a separate player-strike test and different sockets.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {ITEMS} from './game.js'
import {registerModel} from './wear-art.js'
import {liveAlder} from './live-alder.js'
import {playerScale} from './v2-gait.js'

T.TextureLoader.prototype.load=()=>new T.Texture()
const vec=()=>new T.Vector3()
const near=(x,y)=>Math.abs(x-y)<1e-5
const blades=Object.keys(ITEMS).filter(id=>/^(sword|shortSword):/.test(ITEMS[id].icon)&&!ITEMS[id].twoHanded)
const daggers=Object.keys(ITEMS).filter(id=>ITEMS[id].offhand)
const stats={fits:0,poses:0,flat:0,step:0,wrist:0,lead:1,special:1,gap:Infinity}

// Measure the rendered vertices, including the offsets of nested fittings.
function dimensions(holder){
  const inv=holder.matrixWorld.clone().invert(),points=[]
  holder.traverseVisible(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position,m=inv.clone().multiply(o.matrixWorld)
    for(let j=0;j<p.count;j++)points.push(vec().fromBufferAttribute(p,j).applyMatrix4(m))
  })
  const extent=new T.Box3().setFromPoints(points)
  const middle=new T.Box3().setFromPoints(points.filter(p=>p.y>.38*extent.max.y&&p.y<.98*extent.max.y))
  return {tip:extent.max.y,pommel:extent.min.y,width:middle.getSize(vec()).x,depth:middle.getSize(vec()).z}
}
function check(equipped,kind='player',phase=0){
  const label=[kind,...Object.values(equipped)].join('/')
  const a={equipped,player:kind==='peer',rosterId:kind==='npc'?'guard':undefined,form:kind==='knight'?'knight':undefined}
  const {root,update,dispose}=liveAlder(a)
  root.scale.setScalar(playerScale(true))
  root.rotation.y=1.37
  const frame=(t,moving=false)=>{
    update({...a,hp:100,dt:1/60,attack:1-t,reviewPace:+moving,reviewGait:phase+t*2*Math.PI,
      time:moving?t:0,moving,running:moving,specialAttack:moving})
    root.updateMatrixWorld(true)
    stats.poses++
  }
  frame(0)
  const weapon=root.getObjectByName('Alderwatch weapon'),off=root.getObjectByName('Alderwatch shield')
  assert.equal(weapon.parent.name,'Right hand')
  const blade=dimensions(weapon),forward=vec().set(0,0,1).transformDirection(root.matrixWorld)
  assert(blade.tip>0&&blade.pommel<0&&blade.width>blade.depth,label+' blade cross section')
  const dagger=ITEMS[equipped.shield]?.offhand
  let small
  if(equipped.shield||kind==='knight'){
    assert(off.visible&&off.parent.name==='Left hand',label+' offhand')
    if(dagger){
      small=dimensions(off)
      assert(near(off.scale.x,off.scale.y)&&near(off.scale.y,off.scale.z),label+' dagger proportions')
      assert(near((small.tip-small.pommel)*off.scale.y,165)&&small.tip>-2*small.pommel,label+' dagger pivot')
    }else assert(!near(off.scale.x,off.scale.y),label+' shield mount')
  }
  const curled=!equipped.gloves||equipped.gloves==='gloves8'
  // Relaxed fingers extend below y=275 in the bind pose. The gripping
  // hand has four shorter curved fingers. Inspect the drawn indices only.
  const mesh=root.getObjectByName('Alderwatch · base character')
  function fingers(side,closed){
    const {position,skinIndex}=mesh.geometry.attributes
    const joint=mesh.skeleton.bones.indexOf(mesh.skeleton.getBoneByName(side+' hand'))
    let lowest=Infinity
    for(const i of mesh.geometry.index.array)if(skinIndex.getX(i)===joint)
      lowest=Math.min(lowest,position.getY(i))
    assert(Number.isFinite(lowest)&&lowest<291,label+' missing '+side+' fingers')
    assert.equal(lowest>275,closed,label+' '+side+' hand')
    if(closed&&!equipped.gloves){
      // Each of the 12 folded sleeve points meets one palm point.
      const seam=new Map()
      for(const i of new Set(mesh.geometry.index.array)){
        if(skinIndex.getY(i)!==joint||position.getY(i)<336||position.getY(i)>340)continue
        const key=vec().fromBufferAttribute(position,i).toArray().join(',')
        seam.set(key,(seam.get(key)??0)+1)
      }
      assert(seam.size===12&&[...seam.values()].every(n=>n===2),label+' '+side+' wrist seam')
    }
  }
  if(curled){
    fingers('Right',true)
    if(dagger)fingers('Left',true)
  }
  const tip=()=>weapon.localToWorld(vec().set(0,blade.tip,0))
  const start=tip()
  let local={lead:1,special:1,step:0,wrist:0,gap:Infinity}
  for(const moving of [false,true]){
    let prev,last,hand
    for(let i=0;i<=120;i++){
      frame(i/120,moving)
      const p=tip(),shaft=vec().set(0,1,0).transformDirection(weapon.matrixWorld)
      const flat=vec().set(0,0,1).transformDirection(weapon.matrixWorld)
      const edge=vec().set(1,0,0).transformDirection(weapon.matrixWorld)
      const orientation=weapon.getWorldQuaternion(new T.Quaternion())
      const wrist=weapon.parent.getWorldQuaternion(new T.Quaternion())
      if(curled)for(const holder of dagger?[weapon,off]:[weapon]){
        assert(holder.position.distanceTo(vec().set(0,-32,0))<1e-5,label+' palm')
        assert(vec().set(0,1,0).applyQuaternion(holder.quaternion).z>.99999,label+' handle axis')
      }
      if(i===0&&!moving){
        stats.flat=Math.max(stats.flat,Math.abs(flat.dot(forward)))
        assert(edge.dot(forward)>.5&&shaft.y>.5,label+' ready position')
      }
      if(i>=46&&i<=67){
        // Remove movement along the blade. Its edge must lead the lateral cut.
        const velocity=p.clone().sub(prev).projectOnPlane(shaft).normalize()
        const key=moving?'special':'lead'
        local[key]=Math.min(local[key],edge.dot(velocity))
      }
      if(i){
        local.step=Math.max(local.step,last.angleTo(orientation))
        local.wrist=Math.max(local.wrist,hand.angleTo(wrist))
      }
      if(dagger){
        const ray=new T.Ray(weapon.getWorldPosition(vec()),shaft)
        const closest=vec(),distance=ray.distanceSqToSegment(off.getWorldPosition(vec()),off.localToWorld(vec().set(0,small.tip,0)),closest)
        if(closest.distanceTo(ray.origin)<p.distanceTo(ray.origin))local.gap=Math.min(local.gap,Math.sqrt(distance))
      }
      prev=p;last=orientation;hand=wrist
    }
    if(!moving)assert(tip().distanceTo(start)<1e-5,label+' recovery')
  }
  for(const k of Object.keys(local)){
    stats[k]=['step','wrist'].includes(k)?Math.max(stats[k],local[k]):Math.min(stats[k],local[k])
  }
  assert(local.step<.17&&local.wrist<.16,label+' wrist jump')
  assert(local.lead>.94&&local.special>.82,label+' cutting edge trails the tip')
  if(dagger)assert(local.gap>.14,label+' crossing the offhand blade')
  update({...a,hp:100,reviewEquipment:{},dt:1/60,time:0})
  assert(!weapon.visible&&!off?.visible,label+' stow')
  fingers('Right',false)
  if(dagger)fingers('Left',false)
  dispose()
  stats.fits++
}
check({weapon:'sword1',shield:'dagger1'})
check({weapon:'shortSword1',shield:'shield1',gloves:'gloves1'})
for(const name of ['longsword','kiteshield']){
  const bytes=await readFile(new URL('./studio/studio-'+name+'.glb',import.meta.url))
  registerModel(name,(await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene)
}
check({},'knight')
for(const [i,weapon] of blades.entries()){
  const shield=daggers[i]??(i%2?'shield1':undefined)
  const gloves=[undefined,'gloves1','gloves8'][i%3]
  check({weapon,shield,gloves},['peer','npc','player'][i%3])
}
check({weapon:'sword8',shield:'shield8',gloves:'gloves8'})
check({weapon:'sword8',shield:'underNettlefang',gloves:'gloves11'})
check({weapon:'shortSword8',shield:'dagger8',gloves:'gloves8'})
for(let i=1;i<12;i++)
  check({weapon:'sword8',shield:'underWyrmfang',gloves:'gloves8'},'player',i*Math.PI/6)
assert(stats.flat<1e-6,'sword flat must face sideways at rest')
assert(daggers.length>0&&daggers.length<=blades.length)
console.log({swords:blades.length,offhands:daggers.length,...stats})
