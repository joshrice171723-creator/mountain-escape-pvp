// The four discovery tiles stay clear under the silhouettes. All detail uses
// the existing static terrain and emissive batches, including the open backs.
export function discovery({box,beam,tri,quad,layer},index,x,z){
  const at=(u,y,d=0)=>[x+u,y,z+d]
  const block=(color,u,y,d,w,h,t)=>box(color,...at(u,y,d),w,h,t)
  const brass=0xba8440,gilt=0xe7ba68,iron=0x302e39,oak=0x78402b
  const tau=2*Math.PI
  function jewel(point,w,h,depth,colors,n=6){
    const [u,y,v]=point
    const rim=k=>[u+w*Math.cos(k*tau/n),y+.09*h*Math.sin(3*k),v+depth*Math.sin(k*tau/n)]
    for(let k=0;k<n;k++){
      tri(colors[k%colors.length],rim(k),rim(k+1),[u+.19*w,y+h,v])
      tri(colors[(k+1)%colors.length],rim(k+1),rim(k),[u-.11*w,y-h,v])
    }
  }
  function hoop(radius,thickness,point,color,bevel,n=32){
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n
      quad(i%5===0?bevel:color,point(a,radius),point(b,radius),point(b,radius-thickness),point(a,radius-thickness))
    }
  }
  function glow(p,w,h,t,color){
    layer('light');box(color,...p,w,h,t);layer('base')
  }
  function cage(u,y,d){
    block(iron,u,y+.31,d,.49,.12,.49)
    block(brass,u,y-.28,d,.43,.1,.43)
    glow(at(u,y,d),.31,.52,.31,0xffcf73)
    for(const side of [-1,1])block(oak,u+side*.184,y,d,.047,.55,.37)
  }
  // A worn collar of foundation stones replaces the glowing objective circle.
  for(let i=0;i<20;i++){
    if((i+index*2)%7===0)continue
    const rim=(a,r,y)=>at(r*Math.sin(a),y,r*Math.cos(a))
    const a=i*tau/20,b=a+.297,r=1.79+.12*Math.sin(i*4),h=.035+.012*Math.sin(i)
    quad([0x745039,0x47505b,0x8f7352,0x51486c][index],rim(a,1.28,h),rim(a,r,h),rim(b,r,h),rim(b,1.28,h))
    quad([0x9d7951,0x926b4b,0xc39b60,0x9b8bb1][index],rim(a,1.23,h),rim(a,1.29,h),rim(b,1.29,h),rim(b,1.23,h))
  }
  if(index===0){
    // Twin trunks have grown together above the old survey slab.
    const bark=[0x412721,0x683a26,0x875035,0x4f3026,0x995b36]
    const leaves=[[0x253e35,0x4d6534,0x7e8836],[0x374d29,0x749339,0x99a73c],[0x234037,0x4a6c38,0x677c2e]]
    for(const s of [-1,1]){
      const stem=[[1.54,0,0,.43],[1.62,.58,-.04,.32],[1.5,1.68,.13,.24],[1.65,2.45,.05,.31],[.97,3.23,-.09,.21],[.23,3.74,.17,.12]]
      const section=(j,k)=>{
        const [u,y,d,r]=stem[j],a=k*tau/7+.23*j
        return at(s*u+r*Math.cos(a),y,d+r*Math.sin(a))
      }
      for(let j=0;j<stem.length-1;j++)for(let k=0;k<7;k++)
        quad(bark[(k+2)%5],section(j,k),section(j,k+1),section(j+1,k+1),section(j+1,k))
      for(const t of [-1,1]){
        beam(bark[1],at(s*1.56,.74,.08),at(s*1.26,.08,t*.92),.18)
        beam(bark[2],at(s*1.26,.08,t*.92),at(s*.69,.035,t*1.29),.09)
        beam(bark[3],at(s*1.61,2.24),at(s*2.34,3,t*.41),.24)
        beam(bark[2],at(s*2.34,3,t*.41),at(s*2.57,3.45,t*1.08),.14)
      }
    }
    for(let i=0;i<19;i++){
      const u=2.68*Math.sin(i*2.4),d=1.21*Math.cos(i*2.4),y=4.46-Math.abs(u)*.35+.34*Math.sin(i*4)
      jewel(at(u,y,d),.76+.3*Math.cos(i),.53+.15*Math.cos(i*3),.85,leaves[i%3],7)
      if(i%2===0){
        const h=.55+.15*(i%4)
        beam(0x567037,at(u,y,d),at(u+.11,y-h,d),.048)
        jewel(at(u+.11,y-h,d),.13,.2,.13,[0xe86922,0xffb43c,0xb14d20])
      }
    }
    beam(0x4d3024,at(0,3.95),at(0,3.11),.07)
    cage(0,2.91,0)
  }else if(index===1){
    // The engine's iron flywheel, heavy drive spindle and copper-green buckets.
    const y=3.51,teal=0x367471,copper=0xb66b36
    const wheel=(a,r,d=0)=>at(Math.cos(a)*r,y+Math.sin(a)*r,d)
    for(const s of [-1,1]){
      const u=s*1.66
      for(let j=0;j<5;j++)block(j%2?0x4a5861:0x36414e,u,.24+j*.47,0,.69-j*.045,.45,1.1-j*.08)
      block(iron,u,2.82,0,.39,1.14,.62)
      for(const h of [.37,2.31,3.28])block(copper,u,h,0,.76,.14,.98)
      for(const side of [-1,1]){
        const d=side*.41
        beam(iron,at(u,2.17,d),at(s*.55,3.51,d),.14)
        beam(0x525966,at(u,3.51,d),at(0,3.51,d),.23)
      }
      cage(u,2.79,s*.59)
      const p=(a,r)=>wheel(a,r,.33*s)
      hoop(1.56,.24,p,iron,0x544344)
      hoop(1.51,.057,p,copper,brass)
      hoop(1.37,.045,p,teal,0x77afa1)
      for(let i=0;i<10;i++){
        const a=tau*i/10
        beam(i%2?oak:0x895334,p(a,.28),p(a,1.34),.135,.16)
        block(gilt,Math.cos(a)*1.43,y+Math.sin(a)*1.43,.37*s,.095,.095,.09)
      }
      const hub=(a,r)=>wheel(a,r,.54*s)
      hoop(.38,.21,hub,brass,gilt,12)
      hoop(.19,.18,(a,r)=>wheel(a,r,.61*s),iron,iron,12)
    }
    for(let i=0;i<20;i++){
      const a=tau*i/20
      quad(i%2?teal:0x50857a,wheel(a,1.45,-.36),wheel(a+.105,1.71,-.36),wheel(a+.105,1.71,.36),wheel(a,1.45,.36))
      beam(0xde9752,wheel(a+.105,1.71,-.39),wheel(a+.105,1.71,.39),.073)
    }
    beam(iron,at(0,y,-.56),at(0,y,.56),.56)
  }else if(index===2){
    // Limestone counting-house arch. Both sides show the scales and assay stamp.
    for(const s of [-1,1]){
      const u=s*1.67
      for(let i=0;i<7;i++){
        const w=i===0||i===6?.84:.6
        block([0x80654f,0x997652,0xab8962][i%3],u,.24+.49*i,0,w,.47,.78)
        if(i===0||i===5||i===6)block(brass,u,.44+.49*i,0,w+.09,.087,.86)
      }
      for(const face of [-1,1]){
        block(0x3e3b40,u,1.72,face*.403,.38,2.31,.052)
        for(let i=0;i<5;i++)block(gilt,u,1.03+.31*i,face*.445,.22,.045,.055)
        cage(u,2.7,face*.52)
      }
      // Two triangular slings and shallow copper dishes.
      const height=s===1?2.3:2.58
      beam(brass,at(s*.78,3.5-s*.14),at(s*.78,height+.45),.036)
      for(let i=0;i<10;i++){
        const edge=a=>at(s*.78+.36*Math.cos(a),height,.36*Math.sin(a))
        const a=i*tau/10,b=(i+1)*tau/10
        tri(i%2?gilt:brass,edge(a),edge(b),at(s*.78,height-.16))
        if(i%3===0)beam(brass,edge(a),at(s*.78,height+.45),.024)
      }
    }
    for(let i=0;i<13;i++){
      const a=i*Math.PI/13,b=a+.224
      const arch=(t,r,d)=>at(r*Math.cos(t),3.31+r*.74*Math.sin(t),d)
      const r=i===6?2.18:1.97
      for(const d of [-.37,.37])quad(i===6?gilt:i%2?0xaf885c:0x89674c,arch(a,1.34,d),arch(b,1.34,d),arch(b,r,d),arch(a,r,d))
      quad(0x48382f,arch(a,1.34,-.37),arch(b,1.34,-.37),arch(b,1.34,.37),arch(a,1.34,.37))
      quad(0x8b6b4b,arch(a,r,.37),arch(b,r,.37),arch(b,r,-.37),arch(a,r,-.37))
    }
    block(iron,0,3.99,0,.19,.99,.19)
    beam(gilt,at(-1.04,3.68),at(1.04,3.32),.12)
    jewel(at(0,3.52),.26,.32,.22,[brass,gilt,0xfbcd6b])
  }else{
    // An armillary held above an open passage on two broken basalt piers.
    const orbit=(angle,tilt)=>(a,r)=>{
      const u=r*Math.cos(a),v=r*Math.sin(a)*Math.sin(tilt)
      return at(u*Math.cos(angle)-v*Math.sin(angle),3.7+r*Math.sin(a)*Math.cos(tilt),v*Math.cos(angle)+u*Math.sin(angle))
    }
    for(const side of [-1,1]){
      const u=1.87*side
      for(let i=0;i<4;i++)block(i%2?0x3e355b:0x251e43,u,.3+.59*i,0,.66-.09*i,.58,.69)
      for(const y of [.15,1.73,2.38])block(brass,u,y,0,.71,.1,.75)
      beam(0x9a78b7,at(u,2.38),at(u,3.73),.13)
      jewel(at(u,3.74),.27,.53,.27,[gilt,0xb495ba,brass])
      for(const face of [-1,1])glow(at(u,1.17,.35*face),.065,.67,.033,0xb895fc)
    }
    const p=orbit(0,0)
    hoop(1.89,.115,p,brass,gilt,48)
    hoop(1.66,.046,p,0xa8b8ef,0xb187d2,48)
    for(const s of [-1,1]){
      const q=orbit(s*.74,s*.96)
      hoop(1.61,.067,q,0x9e83c4,gilt,36)
    }
    for(let k=0;k<32;k++){
      const a=k*tau/32
      tri(gilt,p(a-.02,1.79),p(a+.02,1.79),p(a,k%4===0?2.04:1.92))
    }
    beam(brass,at(0,5.58),at(0,4.37),.048)
    layer('light')
    jewel(at(0,3.7),.44,.92,.42,[0xefbcff,0xae7ef2,0x7461d2,0x93d6ff],6)
    layer('base')
  }
}
