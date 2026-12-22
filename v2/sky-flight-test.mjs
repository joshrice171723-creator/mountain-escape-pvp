import {skyFlight} from './sky-flight.js'
import {Scene,PerspectiveCamera} from 'three'
import assert from 'node:assert/strict'
let button
globalThis.document={createElement:()=>({style:{}}),body:{append:b=>button=b}}
globalThis.addEventListener=()=>{}
const game={hero:{galleryY:114},skyShots:[],waitSkyShot:performance.now()+3000}
const view={game,camera:new PerspectiveCamera(),scene:new Scene()}
const step=skyFlight(view,()=>20)
const shot={id:1,x:100,z:-1510,warning:2,left:9,duration:9,radius:6,mine:true}
game.skyShots=[shot]
assert(step(.05,0))
assert(!button.hidden)
assert(!view.scene.children[1].visible)
shot.left=1.9
assert(step(.05,1).z< -1000)
assert(view.scene.children[1].visible)
button.onclick()
assert.equal(step(.05,2),null)
assert.equal(game.skyShots.length,1)
game.waitSkyShot=performance.now()+3000
game.skyShots.push({...shot,id:2,left:9})
assert(step(.05,3))
game.skyShots=[]
assert(step(.05,4))
assert.equal(step(.4,5),null)
assert(button.hidden)
assert.equal(view.scene.children.length,0)
console.log('Flight, warning, exit, refire, impact and cleanup passed')
