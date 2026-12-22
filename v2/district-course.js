import {createKit} from './district-kit.js'

// Alderwatch's north promenade. A closed list lets the server use either
// direction without inventing a ninth segment at the finish.
export const courseWidth=2
export const townCourse=Object.freeze([
  ['Start',-6,4],['North gate',-11,3],['Wall walk',-17,3],['West bend',-22,3],
  ['Exchange turn',-25,6],['Inn corner',-22,9],['Compass rose',-16,9],
  ['Home stretch',-10,9],['Finish',-6,4]
].map(([name,x,z])=>Object.freeze({name,x:x+.5,z:z+.5})))

const gold=0xf4b955,cream=0xffedbd,blue=0x225486,ink=0x192e49,oak=0x754629
const digits=['bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg']
const strokes={a:[0,-.38],b:[.22,-.19],c:[.22,.19],d:[0,.38],
  e:[-.22,.19],f:[-.22,-.19],g:[0,0]}

export function addCourse(scene){
  const kit=createKit(scene,()=>0)
  const {box,beam,triangle,rock}=kit
  const start=townCourse[0]
  // Keep both posts outside the full width of the incoming and outgoing lanes.
  for(const side of [-1,1]){
    const x=start.x+.85*side,z=start.z+1.68*side
    box(x,.15,z,.48,.3,.48,ink)
    box(x,1.2,z,.22,2.24,.22,oak)
    for(const y of [.32,1.71,2.22])box(x,y,z,.29,.11,.29,gold)
    rock(x,2.4,z,.19,.26,.19,gold)
    const tip=[x+.37*side,1.42,z+.73*side]
    const a=[x,2.12,z],b=[x+.47*side,2.12,z+.92*side]
    beam(a,b,.046,oak)
    triangle(a,b,tip,blue)
    triangle(a,[x,1.64,z],tip,ink)
    beam([x,1.64,z],tip,.032,gold)
    beam(tip,b,.032,gold)
  }
  for(let i=0;i<townCourse.length-1;i++){
    const {x,z}=townCourse[i],next=townCourse[i+1]
    const dx=next.x-x,dz=next.z-z,len=Math.hypot(dx,dz)
    const point=(along,across,y)=>[x+(dx*along-dz*across)/len,y,z+(dz*along+dx*across)/len]
    // Inlaid numbered tiles are visible from above and have no collision.
    const edge=(j,r,y)=>[x+r*Math.sin(j*Math.PI/8),y,z+r*Math.cos(j*Math.PI/8)]
    for(let j=0;j<16;j++){
      triangle([x,.058,z],edge(j,.71,.058),edge(j+1,.71,.058),i?blue:ink)
      triangle(edge(j,.71,.058),edge(j+1,.71,.058),edge(j,.81,.058),gold)
      triangle(edge(j+1,.71,.058),edge(j+1,.81,.058),edge(j,.81,.058),gold)
    }
    for(const key of digits[i]){
      const [u,v]=strokes[key],horizontal=u===0
      box(x+u,.065,z+v,horizontal?.47:.095,.012,horizontal?.095:.36,cream)
    }
    const yaw=-Math.atan2(dz,dx),pairs=Math.ceil((len-2)/.95)
    for(let j=0;j<pairs;j++){
      const along=1+(len-2)*(j+.5)/pairs
      for(const side of [-1,1]){
        box(...point(along,side*(courseWidth/2-.05),.042),.52,.012,.1,ink,yaw)
        box(...point(along,side*(courseWidth/2-.05),.05),.37,.008,.05,gold,yaw)
      }
    }
    const mid=len/2
    for(const side of [-1,1]){
      triangle(point(mid+.39,0,.055),point(mid-.34,.36*side,.055),point(mid-.12,0,.055),blue)
    }
  }
  const meshes=kit.finish()
  for(const mesh of meshes)mesh.name='Alderwatch starter course'
  return meshes
}
