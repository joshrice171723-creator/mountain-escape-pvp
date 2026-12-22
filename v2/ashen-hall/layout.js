import {westBlocks} from './inner-west.js'
import {eastBlocks} from './inner-east.js'
// Black Ledger. Floor, collision, map and routing use the same masonry outlines.
export const vaultRooms=[
  ['jackals',7990,-124,58,58],['mimics',7867,-99,48,44],
  ['guards',7875,-229,68,72],['mages',8021,-242,76,80],
  ['thieves',8115,-330,80,80],['cache',7878,-328,56,58],
  ['archive',7979,-327,42,38],['seal',8122,-219,66,66]
].map(([key,x,z,w,d])=>({key,x,z,w,d}))

export const rear=vaultRooms.flatMap(r=>{
  const paired=['guards','seal','mimics'].includes(r.key)
  if(r.key==='archive')return []
  return (paired?[-1,1]:[0]).map(s=>({key:r.key,x:r.x+s*(r.key==='mimics'?11:14),
    z:r.z-r.d/2+4.5,w:paired?(r.key==='mimics'?8:14):r.w*.52,d:9}))
})
export const fixtures=vaultRooms.flatMap(r=>{
  const parts=[]
  for(const sign of [-1,1]){
    const wide=r.w>60,dx=r.w/2-(wide?12:6)
    for(const dz of wide?[-22,-10,10,22]:[-10,10]){
      const x=r.x+dx*sign,z=r.z+dz
      if(Math.abs(x-r.x)<14&&dz<0)continue
      parts.push({x,z,w:3,d:3,key:r.key})
    }
    for(const dz of (wide?[-16,-5,16]:[-5,6])){
      parts.push({x:r.x+sign*(wide?13:9),z:r.z+dz,w:1.8,d:1.8,key:r.key,fire:true})
    }
  }
  return parts
})
// Twin cloisters outside the broken west doors. The east doors reach the seal hall.
const routes=[
  [10,8071,-129.5,8055,-129.5,8055,-110,8034,-110,8034,-124,7990,-124],
  [10,8071,-101.5,8055,-101.5,8055,-110],
  [11,7990,-124,7942,-124,7942,-102,7916,-102,7916,-99,7867,-99],
  [10,7867,-99,7867,-158,7891,-158,7891,-185,7875,-185,7875,-229],
  [12,7875,-229,7935,-229,7935,-248,7971,-248,7971,-242,8021,-242],
  [10,8021,-242,8061,-242,8061,-219,8122,-219],
  [10,8157,-129.5,8168,-129.5,8168,-178,8122,-178,8122,-219],
  [10,8157,-101.5,8168,-101.5,8168,-129.5],
  [11,8122,-219,8122,-272,8099,-272,8099,-293,8115,-293,8115,-330],
  [10,8115,-330,8059,-330,8059,-312,8027,-312,8027,-327,7979,-327],
  [10,7979,-327,7934,-327,7934,-310,7917,-310,7917,-328,7878,-328],
  [10,7875,-229,7875,-272,7855,-272,7855,-290,7878,-290,7878,-328]
]
export const rail={x:8107,z:-321,w:10,d:1}
export const vaultRails=[rail,{x:7990,z:-113,w:10,d:1},{x:7875,z:-216,w:10,d:1},{x:7867,z:-109,w:10,d:1}]
export const flanks=[{x:7896,z:-321,w:6,d:8},...[-1,1].flatMap(s=>[-1,1].map(t=>({x:7875+s*16,z:-229+t*12,w:5,d:4})))]
export const cover=vaultRooms.map(({x,z},i)=>({x:x+[-10,10,-11,10,-10,10,-9,10][i],z:z-(i===6?9:10),w:5,d:5}))
export function vaultLayout(tiles,gate){
  const add=(x,z,w,d)=>tiles.push({x,z,w,d,floor:1,vault:true})
  for(const {x,z,w,d} of vaultRooms){
    // Leave a solid plinth for each corner assembly with a clear central cross.
    add(x,z,w-16,d)
    add(x,z,w,d-16)
  }
  for(const [width,...coords] of routes){
    for(let i=2;i<coords.length;i+=2){
      const [x,z,u,v]=coords.slice(i-2,i+2)
      add((x+u)/2,(z+v)/2,Math.abs(x-u)+width,Math.abs(z-v)+width)
    }
  }
  const point=(x,z)=>({x,z,floor:1})
  for(const [id,name,x,z] of [['guard','Guard seal',7875,-239],['thief','Thief seal',8115,-340],['cache','Ledger cache',7878,-328]]){
    const p=point(x,z)
    gate('objective','rift-7-'+id,name,p,p)
  }
  const a=point(7990,-137),b=point(7878,-316)
  gate('objective','rift-7-descent','Vault rappel',a,b)
  gate('objective','rift-7-ascent','Vault rappel',b,a)
  // Cut the low balustrade out of every overlapping walk strip, including the doorway lane.
  for(const obstacle of [...vaultRails,...cover,...fixtures,...westBlocks,...eastBlocks,...rear,...flanks])for(const t of [...tiles]){
    const l=t.x-t.w/2,r=t.x+t.w/2,n=t.z-t.d/2,s=t.z+t.d/2
    const {x,z,w,d}=obstacle
    const a=Math.max(l,x-w/2),b=Math.min(r,x+w/2)
    const c=Math.max(n,z-d/2),e=Math.min(s,z+d/2)
    if(a>=b||c>=e)continue
    tiles.splice(tiles.indexOf(t),1)
    if(c>n)add(t.x,(n+c)/2,t.w,c-n)
    if(e<s)add(t.x,(s+e)/2,t.w,s-e)
    if(a>l)add((l+a)/2,(c+e)/2,a-l,e-c)
    if(b<r)add((r+b)/2,(c+e)/2,r-b,e-c)
  }
}
