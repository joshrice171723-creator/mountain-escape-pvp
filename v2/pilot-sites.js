import {buildBalanceLog} from './pond-log.js'
import {addPilotTrim} from './pilot-trim.js'
import * as T from 'three'
import data from './pilot-data.json' with {type:'json'}
import {pilotGround,pilotLanes} from './pilot-ground.js'

// All authored coordinates are X,Z,Y. Only the render boundary uses Three.js X,Y,Z.
export function addPilotSites(scene){
 const g=data.districts[5].survey,j=g.construction
 const V=(x,y,z)=>new T.Vector3(x,y,z),xyz=([x,z,y])=>V(x,y,z)
 const up=V(0,1,0),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide})
 const pick=[],buckets=new Map(),cube=new T.BoxGeometry().toNonIndexed(),stone=new T.DodecahedronGeometry(1),post=new T.CylinderGeometry(1,1,1,8).toNonIndexed()
 let seed=224995
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const choose=a=>a[Math.floor(rand()*a.length)]
 const ash=[0x988378,0x796d71,0xab9380,0x736971,0x9f8f83],plank=[0xb57a46,0xc48d56,0x965f3a,0xb37d4a],iron=0x463738,rope=0xcd9b56
 let section='detail'
 const shell=new Map()
 function batch(p,id=section){
  const key=id+':'+Math.floor(p.x/56)+':'+Math.floor(p.z/56)
  if(!buckets.has(key))buckets.set(key,{p:[],c:[],id})
  return buckets.get(key)
 }
 const tint=new T.Color(),vec=new T.Vector3(),matrix=new T.Matrix4()
 function shape(geo,p,size,color,rotation,id){
  const b=batch(p,id),pos=geo.attributes.position
  matrix.compose(p,rotation||new T.Quaternion(),size)
  tint.setHex(color)
  for(let k=0;k<pos.count;k++){
   vec.fromBufferAttribute(pos,k).applyMatrix4(matrix)
   b.p.push(vec.x,vec.y,vec.z);b.c.push(tint.r,tint.g,tint.b)
  }
 }
 const rot=(a,b,c)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,c))
 const box=(p,w,h,d,c,r,id)=>shape(cube,p,V(w,h,d),c,r,id)
 const rock=(p,w,h,d,c)=>shape(stone,p,V(w,h,d),c,rot(rand()*.26,rand()*3,.24*rand()))
 function rod(a,b,r,c,round=true){
  const delta=b.clone().sub(a),n=delta.length()
  if(n<.001)return
  shape(round?post:cube,a.clone().lerp(b,.5),V(r,n,r),c,new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
 }
 function quad(a,b,c,d,color,id){
  const t=batch(a,id);tint.setHex(color)
  for(const p of [a,b,c,c,b,d]){t.p.push(p.x,p.y,p.z);t.c.push(tint.r,tint.g,tint.b)}
 }
 // Use one continuous catenary approximation for deck, ropes and hangers.
 const bridge=j.crownspan.routes[0],origin=xyz(bridge.points_XZY[0]),end=xyz(bridge.points_XZY.at(-1))
 const dir=end.clone().sub(origin).normalize(),side=V(-dir.z,0,dir.x),span=origin.distanceTo(end)
 function deck(t,x=0,h=0){
  const p=origin.clone().lerp(end,t).addScaledVector(side,x)
  p.y+=h-24*t*(1-t);return p
 }
 for(let k=0;k<162;k++){
  const a=k/162,b=(k+1)/162-.00023
  quad(deck(a,-2),deck(a,2),deck(b,-2),deck(b,2),choose(plank),'Crownspan')
  if(k%5===0)rod(deck(a,-2.28,-.22),deck(a,2.28,-.22),.31,0x70402e,false)
 }
 for(const sign of [-1,1]){
  const at=(i,h)=>deck(i/36,sign*2.08,h)
  for(let i=0;i<=36;i++){
   const cable=k=>at(k,6.3-18*(k/36)*(1-k/36))
   if(i){
    rod(cable(i-1),cable(i),.104,0x785130)
    for(const h of [-.14,.58,1.24])rod(at(i-1,h),at(i,h),h<0?.16:.061,h<0?0x553926:rope)
   }
   rod(at(i,-.22),cable(i),.052,0xd9ae6c)
   if(i%3===0){
    rod(at(i,-.34),at(i,1.42),.115,0x704330)
    for(const h of [.13,1.21])rod(at(i,h),at(i,h+.13),.15,iron)
   }
   if(i===0||i===36){
    let a=at(i,0)
    rock(a.clone().addScaledVector(side,sign*.5).add(V(0,-.52,0)),.92,1.1,1.4,0x837670)
    rod(at(i,-1.55),at(i,6.94),.42,0x644132)
    for(const h of [.4,3.9,5.68,6.15])rod(at(i,h),at(i,h+.23),.49,iron)
    rod(at(i,6.85),at(i,8.13),.055,0x5c4228)
    const f=at(i,8.06),v=V(1.95,-.21,.12)
    quad(f,f.clone().add(V(0,-.95,0)),f.clone().add(v),f.clone().add(v).add(V(-.27,-.69,.12)),0xa1282d)
    const base=at(i,0).addScaledVector(side,sign*2.4).addScaledVector(dir,i===0?-3:3)
    base.y=pilotGround(base.x,base.z)??30
    rod(at(i,5.94),base,.105,rope)
    rock(base,1.2,1,1.1,0x82766e)
   }
  }
 }
 for(const t of [0,1])rod(deck(t,-2.66,5.85),deck(t,2.66,5.85),.49,0x5f3a28,false)
 // Stair flights, landing trails and measured ground strips.
 function path(ps,width,color,style){
  let last
  for(let i=1;i<ps.length;i++){
   const a=xyz(ps[i-1]),b=xyz(ps[i]),delta=b.clone().sub(a),len=Math.hypot(delta.x,delta.z)
   if(len<.001)continue
   const n=V(-delta.z/len,0,delta.x/len),steps=Math.ceil(Math.max(len/(style==='stairs'?.5:1.25),style==='stairs'?Math.abs(delta.y)/.18:0))
   for(let k=0;k<=steps;k++){
    const p=a.clone().lerp(b,k/steps),r=width*.5
    const pt=s=>{
     let m=p.clone().addScaledVector(n,s*r)
     if(style==='earth')m.y=pilotGround(m.x,m.z)??p.y
     m.y+=.048;return m
    }
    let edge=[pt(-1),pt(1)]
    if(last){
     if(style==='stairs'){
      const h=(last[0].y+edge[0].y)*.5
      const level=x=>x.clone().setY(h)
      quad(level(last[0]),level(last[1]),level(edge[0]),level(edge[1]),choose(ash),'stairs')
      const low=last[0].y>edge[0].y?edge:last
      quad(level(low[0]),level(low[1]),low[0].clone().setY(h-.23),low[1].clone().setY(h-.23),0x695349,'stairs')
     }else if(style==='earth'){
      // Feather each verge into local soil. Keep the authored centerline unchanged.
      const snow=p.z< -886,fen=p.z< -535&&p.x<0&&!snow
      const center=snow?0x9895a0:fen?0x908078:color
      const verge=snow?0xc1cfdf:fen?0x776e73:0x9e8b58
      const near=last.map((v,j)=>v.clone().lerp(last[1-j],.085+.03*Math.sin(v.x+v.z)))
      const far=edge.map((v,j)=>v.clone().lerp(edge[1-j],.085+.03*Math.sin(v.x+v.z)))
      quad(...near,...far,center,'path')
      for(let j=0;j<2;j++)quad(last[j],near[j],edge[j],far[j],verge,'path')
     }else quad(...last,...edge,color,'landing')
    }
    last=edge
   }
  }
 }
 for(const t of j.crownspan.routes.slice(1))path(t.points_XZY,t.width,0xa58368,t.name==='Crownspan valley'?'landing':'stairs')
 for(const d of [data.districts[5],data.districts[7]]){
  const r=d.survey.landing_study
  path(r.samples_XZ_designY_groundY,r.width,0xb78859,'landing')
 }
 for(const t of pilotLanes){
  if(t.climb||t.districtId&&!t.base)continue
  if(t.name.includes('Crownspan')||t.name.includes('landing')||t.name.includes('second exit')||j.water.crossings.some(s=>s.name===t.name))continue
  if(t.points_XZY?.length>1)path(t.points_XZY,t.width*.91,0xb18c60,'earth')
 }
 function planks(ps,w,rail){
  for(let k=1;k<ps.length;k++){
   let a=xyz(ps[k-1]),b=xyz(ps[k]),d=b.clone().sub(a),n=V(-d.z,0,d.x).normalize(),count=Math.ceil(d.length()/.5)
   const at=(i,s,h=0)=>a.clone().lerp(b,i/count).addScaledVector(n,w*.5*s).add(V(0,h+.06,0))
   for(let i=0;i<count;i++)quad(at(i,-1),at(i,1),at(i+.98,-1),at(i+.98,1),choose(plank),'landing')
   for(const s of [-1,1]){
    rod(at(0,s,-.09),at(count,s,-.09),.18,0x71412b)
    if(!rail)continue
    rod(at(0,s,1),at(count,s,1),.055,rope)
    for(let i=0;i<=count;i+=Math.ceil(count/5)){
     rod(at(i,s,-.5),at(i,s,1.18),.115,0x70432c)
     rod(at(i,s,.83),at(i,s,1),.14,0xc5985a)
    }
   }
  }
 }
 for(const r of j.water.crossings)if(r.crossing_type.toLowerCase().includes('bridge')||r.width===3)planks(r.points_XZY,r.width,true)
 buildBalanceLog(g.ground_shortcuts.find(t=>t.id==='AG06A').travel_XZY,
  (a,b,r,c)=>rod(V(...a),V(...b),r,c))
 // The grotto has a through aisle, two vaulted mouths and a broken outer shell.
 function silk(a,b,c){
  const center=a.clone().lerp(b,.36).lerp(c,.26)
  let ring=[]
  for(const [start,end] of [[a,b],[b,c],[c,a]])for(let i=0;i<3;i++){
   const tip=start.clone().lerp(end,i/3)
   rod(center,tip,.018,0xe6e1d2)
   ring.push(tip)
  }
  for(const t of [.25,.44,.62,.83])for(let k=0;k<ring.length;k++){
   const l=center.clone().lerp(ring[k],t),r=center.clone().lerp(ring[(k+1)%ring.length],t)
   const m=l.clone().lerp(r,.5);m.y-=.035
   rod(l,m,.011,0xd4d6d5);rod(m,r,.011,0xd4d6d5)
  }
 }
 const room=j.structures[0],cx=room.opening_XZ[0],pad=room.pad_Y
 const front=room.opening_XZ[1],back=room.exit_XZ[1]
 const portals=[{z:front,sign:1,half:room.face_cut_width/2},{z:back,sign:-1,half:room.clear_width/2}]
 const archName=sign=>sign>0?'Grotto entrance':'Grotto exit'
 const sideName=side=>side>0?'Grotto east wall':'Grotto west wall'
 for(const side of [-1,1]){
  section=sideName(side)
  const x=cx+side*10.25
  box(V(x,8.75,-265),1.5,6,15,0x685957)
  for(let k=0;k<8;k++){
   const z=-271.45+k*1.84
   rock(V(x,7.45,z),1.19,2.47,1.81,choose(ash))
   rock(V(x,10.71,z),1.5,2.32,1.42,choose(ash))
  }
  for(const {z:face,sign,half} of portals){
   section=archName(sign)
   const z=face-sign*room.thickness/2
   // Use the same two cuts as wallTop. Keep the boulder radius outside
   // each jamb, including the oblique approach to the south entrance.
   box(V(cx+side*(11+half)/2,8.89,z),11-half,6.26,room.thickness,0x675958)
   for(let k=0;k<4;k++)for(let r=0;r<3;r++){
    rock(V(cx+side*(half+1.47+k*1.56),6.52+r*1.93,z),1.16,1.34,1.38,choose(ash))
   }
   const jamb=cx+side*(half+.33)
   for(let k=0;k<5;k++){
    box(V(jamb,pad+.43+k*.85,z),.65,.825,1.63,k%2?0x9f8064:0xb69775)
   }
   silk(V(cx+side*(half+.58),10.31,z+1.22*sign),V(cx+side*7.36,11.6,z+1.24*sign),V(cx+side*(half+1),6.9,z+1.1*sign))
   const torch=V(cx+side*(half+.61),7.5,z+sign*1.68)
   rod(torch.clone().add(V(0,-1.72,0)),torch,.103,0x684026)
   rod(torch.clone().add(V(0,-.31,0)),torch,.196,0x4f3d32)
   rock(torch,.22,.5,.22,0xff9125)
   rock(torch.clone().add(V(0,.06,sign*.09)),.14,.37,.13,0xffdd68)
  }
 }
 section='Grotto roof'
 box(V(140,12.33,-265),21.7,.4,14.7,0x5f5356)
 for(let k=0;k<8;k++)for(let r=0;r<5;r++){
  const x=130.66+k*2.64,z=-270.9+r*2.92
  rock(V(x,12.46+rand()*.48,z),2.1,1.3+rand()*.43,2.32,choose(ash))
  if(rand()<.42)rock(V(x,13.65,z),1.25,.38,1.07,0x80903c)
 }
 section='detail'
 // Broken fluted columns, fragments, field stakes and two interrupted barriers.
 for(const [x,z,h] of [[95,-254,7.55],[99,-254,6.1],[95,-252,2.8],[99,-252,1.5]]){
  const at=y=>V(x,5.85+y,z)
  box(at(.17),1.73,.34,1.7,0xc3b199)
  for(let i=0;i<h-.76;i+=.87)rod(at(.33+i),at(Math.min(h,.33+i+.852)),.65,choose([0xb8a992,0xd4c4a2,0xb4a28e]))
  for(let k=0;k<8;k++){
   const off=V(.62*Math.cos(k*Math.PI/4),0,.62*Math.sin(k*Math.PI/4))
   rod(at(.4).add(off),at(h-.28).add(off),.06,0xd0b999)
  }
  rod(at(h-.23),at(h),.8,0xcab79b)
 }
 for(let k=0;k<16;k++)rock(V(94.5+5*rand(),6,-255+4*rand()),.2+.48*rand(),.28,.42,choose(ash))
 for(const x of [173,187])for(let i=0;i<4;i++){
  const z=-284+i*2.7
  rod(V(x,5.9,z),V(x,8.86,z),.11,0x62422d)
  if(i<3)silk(V(x,8.81,z),V(x,8.7,z+2.7),V(x,6.11,z+.17))
 }
 const floor=(x,z,bias=.05)=>V(x,(pilotGround(x,z)??0)+bias,z)
 // A worn path breaks into gravel at the shoulders. Patches follow the same ground triangles.
 function chip(x,z,r,color,offset=.074){
  const a=rand()*Math.PI,dx=Math.cos(a)*r,dz=Math.sin(a)*r*.69
  quad(floor(x-dx,z-dz,offset),floor(x-dz*.77,z+dx*.6,offset),floor(x+dz*.62,z-dx*.5,offset),floor(x+dx,z+dz,offset),color)
 }
 function flowers(x,z){
  const p=floor(x,z,0),c=choose([0xffe8c4,0xd05031,0xffb32b,0xe5c7f2])
  for(let i=0;i<6;i++){
   const angle=rand()*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle),h=.13+rand()*.38
   const b=p.clone().add(V(dx*.15,0,dz*.15)),top=b.clone().add(V(dx*.12,h,dz*.12))
   quad(b,b.clone().add(V(-dz*.09,0,dx*.09)),top,top.clone().add(V(.01,0,.01)),choose([0x73853b,0x92a443,0x596c31]))
   if(i<2)rock(top,.063,.052,.068,c)
  }
 }
 // Break up smooth road edges with local gravel, low grasses and worn cart tracks.
 for(const r of pilotLanes.filter(l=>l.base)){
  const points=r.points_XZY
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i]
   const d=Math.hypot(u-x,v-z),dx=(u-x)/d,dz=(v-z)/d
   const at=(t,side)=>[x+t*dx-side*dz,z+t*dz+side*dx]
   for(let t=0;t<d;t+=.18+rand()*.4){
    const side=rand()<.5?-1:1
    const [a,b]=at(t,side*r.width*(.39+rand()*.14))
    const winter=b< -886
    chip(a,b,.13+rand()*(winter?.55:.31),choose(winter?[0xd5e0eb,0xb4c6d3,0xabb5c6,0x9b9fa9]:[0xaf8b5c,0xb89667,0xa28556,0x9c884f,0xb19969]))
    const [c,e]=at(t,side*r.width*(.13+rand()*.11))
    chip(c,e,.06+rand()*.15,choose(winter?[0x8a8891,0x807e8a,0xb0adb2]:[0xb39062,0xc19c6e,0xa47f52]))
    if(rand()<.19){
     const [px,pz]=at(t,side*(r.width*.5+.38+rand()*.89))
     if(rand()<.33)flowers(px,pz)
     else rock(floor(px,pz,.04),.15+rand()*.19,.065+rand()*.1,.12+rand()*.18,choose(ash))
    }
   }
  }
 }
 for(let k=0;k<260;k++){
  const z=-258+rand()*18,axis=140+.243*(z+257.5),s=rand()<.5?-1:1,x=axis+s*(1.8+rand()*3.25)
  if(Math.abs(x-axis)<3.38)chip(x,z,.07+.6*rand(),choose([0xb68b5b,0xb99766,0x957346,0xc29d6e,0x8c8344]))
  if(z<front+2.4&&Math.abs(x-cx)<4.1)continue
  if(k%5===0&&Math.abs(x-axis)>2.2)flowers(x,z)
  if(k%3===0)rock(floor(x,z,.05),.06+rand()*.13,.025+rand()*.075,.09+rand()*.08,choose(ash))
 }
 for(let i=0;i<160;i++){
  const z=-255.7+rand()*15,x=140+.243*(z+257.5)+(rand()-.5)*4.8
  chip(x,z,.043+rand()*.23,choose([0xc19d71,0xb6996e,0xb69569,0xa78056,0x97784d]),.061+rand()*.024)
 }
 // Worn sandstone runs from the approach to the far bank. Set the edge
 // stones flush and break the joints so there is no step across a sill.
 const rowPalette=[0xc2a47c,0xd2b98e,0xcab085,0xc1a07b,0xb79871]
 for(let i=0;i<12;i++){
  const z=front-(i+.5)*1.25
  const joints=i%2?[-2.72,-1.93,-.61,.77,2.03,2.72]:[-2.72,-1.42,.06,1.38,2.72]
  for(let k=1;k<joints.length;k++){
   const a=joints[k-1],b=joints[k]
   box(V(cx+(a+b)/2,pad+.015,z),b-a-.025,.09,1.222,choose(rowPalette))
  }
  for(const s of [-1,1]){
   box(V(cx+s*2.86,pad+.014,z),.256,.091,1.228,i%3?0x8e6a48:0xa9855b)
   if(i%3!==1)continue
   const x=cx+s*(4.5+rand()*2.5)
   rock(V(x,pad+.08,z),.52,.25,.54,0x625748)
   rock(V(x,pad+.33,z),.27,.38,.28,0xe5dbc3)
   rock(V(x+s*.25,pad+.28,z+.35),.19,.28,.22,0xd1c9b5)
  }
 }
 // The rear landing fades into gravel. Continue the same two stone
 // shoulders past the threshold, leaving the entire travel surface open.
 for(let i=0;i<9;i++){
  const z=back-i*.5,w=2.74-i*.09
  const next=z-.5
  for(const side of [-1,1]){
   const at=(s,t)=>floor(cx+side*s,t,.043)
   const color=i<3?0xb99a71:0xae8e65
   quad(at(0,z),at(w,z),at(0,next),at(w-.09,next),color)
   if(i<6)quad(at(w,z),at(w+.23,z),at(w-.09,next),at(w+.14,next),0x94734e)
   for(let j=0;j<3;j++)chip(cx+side*(.28+rand()*w),z-rand()*.48,.07+rand()*.16,choose(rowPalette),.058)
  }
 }
 // Sconces and warm stone patches illuminate the hall without adding
 // point lights to the outdoor scene or blocking shots down the aisle.
 for(const side of [-1,1])for(const z of [-260.6,-265,-269.4]){
  const x=cx+side*3.65
  box(V(x,pad+.18,z),.51,.36,.52,0x755944)
  rod(V(x,pad+.35,z),V(x,pad+1.27,z),.097,0x543425)
  rod(V(x,pad+1.17,z),V(x,pad+1.4,z),.21,0x664431)
  shape(stone,V(x,pad+1.57,z),V(.14,.33,.13),0xff9a26,rot(0,.2,side*.18),'Grotto fire')
  shape(stone,V(x-side*.061,pad+1.57,z+.055),V(.09,.24,.09),0xffec98,rot(0,0,-side*.17),'Grotto fire')
 }
 for(let s of [-1,1]){
  for(let k=0;k<22;k++){
   let x=140+s*(4.74+rand()*5.6),z=-256.5+rand()*2
   rock(floor(x,z,0),.25+rand()*.45,.13+rand()*.27,.32,choose(ash))
   flowers(x,z+.44)
  }
  for(let i=0;i<12;i++){
   const x=140+s*(4.1+rand()*5.3),z=-256.6-rand()*.32
   let y=10.8+rand()*.66
   for(let k=0;k<5;k++){
    rock(V(x+k*s*.065,y,z),.12+rand()*.18,.18,.17,choose([0x5f772c,0x7e9034,0x91a43b]))
    y-=.235
   }
  }
 }
 for(const [x,z] of [[243,-253.218],[266,-350],[97,-253],[180,-280],[53,-258]]){
  for(let k=0;k<48;k++){
   const t=rand()*Math.PI*2,r=3+rand()*4,px=x+r*Math.cos(t),pz=z+r*Math.sin(t)
   if(pilotGround(px,pz)<1)continue
   if(k%2===0)flowers(px,pz)
   else chip(px,pz,.09+.14*rand(),choose(ash))
  }
 }

 for(const b of buckets.values()){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  geo.computeVertexNormals();geo.computeBoundingSphere()
  if(b.id==='detail')for(let k=0;k<b.p.length;k+=3){
   const x=Math.abs(b.p[k]-cx),y=b.p[k+1]-pad,z=b.p[k+2]
   if(x>4.1||z>front||z<back||y>1.6)continue
   const lamp=Math.max(0,1-Math.hypot(x-3.65,Math.min(...[-260.6,-265,-269.4].map(v=>Math.abs(v-z))))/3.05)
   b.c[k]+=.36*lamp;b.c[k+1]+=.105*lamp
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
  const mesh=new T.Mesh(geo,b.id==='Grotto fire'?new T.MeshBasicMaterial({vertexColors:true}):mat)
  if(b.id.startsWith('Grotto '))shell.set(b.id,mesh)
  mesh.name=b.id;mesh.castShadow=mesh.receiveShadow=true
  if(b.id==='Crownspan')mesh.userData.upper=true
  if(['Crownspan','stairs','landing'].includes(b.id))pick.push(mesh)
  scene.add(mesh)
 }
 const arches=addPilotTrim(scene)
 // Test the finite camera-to-player segment. The camera can still be
 // inside the vault several steps after the player has reached daylight.
 const sight=new T.Ray(),head=V(0,0,0),hit=V(0,0,0)
 const bounds=(x0,x1,z0,z1,y=pad-.5)=>new T.Box3(V(x0,y,z0),V(x1,room.top_Y+.25,z1))
 const pieces=[{meshes:[shell.get('Grotto roof')],volumes:[bounds(cx-11,cx+11,back-.8,front+.8,pad+4.95)]}]
 for(const {z,sign,half} of portals){
  const z0=z-(sign>0?room.thickness+.3:1.15),z1=z+(sign>0?1.15:room.thickness+.3)
  pieces.push({
   meshes:[shell.get(archName(sign)),arches.get(sign)],
   volumes:[
    bounds(cx-11,cx-half+.38,z0,z1),bounds(cx+half-.38,cx+11,z0,z1),
    bounds(cx-half,cx+half,z0,z1,pad+room.clear_height-.32)
   ]
  })
 }
 for(const s of [-1,1]){
  const x=cx+s*10.25
  pieces.push({meshes:[shell.get(sideName(s))],volumes:[bounds(x-1.65,x+1.65,back-.45,front+.45)]})
 }
 let active=false
 scene.userData.updateGrotto=(hero,camera)=>{
  const eye=camera.position
  const nearby=Math.min(hero.x,eye.x)<cx+12&&Math.max(hero.x,eye.x)>cx-12&&
   Math.min(hero.z,eye.z)<front+1.2&&Math.max(hero.z,eye.z)>back-1.2
  if(!nearby&&!active)return
  active=nearby
  if(nearby){
   head.set(hero.x,(pilotGround(hero.x,hero.z)??pad)+1.5,hero.z)
   sight.origin.copy(eye)
   sight.direction.subVectors(head,eye).normalize()
  }
  const length2=eye.distanceToSquared(head)
  for(const {meshes,volumes} of pieces){
   const blocked=nearby&&volumes.some(box=>box.containsPoint(eye)||
    sight.intersectBox(box,hit)!==null&&hit.distanceToSquared(eye)<=length2)
   for(const mesh of meshes)mesh.visible=!blocked
  }
 }
 return pick
}

