import assert from 'node:assert/strict'
import {townCourse,courseWidth} from './district-course.js'
import {walkable,clearLine} from './navigation.js'
import {inRing} from './duel-ground.js'
import {SHOP_SITES,INN} from './shop-sites.js'

const spawn={x:0,z:2.7},vault={x:3.75,z:3.65}
const start=townCourse[0],finish=townCourse.at(-1)
assert.equal(townCourse.length,9)
assert.equal(new Set(townCourse.map(p=>[p.x,p.z].join(','))).size,8)
assert.deepEqual([finish.x,finish.z],[start.x,start.z])
assert.ok(30*(townCourse.length-1)+120>=320)
const posts=[-1,1].map(s=>({x:start.x+.85*s,z:start.z+1.68*s}))
let checked=0
function inspect(a,b,width){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
  assert.ok(len>0)
  for(let j=-8;j<=8;j++){
    const k=width*j/(16*len)
    const x=a.x-dz*k,z=a.z+dx*k,u=b.x-dz*k,v=b.z+dx*k
    for(const leg of [[x,z,u,v],[u,v,x,z]]){
      assert.ok(clearLine(...leg),'Blocked course leg '+leg)
      checked++
    }
    const steps=Math.ceil(len*10)
    for(let i=0;i<=steps;i++){
      const p={x:x+dx*i/steps,z:z+dz*i/steps},at=p.x+','+p.z
      assert.ok(p.z>0&&walkable(p.x,p.z)&&!inRing(p),'Unsafe town lane '+at)
      for(const s of [...SHOP_SITES,INN]){
        assert.ok(Math.abs(p.x-s.cx)>s.w+.35||Math.abs(p.z-s.cz)>s.d+.35,'Shop '+at)
      }
      assert.ok(Math.hypot(p.x-vault.x,p.z-vault.z)>2,'Vault '+at)
      for(const post of posts)assert.ok(Math.hypot(p.x-post.x,p.z-post.z)>.35,'Gate post '+at)
    }
  }
}
inspect(spawn,start,1)
for(let i=1;i<townCourse.length;i++)inspect(townCourse[i-1],townCourse[i],courseWidth)
console.log('M09 town course', {segments:townCourse.length-1,directedChecks:checked})
