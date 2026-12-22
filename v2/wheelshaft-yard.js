// Recessed details in the western machine yard. Sized in world units, below the feet.
export function westernYard({quad,tri,disc,at,rubble}){
  let seed=725
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pt=(u,v,y)=>at(u,v,y)
  function plank(x,z,w,d,h,c,a=0){
    const cs=Math.cos(a),sn=Math.sin(a)
    const p=(i,j)=>pt(x+cs*w*i*.5-sn*d*j*.5,z+sn*w*i*.5+cs*d*j*.5,h)
    quad(c,p(-1,-1),p(-1,1),p(1,1),p(1,-1))
  }
  function inset(u,v,y,r,c,n=12){
    const [x,,z]=pt(u,v,y)
    disc(x,z,y,r,r,c,n)
  }
  const rock=[0x474444,0x555352,0x706960,0x867869,0xa39682],iron=0x353439,black=0x211f23
  for(const sign of [-1,1]){
    for(let j=0;j<7;j++){
      const u=sign*(3.4+j*1.16)
      if((j+21)%4===1)continue
      for(const side of [-1,1]){
        const v=side*.65+sign*j*j*.01
        plank(u+.086,v,.47,.49,.035,0x282529)
        plank(u+.086,v,.36,.45,.038,0x665249)
        for(const k of [-1,1])inset(u+.086,v+k*.194,.048,.052,0xc29464,6)
      }
    }
    for(let j=0;j<18;j++){
      const u=sign*(10.34+roll()*2.11),v=(roll()-.5)*2.24+sign*.36
      const [x,,z]=pt(u,v,.02)
      rubble(x,z,.088+roll()*.163,.044+roll()*.091,rock)
    }
    plank(sign*11.4,sign*.43,.38,2.7,.051,0x453329,.11*sign)
    for(const v of [-.7,.76]){
      plank(sign*11.4,v+sign*.43,.46,.24,.065,iron,sign*.11)
      inset(sign*11.4,v+sign*.43,.078,.075,0xb47a45,6)
    }
  }
  // Split oak tie with a ragged end and discarded splinters.
  plank(8.09,2.81,2.44,.35,.033,0x573826,-.26)
  plank(8.04,2.77,2.31,.21,.044,0x95633e,-.26)
  for(let i=0;i<6;i++){
    const x=6.85+roll()*.32,z=2.91+i*.05
    tri(i%2?0xb87b43:0x8b5b32,pt(x,z,.049),pt(x-.38-roll()*.26,z+.21,.053),pt(x+.04,z+.076,.05))
    plank(6.18+roll()*.65,3.43+roll()*.36,.18+roll()*.51,.054,.041,0x8d6545,-.5+roll())
  }
  // A stone-lined drain crosses the lowest point. A shallow fan of calcite marks its inlet.
  const gx=-1.9,gz=7.63
  plank(gx,gz,1.65,5.34,.019,0x423d38)
  plank(gx,gz,1.11,4.86,.025,0x151f22)
  for(const k of [-1,1]){
    plank(gx+k*.55,gz,.104,4.97,.04,0x99734c)
    for(let i=0;i<9;i++)plank(gx+k*.78,gz-2.33+i*.582,.35,.54,.041,rock[1+i%4],.02*roll())
  }
  for(let i=0;i<20;i++){
    const z=gz-2.33+.247*i
    plank(gx,z,.99,.108,.038,0x494444)
    plank(gx,z-.041,.96,.021,.045,0x967858)
  }
  for(let i=0;i<35;i++){
    const v=10.12+i*.126,u=gx-.46*Math.sin(i*.137)-i*.092
    plank(u,v,.51+.16*Math.sin(i*.42),.271,.021,i%4===1?0x445f61:0x314c52,.26)
    if(i%2===0)plank(u+.25,v,.136+.03*roll(),.21,.022,0x949884,.46)
    if(i%5===0)plank(u-.12,v,.195,.023,.026,0x8dbaba,-.27)
  }
  // Slate footway, uneven edges and missing pavers.
  for(let i=0;i<27;i++){
    const x=i*.81-9.44,z=4.44+.61*Math.cos(i*.33)+.17*roll()
    if(i===2||i===16||i===19)continue
    for(const k of [-1,1]){
      const u=x+.19*k,v=z+k*.33
      if(Math.hypot(u,v)<3.66||roll()<.12)continue
      const p=(a,b,y)=>pt(u+a,v+b,y)
      const c=rock[i%3+1]
      const a=p(-.35,-.19,.029),b=p(-.34,.21,.025),e=p(.32,.28,.024),f=p(.36,-.13,.025)
      quad(c,a,b,e,f)
      quad(rock[i%3+2],p(-.28,-.25,.022),a,f,p(.22,-.27,.026))
      tri(0x373332,b,p(.22,.38,.018),e)
    }
  }
  // Half-buried broken spur gear, with one exposed keyed shaft and missing teeth.
  const x=5.9,z=6.81
  inset(x,z,.022,1.6,0x42372c,24)
  inset(x,z,.026,1.41,0x282326,24)
  for(let i=0;i<22;i++){
    const a=i*2*Math.PI/22,c=Math.cos(a),s=Math.sin(a)
    if(i>=7&&i<=10)continue
    plank(x+c*1.07,z+s*1.07,.27,.34,.038,i%3?0x855739:0x996640,a)
    plank(x+c*1.29,z+s*1.29,.29,.168,.041,0x9b6a41,a)
    if(i%4===0)plank(x+c*.59,z+s*.59,1.05,.19,.044,0x94613e,a)
  }
  inset(x,z,.046,.41,0x9e6a3d)
  inset(x,z,.05,.224,0x36282a,8)
  for(let i=0;i<17;i++){
    const [u,,v]=pt(x-.97+roll()*1.27,z+1.13+roll()*.63,0)
    rubble(u,v,.098+roll()*.19,.061+roll()*.041,rock)
  }
  // Service chain and its anchor eye, below the lip of the repair patch.
  const loop=(x,z,r,a,c)=>{
    for(let j=0;j<8;j++){
      const t=j*Math.PI/4
      plank(x+r*Math.cos(t)*Math.cos(a)-.62*r*Math.sin(t)*Math.sin(a),z+r*Math.cos(t)*Math.sin(a)+.62*r*Math.sin(t)*Math.cos(a),r*.49,r*.81,.067,c,a+t)
    }
  }
  loop(8.9,5.5,.33,.48,0xa57a4d)
  for(let j=0;j<12;j++)loop(8.7-j*.211,5.61+.24*Math.sin(j*.39)+j*.06,.157,j%2?-.59:.17,j%2?0x3e3840:0x75645a)
  for(let j=0;j<8;j++){
    const u=11.85+.338*j,v=9.3+.22*Math.sin(j*2)
    if(j===5)continue
    plank(u,v,.321,2.58+.32*roll(),.026,[0x664230,0x815135,0x74452d,0x8b5e43][j%4],.029*j)
    for(const s of [-1,1])inset(u,v+s*.89,.039,.049,0x362d29,6)
  }
  for(const s of [-1,1])plank(13.02,9.3+s*.77,3.04,.136,.041,iron,-.07)
}

