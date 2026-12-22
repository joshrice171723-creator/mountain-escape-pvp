import assert from 'node:assert/strict'
import {Game} from './game.js'
import {huntingArea,spiderType} from './habitats.js'
import {makeMonster} from './monsters.js'

const areas=new Set()
for(let i=0;i<10;i++)for(const x of [-1,1]){
  const area=huntingArea(x,-1-i*112)
  areas.add(area.name)
  assert.equal(new Set(area.forms).size,3)
}
assert.equal(areas.size,20)
const g=new Game({server:true}),h=g.hero
g.combatStats=()=>({speed:1,accuracy:1,minHit:1,maxHit:1})
const shapes=new Set()
for(const [biome,type] of Object.entries({pine:'poison',scrub:'poison',clay:'lava',moor:'shadow',frost:'shadow'})){
  const a=g.rivals.find(a=>a.form==='spider'&&a.biome===biome)
  assert.equal(spiderType(biome),type)
  assert.equal(a.name.toLowerCase(),type+' spider')
  const m=makeMonster(a.species,null,a.form,a.biome)
  m.update({moving:true,attack:.5})
  m.root.updateMatrixWorld()
  assert(m.root.getObjectByName('mark').children[0].material.isMeshBasicMaterial)
  m.root.traverse(n=>assert(n.matrixWorld.elements.every(Number.isFinite)))
  shapes.add(m.root.getObjectByName('core').children[0].geometry.attributes.position.count)
  Object.assign(h,{x:a.x,z:a.z,hp:30,immortal:true,immunity:0,poison:0,slow:0})
  function bite(){
    const before=h.hp
    a.cd=0
    g.fight(a,h,.016)
    assert.equal(h.hp,before);g.tickStrikes(.3)
    return before-h.hp
  }
  assert.equal(bite(),0)
  assert.equal(h.poison+h.slow,0)
  h.immortal=false
  assert.equal(bite(),1)
  if(type==='lava'){
    assert.deepEqual([bite(),bite(),bite()],[1,4,1])
  }else if(type==='shadow'){
    assert.equal(h.slow,1.25)
    h.slow=0
    h.immunity=1
    bite()
    assert.equal(h.slow,0)
  }else{
    assert.equal(h.poison,biome==='scrub'?3:6)
    g.tickActor(h,3)
    assert.equal(h.hp,26)
    bite()
    h.bag.unshift('antidote')
    g.use(0)
    assert.equal(h.poison,0)
    bite()
    h.hp=2
    g.tickActor(h,3)
    assert.equal(h.hp,1)
  }
}
assert.equal(shapes.size,3)
Object.assign(h,{hp:0,slow:1,poison:6,dead:0})
g.respawn()
assert.equal(h.hp,h.maxHp)
assert.equal(h.poison+h.slow,0)
console.log('Spider variants, habitats, combat, immunity, antidote and recovery passed.')
