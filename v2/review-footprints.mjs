// Run beside the arena bundle on the private build host. No browser or save required.
import {reviewLane,reviewCombatLane} from './review-lanes.js'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {attachSculpt} from './beast-rig.js'
import {localModel} from './habitats.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import {makeActor} from './actors.js'
import {liveAlder} from './live-alder.js'
import {makeMonster} from './monsters.js'
import {makeMoonclaw} from './moonclaw-art.js'
import {playerScale} from './v2-gait.js'
import {gridSize,monsterScale} from './creature-size.js'
import {claimTile} from './tile-motion.js'
import {combatDistance} from './combat-grid.js'
import {reviewMobs} from './review-mobs.mjs'
T.TextureLoader.prototype.load=()=>new T.Texture()
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.location={protocol:'http:',hash:''}
let pending
GLTFLoader.prototype.loadAsync=function(url){
  return pending=readFile(new URL('.'+url,import.meta.url)).then(b=>this.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''))
}
const sculpts=new Map()
const clear=[true,true],blocked=[false,false]
for(let n=1;n<=5;n++){
  assert.deepEqual(reviewCombatLane(n),{
    boundary:clear,beyond:blocked,diagonalMelee:false,
    corners:[blocked,blocked],movement:[blocked,blocked,clear,blocked,blocked]
  },'combat lane size '+n)
}
const rows=reviewMobs(),pose={time:0,dt:.016,attack:0,hp:100,dead:0,equipped:{},moving:false}
const targets=[makeActor({kind:'hero',trial:true}),liveAlder(pose)].map((p,i)=>{
  p.update(pose)
  p.root.scale.setScalar(playerScale(!!i))
  return new T.Box3().setFromObject(p.root,true)
})
const seen=new Map(),flags=new Set()
let checks=0
for(const a of rows){
  const n=gridSize(a),key=[a.boss,a.dragonType,a.species,a.form,a.biome].join('/')
  if(!seen.has(key)){
    const m=a.form==='knight'?makeActor({kind:'rival',trial:true}):['nyra','selene','kaia'].includes(a.boss)?makeMoonclaw(a.boss):makeMonster(a.species,a.dragonType,a.form,a.biome)
    const reach=[0,.25,.5,.75,1].map(attack=>{
      m.update({...pose,attack,...(a.form==='knight'?{equipped:{weapon:'sword3',armor:'armor3',shield:'shield3'},armed:true,armored:true}:{})})
      return new T.Box3().setFromObject(m.root,true).max.z
    })
    seen.set(key,reach)
    const sculpt=a.boss||a.dragonType||localModel(a.form,a.biome)
    if(sculpt&&!sculpts.has(sculpt)){
      const rig=attachSculpt(a,m)
      await pending
      assert.equal(rig.root.userData.sculpt?.startsWith('studio-'),true,sculpt)
      const extents=[0,.25,.5,.75,1].map(attack=>{
        rig.update({...pose,hurt:0,attack})
        rig.root.updateMatrixWorld(true)
        rig.root.traverse(o=>o.skeleton?.update())
        return new T.Box3().setFromObject(rig.root,true).max.z*monsterScale(a)
      })
      const limit=Math.hypot((n+1)/2,n%2?0:.5)
      if(extents[0]>=limit||Math.max(...extents)>=limit||a.style==='melee'&&limit-Math.max(...extents)>.34)flags.add(sculpt)
      sculpts.set(sculpt,[limit,extents[0],Math.max(...extents)].map(v=>+v.toFixed(2)))
      rig.dispose()
    }
  }
  const [idle,...hits]=seen.get(key),scale=monsterScale(a)
  for(const mode of [1,3,4]){
    const lane=reviewLane(a,mode)
    assert.equal(lane.melee,mode===1,key+' melee '+mode)
    assert.equal(lane.step,mode===1,key+' step '+mode)
    assert.equal(lane.shot,mode!==4,key+' sight '+mode)
  }
  for(const target of targets){
    const hero={id:1,hp:10,x:.5,z:.5},mob={...a,id:2,hp:10,x:.5+(n+1)/2,z:n%2*.5}
    const game={actors:[hero,mob]}
    assert.equal(combatDistance(mob,hero),1)
    assert(!claimTile(game,mob,{x:mob.x-1,z:mob.z},false),key)
    assert(claimTile(game,hero,mob,false))
    const distance=Math.hypot(mob.x-hero.x,mob.z-hero.z)
    const gap=distance-Math.max(...hits)*scale
    if(idle*scale>=distance||a.style==='melee'&&(gap<0||gap>target.max.z+.18))flags.add(key+' '+gap.toFixed(2))
    checks++
  }
}
console.log(Object.fromEntries(sculpts))
console.log({rows:rows.length,rigs:seen.size,checks,flags:[...flags]})
if(flags.size)process.exitCode=1
