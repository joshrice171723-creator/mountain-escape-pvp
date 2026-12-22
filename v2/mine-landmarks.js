// Each foundation sits entirely beyond the collision boundary. The silhouettes
// identify the north side of the gallery even when the gate is out of view.
export function mineLandmarks({tri,quad,beam,layer,box}){
  const iron=0x34303a, brass=0xc28a4c, oak=0x885334
  layer('base')
  for(const [x,z,kind,glow] of [
    [1125,-129,'hopper',0xffb247],
    [1270,-197,'wheel',0x83eaff],
    [1382,-508,'lift',0xff7839],
    [1015,-840,'drill',0xdb88ff]
  ]){
    const p=(a,y,b=0)=>[x+a,y,z+b]
    const block=(c,y,w,h,d)=>box(c,x,y,z,w,h,d)
    block(iron,2.6,7,5.2,5)
    block(brass,5.2,7.4,.26,5.3)
    const height=kind==='lift'?15:kind==='drill'?13:10
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        beam(oak,p(s*3,5,t*2),p(s*2.4,height,t*1.55),.46)
        beam(brass,p(s*3,5,t*2),p(s*2.9,6,t*2),.55)
      }
      beam(iron,p(s*2.4,height,-2),p(s*2.4,height,2),.57)
    }
    block(iron,height,6,.55,3.4)
    layer('light')
    block(glow,height+.35,5.7,.18,3.1)
    layer('base')
    // Recessed work bays and copper binding on the gallery-facing apron.
    for(let i=-3;i<=3;i++){
      box(i%2?0x664232:oak,x+i*.92,3.21,z+2.52,.89,3.46,.12)
      for(const h of [2.12,4.43])box(brass,x+i*.92,h,z+2.68,.09,.09,.12)
    }
    for(const h of [2,4.58])beam(iron,p(-3.48,h,2.62),p(3.48,h,2.62),.18)
    for(const d of [-1,1]){
      beam(brass,p(d*3.16,2.05,2.71),p(d*.58,4.52,2.71),.16)
      for(let n=0;n<3;n++)box(brass,x+d*3,5.48+n*.21,z+2,.65,.086,.62)
    }
    const cog=(cx,cy,b,r)=>{
      const q=(k,t)=>p(cx+t*r*Math.cos(k*Math.PI/8),cy+t*r*Math.sin(k*Math.PI/8),b)
      for(let k=0;k<16;k++){
        beam(brass,q(k,1),q(k+1,1),r*.14)
        if(k%2===0){
          beam(iron,q(k,0),q(k,.96),r*.11)
          beam(brass,q(k,.96),q(k,1.2),r*.18)
        }
      }
      box(glow,x+cx,cy,z+b,r*.36,r*.36,.36)
    }
    if(kind==='wheel'){
      cog(0,10,1.26,1.48)
      for(let k=0;k<14;k++){
        const a=2.91+k*.116
        beam(k%3?0x4c94aa:0x81cede,p(a,11.9,-1),p(a,5.36,.56+.17*Math.sin(k)),.147)
        box(0xc4ebf5,x+a,5.38+.13*Math.sin(k),z+.63,.37,.28,.56)
      }
      box(oak,x+3.66,12.09,z-1,2.44,.43,2.72)
      const rim=(i,r,b)=>p(r*Math.cos(i*Math.PI/8),10+r*Math.sin(i*Math.PI/8),b)
      for(let i=0;i<16;i++){
        for(const b of [-.85,.85])beam(brass,rim(i,4,b),rim(i+1,4,b),.35)
        beam(iron,rim(i,4,-1),rim(i,4,1),.53)
        // Scoops bridge both rims and break the wheel silhouette.
        quad(i%2?0xa76338:0xd99a50,rim(i,4,-1),rim(i,4,1),rim(i+.45,4.62,1),rim(i+.45,4.62,-1))
        if(i%2===0)beam(oak,p(0,10),rim(i,4,0),.32)
      }
      beam(brass,p(0,10,-2.5),p(0,10,2.5),1.2)
    }else if(kind==='hopper'){
      for(let k=0;k<25;k++){
        const a=k*2.4,d=1.49*Math.sqrt(k/25)
        box(k%3?0xbd6830:0xe5a74b,x+Math.cos(a)*d,10.47+.71*(1-d/1.5),z+Math.sin(a)*d,.72,.62,.65)
      }
      for(let k=0;k<7;k++)beam(oak,p(-3.54,5.7+k*.68,1.2),p(-3.54,5.7+k*.68,2.12),.14)
      for(const b of [1.2,2.12])beam(iron,p(-3.54,5.31,b),p(-3.54,10.3,b),.12)
      for(const s of [-1,1]){
        quad(0xa75631,p(-s,6,s),p(s,6,s),p(3*s,10,2*s),p(-3*s,10,2*s))
        quad(0x71392b,p(s,6,s),p(s,6,-s),p(3*s,10,-2*s),p(3*s,10,2*s))
        box(iron,x+s*1.6,11.4,z,1.6,3,2)
        box(brass,x+s*1.6,12.8,z,1.9,.4,2.3)
      }
      for(const y of [7,8.5]){
        const w=1+(y-6)*.5,d=1+(y-6)*.25
        for(const s of [-1,1])beam(brass,p(-w,y,s*d),p(w,y,s*d),.2)
      }
      block(oak,10.2,6.6,.55,4.5)
    }else if(kind==='lift'){
      for(const side of [-1,1]){
        cog(side,14.71,1.61,.84)
        for(let k=0;k<7;k++)box(oak,x+side*1.34,7.19+k*.408,z,.16,.34,2.52)
      }
      for(const a of [-1.47,-.53,.53,1.47])beam(iron,p(a,7,1.42),p(a,10,1.42),.095)
      for(const s of [-1,1]){
        beam(iron,p(s,15),p(s,10),.12)
        for(const t of [-1,1]){
          beam(brass,p(s*3,5,t*2),p(s*2.55,10,-t*1.7),.25)
          beam(iron,p(s*1.55,7,t*1.3),p(s*1.55,10,t*1.3),.22)
        }
      }
      for(const s of [-1,1]){
        for(const u of [-.96,0,.96])beam(iron,p(u,8,s*1.32),p(u,10,s*1.32),.12)
        box(brass,x+s,15.56,z,.55,.68,1.6)
      }
      for(const y of [7,8,10])block(brass,y,3.5,.3,3)
      layer('light')
      block(glow,9,1.25,1.7,1.25)
      layer('base')
    }else{
      for(const d of [-1,1]){
        cog(d*1.11,14.09,1.72,.81)
        for(let k=0;k<5;k++){
          const a=d*(1.77+k*.443),h=1.64+2.13*Math.abs(Math.sin(k*3.14/4))
          for(let n=0;n<5;n++){
            const q=t=>p(a+.41*Math.cos(t*1.257),5.36,1+.39*Math.sin(t*1.257))
            tri(n%2?0xb470df:0x7c50aa,q(n+1),q(n),p(a+d*.31,5.35+h,1))
          }
        }
      }
      const edge=i=>p(1.95*Math.cos(i*Math.PI/4),11,1.95*Math.sin(i*Math.PI/4))
      for(let i=0;i<8;i++)tri(i%2?0x805391:0x543968,p(0,5.6),edge(i),edge(i+1))
      block(iron,12,3,2,3)
      for(const y of [11.28,12.58])block(brass,y,3.27,.23,3.27)
      layer('light')
      const tooth=k=>p((.22+.085*k)*Math.cos(k*.65),6+k*.21,(.22+.085*k)*Math.sin(k*.65))
      for(let i=0;i<24;i++){

        beam(glow,tooth(i),tooth(i+1),.15)
      }
      layer('base')
    }
  }
}


// Local +depth points from rock into the chamber. The equipment stays on the rock side.
// Each line pairs an elite room with its working ore yard.
export const mineWorksites=[
  [],
  [[1556,-210,-1,0],[1519.4,-181,0,-1]],
  [[1501,-765,0,1],[1478.67,-727,0,1]],
  [[1195,-844,0,1],[1016.67,-544,0,1]]
]
export function mineWorks({tri,beam,layer},index,lamps){
  const steel=0x332934,oak=0x834a32,brass=0xcf8d4f
  const glow=[0,0x99ecff,0xffbe58,0xeba2ff][index]
  for(const [yard,[x,z,a,b]] of mineWorksites[index].entries()){
    const at=(u,h,d=0)=>[x+b*u+a*d,h,z-a*u+b*d]
    const bar=(color,u,v,w)=>beam(color,at(...u),at(...v),w)
    const ring=(r,h,d,color,w,squash=1)=>{
      const pt=k=>[r*Math.cos(k*Math.PI/10),h+r*squash*Math.sin(k*Math.PI/10),d]
      for(let k=0;k<20;k++)bar(color,pt(k),pt(k+1),w)
    }
    // Black rock behind the machine breaks the upper cut without adding a ceiling.
    if(!yard){
      // The west return of Ledger reaches further north than the assay wall.
      const depth=k=>index===2?Math.min(-12,-9+2*k):-12
      const rib=(k,top)=>at(k*2.4,top?11.4+1.3*Math.cos(k*3)+.8*Math.sin(k):0,depth(k)+Math.cos(k*2))
      for(let k=-9;k<9;k++){
        const tip=at(k*2.4+1.1,5.3+Math.sin(k),depth(k+.5)+2.5)
        const edge=[rib(k,false),rib(k+1,false),rib(k+1,true),rib(k,true)]
        for(let j=0;j<4;j++)tri([0x171724,0x292339,0x211e2a,0x35303f][j],edge[j],edge[(j+1)%4],tip)
      }
    }
    // Structural legs and lamp outriggers sit behind the existing wall crown.
    for(const s of [-1,1]){
      bar(steel,[2.65*s,0],[2.65*s,7.7],.48)
      bar(oak,[2.65*s,4.1],[1.24*s,6.9],.28)
      for(const h of [4.7,6.9,7.55])bar(brass,[2.65*s,h],[2.65*s,h+.16],.56)
      bar(oak,[2.65*s,7.2,-.44],[2.65*s,7.2,1.08],.21)
      bar(steel,[2.65*s,7.2,1],[2.65*s,5.65,1],.068)
      for(const h of [5.38,6.06])bar(brass,[2.65*s,h,1],[2.65*s,h+.12,1],.52)
      layer('light')
      bar(glow,[2.65*s,5.5,1],[2.65*s,6.06,1],.38)
      layer('base')
      lamps.push(at(s*2.5,0,yard?6:7.1))
    }
    bar(steel,[-3.14,5.16],[3.14,5.16],.38)
    if(index===1){
      // Bucket wheel fed from a raised sluice. Two hoops hold the individual paddles.
      const pt=(k,r,d)=>[r*Math.cos(k*Math.PI/8),7+r*Math.sin(k*Math.PI/8),d]
      for(const d of [-.42,.42])ring(2.12,7,d,brass,.155)
      for(let k=0;k<16;k++){
        if(k%2===0)bar(oak,[0,7,.34],pt(k,2.1,.34),.17)
        bar(k%2?0x885036:0xb96a3f,pt(k,2.15,-.54),pt(k,2.15,.54),.32)
      }
      bar(brass,[0,7,-.78],[0,7,.79],.65)
      bar(steel,[-3.14,9.39,-.32],[-.83,9.39,-.32],.46)
      for(let j=0;j<4;j++){
        const u=-1.41+j*.17
        bar(j%2?0x63a3bd:0x9cdce3,[u,9.56,-.12],[u+.28,8.61,.12],.145)
      }
    }else if(index===2){
      // Assay beam, suspended pans and a stack of stamped bullion.
      bar(brass,[0,5.1],[0,9.76],.36)
      bar(oak,[-2.7,8.51,.38],[2.7,9.05,.38],.24)
      bar(steel,[0,8.78,-.4],[0,8.78,.7],.52)
      for(const s of [-1,1]){
        const u=s*1.89,h=6.28+s*.29
        for(const t of [-1,1]){
          bar(brass,[u,8.78+s*.19,.38],[u+t*.87,h,.38],.057)
          bar(0xd9974d,[u+t*.87,h,.38],[u+t*.43,h-.34,.38],.14)
        }
        bar(brass,[u-.45,h-.34,.38],[u+.45,h-.34,.38],.18)
        if(s<0)for(let k=0;k<3;k++)bar(0xe9af52,[u-.46+k*.1,h-.14+k*.19,.4],[u+.46-k*.1,h-.14+k*.19,.4],.16)
      }
    }else{
      // Eclipse sight: a dark iris, a graduated brass meridian and a suspended prism.
      ring(2.44,7.36,0,brass,.145)
      ring(2.15,7.36,.23,0x8472a2,.19,.43)
      for(let j=0;j<16;j++){
        const tick=r=>[r*Math.cos(j*Math.PI/8),7.36+r*Math.sin(j*Math.PI/8),.14]
        bar(j%4?brass:0xc9a0ea,tick(j%4?2.22:1.94),tick(2.48),.096)
      }
      bar(steel,[0,9.8],[0,8.85],.082)
      for(let j=0;j<6;j++){
        const pt=k=>at(.76*Math.cos(k*Math.PI/3),7.36,.76*Math.sin(k*Math.PI/3))
        tri(j%2?0xe1b4f8:0x925cb9,pt(j),pt(j+1),at(0,8.94))
        tri(j%2?0x4b357e:0x704f9f,pt(j+1),pt(j),at(0,5.78))
      }
    }
  }
}
