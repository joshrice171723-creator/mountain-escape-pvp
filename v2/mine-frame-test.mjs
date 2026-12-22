import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMines} from './mine-art.js'
const rows=readFileSync(new URL('./Mine-after.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1).map(row=>row.split(','))
const lights=[]
const noop=()=>{}
buildMines({tri:noop,quad:noop,beam:noop,layer:noop,box:(color,x,y,z,w,h,d)=>{
 if(y===2.31&&w===.35&&h===.54&&d===.35)lights.push([x,z])
}})
assert.equal(rows.length,615)
assert.equal(lights.length,rows.length)
for(const [i,row] of rows.entries()){
 const [x,z]=lights[i]
 assert(Math.hypot(x-Number(row[7]),z-Number(row[8]))<.0001,row[0])
}
console.log(lights.length,'rendered lamp centers match Mine-after.csv')

