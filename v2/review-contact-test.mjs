// Check animated equipment against the solid core of each body. This catches
// deep penetrations, not every contact between decorative surface triangles.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {registerModel} from './wear-art.js'
import {makeActor} from './actors.js'
import {liveAlder} from './live-alder.js'
import {equippedArt} from './equipped-art.js'
import {ITEMS} from './game.js'
import {signatureWeapons} from './sets.js'

T.TextureLoader.prototype.load=()=>new T.Texture()
for(const name of ['helm','cuirass','longsword','greataxe','warbow','kiteshield']){
  const bytes=await readFile(new URL('./studio/studio-'+name+'.glb',import.meta.url))
  const model=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  registerModel(name,model.scene)
}
const slots=['weapon','shield','armor','legs','boots','helm','gloves','cape']
const items=Object.entries(ITEMS).filter(([,a])=>slots.includes(a.slot))
const failures=new Map(),seen=new Set(),depth=new Map()
let poses=0,checks=0
const p=new T.Vector3(),q=new T.Vector3()
function sample(root){
  const points=[]
  root?.traverseVisible(node=>{
    const arr=node.geometry?.attributes.position.array??(!node.userData.replaced&&node.userData.section?.p)
    if(!arr)return
    const stride=Math.max(1,Math.floor(arr.length/360))*3
    for(let j=0;j<arr.length;j+=stride)points.push([node,new T.Vector3().fromArray(arr,j),j/3])
  })
  return points
}
const names=['idle','walk','run','accurate','aggressive','defensive','balanced']
const transitions=process.argv.includes('--transitions')
const selected=process.argv.slice(2).filter(arg=>arg!=='--transitions')
for(const [id,item] of items){
  if(selected.length&&!selected.includes(id))continue
  const tier=item.tier||1
  const kit=tier===13?(id.match(/^kit\w+?(?:Entry|Veteran)/)?.[0]??'kitTitanEntry'):null
  const equipped={}
  for(const slot of ['helm','armor','boots','legs','gloves','cape']){
    const piece=kit?kit+slot:(slot==='armor'?'plate':slot)+tier
    if(ITEMS[piece]?.slot===slot)equipped[slot]=piece
  }
  equipped.weapon=kit?'judgmentHammer':item.slot==='shield'?'sword'+tier:signatureWeapons[tier-8]||'sword'+tier
  equipped[item.slot]=id
  for(const [slot,piece] of Object.entries(equipped))assert.equal(ITEMS[piece]?.slot,slot,piece)
  const style=ITEMS[equipped.weapon].style
  for(const alder of [false,true]){
    const rig=alder?'Alderwatch':'Compact'
    const actor=alder?liveAlder({equipped}):makeActor({kind:'hero',trial:true,fitKit:equippedArt(equipped)})
    const pose={equipped,style,armed:true,armored:true,hp:100,dt:.05,time:0}
    actor.update(pose)
    const parts=actor.reviewParts?.({includeFittings:true})
    const get=name=>actor.root.getObjectByName(name)
    const head=alder?get('Head'):parts.helm.parent,chest=alder?get('Chest'):parts.armor.parent
    const probes=[['chest',chest,alder?-.05:.34,.18,.235,.123],['head',head,alder?.135:.02,.175,.16,.145]]
    if(alder)for(const side of ['Right','Left'])probes.push(['leg',get(side+' thigh'),-.26,.093,.17,.088])
    else for(const leg of chest.parent.children.filter(n=>Math.abs(n.position.y+.045)<.001))probes.push(['leg',leg,-.17,.084,.14,.085])
    const attachments={}
    for(const slot of ['weapon','shield','cape']){
      if(!equipped[slot])continue
      const pts=sample(alder?get('Alderwatch '+slot):parts[slot])
      assert.ok(pts.length,rig+' missing '+equipped[slot])
      attachments[slot]=pts
    }
    if(!attachments[item.slot]){
      const meshes=alder?actor.root.getObjectsByProperty('name','Alderwatch '+item.slot):parts.worn[item.slot]
      const pts=meshes.flatMap(sample)
      assert.ok(pts.length,rig+' missing '+id)
      attachments[item.slot]=pts
    }
    for(const mode of transitions?[...names,'switch','hit','special']:names){
      const moving=mode==='walk'||mode==='run',swing=!['idle','switch','hit'].includes(mode)&&!moving
      if(swing&&style!=='melee'&&mode!=='balanced'&&mode!=='special')continue
      const count=mode==='idle'?2:8
      for(let i=0;i<count;i++){
        const f=i/count
        actor.update({...pose,time:f*3.1,stance:mode,moving,running:mode==='run',reviewPace:+moving,reviewGait:f*2*Math.PI,attack:swing?1-f:0,
          hurt:mode==='hit'?1-f:0,switchProgress:mode==='switch'?f:1,specialAttack:mode==='special'})
        actor.root.updateMatrixWorld(true)
        actor.root.traverseVisible(n=>assert.ok(n.matrixWorld.elements.every(Number.isFinite),rig+' '+id+' '+mode))
        poses++
        const obstacles=probes.map(([name,node,y,xr,yr,zr])=>[name,p.setFromMatrixPosition(node.matrixWorld).clone().add(q.set(0,y,0).applyQuaternion(node.getWorldQuaternion(new T.Quaternion()))),xr,yr,zr])
        for(const [slot,points] of Object.entries(attachments)){
          const report=(type,penetration,v,node)=>{
            const key=[rig,slot,type,mode].join(' ')
            if(!failures.has(key))failures.set(key,new Set())
            failures.get(key).add(equipped[slot])
            if((depth.get(key)?.value??Infinity)>penetration)depth.set(key,{value:penetration,at:[equipped[slot],node.name||node.parent?.name||node.type,i,...p.toArray().map(x=>x.toFixed(2)),...v.toArray().map(x=>x.toFixed(2))]})
          }
          for(const [node,v,index] of points){
            p.copy(v)
            if(node.isSkinnedMesh)node.applyBoneTransform(index,p)
            p.applyMatrix4(node.matrixWorld)
            if(p.y<-.055)report('floor',p.y,v,node)
            for(const [name,c,x,y,z] of obstacles){
              // Armor intentionally surrounds its own joints. Check it against
              // the other body regions, not the surface it is meant to cover.
              if(slot==='helm'&&name==='head'||slot==='armor'&&name==='chest'||(slot==='legs'||slot==='boots')&&name==='leg')continue
              checks++
              if(Math.abs(p.x-c.x)>=x)continue
              const radius=((p.x-c.x)/x)**2+((p.y-c.y)/y)**2+((p.z-c.z)/z)**2
              if(radius<1)report(name,radius,v,node)
            }
          }
        }
      }
    }
    actor.dispose()
    seen.add(id)
  }
}
console.log({items:seen.size,poses,checks})
for(const id of selected)assert.ok(seen.has(id),'Unknown equipment '+id)
for(const [key,ids] of failures)console.log(key,ids.size,depth.get(key).value.toFixed(2),depth.get(key).at.join(' '))
assert.equal(failures.size,0,'Check reported gear intersections')
