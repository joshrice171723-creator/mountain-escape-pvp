import {foundations} from './dungeon-foundations.js'
import {cutStone,contactSkirt,slitLight} from './blackpine-trim.js'
import {keepCover,keepInlays} from './blackpine-inlays.js'
import {keepDeck} from './blackpine-deck.js'
import {keepWall,keepFinish} from './blackpine-stone.js'
import {undergroundHeight as height} from './dungeon-height.js'
import {coverArt,arenaTracks,trainingFixture} from './dungeon-cover.js'
import * as T from 'three'
import {decorateBay,passageBay,trainingLandmark,chamberSites,chamberLandmark} from './dungeon-bays.js'
import {furnishings,gallery,relief,backdrop} from './dungeon-gallery.js'

// Split the union once. Overlapping turning squares must not produce duplicate
// floor faces, seams across a doorway, or railings through the middle of a fight.
export function floorPlan(d,floor){
  const tiles=d.deckTiles.filter(t=>!t.hall&&t.floor===floor)
  const bounds=[...tiles,...d.cover.filter(t=>t.floor===floor)]
  const axis=(key,size)=>[...new Set(bounds.flatMap(t=>[t[key]-t[size]/2,t[key]+t[size]/2]))].sort((a,b)=>a-b)
  const xs=axis('x','w'),zs=axis('z','d'),cells=[],lines=new Map()
  const grid=xs.slice(1).map((x,i)=>zs.slice(1).map((z,j)=>tiles.find(t=>
    Math.abs((x+xs[i])/2-t.x)<t.w/2&&Math.abs((z+zs[j])/2-t.z)<t.d/2)))
  const hall=d.room
  function edge(vertical,side,k,a,b){
    const x=vertical?k:(a+b)/2,z=vertical?(a+b)/2:k
    if(floor===1&&Math.abs(x-hall.x)<=25&&Math.abs(z-hall.z)<=27)return
    const key=[vertical,side,k].join('/')
    let last=lines.get(key)
    if(last&&last.b===a){last.b=b;return}
    const line={vertical,side,k,a,b}
    lines.set(key,line)
    edges.push(line)
  }
  const edges=[]
  for(let i=0;i<grid.length;i++)for(let j=0;j<grid[i].length;j++){
    const tile=grid[i][j]
    if(!tile)continue
    const x=xs[i],z=zs[j],r=xs[i+1],s=zs[j+1]
    cells.push({tile,x,z,r,s})
    for(const sign of [-1,1]){
      if(!grid[i+sign]?.[j])edge(true,sign,sign===1?r:x,z,s)
      if(!grid[i][j+sign])edge(false,sign,sign===1?s:z,x,r)
    }
  }
  return {cells,edges}
}

// Paint into the existing transparent contact-shadow batch. The tapered
// strokes sit below encounter markings and never create collision geometry.
function weatherDeck(d,floor,p,rooms,edges,positions,colors){
  const hazards=d.points.filter(q=>q.floor===floor&&q.kind==='Hazard')
  const soot=new T.Color(p.dark).multiplyScalar(.46)
  const fleck=new T.Color(p.trim).lerp(new T.Color(p.metal),.38)
  let state=(d.index+3)*7919+floor*193
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  function stroke(x,z,angle,length,width,tint,alpha,taper=.22){
    if(hazards.some(q=>(q.x-x)**2+(q.z-z)**2<(7+length/2)**2))return
    const c=Math.cos(angle),s=Math.sin(angle)
    const corner=(u,v)=>{
      const px=x+c*u-s*v,pz=z+s*u+c*v
      positions.push(px,height(px,pz)+.006,pz)
      colors.push(tint.r,tint.g,tint.b,alpha)
    }
    const a=length/2,b=width/2,h=b*taper
    corner(-a,-b);corner(-a,b);corner(a,h)
    corner(-a,-b);corner(a,h);corner(a,-h)
  }
  // Inset paired door marks on the flat room side of each open throat.
  // Merge overlapping approaches before painting. Leave the middle free.
  const tiles=d.deckTiles.filter(t=>t.floor===floor&&!t.hall)
  const angles=[.78,0,.53,.27,0,1.03,.78,0,.4]
  const count=[3,4,3,5,3,4,2,0,5][p.index]
  for(const t of tiles){
    if(Math.min(t.w,t.d)<24||!rooms.some(q=>q.x===t.x&&q.z===t.z))continue
    for(const vertical of [false,true])for(const side of [-1,1]){
      const [u,v,span,depth]=vertical?['z','x','d','w']:['x','z','w','d']
      const wall=t[v]+side*t[depth]/2
      const openings=[]
      for(const other of tiles){
        if(Math.abs(other[v]-wall-side*.25)>=other[depth]/2)continue
        const lo=Math.max(t[u]-t[span]/2,other[u]-other[span]/2)
        const hi=Math.min(t[u]+t[span]/2,other[u]+other[span]/2)
        if(hi>lo)openings.push([lo,hi])
      }
      const runs=[]
      for(const [lo,hi] of openings.sort((a,b)=>a[0]-b[0])){
        const last=runs.at(-1)
        if(last&&lo<=last[1])last[1]=Math.max(last[1],hi)
        else runs.push([lo,hi])
      }
      for(const [lo,hi] of runs){
        if(hi-lo<6||hi-lo>22)continue
        const width=Math.min(4,(hi-lo)*.34)
        for(const s of [-1,1]){
          const mark=(a,b,angle,len,w,color,alpha,taper=1)=>{
            const along=(s<0?lo:hi)-s*a,cross=wall-side*b
            stroke(vertical?cross:along,vertical?along:cross,
              vertical?Math.PI/2-angle:angle,len,w,color,alpha,taper)
          }
          mark(width/2+.18,.93,0,width,1.34,soot,.62)
          // Studs match the emblem count without crossing a battle warning.
          for(let n=0;n<floor;n++)mark(.42+n*.39,1.85,0,.24,.24,fleck,.92)
          for(const b of [.34,1.52])mark(width/2+.18,b,0,width,.096,fleck,.76)
          for(let j=0;j<count;j++){
            const a=.18+width*(j+.5)/count
            const tilt=angles[p.index]*s*side*(j%2?-1:1)
            mark(a,.93,Math.PI/2+tilt,.88,.27,fleck,.78,[2,5,8].includes(p.index)?.08:1)
          }
        }
      }
    }
  }
  // Sloping training approaches have no level kerb. Keep their marks
  // inside the flat central thirteen units of each fighting pocket.
  if(d.index>=4)for(const {vertical,side,k,a,b} of edges){
    const pitch=[0,0,0,0,3.2,5.6,4,0,2.6][d.index]+floor*.21
    const count=Math.ceil((b-a)/pitch),step=(b-a)/count
    if(step<.65)continue
    for(let j=0;j<count;j++){
      const u=a+(j+.5)*step
      const inlay=(offset,len,w,color,alpha)=>{
        const v=k-side*offset
        stroke(vertical?v:u,vertical?u:v,vertical?Math.PI/2:0,len,w,color,alpha,1)
      }
      inlay(1.63,step*.98,.44,soot,.5)
      if(random()>.14)inlay(1.63,step*(.57+random()*.34),.11,fleck,.38)
      if((j+floor)%3===0)inlay(1.98,.33,.24,fleck,.32)
    }
  }
  for(const q of rooms){
    if(!['Pack','Mini-boss','Boss'].includes(q.kind))continue
    const tile=d.deckTiles.find(t=>t.floor===floor&&!t.hall&&
      Math.abs(t.x-q.x)+10<=t.w/2&&Math.abs(t.z-q.z)+10<=t.d/2)
    if(!tile)continue
    const axis=random()*Math.PI,patches=3+Math.floor(random()*4)
    for(let j=0;j<patches;j++){
      const a=axis+j*2.4,r=3.6+random()*3
      const x=q.x+r*Math.cos(a),z=q.z+r*Math.sin(a)
      // Parallel drag marks in the keep, fractured ice, court arcs,
      // scattered ash and short organic fragments in the training rooms.
      const heading=d.index===4?axis:d.index===6?a+Math.PI/2:a+random()
      const size=[1.5,.84,.97,1.1,2.8,2.4,1.7,0,.72][d.index]
      for(let n=0;n<7;n++){
        const dx=random()*2-1,dz=random()*2-1
        const angle=heading+(d.index===5?n%3*.91:d.index===6?dx*.18:random()*.29)
        const length=size*(.3+random()*.75),width=.05+random()*.13
        stroke(x+dx,z+dz,angle,length,width,soot,.35+random()*.26)
        if(n%2===0)stroke(x+dx,z+dz+.07,angle,length*.78,width*.43,fleck,.24)
      }
    }
  }
}

// The floor number is repeated in the brass studs under each house emblem.
// Positive local depth is outside the path, including the inset light source.
function wallEmblem(add,p,floor){
  const {dark,metal,stone,trim,glow,index}=p
  const bar=(color,x,y,w,h,roll=0,v=.19)=>add('box',color,x,y,v,w,h,.12,roll)
  const lens=(x,y,w,h,angle=0)=>add('gem',glow,x,y,.17,w,h,.09,angle)
  add('box',dark,0,1.64,.57,1.88,3.34,.52)
  add('box',stone,0,.27,.56,2.23,.54,.96)
  for(const y of [.61,3.22])bar(metal,0,y,2.02,.14,0,.29)
  for(let i=0;i<floor;i++)bar(trim,(i-(floor-1)/2)*.36,.92,.17,.26)
  switch(index){
    case 0: // The broken orbit of the Rift
      add('ring',metal,0,2.06,.19,.75,.75,.75)
      bar(trim,0,2.06,1.68,.08,.62);lens(0,2.06,.27,.46);break
    case 1: // Open kiln and hot billets
      for(let i=-1;i<=1;i++)bar(glow,i*.38,1.99,.18,1.14-.32*Math.abs(i))
      for(const y of [1.4,2.68])bar(metal,0,y,1.5,.14);break
    case 2: // A sprouting thorn
      bar(metal,0,1.97,.12,1.4)
      for(const side of [-1,1])lens(side*.31,2.02,.22,.62,-side*.73)
      lens(0,2.63,.15,.34);break
    case 3: // Lock wheel
      add('ring',trim,0,2.11,.19,.79,.79,.79)
      for(let j=0;j<4;j++)bar(metal,0,2.11,1.65,.09,j*Math.PI/4)
      lens(0,2.11,.21,.21);break
    case 4: // Portcullis
      for(let i=-1;i<=1;i++){bar(metal,i*.44,2.21,.15,1.21);lens(i*.44,1.55,.13,.25)}
      for(const y of [1.93,2.58])bar(trim,0,y,1.57,.13);break
    case 5: // Cleaved ice
      for(const side of [-1,1])lens(side*.31,2.14,.22,.83,-side*.28)
      bar(trim,0,1.45,1.22,.16);break
    case 6: // A pair of balance pans
      bar(trim,0,2.46,1.62,.12);bar(metal,0,2.1,.12,1.54)
      for(const side of [-1,1]){bar(metal,side*.61,2.15,.07,.64);lens(side*.61,1.78,.31,.13)}
      break
    case 8: // Pressure vent
      for(let i=0;i<3;i++)for(const side of [-1,1])
        bar(i===1?glow:metal,side*.34,1.55+i*.5,.82,.18,-side*.48)
  }
}

export function createDungeonFloor(d,floor,p,surface){
  const root=new T.Group(),{cells,edges}=floorPlan(d,floor)
  root.name=d.name+' / '+(d.floors.find(f=>f.floor===floor)?.title??floor)
  const pos=[],uv=[],tints=[]
  const keep=d.name==='Blackpine Keep'&&keepFinish(floor)
  if(keep)p={...p,...keep}
  const depth=floor-1
  const tint=new T.Color([0xebe4ff,0xffdfbc,0xe1efc6,0xcbe9eb,0xf4e7d3,0xcdeaff,0xefdaff,null,0xffc8a2][d.index])
  const patina=new T.Color(p.metal)
  if(keep)tint.setHex(keep.tint)
  tint.lerp(patina,depth*.054)
  // Keep the central insignia for the end room. Select other parts of the
  // same mirrored stone, timber or ice surface in the smaller chambers.
  const main=d.points.find(q=>q.floor===floor&&q.kind==='Boss')??
    d.points.filter(q=>q.floor===floor&&q.kind==='Pack').at(-1)
  const appearance=new Map()
  for(const tile of d.deckTiles.filter(t=>t.floor===floor)){
    const hall=Math.max(tile.w,tile.d)>Math.min(tile.w,tile.d)*1.7
    const centerpiece=main&&Math.abs(tile.x-main.x)<tile.w/2&&Math.abs(tile.z-main.z)<tile.d/2
    const span=hall?32:Math.max(23,Math.min(62,Math.max(tile.w,tile.d)))
    const pick=Math.abs(Math.round(tile.x*7+tile.z*3+floor))%3
    const off=!hall&&!centerpiece&&[0,1,3,4,5,6].includes(d.index)
    appearance.set(tile,{span:off?span*1.45:span,
      cx:hall&&tile.w<tile.d?.12:off&&pick!==1?0:.5,
      cz:hall&&tile.d<tile.w?.12:off&&pick!==2?0:.5})
  }
  // Shade ramps in the actual tessellated surface. One long shadow quad
  // would span the air between a raised room and the adjoining corridor.
  function rampShade(x,z){
    const reach=2.36
    let distance=reach*reach
    for(const {vertical,side,k,a,b} of edges){
      const u=vertical?z:x,v=vertical?x:z
      const across=(k-v)*side
      if(across<0||across>=reach)continue
      distance=Math.min(distance,across**2+Math.max(a-u,u-b,0)**2)
    }
    return .48+.52*Math.sqrt(distance)/reach
  }
  for(const {tile,x,z,r,s} of cells){
    // Map a whole continuous motif to each room, including the boss dais.
    // Tessellate the sloped aprons on a shared world grid to avoid cracks.
    const step=d.index<4?2:4
    const {span,cx,cz}=appearance.get(tile)
    for(let a=x;a<r;){
      const b=Math.min(r,step===Infinity?r:(Math.floor(a/step)+1)*step)
      for(let c=z;c<s;){
        const e=Math.min(s,step===Infinity?s:(Math.floor(c/step)+1)*step)
        for(const [u,v] of [[a,c],[a,e],[b,e],[a,c],[b,e],[b,c]]){
          pos.push(u,height(u,v),v)
          // Preserve square motifs even in long galleries. Repeat along
          // the length, with a quiet margin in place of a stretched dais.
          // World-space variation remains continuous across the tile seams.
          const pool=.5+.25*Math.sin(u*.23+v*.11)+.25*Math.cos(v*.32-u*.09)
          const light=.79+.34*pool
          const grain=.96+.04*Math.cos(u*.83-v*.31+floor)
          const value=light*grain*(d.index<4?rampShade(u,v):1)*(keep?.88+.10*Math.cos(.27*u+.41*v)+.08*Math.sin(.71*u-.28*v):1)
          tints.push(value*tint.r,value*tint.g,value*tint.b)
          if(keep)uv.push(u/11,-v/11)
          else uv.push(cx+(u-tile.x)/span,cz-(v-tile.z)/span)
        }
        c=e
      }
      a=b
    }
  }
  const deck=new T.BufferGeometry()
  deck.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  deck.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  deck.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  deck.computeVertexNormals()
  const finish=surface.clone()
  const customDeck=keep&&typeof document!=='undefined'&&surface.map?keepDeck(floor):null
  if(customDeck){
    finish.map=finish.bumpMap=finish.emissiveMap=customDeck
    finish.emissiveIntensity=.045
    finish.bumpScale=.085
    finish.color.setHex(0xffffff)
  }
  const blocks=customDeck?keepDeck(floor,true):null
  const ashlar=keep?new T.MeshStandardMaterial({map:blocks,bumpMap:blocks,bumpScale:.125,roughness:.87}):null
  finish.vertexColors=true
  finish.roughness=[.53,.81,.96,.49,.84,.64,.46,null,.92][p.index]+depth*.015
  if(keep&&floor===1)finish.roughness=.42
  if(p.index===5){
    finish.color.setHex(0x91aec9)
    finish.emissiveIntensity=.07
    finish.roughness=.72
  }
  const top=new T.Mesh(deck,finish)
  top.receiveShadow=true
  root.add(top)
  const footings=foundations(root,deck,p,floor)
  const shapes={box:new T.BoxGeometry(),gem:new T.OctahedronGeometry(),rock:new T.DodecahedronGeometry(),
    ring:new T.TorusGeometry(1,.078,5,20),drum:new T.CylinderGeometry(1,1,1,10)}
  if(keep){
    shapes.ashlar=new T.BoxGeometry()
    shapes.dressed=cutStone()
  }
  const lit=new T.MeshBasicMaterial(),solid=new T.MeshStandardMaterial({roughness:.76})
  const stamp=new T.Object3D(),buckets=new Map(),bays=[],templates=furnishings(p)
  let bay
  function instance(kind,color,matrix){
    const key=kind+(color===p.glow?'Lit':'')
    if(!buckets.has(key))buckets.set(key,{geo:shapes[kind],mat:kind==='ashlar'||kind==='dressed'?ashlar:color===p.glow?lit:solid,items:[]})
    buckets.get(key).items.push({matrix,color,bay})
  }
  function place(kind,color,x,y,z,w,h,depth,roll=0,yaw=0,pitch=0,base=height(x,z)){
    stamp.position.set(x,y+base,z)
    stamp.scale.set(w,h,depth)
    stamp.rotation.set(pitch,yaw,roll,'YXZ')
    stamp.updateMatrix()
    instance(kind,color,stamp.matrix.clone())
  }
  const rooms=d.points.filter(q=>q.floor===floor&&!['Portal','Hazard','Cover / station'].includes(q.kind))
  const floorTiles=d.deckTiles.filter(t=>t.floor===floor)
  const {dark,metal,glow,trim}=p
  for(const t of d.cover)if(t.floor===floor){
    bay={x:t.x,z:t.z,dx:0,dz:0,visible:false,cover:true}
    bays.push(bay)
    if(keep)keepCover(place,t)
    if((p.index!==8&&p.index!==4)||t.kind!=='Screen'){
      coverArt(place,p,t)
      continue
    }
    // Keep the original footprint under any section cut away by the camera.
    const base=bay
    const shutters=[-1,0,1].map(offset=>{
      const x=t.x+offset,y=height(x,t.z)
      const bounds=new T.Box3(new T.Vector3(x-.89,y+.34,t.z-1.89),
        new T.Vector3(x+.89,y+4.2,t.z+1.89))
      const panel={...base,bounds}
      bays.push(panel)
      return panel
    })
    place('box',p.dark,t.x,.012,t.z,3,.018,3)
    coverArt((kind,color,x,y,z,...rest)=>{
      bay=shutters[Math.round(x-t.x)+1]
      place(kind,color,x,y,z,...rest)
    },p,t)
  }
  for(const t of d.gates)if(t.floor===floor&&t.id.includes('-training-')){
    bay={x:t.x,z:t.z,dx:0,dz:0,visible:false}
    bays.push(bay)
    trainingFixture(place,p,t)
  }
  for(const q of rooms){
    const boss=q.kind==='Boss',elite=boss||q.kind==='Mini-boss'
    const radius=boss?15:elite?9.8:q.kind==='Pack'?8.8:4.4
    // Keep the complete ring until its nearest edge leaves the wall range.
    bay={x:q.x,z:q.z,dx:0,dz:0,rangeSq:(102+radius)**2,visible:false}
    bays.push(bay)
    if(boss)arenaTracks(place,p,q,[...d.cover,...d.gates.filter(g=>g.name.endsWith(' valve'))].filter(t=>t.floor===floor&&!t.roomCover))
    if(keep)continue
    if(q.kind==='Pack'||elite)relief(place,p,q,boss)
    // Keep the authored compass, wood grain, roots and lava seams exposed.
    if((q.kind==='Pack'||elite)&&![4,6].includes(p.index))continue
    const n=elite?24:12
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a)
      const band=(r,w,len,color,y)=>place('box',color,q.x+s*r,y,q.z+c*r,len,.014,w,0,a)
      band(radius,.36,2*radius*Math.tan(Math.PI/n),dark,.012)
      band(radius,.105,2*radius*Math.tan(Math.PI/n)*.94,metal,.023)
      if(!(i%3)){
        band(radius-.36,.89,.26,trim,.033)
        band(radius-.42,.42,.12,glow,.044)
      }
      if(elite)band(radius-1,.15,2*(radius-1)*Math.tan(Math.PI/n)*.86,trim,.021)
    }
  }
  // A narrow contact shadow grounds the arcade without casting real-time
  // shadows from thousands of ornaments. It follows the same exposed edges.
  const shadowPoints=[],shadowColors=[]
  if(keep)for(const t of d.cover)if(t.floor===floor&&t.kind==='Screen')
    contactSkirt(shadowPoints,shadowColors,t.x,height(t.x,t.z),t.z,1.48,1.48,.62)
  const sites=chamberSites(d,floor,edges)
  const sconces=[],slits=[]
  for(const site of sites){
    const {x,z,dx,dz}=site,yaw=Math.atan2(dx,dz)
    bay={x,z,dx,dz,rangeSq:110**2,visible:false}
    bays.push(bay)
    chamberLandmark((kind,color,l,y,v,w,h,depth,roll)=>{
      place(kind,color,x+dz*l+dx*v,y,z-dx*l+dz*v,w,h,depth,roll,yaw)
    },p,site)
  }
  const destination=d.index<4&&rooms.filter(q=>q.kind==='Pack').at(-1)
  for(const edge of edges){
    const {vertical,side,k,a,b}=edge
    footings.border(edge,floorTiles)
    if(d.index>=4)for(const [u,v] of [[a,0],[b,0],[b,1],[a,0],[b,1],[a,1]]){
      const inset=k-side*v*2.36
      const px=vertical?inset:u,pz=vertical?u:inset
      shadowPoints.push(px,height(px,pz)+.009,pz)
      shadowColors.push(.005,.003,.01,v?0:.52)
    }
    const n=Math.ceil((b-a)/8),w=(b-a)/n
    for(let i=0;i<n;i++){
      const u=a+w*(i+.5),x=vertical?k:u,z=vertical?u:k
      const yaw=vertical?side*Math.PI/2:side===1?0:Math.PI
      const dx=vertical?side:0,dz=vertical?0:side
      // Some passages widen the exposed edge of an arena by half an aisle.
      const nearest=rooms.find(q=>{
        const t=q.kind==='Boss'&&floorTiles.find(t=>t.x===q.x&&t.z===q.z&&t.w>=90)
        return t?Math.abs(q.x-x)<=t.w/2+.01&&Math.abs(q.z-z)<=t.d/2+.01:
          Math.max(Math.abs(q.x-x),Math.abs(q.z-z))<=(q.kind==='Mini-boss'?19:13)+.01
      })
      let sill
      function local(kind,color,l,y,v,width,h,depth,roll=0,pitch=0){
        place(kind,color,x+dz*l+dx*v,y,z-dx*l+dz*v,width,h,depth,roll,yaw,pitch,sill)
      }
      bay={x,z,dx:0,dz:0,visible:false}
      bays.push(bay)
      if(keep){
        const count=Math.ceil(w/1.45)
        for(let j=0;j<count;j++)
          local('box',j%3?p.wet:p.stone,(j+.5)*w/count-w/2,.027,-.14,w/count-.022,.054,.28)
      }
      const seed=Math.abs(Math.round(u*13+k*7+floor*19))
      // Small worn chips, leaf litter, ice scales and slag near the curb.
      if(w>3&&(nearest||seed%3===0)){
        const fleck=[0x9282ae,0x773b27,0xb69d41,0x805a38,0x857764,0xaccfde,0x8c6195,null,0xaf4822][p.index]
        for(let j=0;j<11;j++){
          const along=Math.sin(seed+j*4.26)*w*.39,inset=.71+((seed+j*13)%19)*.099
          const size=.067+((seed+j*7)%6)*.042
          local('rock',j%3?fleck:dark,along,.018,-inset,size,.024,size*.61)
        }
      }
      // Some parallel walks are separated by only one unit. Retain just
      // the low lip wherever a high fixture would enter another lane.
      let clearance=Infinity
      for(const t of floorTiles){
        const along=vertical?Math.abs(t.z-u)-t.d/2:Math.abs(t.x-u)-t.w/2
        const across=vertical?(t.x-k)*side-t.w/2:(t.z-k)*side-t.d/2
        if(along<w/2&&across>0)clearance=Math.min(clearance,across)
      }
      if(clearance<3.7)continue
      // Keep each pier, lintel and lamp on a common footing. The apron can
      // rise several units across one bay. Its foundation cuts with the wall.
      bay={x,z,dx,dz,w,visible:false}
      bays.push(bay)
      sill=height(x,z)
      const low=Math.min(sill,height(x-dz*w/2,z+dx*w/2),height(x+dz*w/2,z-dx*w/2))
      const rise=1.25+sill-low
      local('box',dark,0,-rise/2,1.77,w,rise+.014,3.42)
      if(sill-low>.22){
        local('box',p.stone,0,-.22,.12,w,.26,.2)
        local('box',metal,0,-.061,.12,w,.072,.215)
      }
      if(sites.some(s=>s.dx===dx&&s.dz===dz&&Math.abs(s.u-u)<w/2+5.9&&
        (vertical?s.x:s.z)===k)){
        // Continue the retaining wall through the gaps beside the plinth.
        if(keep){
          // Continue the castle behind a projecting sign. Preserve its front face.
          local('ashlar',0x999b9e,0,2.77,3.21,w,5.54,.38)
          local('box',p.stone,0,5.57,3.17,w,.18,.62)
        }
        local(keep?'ashlar':'box',keep?0xa9a7a0:dark,0,.86,.34,w,1.8,.51)
        local('box',p.stone,0,1.84,.34,w,.16,.62)
        continue
      }
      if(destination&&!vertical&&side===-1&&k===destination.z-13&&a===destination.x-13&&b===destination.x+13&&(i===1||i===2)){
        if(i===1){
          const centered=(kind,color,l,y,v,...args)=>local(kind,color,l-w/2,y,v,...args)
          trainingLandmark(centered,p)
        }
        continue
      }
      if(keep){
        bay.rangeSq=(nearest?95:62)**2
        const masonry=(kind,color,l,y,v,...dims)=>{
          // Dress the exposed coping and pier caps in the same jointed
          // stone as the wall shafts, leaving timber, grilles and light alone.
          const cap=kind==='box'&&dims[0]>.55&&dims[2]>.84&&y>3.9&&dims[1]<.8
          local(cap?'dressed':kind,color,l,y,v,...dims)
          if(kind==='box'&&color===p.glow&&nearest&&w>=4.6&&dims[0]===.09){
            const sx=x+dz*l,sz=z-dx*l
            if(!d.points.some(q=>q.floor===floor&&q.kind==='Hazard'&&Math.hypot(q.x-sx,q.z-sz)<9)){
              const start=shadowColors.length
              slitLight(shadowPoints,shadowColors,sx,height(sx,sz),sz,dx,dz,true)
              slits.push({bay,start,end:shadowColors.length})
            }
          }
          if(kind==='gem'&&color===p.glow)
            sconces.push({bay,x:x+dz*l-dx*.72,z:z-dx*l-dz*.72,y:height(x,z)+y})
        }
        const jamb=floor===1&&(vertical
          ?Math.abs(x-d.room.x)<8&&Math.abs(z-(d.room.z-27))<w/2+.1
          :Math.abs(z-(d.room.z+d.room.eastZ))<8&&Math.abs(x-(d.room.x+25))<w/2+.1)
        keepWall(masonry,p,w,seed,floor,!nearest,jamb)
        if(w>=2.8)for(const sign of [-1,1]){
          const along=sign*(w*.5-.41)
          contactSkirt(shadowPoints,shadowColors,x+dz*along+dx*.48,height(x,z),
            z-dx*along+dz*.48,vertical?.46:.39,vertical?.39:.46,.83)
        }
        continue
      }
      if(nearest&&w>4.5&&i%2===0&&(i===0||seed%3===0))wallEmblem(local,p,floor)
      if(!nearest){
        bay.rangeSq=68**2
        passageBay(local,p,w,seed,i)
      }
      if((nearest||seed%4===0)&&clearance>13&&w>2.5)backdrop(local,p,w,seed)
      if(nearest&&w>=5&&clearance>7&&i%2===1){
        // Apply the deck's seven-unit hazard margin to the entire banner.
        const showStandards=nearest.kind==='Boss'&&[-1,1].every(s=>{
          const l=s*(w/2-.58),u=x+dz*l+dx*3.42,v=z-dx*l+dz*3.42
          return !d.points.some(q=>q.floor===floor&&q.kind==='Hazard'&&(q.x-u)**2+(q.z-v)**2<7.65**2)
        })
        gallery(local,p,w,seed,nearest.kind==='Boss',floor,showStandards)
        stamp.position.set(x+dx*2.74,height(x,z)+.88,z+dz*2.74)
        stamp.rotation.set(0,yaw+Math.PI,0)
        stamp.scale.setScalar(Math.min(1.03,w/6.7))
        stamp.updateMatrix()
        const variant=Math.abs(Math.floor(k)+floor*3+Math.floor(a)+Math.floor(i/2))
        for(const part of templates[variant%templates.length])
          instance(part.kind,part.color,stamp.matrix.clone().multiply(part.matrix))
      }else{
        decorateBay(local,p,w,nearest,i,floor,x,z)
      }
    }
  }
  const lower=footings.finish()
  weatherDeck(d,floor,p,rooms,edges,shadowPoints,shadowColors)
  if(keep)keepInlays(d,floor,shadowPoints,shadowColors)
  const shade=new T.BufferGeometry()
  shade.setAttribute('position',new T.Float32BufferAttribute(shadowPoints,3))
  shade.setAttribute('color',new T.Float32BufferAttribute(shadowColors,4))
  const wash=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true})
  root.add(new T.Mesh(shade,wash))
  for(const b of buckets.values()){
    const mesh=b.mesh=new T.InstancedMesh(b.geo,b.mat,b.items.length)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Keep the same shader variant even when a bucket starts out of range.
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b.items.length*3),3).setUsage(T.DynamicDrawUsage)
    for(const item of b.items)item.tint=new T.Color(item.color)
    root.add(mesh)
  }
  // A constant two-light budget avoids a new WebGL shader on every turn.
  const torches=keep?[0,1].map(()=>{
    const light=new T.PointLight(0xffad59,0,6.4,2)
    root.add(light)
    return light
  }):[]
  const lantern=new T.PointLight(glow,28,14)
  root.add(lantern)
  const sight=new T.Ray(),target=new T.Vector3(),hit=new T.Vector3()
  let heroX,heroZ,eyeX,eyeY,eyeZ,lastBreaks
  return {root,floor,update(cam,h,t,removed){
    // A sphere touching the nearest exposed edge cannot light the far aisle.
    if(heroX!==h.x||heroZ!==h.z){
      lower.update(h.x,h.z)
      let reach=14
      for(const {vertical,k,a,b} of edges){
        const v=vertical?h.x:h.z,u=vertical?h.z:h.x
        if(Math.abs(v-k)>=reach)continue
        reach=Math.min(reach,Math.hypot(v-k,Math.max(0,a-u,u-b)))
      }
      // In Three a distance of zero means unlimited range.
      lantern.distance=Math.max(.01,reach)
      lantern.position.set(h.x,height(h.x,h.z)+4.6,h.z)
    }
    lantern.intensity=(p.index===5?10:25)+Math.sin(t*2.2)*2
    const changes=removed?.map(q=>q.x+','+q.z).join('/')??''
    if(lastBreaks===changes&&heroX===h.x&&heroZ===h.z&&eyeX===cam.position.x&&eyeY===cam.position.y&&eyeZ===cam.position.z)return
    lastBreaks=changes
    let dirty=heroX===undefined
    heroX=h.x;heroZ=h.z;eyeX=cam.position.x;eyeY=cam.position.y;eyeZ=cam.position.z
    target.set(h.x,height(h.x,h.z)+.52,h.z)
    sight.origin.copy(cam.position)
    sight.lookAt(target)
    const reachSq=cam.position.distanceToSquared(target)
    for(const b of bays){
      const rx=b.x-h.x,rz=b.z-h.z
      const outward=(cam.position.x-b.x)*b.dx+(cam.position.z-b.z)*b.dz
      const fallen=b.cover&&removed?.some(q=>q.x===b.x&&q.z===b.z)
      const obscures=b.bounds&&sight.intersectBox(b.bounds,hit)&&
        (b.bounds.containsPoint(cam.position)||cam.position.distanceToSquared(hit)<=reachSq)
      const visible=!fallen&&!obscures&&rx*rx+rz*rz<(b.rangeSq??10000)&&!(outward>0&&rx*b.dx+rz*b.dz>=-.2)
      if(visible!==b.visible){b.visible=visible;dirty=true}
    }
    if(keep){
      let near,second,firstDistance=23**2,secondDistance=23**2
      for(const s of sconces){
        if(!s.bay.visible)continue
        const distance=(s.x-h.x)**2+(s.z-h.z)**2
        if(distance<firstDistance){
          second=near;secondDistance=firstDistance
          near=s;firstDistance=distance
        }else if(distance<secondDistance){second=s;secondDistance=distance}
      }
      for(const [i,s] of [near,second].entries()){
        const lamp=torches[i]
        if(s)lamp.position.set(s.x,s.y,s.z)
        lamp.intensity=s?13:0
      }
    }
    if(!dirty)return
    // Cut each beam with its parent bay. Leave the rest of the wash static.
    if(slits.length){
      const attr=shade.attributes.color
      let lo=Infinity,hi=0
      for(const beam of slits){
        if(beam.visible===beam.bay.visible)continue
        beam.visible=beam.bay.visible
        for(let i=beam.start+3;i<beam.end;i+=4)
          attr.array[i]=beam.visible?shadowColors[i]:0
        lo=Math.min(lo,beam.start)
        hi=Math.max(hi,beam.end)
      }
      if(hi>lo){
        attr.clearUpdateRanges()
        attr.addUpdateRange(lo,hi-lo)
        attr.needsUpdate=true
      }
    }
    for(const {mesh,items} of buckets.values()){
      let i=0
      for(const item of items)if(!item.bay||item.bay.visible){
        mesh.setMatrixAt(i,item.matrix)
        mesh.setColorAt(i++,item.tint)
      }
      mesh.count=i
      mesh.visible=i>0
      if(!i)continue
      for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0,i*attribute.itemSize)
        attribute.needsUpdate=true
      }
    }
  },dispose(){
    root.removeFromParent()
    for(const {mesh} of buckets.values())mesh.dispose()
    for(const geo of Object.values(shapes))geo.dispose()
    blocks?.dispose();ashlar?.dispose()
    customDeck?.dispose()
    if(finish!==surface)finish.dispose()
    lower.dispose()
    deck.dispose();lit.dispose();solid.dispose();shade.dispose();wash.dispose()
  }}
}
