import * as T from 'three'
import {vaultRooms,fixtures,cover} from './layout.js'

const density=42,period=32,half=10,tau=Math.PI*2
function surface(size){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size*density
  const c=canvas.getContext('2d',{willReadFrequently:true})
  c.scale(density,density)
  return c
}
function painter(c,seed){
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function path(points,fill,ink,width=.04){
    c.beginPath()
    for(const p of points)c.lineTo(...p)
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(ink){c.strokeStyle=ink;c.lineWidth=width;c.stroke()}
  }
  function wash(x,z,r,color){
    const fade=c.createRadialGradient(x,z,0,x,z,r)
    fade.addColorStop(0,color);fade.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=fade;c.fillRect(x-r,z-r,2*r,2*r)
  }
  function fracture(x,z,a,len){
    for(let i=0;i<10;i++){
      const angle=a+rand()-.5,u=x+Math.cos(angle)*len/10,v=z+Math.sin(angle)*len/10
      path([[x,z+.04],[u,v+.04]],null,'#ffe9b664',.04)
      path([[x,z],[u,v]],null,'#211d1cbb',.069-.005*i)
      x=u;z=v
    }
  }
  function grain(amount){
    const {width,height}=c.canvas,im=c.getImageData(0,0,width,height)
    for(let j=0;j<im.data.length;j+=4){
      const v=(rand()-.5)*amount
      for(let k=0;k<3;k++)im.data[j+k]+=v
    }
    c.putImageData(im,0,0)
  }
  return {rand,path,wash,fracture,grain}
}
function flags(){
  const c=surface(period),{rand,path,wash,fracture,grain}=painter(c,713)
  c.fillStyle='#413d35';c.fillRect(0,0,period,period)
  for(let row=0;row<20;row++){
    const y=row*1.6,b=y+1.6
    let x=0
    while(x<period){
      const a=period-x<4?period:x+1.6+rand()*1.2
      const chip=()=>.06+rand()**3*.3,l=chip(),r=chip(),p=chip(),q=chip()
      const pts=[[x+l,y+.03],[a-r,y+.03],[a-.03,y+r],[a-.04,b-p],[a-p,b-.04],[x+q,b-.04],[x+.03,b-q],[x+.03,y+l]]
      const color=c.createLinearGradient(x,y,a,b),light=44+rand()*13,hue=34+rand()*22
      color.addColorStop(0,'hsl('+hue+' 11% '+(light+4)+'%)')
      color.addColorStop(1,'hsl('+hue+' 10% '+(light-5)+'%)')
      path(pts,color,'#38372d',.04)
      path([...pts.slice(6),...pts.slice(0,2)],null,'#fff1c887',.05)
      if(rand()<.23)fracture(x+.4+rand()*(a-x-.8),y,1.57,1.7)
      x=a
    }
  }
  // Wrap discoloration across the repeat boundary.
  for(let i=0;i<1250;i++){
    const x=rand()*period,z=rand()*period,r=.12+rand()**3*2.1
    const tint=['#2822183a','#ffe3ac29','#44482b42'][i%3]
    for(const u of [x,x+(x<r?period:-period)])for(const v of [z,z+(z<r?period:-period)])
      if(u+r>0&&u-r<period&&v+r>0&&v-r<period)wash(u,v,r,tint)
  }
  for(let i=0;i<7900;i++){
    c.fillStyle=i%2?'#332b2377':'#ffedbd66'
    c.fillRect(rand()*period,rand()*period,.02+rand()*.08,.02+rand()*.05)
  }
  grain(26)
  return c.canvas
}

// Ear tips, teeth, shield, star, knife, keyhole, open ledger and split seal.
const badges={
  jackals:['#974c30',[[-2,-2.6],[-.65,-1.4],[.65,-1.4],[2,-2.6],[1.6,.4],[0,2.6],[-1.6,.4]]],
  mimics:['#a27032',[[-2.5,-1.4],[2.5,-1.4],[1.7,1.9],[1,-.4],[0,2.4],[-1,-.4],[-1.7,1.9]]],
  guards:['#893c32',[[0,-2.5],[2,-1.6],[1.7,1],[0,2.5],[-1.7,1],[-2,-1.6]]],
  mages:['#287574',[[0,-3],[.6,-.7],[2.6,0],[.6,.7],[0,3],[-.6,.7],[-2.6,0],[-.6,-.7]]],
  thieves:['#664670',[[1.9,-2.6],[1.3,.3],[.3,.8],[.8,1.5],[.4,1.8],[-.4,1.3],[-1.7,2.6],[-2.2,2],[-1,.8],[-1.6,.1],[-1.2,-.3],[-.6,.1]]],
  cache:['#a6762b',[[-.48,.1],[-1.25,-.65],[-1.04,-1.91],[0,-2.5],[1.04,-1.91],[1.25,-.65],[.48,.1],[1,2.35],[-1,2.35]]],
  archive:['#586943',[[0,-1.25],[2.4,-2],[2.4,1.4],[0,2.1],[-2.4,1.4],[-2.4,-2]]],
  seal:['#30635d',[[0,-2.8],[2.35,-.75],[1.4,1.8],[0,2.8],[-1.4,1.8],[-2.35,-.75]]]
}
function mosaic(base,{x,z,key},index){
  const c=surface(half*2),{rand,path,wash,fracture,grain}=painter(c,342+index)
  c.translate(half,half)
  const [tint,icon]=badges[key],gold='#e3bf78',slate='#343a36'
  c.fillStyle=c.createPattern(base,'repeat')
  c.save();c.translate(-x,-z);c.scale(1/density,1/density)
  c.fillRect((x-half)*density,(z-half)*density,2*half*density,2*half*density);c.restore()
  const pt=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r]
  function ring(r,col,w){
    c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  const count=32+index*4
  for(let i=0;i<count;i++){
    const a=i*tau/count,b=(i+1)*tau/count,m=(a+b)/2
    path([pt(a,6.68),pt(b,6.68),pt(b,8.52),pt(a,8.52)],i%4? tint:slate,'#292c29',.075)
    path([pt(m,6.95),pt(m-.042,7.68),pt(m,8.24),pt(m+.042,7.68)],i%4?'#b39b6d':gold,slate)
    if(i%4===0)path([pt(a,4.3),pt(m,5.9),pt(b,4.3),pt(m,4.66)],tint,gold,.09)
  }
  for(const r of [3.55,4,6.3,6.66,8.52,8.83]){ring(r,slate,.19);ring(r,gold,.075)}
  for(let i=0;i<48;i++){
    const a=i*tau/48
    path([pt(a,3.6),pt(a,3.95)],null,i%3?tint:slate,.34)
  }
  path(icon,tint,slate,.32);path(icon,tint,gold,.13)
  if(key==='archive'||key==='guards')path([[0,-1.3],[0,2]],null,gold,.13)
  if(key==='seal')path([[0,-2.82],[-.65,-.3],[.53,.18],[0,2.82]],null,slate,.3)
  if(key==='jackals')for(const s of [-1,1])path([[s*1.12,-.4],[s*.38,.16]],null,gold,.23)
  for(let i=0;i<7;i++){
    const a=rand()*tau,[u,v]=pt(a,4+rand()*3)
    wash(u,v,2,'#211c15a0')
    fracture(u,v,a-1.57,2.5);fracture(u,v,a-.4,1.45)
    for(let j=0;j<85;j++){
      const [dx,dz]=pt(rand()*tau,rand()**2*1.55)
      wash(u+dx,v+dz,.04+rand()*.18,j%3?'#34291580':'#d5b47769')
    }
  }
  for(let i=0;i<700;i++){
    const [u,v]=pt(rand()*tau,rand()*8.7)
    wash(u,v,.03+rand()**3*.96,i%2?'#1a191748':'#ffe5b338')
  }
  grain(17)
  return c.canvas
}

export function ledgerFloor(root,{panels,edges}){
  const base=flags()
  const groups=[null,...vaultRooms].map(room=>({room,pos:[],uv:[],colors:[],indices:[]}))
  const cuts=(axis,lo,hi)=>{
    const ticks=[lo,hi]
    for(const room of vaultRooms)for(const v of [room[axis]-half,room[axis]+half])if(v>lo&&v<hi)ticks.push(v)
    return ticks.sort((a,b)=>a-b)
  }
  for(const [l,n,r,s] of panels){
    const xs=cuts('x',l,r),zs=cuts('z',n,s)
    const nearby=edges.filter(({vertical,start,end,cross})=>vertical?
      cross>=l-4&&cross<=r+4&&start<s+4&&end>n-4:
      cross>=n-4&&cross<=s+4&&start<r+4&&end>l-4)
    for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
      const left=xs[i-1],top=zs[j-1],w=xs[i]-left,d=zs[j]-top
      if(!w||!d)continue
      const g=groups[1+vaultRooms.findIndex(o=>Math.abs(left+w/2-o.x)<half&&Math.abs(top+d/2-o.z)<half)]
      const {room,pos,uv,colors,indices}=g
      const nx=Math.ceil(w/1.4),nz=Math.ceil(d/1.4)
      for(let b=0;b<=nz;b++)for(let a=0;a<=nx;a++){
        const x=left+w*a/nx,z=top+d*b/nz,k=pos.length/3
        pos.push(x,0,z)
        if(room)uv.push(.5+(x-room.x)/(half*2),.5-(z-room.z)/(half*2))
        else uv.push((x-8000)/period,1-z/period)
        let dist=4
        for(const {vertical,start,end,cross} of nearby){
          const u=vertical?z:x,v=vertical?x:z
          dist=Math.min(dist,Math.hypot(v-cross,Math.max(0,start-u,u-end)))
        }
        let tone=(.28+.72*Math.min(1,dist/3.5))*(.95+.08*Math.sin(x*.48+z*.32)*Math.cos(z*.41))
        let ember=0
        for(const f of fixtures)if(Math.abs(x-f.x)<5&&Math.abs(z-f.z)<5){
          const radius=Math.hypot(x-f.x,z-f.z)
          tone*=.38+.62*Math.min(1,radius/(f.fire?2.6:4.5))
          // Warm reflected brass remains confined to the paving around a brazier.
          if(f.fire)ember=Math.max(ember,Math.max(0,1-radius/4.8)**2)
        }
        for(const p of cover)tone*=.32+.68*Math.min(1,Math.hypot(x-p.x,z-p.z)/5)
        const cool=.055*Math.max(0,1-dist/3.5)
        colors.push(tone*(1-cool)+ember*.42,tone+ember*.16,tone*(1+cool)+ember*.035)
        if(a<nx&&b<nz)indices.push(k,k+nx+1,k+nx+2,k,k+nx+2,k+1)
      }
    }
  }
  for(const [i,{room,pos,uv,colors,indices}] of groups.entries()){
    if(!pos.length)continue
    const map=new T.CanvasTexture(room?mosaic(base,room,i-1):base)
    if(!room)map.wrapS=map.wrapT=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    const floor=new T.Mesh(geo,new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.09,roughness:.93,vertexColors:true}))
    floor.name='Ledger paving '+(room?.key??'passages')
    floor.userData.vaultFloor=true;floor.receiveShadow=true;root.add(floor)
  }
}
