// Half extents include the stone caps. Movement and melee use the same
// footprint. These waist-high walls never enter the projectile cover mesh.
const wall=(name,x,z,alongX=true)=>Object.freeze({
  name,x,z,halfX:alongX?1.8:.32,halfZ:alongX?.32:1.8,height:.8
})
export const lowCover=Object.freeze([
  wall('Red Divide',350.5,-465.7),
  wall('Sunwall',377,-587.5,false),
  wall('Glacier Spine',-254,-1003,false),
  wall('Cloudstep',217,-816.1),
  wall('Cloudstep',163.65,-841.8),
  wall('Cloudstep',190.06,-967.93)
])

const minX=Math.min(...lowCover.map(b=>b.x-b.halfX))
const maxX=Math.max(...lowCover.map(b=>b.x+b.halfX))
const minZ=Math.min(...lowCover.map(b=>b.z-b.halfZ))
const maxZ=Math.max(...lowCover.map(b=>b.z+b.halfZ))
export function lowCoverBlocked(x,z){
  if(x<minX||x>maxX||z<minZ||z>maxZ)return false
  for(const b of lowCover)
    if(x>=b.x-b.halfX&&x<=b.x+b.halfX&&z>=b.z-b.halfZ&&z<=b.z+b.halfZ)return true
  return false
}

// Separating axes of a closed segment and an axis-aligned rectangle.
// Test both box normals, then the segment normal. No slope divisions.
export function lowCoverCuts(x,z,u,v){
  const left=Math.min(x,u),right=Math.max(x,u),top=Math.min(z,v),bottom=Math.max(z,v)
  if(right<minX||left>maxX||bottom<minZ||top>maxZ)return false
  const dx=u-x,dz=v-z
  for(const b of lowCover){
    if(right<b.x-b.halfX||left>b.x+b.halfX||bottom<b.z-b.halfZ||top>b.z+b.halfZ)continue
    if(Math.abs(dx*(b.z-z)-dz*(b.x-x))<=Math.abs(dx)*b.halfZ+Math.abs(dz)*b.halfX+1e-10)return true
  }
  return false
}

