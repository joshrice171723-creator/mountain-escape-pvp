// Iron Reach. All local coordinates are relative to the finished pad center.
const stone=[0x6f6870,0x847b74,0x908581,0x746f78,0xa49784]
const sides=[-1,1],iron=0x3e3942,gold=0xe2ad5d,oak=0x60392a,red=0x982f38
const hides=[0xb4704b,0x9f5438,0xc58c60,0x915035]
const stands=[[-9,-5.6],[8,-5.6]]
const campHeight=i=>2.6+.31*((i*7)%5)

export function siteTop(p,x,z){
  const [w,n,e,b]=p.bounds_XZ
  if(x<w||x>e||z<n||z>b)return -Infinity
  const u=x-(w+e)/2,v=z-(n+b)/2
  if(p.kind==='solid'){
    const r=Math.max(Math.abs(u),Math.abs(v))
    return p.pad_Y+(r<=.58?4:r<=1.15?3.38:r<=1.68?2.61:r<=2.15?1.82:.95)
  }
  if(p.kind==='deck'){
    for(const [a,c] of stands){
      const r=Math.max(Math.abs(u-a),Math.abs(v-c))
      if(r<=.68)return p.pad_Y+(r<=.12?3:r<=.39?1.08:.58)
    }
    return -Infinity
  }
  const along=Math.abs(v)>=7
  if(along&&Math.abs(u)<=(v>0?p.face_cut_width:p.clear_width)/2)return -Infinity
  if(along||Math.abs(u)>=10.5){
    const width=along?9.5/5:14/7
    const t=along?Math.abs(u)-1.5:v+7
    if(along&&t<=.4)return p.top_Y
    const i=Math.min(along?4:6,Math.floor(t/width))
    return p.pad_Y+campHeight(i)
  }
  if(Math.hypot(u+7.7,v)<1.65)return p.pad_Y+.42
  if(Math.abs(u+7.7)<1.2&&Math.abs(Math.abs(v)-3.3)<.68)return p.pad_Y+1.18
  return -Infinity
}

export function buildSites(d,kit){
  for(const p of d.survey.construction.structures){
    const [w,n,e,b]=p.bounds_XZ,x=(w+e)/2,z=(n+b)/2
    const at=([u,h,v])=>[x+u,p.pad_Y+h,z+v]
    const box=(u,h,v,...a)=>kit.box(...at([u,h,v]),...a)
    const beam=(a,b,...args)=>kit.beam(at(a),at(b),...args)
    const rock=(u,h,v,...a)=>kit.rock(...at([u,h,v]),...a)
    const tri=(a,b,c,tint)=>kit.triangle(at(a),at(b),at(c),tint)
    if(p.kind==='deck'){
      box(0,-.54,0,23.96,.68,13.96,stone[0])
      for(let j=0;j<10;j++){
        const count=j%2?12:13,width=24/count
        for(let i=0;i<count;i++){
          box((i+.5)*width-12,-.198,(j-4.5)*1.4,width-.014,.4,1.39,stone[(i*3+j)%5])
        }
      }
      for(let i=0;i<40;i++){
        const a=Math.PI*i/20
        for(const r of [3.9,4.2])box(r*Math.sin(a),-.01,r*Math.cos(a),r*.156,.035,.16,r===3.9?gold:iron,a)
        if(i%5===0)box(2.6*Math.sin(a),-.01,2.6*Math.cos(a),.22,.035,2.2,gold,a)
      }
      for(const [u,v] of stands){
        box(u,.29,v,1.36,.58,1.36,stone[0])
        box(u,.82,v,.78,.52,.78,stone[4])
        box(u,1.05,v,.8,.1,.8,iron)
        kit.flag(...at([u,1.08,v]),1.92,red)
      }
    }
    if(p.kind==='yard')camp(box,beam,rock,tri)
    if(p.kind==='solid')cairn(box,beam,rock)
  }
}

function camp(box,beam,rock,tri){
  function screen(point,count,span){
    const width=span/count
    for(let i=0;i<count;i++){
      const a=i*width,b=a+width,h=campHeight(i)
      beam(point(a+.12,-.5),point(a+.12,h),.115,oak)
      beam(point(a+.12,h-.22),point(b-.08,h-.22),.08,oak)
      const top=point(a+.12,h-.28),end=point(b,h-.28),tip=point((a+b)/2,.18)
      tri(top,end,tip,hides[i%4])
      tri(top,tip,point(a+.12,.43),hides[(i+1)%4])
      tri(end,point(b,.43),tip,hides[(i+2)%4])
      for(const s of [.28,.72])beam(point(a+s*width,h-.72),point((a+b)/2,h-1.28),.055,red)
      beam(point(a+.12,h-.42),point(a+.12,h-.19),.14,gold)
    }
    beam(point(span-.12,-.5),point(span-.12,campHeight(count-1)),.115,oak)
  }
  for(const s of sides){
    screen((a,h)=>[s*10.75,h,a-7],7,14)
    for(const end of sides){
      screen((a,h)=>[s*(1.5+a),h,end*7.25],5,9.5)
      const x=s*1.7,z=end*7.25
      box(x,2.66,z,.4,6.32,.4,oak)
      for(const h of [1.1,3.7,5.55])box(s*1.72,h,z,.43,.15,.46,iron)
      beam([x,5.25,z],[s*3.7,5.25,z],.12,oak)
      tri([x,5.15,z],[s*3.65,5.15,z],[s*2.78,3.95,z],red)
      rock(x,5.82,z,.18,.18,.18,gold)
      rock(-7.7+s*.51,.46,end*3.3,.69,.72,.68,stone[s+1])
    }
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    rock(-7.7+1.31*Math.cos(a),.14,1.31*Math.sin(a),.34,.28,.34,stone[i%5])
    if(i%2===0)beam([-7.7,.1,0],[-7.7+Math.cos(a),.17,Math.sin(a)],.105,oak)
    const r=.55*Math.sin(i*4)
    tri([-7.98+r,.17,.28],[-7.45+r,.17,-.28],[-7.72+r,.85+.5*Math.cos(i),0],i%3?0xff9431:0xffdc74)
  }
}

function cairn(box,beam,rock){
  let base=-.25
  for(const [r,h] of [[2.5,.95],[2.15,1.82],[1.68,2.61],[1.15,3.38],[.58,4]]){
    const count=Math.ceil(2*r/1.15),size=2*r/count
    for(let i=0;i<count;i++)for(let j=0;j<count;j++){
      const x=(i+.5)*size-r,z=(j+.5)*size-r
      box(x,(base+h)/2,z,size-.012,h-base,size-.012,stone[(i+j*3)%5])
      if(i*j===0&&r>1)rock(x,h-.23,z,size*.48,.23,size*.48,stone[(2*i+j)%5])
    }
    base=h
  }
  for(const s of sides){
    beam([0,3.62,.59],[s*1.86,1.48,1.96],.045,oak)
    for(let i=1;i<6;i++)box(s*.31*i,3.5-i*.357,.59+i*.228,.19,.29,.035,i%2?red:gold)
  }
}
