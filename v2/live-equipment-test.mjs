import {TextureLoader,Texture} from 'three'
TextureLoader.prototype.load=()=>new Texture()
import {equippedArt} from './equipped-art.js'
import {makeActor} from './actors.js'
import assert from 'node:assert/strict'
for(const tier of [8,9,10,11,12]){
 const equipped={armor:'plate'+tier,helm:'helm'+tier,boots:'boots2',legs:'legs'+tier,cape:'cape'+tier,weapon:'sword2',gloves:'gloves1'}
 const fitKit=equippedArt(equipped)
 assert(fitKit.armor&&fitKit.helm&&!fitKit.weapon&&!fitKit.boots)
 const a=makeActor({kind:'hero',trial:true,fitKit})
 a.update({equipped,time:1,dt:.04,moving:true,armed:true,armored:true,attack:.5})
 a.root.updateMatrixWorld()
 a.root.traverse(x=>assert(x.matrixWorld.elements.every(Number.isFinite)))
 a.dispose()
}
console.log('Mixed suits passed')

