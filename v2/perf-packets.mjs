import assert from 'node:assert/strict'
import {gzipSync,gunzipSync} from 'node:zlib'
import {Realm} from './realm.js'
const realm=new Realm(null,()=>false,{encounters:true})
const g=realm.join('p1','Runner')
for(const [x,z] of [[0,2.7],[-21,-71],[-320,-600],[217,-816]]){
 Object.assign(g.hero,{x,z})
 const data=JSON.stringify(realm.snapshot('p1',0,false))
 const buffer=Buffer.from(data),packed=gzipSync(data,{level:1})
 assert.equal(gunzipSync(packed).toString(),data)
 const start=performance.now()
 for(let i=0;i<100;i++)gzipSync(data,{level:1})
 console.log(x,z,'bytes before/after',data.length>=12000?packed.length:buffer.length,data.length>=1500?packed.length:buffer.length,'gzip ms',(performance.now()-start)/100)
}
