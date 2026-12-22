import './sync-delta.js'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {stock} from './resource-stock.js'
const realm=new Realm(null,()=>false,{encounters:true})
const game=realm.join('p1','Runner'),enc=SyncDelta.encoder(),dec=SyncDelta.decoder()
for(let i=0;i<100;i++){
 if(i%25===0)Object.assign(game.hero,{x:i-21,z:-i*6})
 realm.step(.05)
 const state=realm.snapshot('p1',0,false)
 const result=dec(JSON.parse(JSON.stringify(enc(state))))
 assert.deepEqual(result,JSON.parse(JSON.stringify(state)))
 result.hero.x=99999
}
for(const r of [0,.99999]){
 const tree=stock(3,8),a={resourceRoll:()=>r},t={id:'one'}
 assert.equal(tree.take(a,t,180000,1,2),r?1:0)
 if(r)assert.equal(tree.take(a,t,180000,1,2),0)
 assert.ok(tree.seconds(a,t)>0)
}
console.log('100 exact realm snapshots and both starter yields passed')
