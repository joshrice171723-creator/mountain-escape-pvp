import assert from 'node:assert/strict'
import * as T from 'three'
import {Game,cleanAppearance} from './game.js'
import {Realm} from './realm.js'
import {appearanceOptions,defaultAppearance} from './human-look.js'
import {makeAlderwatch} from './alderwatch-body.js'
import {liveAlder} from './live-alder.js'

// One geometry must serve the editor, in-game self and remote player.
T.TextureLoader.prototype.load=()=>new T.Texture()
function geometry(actor){
  const mesh=actor.root.getObjectByProperty('isSkinnedMesh',true)
  const {position,color,skinIndex}=mesh.geometry.attributes
  const joint=mesh.skeleton.bones.findIndex(b=>b.name==='Head')
  const indices=mesh.geometry.index.array,visible=new Set(indices)
  // The upper neck ring is head-bound. Count complete face triangles,
  // excluding triangles that bridge the neck to that shared ring.
  const headVertices=new Set()
  for(let i=0;i<indices.length;i+=3){
    const tri=[indices[i],indices[i+1],indices[i+2]]
    if(tri.every(j=>skinIndex.getX(j)===joint))for(const j of tri)headVertices.add(j)
  }
  const face=[],body=[]
  for(let i=0;i<position.count;i++){
    if(!visible.has(i))continue
    const point=[position.getX(i),position.getY(i),position.getZ(i),color.getX(i),color.getY(i),color.getZ(i)]
    assert(point.every(Number.isFinite),'invalid character mesh')
    if(headVertices.has(i))face.push(...point)
    else body.push(...point)
  }
  actor.dispose()
  return {face,body}
}
const portrait=look=>geometry(makeAlderwatch(false,false,look))
function worn(appearance,helm){
  const state={appearance,equipped:{helm},hp:100,time:0,dt:0}
  const rig=liveAlder(state)
  rig.update(state)
  return geometry(rig)
}
const initial=portrait()
assert.deepEqual(initial,portrait(defaultAppearance))
const dyed=portrait({...defaultAppearance,cloth:0x9b3122})
assert.deepEqual(dyed.face,initial.face)
assert.notDeepEqual(dyed.body,initial.body)
let combinations=0
for(const [key,labels] of Object.entries(appearanceOptions)){
  const seen=new Set()
  for(let i=0;i<labels.length;i++){
    const look={...defaultAppearance,[key]:i}
    assert.deepEqual(cleanAppearance(look),look)
    const {body,face}=portrait(look)
    assert(face.length>3600)
    assert.deepEqual(worn(look).face,face,key+' preview mismatch')
    seen.add(JSON.stringify(face))
    if(key==='skin'&&i)assert.notDeepEqual(body,initial.body,'skin must reach bare hands and feet')
    combinations++
  }
  assert.equal(seen.size,labels.length,key+' visually duplicated')
  assert.equal(cleanAppearance({...defaultAppearance,[key]:labels.length}),undefined)
}
// Medium helmets expose facial features. Long styles cannot pierce the cap.
for(const sex of [0,1]){
  const look={...defaultAppearance,sex,eyes:5,skin:4,beard:sex?0:4}
  const open=worn(look,'medHelm1')
  assert(open.face.length>0)
  for(let hair=0;hair<6;hair++){
    assert.deepEqual(worn({...look,hair},'medHelm1').face,open.face)
    assert.equal(worn({...look,hair},'helm1').face.length,0)
  }
  assert.notDeepEqual(worn({...look,eyes:1},'medHelm1').face,open.face)
}

const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const look={sex:1,skin:5,hair:4,hairColor:7,beard:0,eyes:3}
const solo=new Game()
assert(solo.setAppearance(look))
assert.deepEqual(new Game().hero.appearance,look)
const realm=new Realm()
const self=realm.join('face1','One')
realm.join('face2','Two')
assert(self.setAppearance(look))
assert.deepEqual(realm.snapshot('face1').hero.appearance,look)
assert.deepEqual(realm.snapshot('face2').rivals.find(a=>a.id==='face1').appearance,look)
assert.deepEqual(realm.profile('face1').hero.appearance,look)
console.log('Human editor geometry,',combinations,'choices, 24 helmet combinations, NPC cloth, Solo save and Realm self/peer/profile passed')

