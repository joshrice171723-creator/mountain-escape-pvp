import {mountainRoutes} from './district-exits.js'
import {cloudPaths,cloudCrossings} from './district-cloud.js'

// Preserve the two hiking corridors and cable landings. All bases use finished
// terrain height, so a change to the slope cannot leave hanging supports.
const granite=[0x544f5a,0x736771,0x857983,0x94868a]
const rim=0xc5b6ae,slate=0x353747,brass=0xd78e49,ivory=0xffe1a0
const sides=[-1,1]
const halfWidth=[4,4]

function clearance(x,z){
  let room=Infinity
  for(const [side,path] of cloudPaths.entries()){
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[u,v]=path[i],dx=u-a,dz=v-b
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
      room=Math.min(room,Math.hypot(x-a-t*dx,z-b-t*dz)-halfWidth[side])
    }
  }
  return room
}

// Two overlapping beds follow the local contour. The toe widens downhill.
// Each closed pentagonal bed costs 16 triangles in the existing district batch.
function strata(triangle,x,y,z,dx,dz,r,h,i){
  const length=Math.hypot(dx,dz),nx=-dx/length,nz=-dz/length
  const foot=Math.max(0,Math.min(1,(34-y)/17))
  const seam=.08*Math.sin(x*.41+z*.23)
  const face=granite[1+(i%2)],cap=y>67&&i%3===0?0xcbd7e4:granite[3]
  function bed(bottom,top,width,offset,shift,color,lid){
    function ring(level,taper){
      return [[-.9,-.43],[.65,-.56],[1,.16],[.31,.64],[-.76,.48]].map(([u,v])=>{
        const across=(u*width*taper+shift)*r,out=(v*taper+offset)*r
        return [x+nz*across+nx*out,y+h*(level+u*seam-.09*v),z-nx*across+nz*out]
      })
    }
    const b=ring(bottom,1),t=ring(top,.8)
    for(let j=0;j<5;j++){
      const k=(j+1)%5
      const tint=j===3?granite[0]:color
      triangle(b[j],t[j],t[k],tint)
      triangle(b[j],t[k],b[k],tint)
      if(j>0&&j<4){
        triangle(t[0],t[k],t[j],lid)
        triangle(b[0],b[j],b[k],granite[0])
      }
    }
  }
  bed(-1,.18,1.08,.19+.08*foot,0,foot>.5?0x635961:granite[0],face)
  bed(-.13,.89-.39*foot,.84,-.04,seam*2,face,cap)
}

// On a sheer face, sink the entire perimeter into the surveyed cliff.
// A broken central ridge projects downslope, with no horizontal pillar cap.
function cliffSeam(kit,x,y,z,dx,dz,r,h){
  const len=Math.hypot(dx,dz),nx=-dx/len,nz=-dz/len
  // Keep the exposed band broad even on a near-vertical cliff. A fixed
  // horizontal sample there stretches into a long pointed dark shard.
  const across=Math.min(1,3.1/len)
  const point=(u,v,lift)=>[x+r*(nz*u+nx*v*across),y+lift,z+r*(nz*v*across-nx*u)]
  const rim=[]
  for(const [u,v] of [[-1,.04],[-.64,-.28],[.18,-.42],[.94,-.14],[.67,.24],[-.33,.43]]){
    const p=point(u,v,0)
    p[1]=kit.ground(p[0],p[2])-.55
    if(!Number.isFinite(p[1])||Math.abs(p[1]-y)>Math.min(2.5*r,h*3.5))return
    rim.push(p)
  }
  const crest=point(.12,.25,.16*h)
  if(kit.ground(crest[0],crest[2])>crest[1]-.25)return
  const tones=y<52?[0x794e3d,0x91634d,0x90624c,0x734938,0x623f35,0x714637]:
    [0x625759,0x877673,0x80706c,0x635558,0x50464a,0x584a48]
  const left=point(-.48,.18,.13*h),right=point(.45,.18,.09*h)
  for(let j=0;j<6;j++){
    const apex=j===0||j===5?left:j===2||j===3?right:crest
    kit.triangle(rim[j],apex,rim[(j+1)%6],tones[j])
  }
  kit.triangle(rim[1],left,crest,tones[1])
  kit.triangle(rim[2],crest,right,tones[2])
  kit.triangle(rim[4],right,crest,tones[3])
  kit.triangle(rim[5],crest,left,tones[5])
}

export function buildCloudArt(kit){
  const {ground,rock}=kit
  const occupied=[]
  const ropes=cloudCrossings.map(c=>segments([c.from,c.to]))
  for(const route of cloudCrossings)crossing(kit,route)
  for(const route of mountainRoutes){
    ropes.push(segments(route.travel_XZY))
    exitLine(kit,route)
  }
  function base(x,z,r){
    if(ropes.some(c=>distanceTo(c,x,z)<1.35+r))return
    if(clearance(x,z)<r+.18||occupied.some(p=>Math.hypot(x-p.x,z-p.z)<r+p.r+.2))return
    const samples=[[0,0],[r,0],[-r,0],[0,r],[0,-r]].map(([a,b])=>ground(x+a,z+b))
    if(!samples.every(Number.isFinite))return
    const low=Math.min(...samples),high=Math.max(...samples)
    return {x,z,r,low,high,y:samples[0]}
  }
  // Keep the approach cairns on level shoulders.
  function shoulder(path,i,side,width,r){
    const [x,z]=path[i],[a,b]=path[i?i-1:1]
    const yaw=Math.atan2(i?x-a:a-x,i?z-b:b-z)
    let chosen,score=Infinity
    for(const d of [width+r+.38,width+r+.9,width+r+1.65,width+r+2.4]){
      for(const offset of [0,.32,-.32,.65,-.65]){
        const angle=yaw+offset
        const p=base(x+side*d*Math.cos(angle),z-side*d*Math.sin(angle),r)
        if(!p)continue
        const cost=p.high-p.low+.42*d+Math.abs(offset)
        if(cost<score){chosen=p;score=cost}
      }
    }
    if(chosen)occupied.push(chosen)
    return chosen
  }

  function cairn({x,z,low,high}){
    const depth=high-low+.38
    rock(x,high-depth*.5,z,.68,depth*.5+.19,.61,granite[0])
    for(const [j,[r,y,h]] of [[.56,.16,.24],[.45,.47,.21],[.33,.72,.15],[.21,.94,.16]].entries()){
      rock(x+.055*Math.sin(j*4),high+y,z+.05*Math.cos(j*3),r,h,r*.87,j===3?rim:granite[j])
    }
  }

  for(const [index,path] of cloudPaths.entries()){
    const width=halfWidth[index]
    for(const k of sides){
      const p=shoulder(path,0,k,width,.72)
      if(p)cairn(p)
    }
  }

  // Broken granite ribs belong to the steep walls. Keep the play surface clear.
  let seed=7163
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let i=0;i<3100;i++){
    const x=141+random()*100,z=-955+random()*151,y=ground(x,z)
    if(y<17||clearance(x,z)<2.5||ropes.some(c=>distanceTo(c,x,z)<2))continue
    const dx=ground(x+.7,z)-ground(x-.7,z),dz=ground(x,z+.7)-ground(x,z-.7)
    const slope=Math.hypot(dx,dz)/1.4
    if(slope>1.8){
      const r=.55+random()*1.05,h=r*(1.25+random()*1.65)
      if(slope>2.6||y<40){
        if(ropes.every(c=>distanceTo(c,x,z)>1.35+1.31*r))cliffSeam(kit,x,y,z,dx,dz,r,h)
        continue
      }
      if(i%4!==0&&ropes.every(c=>distanceTo(c,x,z)>1.35+1.31*r)){
        strata(kit.triangle,x,y,z,dx,dz,r,h,i)
        continue
      }
      rock(x,y-.16,z,r,h,r*.83,granite[i%4])
      if(y>67&&i%3===0)rock(x,y+h*.76,z,r*.74,h*.24,r*.65,0xcbd7e4)
    }else if(slope<.48&&random()<.35){
      for(let k=0;k<5;k++){
        const a=x+random()*1.4,b=z+random()*1.4,r=.06+.14*random()
        rock(a,ground(a,b),b,r,r*.55,r*.78,granite[(i+k)%4])
      }
    }
  }
  // Small angular outcrops and scree on the outer shoulders. Keep the
  // summit itself, both tread widths and the turn clear of loose rock.
  for(const [index,path] of cloudPaths.entries()){
    for(let i=1;i<path.length-2;i++){
      const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
      const phase=i*13.23+index*5.1
      for(let d=2.1+.7*Math.sin(phase);d<len;d+=8.4){
        const sign=Math.sin(phase+d*2)>0?1:-1
        const offset=sign*(halfWidth[index]+1.48+.49*Math.cos(phase+d))
        const a=x+(dx*d+dz*offset)/len,b=z+(dz*d-dx*offset)/len
        const r=.45+.31*Math.abs(Math.sin(d+phase))
        const p=base(a,b,r)
        if(!p||p.high-p.low>1.5)continue
        occupied.push(p)
        const h=.43*r+.38*(p.high-p.low)
        rock(a,p.y-.12,b,r,h,r*.86,granite[i%4])
        for(const k of sides){
          const scale=r*(k===1?.36:.23)
          const q=base(a+k*dx*(r+.58)/len,b+k*dz*(r+.58)/len,scale)
          if(q)rock(q.x,q.y-.035,q.z,scale,scale*.67,scale*.8,granite[(i+1)%4])
        }
      }
    }
  }
}

function segments(line){
  return line.slice(1).map(([u,v],i)=>{
    const [x,z]=line[i],dx=u-x,dz=v-z
    return {x,z,u,v,dx,dz,inv:1/(dx*dx+dz*dz||1)}
  })
}

function distanceTo(channel,x,z){
  let best=Infinity
  for(const s of channel){
    const a=x-s.x,b=z-s.z
    const t=Math.max(0,Math.min(1,(a*s.dx+b*s.dz)*s.inv))
    best=Math.min(best,(a-t*s.dx)**2+(b-t*s.dz)**2)
  }
  return Math.sqrt(best)
}

// Taut twin lines follow the surveyed high points across each ravine.
function crossing({ground,beam,rock,triangle},route){
  const [x,z]=route.from,[u,v]=route.to,span=Math.hypot(u-x,v-z)
  const dx=(u-x)/span,dz=(v-z)/span
  const at=([a,b,y],side,lift)=>[a-side*dz,y+lift,b+side*dx]
  const points=route.travel_XZY
  const steel=0x373947,rope=0xf2bc68
  for(const side of sides){
    for(const p of [points[0],points.at(-1)]){
      const [a,h,b]=at(p,side*.69,0),y=ground(a,b)
      const top=Math.max(h,y)+1.31
      rock(a,y-.04,b,.38,.39,.36,slate)
      beam([a,y-.24,b],[a,top,b],.125,steel)
      for(const lift of [.16,.95,1.17]){
        const level=Math.max(y,h)+lift
        beam([a,level-.06,b],[a,level+.06,b],.15,brass)
      }
      rock(a,top,b,.17,.2,.17,ivory)
      beam([a,top-.2,b],at(p,side*.52,.98),.069,rope)
      beam([a,y+.13,b],at(p,side*.52,.08),.072,steel)
      beam(at(p,side*.52,.08),at(p,0,.045),.052,brass)
    }
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      beam(at(a,side*.52,.08),at(b,side*.52,.08),.052,steel)
      beam(at(a,side*.52,.98),at(b,side*.52,.98),.042,rope)
    }
  }
  // One continuous footrope between the two handlines. Lash the three
  // lines together at intervals without building a timber deck.
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    beam(at(a,0,.045),at(b,0,.045),.079,rope)
  }
  let step=.32
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    while(step<len){
      const p=a.map((n,j)=>n+(b[j]-n)*step/len)
      for(const s of sides){
        beam(at(p,0,.045),at(p,s*.52,.08),.028,rope)
        beam(at(p,s*.52,.08),at(p,s*.52,.98),.028,rope)
      }
      step+=1.86
    }
    step-=len
  }
  // A full arrow, aligned to the actual outbound heading on the near bank.
  function mark(d,s){
    const a=x+d*dx-s*dz,b=z+d*dz+s*dx
    return [a,ground(a,b)+.079,b]
  }
  const arrow=0xffc14c
  for(const side of sides){
    triangle(mark(.22,0),mark(-.49,side*.5),mark(-.49,0),arrow)
    triangle(mark(-.49,0),mark(-.49,side*.16),mark(-1.22,side*.16),arrow)
    triangle(mark(-.49,0),mark(-1.22,side*.16),mark(-1.22,0),arrow)
  }
}

// The same destination color appears on both banks. The outbound end has
// a directional chevron. The receiving bank has a split stone bullseye.
const colors={'South shelf':0xc889ff,'High Scar':0xff683b,'Cold Barrow':0x5ae2ff}
function exitLine({ground,beam,rock,triangle,flag},route){
  const points=route.travel_XZY,zip=route.kind==='zipline'
  const color=colors[route.destination]??({60:0xff683b,65:0x5ae2ff,70:0xc889ff})[route.level]??ivory
  const lift=zip?2.2:.045
  const cable=([x,z,y])=>[x,y+lift,z]
  // Split long spans so each section is culled with the nearby terrain.
  for(let i=1;i<points.length;i++){
    const a=cable(points[i-1]),b=cable(points[i])
    const count=Math.ceil(Math.hypot(...b.map((n,j)=>n-a[j]))/8)
    let last=a
    for(let k=1;k<=count;k++){
      const next=a.map((n,j)=>n+(b[j]-n)*k/count)
      beam(last,next,zip?.064:.082,zip?0x9ca4ae:0xe8bd76)
      last=next
    }
  }
  for(const end of [false,true]){
    const point=end?points.at(-1):points[0]
    const [x,z]=point,[u,v]=end?points.at(-2):points[1]
    const length=Math.hypot(u-x,v-z)||1,dx=(u-x)/length,dz=(v-z)/length
    const at=(d,w,h=0)=>{
      const a=x+d*dx-w*dz,b=z+d*dz+w*dx
      return [a,ground(a,b)+h,b]
    }
    const pin=cable(point)
    for(const sign of sides){
      const foot=at(0,sign*1.28,-.34)
      const top=[foot[0],Math.max(foot[1]+1.45,pin[1]+.33),foot[2]]
      rock(...at(0,sign*1.28),.49,.44,.48,granite[0])
      beam(foot,top,.135,slate)
      const socket=[top[0],top[1]-.19,top[2]]
      const brace=at(-.78,sign*1.73,-.16)
      rock(...at(-.78,sign*1.73),.32,.26,.35,granite[2])
      beam(brace,socket,.068,slate)
      beam(socket,pin,zip?.092:.055,zip?slate:brass)
      for(const drop of [.09,.29,.38]){
        beam([top[0],top[1]-drop,top[2]],[top[0],top[1]-drop-.065,top[2]],.16,drop===.29?color:brass)
      }
      rock(...top,.17,.21,.17,color)
    }
    const pole=at(-.38,end?-2.14:2.14,-.16)
    flag(...pole,zip?3.85:3.12,color)
    if(zip){
      // Hinged pulley with a short suspended grip at the launch station.
      rock(...pin,.19,.19,.19,brass)
      if(!end){
        const hinge=[pin[0],pin[1]-.43,pin[2]]
        beam(pin,hinge,.045,slate)
        beam([hinge[0]-.39*dz,hinge[1],hinge[2]+.39*dx],
          [hinge[0]+.39*dz,hinge[1],hinge[2]-.39*dx],.064,brass)
      }
    }else{
      rock(...at(0,0,-.035),.26,.17,.26,brass)
    }
    if(end){
      const ring=(i,r)=>at(-.92+r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6),.057)
      for(let i=0;i<12;i++){
        const a=ring(i,.61),b=ring(i+1,.61),c=ring(i+1,.37),d=ring(i,.37)
        triangle(a,b,c,i%3?color:brass)
        triangle(a,c,d,i%3?color:brass)
      }
    }else for(const sign of sides){
      for(const d of [-.37,-1.03]){
        const a=at(d,0,.063),b=at(d-.5,.58*sign,.063),c=at(d-.72,.58*sign,.063),e=at(d-.22,0,.063)
        triangle(a,b,c,color)
        triangle(a,c,e,color)
      }
    }
  }
}
