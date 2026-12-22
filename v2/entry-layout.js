// Dimensions in world units relative to the centerpiece. Shared by the
// realm, the solo client, camera cutaway, collision and the review links.
export const roomLinks=['the-rift','emberwatch','thornwatch','juniper-gate','blackpine-keep','icefall','dusk-court','ashen-vault','ashfall']
// Relic anchors, load-bearing structures, lights and cover. All coordinates
// are local to the return portal's hall, with north toward negative Z.
const plans=[
 [0,-6,[[-12,-6],[12,-6]],[[-7,-18],[6,8],[-6,8]],[]],
 [-9,-5,[[-16,-15],[7,-16],[7,5],[16,16]],[[7,-7],[-5,6]],[[13,-9]]],
 [8,-4,[[-13,-13],[9,15],[-7,17]],[[3,-16],[-10,6]],[]],
 [-12,7,[[-13,-10],[13,-9]],[[10,8],[-6,-10]],[]],
 [0,-15,[[-14,-16],[14,-16],[-14,0],[14,0],[-14,17],[14,17]],[[6,-11],[-6,-11]],[[5,3],[-5,3],[-10,-6],[10,-6]]],
 [-9,-9,[[10,-14],[15,15]],[[10,3],[-7,14]],[]],
 [9,0,[[-13,-17],[-13,-9],[-13,-1],[-13,7],[-13,15]],[[9,-15],[9,15],[-6,-18],[-6,18]],[]],
 null,
 [9,-10,[[-11,-11],[14,5],[-8,12]],[[4,8],[-11,-4]],[]]
]
export function entryLayout(index,entry){
  if(index===7)return null
  const [cx,cz,pillars,lamps,cover]=plans[index]
  return {index,cx,cz,pillars,lamps,cover,x:entry.x,z:entry.z-8,northMax:index===1?11:index===3?10:6,
    eastZ:index===4?5:8,west:[0,2,5,8].includes(index)}
}

// Positive inside the deck. Bridges meet the existing outer passages.
// The renderer samples this same boundary for the exposed platform edges.
export function deck(p,x,z){
  const a=Math.abs, h=Math.hypot
  const disk=(u,v,r)=>r-h(x-u,z-v)
  const rect=(u,v,w,d)=>Math.min(w-a(x-u),d-a(z-v))
  const curve=(u,v,r,w)=>w-a(h(x-u,z-v)-r)
  let f
  switch(p.index){
    case 0: // Suspended astrolabe and two orbital walks
      f=Math.max(disk(0,-6,9),curve(0,-6,14,2.75),4-a(x),3.5-a(z+6),
        rect(0,8,25,3),disk(0,19,7));break
    case 1: // Staggered casting aisles with open slag trenches
      f=Math.max(rect(-10,-7,9,13),rect(12,0,7,20),rect(0,16,7,11),
        rect(0,7,25,3.3),rect(0,-16,18,3),rect(1,-22,5,6));break
    case 2: // Forest clearings linked by a curling bank
      f=Math.max(disk(8,-4,11),disk(-10,-12,8),disk(1,16,11),
        5-a(x-6*Math.sin(z*.22)),4-a(z-8-2*Math.cos(x*.28)));break
    case 3: // Split docks and lock crossings
      f=Math.max(rect(0,18,6,9),rect(0,7,25,3.6),rect(-12,1,6,12),
        rect(0,-10,16,4),rect(0,-19,4,10),rect(13,-3,4,11));break
    case 4: // Keep's central drill yard and flanking ramparts
      f=Math.max(Math.min(18-a(x),24-a(z),33-a(x)-a(z)),6-a(x),4-a(z-5));break
    case 5: // Glacier split by two deep crevasses
      f=Math.max(Math.min(21-a(x),a(x-6*Math.sin(z*.18))-2.4),disk(0,17,9),
        3.5-a(z-8),4-a(z+11),rect(0,-21,6,7));break
    case 6: // Bell gallery and a crescent promenade
      f=Math.max(rect(-10,0,6,21),disk(9,0,8),curve(1,0,17,3.8),
        4-a(x),3.5-a(z),3.4-a(z-8));break
    case 8: // Lava delta with a diagonal causeway
      f=Math.max(3.7-a(x+z*.53),disk(9,-10,8.7),3.8-a(z-8+x*.12),
        rect(0,19,5,9),rect(0,-19,4,10),rect(-11,-6,4,16),rect(-6,-19,7,3));break
  }
  return Math.max(f,disk(p.cx,p.cz,6.3),rect(0,18,4,9),rect(0,-25,5,5),
    rect(22,p.eastZ,5,5),p.west?rect(-22,8,5,5):-99)
}
export function connectRoom(p,tiles){
  const {x,z}=p
  // Trim old crossing strips at the new threshold. Keep other floors intact.
  const outside=[]
  for(const t of tiles){
    const left=t.x-t.w/2,right=t.x+t.w/2,top=t.z-t.d/2,bottom=t.z+t.d/2
    if(t.floor!==1||left>=x+25||right<=x-25||bottom<=z-27||top>=z+27){outside.push(t);continue}
    if(left<x-25)outside.push({...t,x:(left+x-25)/2,w:x-25-left})
    if(right>x+25)outside.push({...t,x:(right+x+25)/2,w:right-x-25})
    if(top<z-27)outside.push({...t,z:(top+z-27)/2,d:z-27-top})
    if(bottom>z+27)outside.push({...t,z:(bottom+z+27)/2,d:bottom-z-27})
  }
  tiles.splice(0,tiles.length,...outside)
  const add=(u,v,w,d)=>tiles.push({x:x+u,z:z+v,w,d,hall:true,floor:1})
  add(0,-26,10,4)
  add(24,p.eastZ,4,10)
  if(p.west)add(-24,8,4,10)
  const blocks=[[p.cx,p.cz,4.95],...p.pillars.map(a=>[...a,2.05]),
    ...p.cover.map(a=>[...a,2.4]),...p.lamps.map(a=>[...a,1.32])]
  // Row spans keep ordinary click routing and line tests on the same floor.
  const strips=new Map()
  for(let v=-26;v<=26;v++){
    let start=null
    for(let u=-24;u<=25;u++){
      const clear=u<=24&&(Math.abs(u)<20||u>0&&Math.abs(v-p.eastZ)<=5||u<0&&p.west&&Math.abs(v-8)<=5)
        &&(v>=-24&&v<=24||v<0&&u>=-5&&u<p.northMax)
        &&deck(p,u,v)>=.42&&!blocks.some(([a,b,r])=>(u-a)**2+(v-b)**2<r*r)
      if(clear&&start===null)start=u
      if(!clear&&start!==null){
        const id=start+':'+u,t=strips.get(id)
        if(t&&t.z+t.d/2===z+v-.5){t.z+=.5;t.d++}
        else {add((start+u-1)/2,v,u-start,1);strips.set(id,tiles.at(-1))}
        start=null
      }
    }
  }
}


