// Old Cairns. Each surveyed stone has its own local tangent and radial axes.
const granite=[0x777978,0x92928a,0x7e8381,0x989487,0x676e70]
const moss=0x73793b, ochre=0xe4ac46, iron=0x363a42
const rings=new WeakMap()

function stones(p){
  if(rings.has(p))return rings.get(p)
  const [w,n,e,s]=p.bounds_XZ, x=(w+e)/2,z=(n+s)/2
  const [gx,gz]=p.opening_XZ, bearing=Math.atan2(gz-z,gx-x)
  const result=[]
  for(const r of [10,15,20]){
    const count=Math.round(2*Math.PI*r/2.65)
    for(let i=0;i<count;i++){
      const a=2*Math.PI*i/count+r*.07
      const dx=Math.cos(a),dz=Math.sin(a),u=x+r*dx,v=z+r*dz
      // Project the whole stone, including its cap, out of both radial walks.
      const lateral=r*Math.sin(a-bearing)
      const half=r===20&&Math.cos(a-bearing)>0?p.face_cut_width/2:p.clear_width/2
      if(Math.abs(lateral)<half+1.35)continue
      if(v>=gz-1.4&&Math.abs(u-gx+(v-gz)/14.399)<4.4)continue
      if((i+2*r)%9===0)continue
      const peak=(1-Math.sin(a))*.5
      const h=Math.min(p.top_Y-p.pad_Y,.72+peak*(r*.22)+.35*(i%4))
      const width=1.7+.15*(i%5)
      // Local X follows the tangent. Local Z points away from the center.
      result.push({u,v,dx,dz,yaw:Math.PI/2-a,h,width,i,r})
    }
  }
  rings.set(p,result)
  return result
}

export function siteTop(p,x,z){
  const [w,n,e,s]=p.bounds_XZ
  if(x<w||x>e||z<n||z>s)return -Infinity
  if(p.id!=='A')return p.top_Y
  const radius=Math.hypot(x-(w+e)/2,z-(n+s)/2)
  if(radius<9.5||radius>20.6)return -Infinity
  for(const b of stones(p)){
    if(Math.abs(radius-b.r)>.6)continue
    const u=x-b.u,v=z-b.v
    if(Math.abs(u*b.dx+v*b.dz)<=p.thickness/2&&Math.abs(u*b.dz-v*b.dx)<=b.width/2)
      return p.pad_Y+b.h
  }
  return -Infinity
}

function circle(p,{box,beam}){
  for(const {u,v,dx,dz,yaw,h,width,i,r} of stones(p)){
    const at=(t,y,q)=>[u+dz*t+dx*q,p.pad_Y+y,v-dx*t+dz*q]
    const block=(t,y,q,w,height,depth,color)=>box(...at(t,y,q),w,height,depth,color,yaw)
    const color=granite[(i+r)%5]
    block(0,h/2-.302,0,width,h+.596,p.thickness,color)
    // Pale fracture veins, chisel marks and lichen follow both faces.
    for(const side of [-1,1]){
      const face=.488*side
      const t=(i%3-1)*.35
      beam(at(t,h*.94,face),at(t+.19,h*.71,face),.023,0xbcb39a)
      beam(at(t+.19,h*.71,face),at(t-.09,h*.62,face),.021,0xbcb39a)
      if(h>2&&i%3===1){
        for(const sign of [-1,1]){
          beam(at(0,h*.69,face),at(sign*.24,h*.55,face),.038,0x4f5659)
          beam(at(sign*.24,h*.55,face),at(0,h*.41,face),.038,0x4f5659)
        }
      }
      if(i%3!==0)block(-width*.31,h-.11,side*.493,.43,.22,.029,moss)
    }
    block(width*.22,h-.018,0,width*.45,.036,.86,i%2?moss:0xaba58f)
  }
}

function cache(p,{box,beam}){
  const [w,n,e,s]=p.bounds_XZ,x=(w+e)/2,z=(n+s)/2,y=p.pad_Y
  const width=e-w,depth=s-n
  box(x,y-.08,z,width,.34,depth,granite[4])
  for(const side of [-1,1])box(x+side*1.7,y+.19,z,.77,.34,depth,granite[1])
  box(x,y+.93,z,width-.16,1.2,depth-.22,0x67422b)
  for(let i=0;i<4;i++)box(x,y+.51+i*.26,z,width-.1,.242,depth-.17,0x8f5529+i*0x050301)
  box(x,y+1.49,z,width,.11,depth,0xffce54)
  box(x,y+1.68,z,width,.28,depth,0x73452b)
  box(x,y+1.89,z,width-.16,.16,depth-.34,0x99603a)
  for(const t of [-2.26,-1.42,1.42,2.26]){
    box(x+t,y+1.16,z,.21,1.64,depth,iron)
    box(x+t,y+1.97,z,.24,.06,depth-.32,iron)
    for(const h of [.53,1.22,1.71])box(x+t,y+h,s-.012,.083,.083,.042,ochre)
  }
  box(x,y+1.24,s-.026,.72,.84,.052,iron)
  for(const sign of [-1,1]){
    beam([x,y+1.57,s-.014],[x+sign*.28,y+1.24,s-.014],.035,ochre)
    beam([x+sign*.28,y+1.24,s-.014],[x,y+.91,s-.014],.035,ochre)
  }
  box(x,y+1.24,s,.115,.24,.05,0xffdf73)
}

function sentinel(p,{box,beam}){
  const [w,n,e,s]=p.bounds_XZ,x=(w+e)/2,z=(n+s)/2,y=p.pad_Y,h=p.top_Y-y
  box(x,y-.125,z,e-w,.25,s-n,granite[4])
  box(x,y+h/2,z,e-w,h,s-n,granite[2])
  // Paired branching cuts mirror the diamond marks on the circle.
  for(const sign of [-1,1]){
    const edge=x+sign*1.73
    box(edge,y+h*.5,s-.017,.17,h-.38,.057,granite[4])
    for(let j=0;j<3;j++){
      const base=y+1+j*1.73
      const a=[x,base,s-.04],b=[x+sign*(.68+j*.16),base+.85,s-.04]
      beam(a,b,.071,0x414b50)
      beam(b,[x,base+1.73,s-.04],.071,0x414b50)
      beam(b,[x+sign*1.4,base+1.26,s-.04],.05,0xb0a17c)
    }
    box(edge,y+h-.27,z,.5,.54,s-n+.008,moss)
  }
  box(x,y+h*.5,s-.018,.086,h-.8,.058,0xc3a15f)
}

export function buildSites(d,kit){
  const [ring,chest,slab]=d.survey.construction.structures
  circle(ring,kit)
  cache(chest,kit)
  sentinel(slab,kit)
}

