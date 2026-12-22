import assert from 'node:assert/strict'
import {prepareActor} from './tile-motion.js'
import {gridCenter} from './navigation.js'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {gridVersion,rulesVersion} from './grid-version.js'
import {localPrediction} from './prediction.js'
import {soloKey} from './play-mode.js'

const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
const original=new Game()
assert.equal(original.save(),true)
const saved=JSON.parse(storage.get(soloKey))
delete saved.gridVersion
Object.assign(saved.hero,{x:.23,z:3.1,route:{steps:[{x:100,z:100}]},gridMotion:{x:100,z:100,progress:.5}})
saved.bankGold=83
const raw=JSON.stringify(saved)
storage.set(soloKey,raw)
const copy=new Game()
assert.deepEqual([copy.hero.x,copy.hero.z,copy.hero.route,copy.hero.gridMotion],[.5,3.5,null,undefined])
assert.equal(copy.bankGold,83)
for(const a of copy.rivals)for(const p of [a,a.home])assert.deepEqual(gridCenter(a,p.x,p.z),{x:p.x,z:p.z},a.id)
const giant=original.rivals.find(a=>a.id==='r620')
prepareActor(original,giant)
assert.deepEqual([giant.x,giant.z,giant.home.x,giant.home.z],[157.5,-980.5,157.5,-980.5])
assert.deepEqual(copy.rivals[620].home,giant.home)
assert.deepEqual(copy.hero.bag,saved.hero.bag)
assert(copy.save())
assert.equal(storage.get(soloKey+'-pre-grid'),raw)
assert.equal(JSON.parse(storage.get(soloKey)).gridVersion,gridVersion)
const realm=new Realm()
const profile=copy.character()
const g=realm.join('p1','Runner',profile)
const packet=realm.snapshot('p1')
assert.equal(packet.gridVersion,gridVersion)
assert.equal(g.bankGold,83)
assert.deepEqual([packet.hero.x,packet.hero.z],[.5,3.5])
const before=[g.hero.x,g.hero.z,g.energy]
g.gridVersion=gridVersion
g.rulesVersion=rulesVersion
const prediction=localPrediction(g)
prediction.sample(100)
prediction.input(0,1,100,7)
prediction.render(195)
assert.deepEqual([g.hero.x,g.hero.z,g.energy],before)
// The approved grid predicts facing only, never an unconfirmed step.
assert.equal(g.previewYaw,0)
assert.equal(g.hero.gridPose,undefined)
g.acceptedSeq=7
prediction.sample(205)
assert.equal(g.previewYaw,undefined)
assert.deepEqual([g.hero.x,g.hero.z,g.energy],before)
prediction.input(-1,0,206,8)
assert.equal(g.previewYaw,-Math.PI/2)
prediction.render(807)
assert.equal(g.previewYaw,undefined)
console.log('Copied solo save, rollback data, realm import, snapshot and prediction passed')
