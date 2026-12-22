import * as T from 'three'
import {entryProps} from './entry-props.js'

// Reuse the actual entrance workshop props as local, instanced templates.
// The entrance plinths are replaced by the gallery's own stepped foundation.
export function furnishings(p){
  const root=new T.Group()
  entryProps(root,T,{...p,cover:[]})
  const kinds={BoxGeometry:'box',CylinderGeometry:'drum',ConeGeometry:'gem',OctahedronGeometry:'gem',
    DodecahedronGeometry:'rock',IcosahedronGeometry:'rock',TorusGeometry:'ring'}
  return root.children.map(group=>{
    group.position.set(0,0,0);group.rotation.set(0,0,0)
    group.updateMatrixWorld(true)
    const parts=[]
    for(const section of group.children.slice(3))section.traverse(o=>{
      if(!o.isMesh)return
      const kind=kinds[o.geometry.type]
      if(!kind)return
      const matrix=o.matrixWorld.clone()
      if(o.geometry.type==='ConeGeometry')matrix.scale(new T.Vector3(1,.5,1))
      parts.push({kind,color:o.material.color.getHex(),matrix})
    })
    return parts
  })
}

// The crest sits on the rear lintel, inside the existing gallery clearance.
// A taller version marks the boss hall. Upper floors add courses of masonry.
function crest(add,p,w,h,elite,floor){
  const {index,trim,metal,stone,dark}=p
  const scale=Math.min(w/6,elite?1.18:.86)
  const part=(kind,c,x,y,a,b,d,angle=0,z=4.22)=>
    add(kind,c,x*scale,h+y*scale,z,a*scale,b*scale,d,angle)
  const bar=(...args)=>part('box',...args)
  const shard=(...args)=>part('gem',...args)
  bar(dark,0,-.18,4.26,.66,1.1)
  for(let i=1;i<floor;i++)bar(i%2?metal:trim,0,-.16-i*.22,4.4-i*.29,.13,1.19)
  if(index===0||index===3||index===6){
    // An armillary sphere, a geared flywheel, or the face of a court clock.
    part('ring',metal,0,1.33,1.44,1.44,.82)
    if(index===0){
      part('ring',trim,0,1.33,.65,1.69,.64,-.63)
      shard(trim,0,1.33,.35,.76,.35)
    }else{
      const teeth=index===3?10:4
      for(let i=0;i<teeth;i++){
        const a=i*2*Math.PI/teeth
        bar(trim,1.43*Math.sin(a),1.33+1.43*Math.cos(a),.28,.48,.52,-a)
      }
      if(index===3){
        for(let i=0;i<3;i++)bar(stone,0,1.33,.18,2.7,.31,i*Math.PI/3)
      }else{
        bar(trim,.39,1.61,.13,1.05,.26,-.95)
        bar(trim,-.16,1.84,.16,1.16,.24,.31)
      }
      shard(metal,0,1.33,.32,.32,.43)
    }
  }else if(index===1){
    for(let i=-1;i<=1;i++){
      const rise=i?1.67:2.79
      bar(stone,i*1.27,rise/2,.88,rise,.87)
      bar(metal,i*1.27,rise,1.09,.33,1.08)
      for(const side of [-1,1])bar(dark,i*1.27+side*.17,rise-.58,.13,.66,.1,0,3.76)
    }
  }else if(index===4){
    for(const side of [-1,1]){
      bar(metal,side*.72,1.05,.18,3.6,.23,-side*.63)
      shard(trim,side*1.91,2.68,.33,.78,.27,-side*.63)
    }
    shard(0x812732,0,.94,1.06,1.43,.43,0,3.84)
    shard(metal,0,.95,.38,.72,.28,0,3.51)
  }else if([2,5,8].includes(index)){
    for(const side of [-1,1]){
      if(index===2){
        bar(0x543625,side*.74,.93,.43,2.79,.58,-side*.69)
        part('rock',0x658040,side*1.51,1.94,.92,.61,.84,side*.45)
        part('rock',0x344c31,side*.65,2.37,.81,1.14,.82,-side*.33)
      }else{
        shard(index===5?trim:dark,side*1.41,1.12,.51,2.05,.68,-side*.29)
        shard(index===5?stone:0xa14220,side*.63,.76,.29,1.29,.34,side*.26)
      }
    }
    if(index!==2)shard(index===5?metal:dark,0,1.28,.55,2.43,.72)
  }
}

export function gallery(add,p,w,seed,elite,floor=1,showStandards=false){
  const {metal,glow,stone,dark,trim}=p
  const box=(...a)=>add('box',...a),post=(...a)=>add('drum',...a)
  // High rear arcade. Each bay faces the fighting floor across a low railing.
  const h=(elite?9.7:7.8)+(seed%3)*.52
  box(dark,0,0,2.94,w,1.52,5.76)
  for(let j=0;j<3;j++)box(j===1?metal:stone,0,.29+j*.23,2.76+j*.19,w-.04,.22,5.44-j*.38)
  // Recessed enamel panels on the lowest riser. The narrow brass dividers
  // carry the same district colour as the crest above the gallery.
  const enamel=[0x423570,0x843226,0x35533b,0x295369,0x703532,0x527e9d,0x622959,0,0x8b4023][p.index]
  for(const s of [-1,1]){
    box(enamel,s*w*.25,.286,.029,w*.44,.17,.038)
    box(trim,s*w*.25,.286,.003,.116,.116,.035,Math.PI/4)
  }
  for(let j=0;j<4;j++)box(j%2?stone:dark,0,1.65+j*1.76,5.3,w-.025,1.74,1.12)
  for(const s of [-1,1]){
    const l=s*(w/2-.5)
    post(dark,l,h*.48,4.35,.56,h*.96)
    for(const y of [.96,1.44,h-1.4,h-.87]){
      post(y===1.44?metal:trim,l,y,4.35,.7,.26)
      post(dark,l,y+.22,4.35,.57,.16)
    }
    if([0,6].includes(p.index)){
      for(let j=0;j<5;j++){
        const a=(j+.5)*Math.PI/10
        box(j%2?stone:trim,l*Math.cos(a),h-2.6+2.5*Math.sin(a),4.3,.96,.56,1.19,s*(a-Math.PI/2))
      }
    }else if([1,3,4].includes(p.index)){
      for(const y of [h-1.48,h-.81])box(y<h-1?metal:stone,s*w*.25,y,4.27,w*.5,.48,1.35)
      for(let j=0;j<3;j++)box(stone,s*w*(j+.5)/6,h-.23,4.27,w*.11,.75,1.21)
    }else{
      box(stone,l*.53,h-.93,4.32,w*.58,.68,1.16,s*-.54)
      box(metal,l*.53,h-1.34,4.31,w*.58,.12,1.2,s*-.54)
    }
    const u=s*(w/2-.61)
    post(dark,u,1.37,.62,.36,2.74)
    for(const y of [.34,1.81,2.65])post(metal,u,y,.62,.45,.15)
    post(stone,u,2.8,.62,.49,.18)
    add('gem',glow,u,3.26,.62,.23,.58,.23,-.11*s)
    for(const y of [.57,1.32])box(metal,s*w*.195,y,.47,w*.4,.095,.11)
  }
  for(let j=-2;j<=2;j++)box(dark,j*w*.14,.92,.47,.11,.91,.13)
  box(trim,0,1.49,.48,w-.88,.14,.22)
  // Twin suspended standards frame the end chamber. Keep them behind
  // the display and above the playable sight line.
  if(showStandards)for(const s of [-1,1]){
    const x=s*(w/2-.58)
    box(metal,x,h-1.86,3.42,1.08,.12,.18)
    box(enamel,x,h-3.24,3.41,.86,2.7,.095)
    for(const edge of [-1,1])box(trim,x+edge*.37,h-3.24,3.34,.045,2.7,.046)
    box(trim,x,h-3.61,3.33,.42,.42,.06,Math.PI/4)
    box(dark,x,h-3.61,3.28,.23,.23,.06,Math.PI/4)
  }
  if(elite||(floor>1&&seed%3===0))crest(add,p,w,h,elite,floor)
  if([2,5,8].includes(p.index)){
    for(let j=-3;j<=3;j++){
      const y=h-.7-Math.abs(j)*.38
      if(p.index===2){
        add('rock',j%2?0x344c31:0x658040,j*.83,y,4.2,1.15,1.44,1.12)
        add('gem',glow,j*.83,y-1.41,3.68,.15,.38,.14)
      }else if(p.index===5){
        add('gem',j%2?trim:stone,j*.82,y,4.03,.52,1.45+(j+4)%3,.71,j*.13)
        add('gem',glow,j*.82,y-.27,3.51,.12,1.32,.19)
      }else{
        add('gem',dark,j*.91,y,4.11,.83,2.46,.84,-j*.23)
        add('gem',glow,j*.91,y,3.42,.11,1.76,.16,-j*.23)
      }
    }
    return
  }
  const banner=[0x3d3264,0x82372c,0x3e5a36,0x2d5c6a,0x782936,0x376583,0x652e64,null,0x862e24][p.index]
  box(banner,0,h-3.18,4.54,2.34,5.14,.12)
  for(const s of [-1,1]){
    box(metal,s*1.08,h-3.18,4.44,.089,5.07,.11)
    box(trim,s*.42,h-2.82,4.4,.15,1.23,.15,-s*.74)
  }
  add('gem',glow,0,h-2.03,4.33,.24,.46,.12)
  // Broken towers seen beyond the arches, varying in height along the ridge.
  for(const s of [-1,1]){
    const top=h+(seed+(s>0?1:0))%4
    box(dark,s*w*.28,top*.5,6.17,w*.43,top,1.06)
    for(const y of [top-1,top-.32])box(stone,s*w*.28,y,6.17,w*.46,.25,1.39)
  }
}

export function relief(place,p,q,boss){
  const {index,dark,trim,metal,glow,stone}=p
  const r=boss?5.9:q.kind==='Mini-boss'?4.8:3.65
  const at=(kind,c,x,y,z,...args)=>place(kind,c,q.x+x,y,q.z+z,...args)
  const disk=(c,y,size)=>at('drum',c,0,y,0,r*size,.012,r*size)
  const bar=(c,x,z,w,d,y,a=0)=>at('box',c,x*r,y,z*r,w*r,.012,d*r,0,a)
  function spoke(c,a,range,w,len,y,twist=0){
    bar(c,Math.sin(a)*range,Math.cos(a)*range,w,len,y,a+twist)
  }
  const radial=(n,fn)=>{for(let j=0;j<n;j++)fn(j*2*Math.PI/n,j)}
  const sides=[-1,1]
  // Flush brass corner studs count the floor without adding a target ring.
  if(q.floor>1)for(const side of sides)for(const end of sides){
    for(let i=0;i<q.floor;i++)bar(metal,side*(1.16+i*.105),end*.94,.061,.13,.032,side*end*.4)
  }
  switch(index){
    case 0: // Constellation sighting dial. The star field remains visible.
      radial(24,(a,j)=>{
        spoke(j%3?metal:trim,a,.89,.028,j%3?.09:.28,.024)
        if(j%3===0)spoke(glow,a,.66,.06,.06,.04,.785)
      })
      for(const s of sides)bar(trim,0,0,.024,1.38,.021,s*.785)
      disk(dark,.037,.28);disk(metal,.051,.23);disk(glow,.063,.12)
      break
    case 1: // A recessed ember bed under a cross-braced iron grate.
      bar(metal,0,0,1.92,1.53,.018);bar(dark,0,0,1.81,1.43,.032)
      for(let i=-4;i<=4;i++){
        bar(0x97391c,i*.185,0,.11,1.29,.044)
        bar(glow,i*.185,.1*Math.sin(i),.037,.38+.34*Math.cos(i*4),.058)
      }
      for(const s of sides)bar(0x534039,0,0,.104,2.17,.073,s*.92)
      break
    case 2: // A fallen bough scattered with broad leaves and pale seed husks.
      for(let j=0;j<10;j++){
        const x=(j-5)*.23,z=Math.sin(x*2.4)*.21
        bar(0x533920,x,z,.31,.064,.021,-Math.cos(x*2.4)*.49)
        const s=j%2?1:-1
        at('rock',j%3?0x678338:0xc8a74d,x*r,.041,z*r+s*.64,.32,.045,.78,0,s*.65)
        at('gem',trim,x*r+.27,.057,z*r+s*1.13,.12,.044,.19)
      }
      break
    case 3: // A large brass drive gear set flush with the mill planks.
      disk(dark,.02,.9);disk(metal,.034,.85);disk(0x4c3327,.048,.71)
      radial(18,(a,j)=>{
        spoke(metal,a,.91,.13,.25,.035)
        if(j%3===0)spoke(trim,a,.44,.11,.61,.064)
      })
      disk(metal,.076,.24);disk(dark,.09,.13)
      break
    case 4: // Crossed steel blades on a split regimental carpet.
      for(const s of sides){
        bar(dark,s*.45,0,.896,2.53,.021)
        bar(0x812732,s*.42,0,.79,2.41,.034)
        bar(metal,s*.81,0,.04,2.33,.047)
        const a=s*.67
        spoke(trim,a,-.18,.105,1.53,.062)
        spoke(metal,a,.57,.56,.09,.076)
        spoke(0x43272a,a,.76,.095,.31,.087)
        spoke(metal,a,.94,.15,.15,.096,.785)
      }
      break
    case 5: // Dark blue fissure framing the pale boss. Keep its center quiet.
      disk(0x163651,.018,1.07);disk(0x365876,.03,1);disk(0x11273c,.042,.94)
      radial(6,a=>{
        spoke(0x74a5b4,a,.76,.031,.48,.059)
        for(const s of sides)spoke(0x74a5b4,a+s*.11,.79,.027,.24,.062,s*.8)
        spoke(glow,a,.99,.035,.078,.076)
      })
      break
    case 6: // Brass pendulum and clock ticks, following the courthouse dial.
      radial(12,(a,j)=>{
        spoke(dark,a,.84,.13,.28,.02)
        spoke(j%3?metal:trim,a,.84,.051,.19,.038)
      })
      for(const a of [-.83,1.72]){
        spoke(dark,a,.32,.118,.85,.048)
        spoke(metal,a,.32,.046,.8,.06)
      }
      disk(metal,.072,.17);disk(dark,.086,.106)
      break
    case 8: // Jagged obsidian seams radiate from the quenched lava core.
      radial(9,(a,j)=>{
        const length=.55+(j*7%5)*.13
        spoke(dark,a,length/2,.13,length,.021)
        spoke(j%2?metal:glow,a,length/2,.027,length*.93,.037)
        spoke(0xa14220,a+.09,length,.04,.34,.04,.72)
      })
      disk(0x281b22,.054,.38)
      break
  }
}

// The second row sits outside the movement mesh. A continuous silhouette
// behind the brighter arcade gives the openings a sense of distance.
export function backdrop(add,p,w,seed){
  const {index,dark,stone,metal}=p,h=7+seed%6
  const night=[0x211a39,0x35252a,0x162c29,0x192c34,0x24212c,0x122842,0x251832,null,0x311b22][index]
  for(const s of [-1,1]){
    const x=s*w*.247,height=h+(s>0?seed%4:0)
    if([2,5,8].includes(index)){
      add('rock',night,x,1,9.1,w*.315,height*.77,2.45)
      add(index===2?'rock':'gem',dark,x,height*.64,10.8,w*.27,height*.56,1.91,s*.087)
      if(index===2)add('rock',0x243e35,x,height*.92,10.5,w*.29,2.31,2.1)
    }else{
      add('box',night,x,height*.42,10.9,w*.5,height*1.2,2.3)
      for(const y of [height*.62,height*.97])add('box',dark,x,y,10.73,w*.51,.44,2.97)
      for(const side of [-1,1]){
        const u=x+side*w*.109
        add('box',dark,u,height*.75,9.69,.46,2.2,.16)
        add('box',index===1?metal:stone,u,height*.75,9.59,.12,1.71,.07)
      }
    }
  }
}
