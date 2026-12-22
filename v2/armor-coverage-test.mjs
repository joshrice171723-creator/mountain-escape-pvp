import * as T from "three"
// Node has no browser image loader. The inspection sheets exercise the actual cape art.
T.TextureLoader.prototype.load=()=>new T.Texture()
import assert from 'node:assert/strict'
import {ITEMS} from './game.js'
import {makeActor} from './actors.js'
import {liveAlder} from './live-alder.js'
import {equippedArt} from './equipped-art.js'
import {armorFinish} from './armor-finish.js'

const slots=['armor','helm','legs','gloves','boots','shield','cape']
const bySlot=slots.map(slot=>Object.entries(ITEMS).filter(([,a])=>a.slot===slot).map(([id])=>id))
const count=Math.max(...bySlot.map(a=>a.length))
const checked=new Set(),geometry=new WeakSet()
function inspect(actor){
  actor.root.updateMatrixWorld(true)
  actor.root.traverseVisible(node=>{
    assert(node.matrixWorld.elements.every(Number.isFinite),node.name)
    if(!node.isMesh||geometry.has(node.geometry))return
    geometry.add(node.geometry)
    for(const attrib of Object.values(node.geometry.attributes))assert(attrib.array.every(Number.isFinite),node.name)
  })
}
for(let i=0;i<count;i++){
  const equipped={weapon:'sword1'}
  for(const [j,slot] of slots.entries()){
    const id=bySlot[j][i]
    if(!id)continue
    equipped[slot]=id
    assert(armorFinish(ITEMS[id]).palette.every(Number.isInteger),id)
    checked.add(id)
  }
  const state={equipped,hp:100,armed:true,armored:!!equipped.armor,style:'melee',time:i/12,dt:.03}
  const actors=[makeActor({kind:'hero',trial:true,fitKit:equippedArt(equipped)}),liveAlder(state)]
  for(const actor of actors){
    actor.update(state)
    inspect(actor)
    actor.update({...state,moving:true,attack:.53,running:i%2===0})
    inspect(actor)
    actor.dispose()
  }
}
assert.equal(checked.size,bySlot.flat().length)
console.log('Checked both rigs, idle and moving',Object.fromEntries(slots.map((s,i)=>[s,bySlot[i].length])),checked.size)
