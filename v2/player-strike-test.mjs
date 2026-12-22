// Sample the default in-game equipment rig, including loaded studio meshes
// and the fitted two-handed sets. The target is one tile straight ahead.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {registerModel} from './wear-art.js'
import {makeActor} from './actors.js'
import {equippedArt} from './equipped-art.js'
import {ITEMS} from './game.js'
import {playerScale} from './v2-gait.js'
import {strikeDuration} from './strike-pose.js'
T.TextureLoader.prototype.load=()=>new T.Texture()
for(const name of ['helm','cuirass','longsword','greataxe','warbow','kiteshield']){
  const bytes=await readFile(new URL('./studio/studio-'+name+'.glb',import.meta.url))
  const model=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  registerModel(name,model.scene)
}
const v=()=>new T.Vector3()
function setup(weapon){
  const item=ITEMS[weapon],equipped={weapon,armor:'plate2',helm:'helm2',gloves:'gloves2',legs:'legs2',boots:'boots2'}
  if(!item.twoHanded)equipped.shield='shield2'
  const model=makeActor({kind:'hero',trial:true,fitKit:equippedArt(equipped)})
  model.root.scale.setScalar(playerScale(false))
  const pose={equipped,style:item.style,armed:true,armored:true,hp:100,dt:1/60,time:0,reviewPace:0,reviewGait:0}
  model.update(pose)
  model.root.updateMatrixWorld(true)
  const part=model.reviewParts().weapon
  const grip=part.parent
  const bounds=new T.Box3()
  part.traverseVisible(node=>{
    const p=node.geometry?.attributes.position.array??(!node.userData.replaced&&node.userData.section?.p)
    if(!p)return
    const mat=grip.matrixWorld.clone().invert().multiply(node.matrixWorld)
    for(let i=0;i<p.length;i+=3)bounds.expandByPoint(v().fromArray(p,i).applyMatrix4(mat))
  })
  const length=bounds.max.y
  const chest=grip.parent.parent.parent
  const opposite=chest.children.find(j=>j.position.y===grip.parent.parent.position.y&&j.position.x>0)
  const fore=opposite.children.find(j=>j.position.y===grip.parent.position.y)
  const support=fore.children.find(j=>j.position.y===grip.position.y)
  const end=strikeDuration(item,'melee')===.54?.65:.59
  function sample(t,stance='balanced',state={}){
    model.update({...pose,attack:1-t,stance,...state})
    model.root.updateMatrixWorld(true)
    const hand=grip.getWorldPosition(v()),tip=grip.localToWorld(new T.Vector3(0,length,0))
    const axis=tip.clone().sub(hand).normalize()
    // Test the actual reach at the front surface of the target, never an infinite ray.
    const depth=axis.z>0?Math.min(hand.distanceTo(tip),(.89-hand.z)/axis.z):0
    const center=axis.clone().multiplyScalar(Math.max(0,depth)).add(hand)
    const face=new T.Vector3(1,0,0).transformDirection(grip.matrixWorld)
    const error=grip.localToWorld(new T.Vector3(0,-.184,0)).distanceTo(support.getWorldPosition(v()))
    return {hand,tip,axis,center,face,error}
  }
  return {model,end,sample}
}

let poses=0
const report={}
for(const weapon of ['sword1','sword8','dagger1','shortSword1','hatchet1','greatSword1','greataxe9','warhammer10']){
  const {model,end,sample}=setup(weapon)
  const heavy=ITEMS[weapon].twoHanded
  let error=0,maxStep=0,lateral=0,minY=Infinity,maxY=-Infinity,minZ=Infinity
  for(const stance of ['accurate','aggressive','defensive','balanced']){
    const label=weapon+' '+stance
    const point=sample(end,stance)
    lateral=Math.max(lateral,Math.abs(point.center.x))
    minY=Math.min(minY,point.center.y)
    maxY=Math.max(maxY,point.center.y)
    minZ=Math.min(minZ,point.tip.z)
    assert(point.axis.z>.88&&point.tip.z>.98,label+' extension')
    assert(Math.abs(point.center.x)<.16&&Math.abs(point.center.y-.91)<.14,label+' contact')
    for(let i=0;i<12;i++){
      const stride=sample(end,stance,{reviewPace:1,reviewGait:i*Math.PI/3,dt:1,moving:true,running:true,specialAttack:i>=6})
      assert(Math.abs(stride.center.x)<.21&&stride.center.y>.67&&stride.center.y<1.12,label+' running contact')
    }
    const rest=sample(0,stance)
    for(const moving of [false,true]){
      let last
      for(let i=0;i<=120;i++){
        const t=i/120
        const frame=sample(t,stance,moving?{moving,running:true,reviewPace:1,reviewGait:t*2*Math.PI,specialAttack:true}:{reviewPace:0})
        poses++
        assert(frame.tip.toArray().every(Number.isFinite),label)
        if(last)maxStep=Math.max(maxStep,frame.tip.distanceTo(last))
        if(heavy)error=Math.max(error,frame.error)
        if(i===120&&!moving)assert(frame.tip.distanceTo(rest.tip)<1e-6,label+' recovery')
        last=frame.tip
      }
    }
  }
  const wind=sample(.28),impact=sample(end),before=sample(end-.075),after=sample(end+.075)
  if(weapon==='sword1'){
    assert(before.center.x<-.18&&after.center.x>.18,'sword must sweep through center')
    assert(sample(.83).tip.y>1.25,'recover above the cut')
  }
  if(weapon==='dagger1')assert(impact.tip.z-wind.tip.z>.28&&Math.abs(wind.tip.x)<.5,'dagger thrust')
  if(weapon==='warhammer10')assert(impact.face.y<-.7&&after.tip.y<before.tip.y,'hammer face must descend first')
  report[weapon]={lateral,minY,maxY,minZ,maxStep,error}

  assert(error<1e-5,weapon+' support grip')
  assert(maxStep<.168,weapon+' abrupt tip movement')
  model.dispose()
}
console.log('Compact strikes passed',poses,'animation samples plus 384 stride contacts',JSON.stringify(report,(k,v)=>typeof v==='number'?+v.toFixed(4):v))

