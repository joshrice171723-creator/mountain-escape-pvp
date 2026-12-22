import {BRIDGES,bridgeBoards,riverX} from './geography.js'
import {tradeDetail} from './town-trade-detail.js'
import {gateDetail} from './town-gate-detail.js'
import {forgeDetail} from './town-forge-detail.js'
import {SHOP_SITES} from './shop-sites.js'
import {planters} from './town-sites.js'

const cream=0xffe7ae, slate=0x344055, brass=0xe8b35a
const guilds={
  Weapons:[0xb53627,0x873d2b,0xad5035],
  Armor:[0x285199,0x354a62,0x536882],
  Ranged:[0x217865,0x804330,0xae6137],
  Magic:[0x71388d,0x43335f,0x66548d],
  Supplies:[0xc56521,0x365563,0x587682]
}

// Reuse world batches, including the separate unlit glass batch.
export function paveSquare({slab,tri,quad,paving,pick,river}){
  // Leave the northern gate road and the open channel to the world mesh.
  function flags(l,r,z,d,stones){
    const n=Math.ceil((r-l)/1.36),w=(r-l)/n
    slab(0x998974,(l+r)/2,z,r-l,d,.002)
    // Stagger internal joints without moving either curb or consuming extra picks.
    const shift=Math.sin(z*5.23)*.29
    const edge=i=>i===0?l:i===n?r:l+w*(i+shift+.065*Math.sin(i*7.13+z))
    for(let i=0;i<n;i++){
      const a=edge(i),b=edge(i+1)
      slab(pick(stones),(a+b)/2,z,b-a-.017,d-.018,.007)
    }
  }
  for(let j=0;j<80;j++){
    const d=j<24?2/3:1,z=j<24?(j+.5)*d:16.5+j-24
    if(z<14){
      flags(-28,-1.88,z,d,paving)
      flags(1.88,river(z)-1.2,z,d,paving)
      flags(river(z)+1.2,90,z,d,paving)
    }else flags(-28,90,z,d,paving)
  }
  // The eastern garden has a broad processional path and two cross walks.
  slab(0x76a74c,99,36,18,72,.001)
  const pearl=[0xe2d8bb,0xcbbfa5,0xd7c6a3,0xe9d9bf]
  for(let i=0;i<72;i++){
    const z=i+.5
    if(i>=15&&i<23)flags(90,108,z,1,pearl)
    else{
      flags(90,94,z,1,pearl)
    }
  }
  for(const s of [-1,1]){
    // Stop the side inlays at the outer promenade. Leave the central
    // paving clear from the fountain to the compass rose at z = 32.
    for(const [left,right,z] of [[-28,-2,8],[8,26,8],[-28,-9.6,20],[9.6,38,20],[9.6,101,19]]){
      const b=z+s*(z===19?3.64:1.78),x=(left+right)/2,w=right-left
      slab(0x89796c,x,b,w,.115,.018)
      slab(0xe5c490,x,b,w,.034,.021)
    }
    for(const [offset,start] of [[2.1,32],[9.6,24]]){
      const z=(start+72)/2
      slab(0x83766b,s*offset,z,.135,72-start,.0185)
      slab(0xe5c490,s*offset,z,.035,72-start,.022)
    }
    for(const z of [12,32]){
      const inside=z===12?9.6:7
      slab(slate,s*(25+inside)/2,z,25-inside,.29,.016)
      slab(cream,s*(25+inside)/2,z,25-inside,.064,.019)
    }
  }
  function rose(x,z,r){
    const point=(i,k,y)=>[x+Math.sin(i*Math.PI/16)*r*k,y,z+Math.cos(i*Math.PI/16)*r*k]
    for(let i=0;i<32;i++){
      tri(0x152e59,[x,.025,z],point(i,1,.025),point(i+1,1,.025))
      for(const k of [.88,.97])quad(brass,point(i,k,.027),point(i+1,k,.027),point(i+1,k-.025,.027),point(i,k-.025,.027))
      const ray=j=>point(j,j%4===0?.84:j%2?.26:.53,.029)
      tri(i%2?cream:brass,[x,.029,z],ray(i),ray(i+1))
    }
  }
  for(const [x,z,r] of [[-17,8,2.86],[0,8,1.65],[16,8,2.86],[38,19,3.2],[0,32,2.9],[0,66,2.9],[43,42,4],[74,32,4],[87,19,3.2]])rose(x,z,x===0&&z===8?r:r*.62)
  // Radial sett courses and gilt lozenges around the fountain.
  const pt=(i,r,y)=>{
    const a=i*Math.PI/32
    const d=3.4+(r-3.4)*(6.24-3.4)/4
    return [Math.sin(a)*d,y,20+Math.cos(a)*d]
  }
  for(let i=0;i<64;i++){
    const band=(c,l,r,y)=>quad(c,pt(i,l,y),pt(i,r,y),pt(i+1,r,y),pt(i+1,l,y))
    band(0x192f59,3.4,7.4,.031)
    band(brass,3.8,3.92,.034)
    band(brass,7.1,7.24,.034)
    band(i%2?0xdccba8:0xeee1c6,4,6.38,.034)
    band(0x193d78,6.47,7.02,.034)
    quad(brass,pt(i,6.75,.037),pt(i+.5,6.97,.037),pt(i+1,6.75,.037),pt(i+.5,6.51,.037))
    if(i%2===0){
      tri(i%16===0||i%16===14?0x905339:0xbb8652,pt(i,4.1,.037),pt(i+1,6.36,.037),pt(i+2,4.1,.037))
      tri(cream,pt(i,4.1,.038),pt(i+1,6.36,.038),pt(i+1,4.1,.038))
    }
  }
}

function fountain({post,box,shape,gem,chip,beam,tri}){
  const stone=0xd5c4a6,shadow=0x958577,water=0x1587ab,foam=0xe4feff
  const tier=(y,r,h,c,t=1)=>post(c,0,y,20,r,h,t,24)
  tier(.13,3.6,.26,shadow,.96)
  tier(.35,3.42,.22,stone,.94)
  tier(.55,3.17,.24,slate)
  tier(.69,3.2,.07,brass)
  tier(.74,3.15,.08,water)
  // Broken bright crescents catch the water under each falling jet.
  function ripples(y,r,phase){
    for(let i=0;i<8;i++){
      const a=phase+i*Math.PI/4
      const pt=(offset,d,h=0)=>[Math.sin(a+offset)*(r+d),y+h,20+Math.cos(a+offset)*(r+d)]
      for(const side of [-1,1]){
        tri(0x54dcec,pt(-.23,0),pt(.035,.22*side),pt(.19,.03*side))
        tri(foam,pt(-.12,0,.008),pt(.015,.12*side,.008),pt(.095,.02*side,.008))
      }
    }
  }
  ripples(.795,2.45,0)
  ripples(2.218,1.53,Math.PI/8)
  // Separate coping blocks give the outer pool a scalloped stone lip.
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=Math.sin(a),z=Math.cos(a)
    box(i%6===0?brass:i%2?stone:cream,3.15*x,.8,20+3.15*z,.804,.3,.4,a)
    if(i%3===0)shape(chip,i%6?0xbf802a:0xffcc55,3.36*x,.58,20+3.36*z,.23,.29,.23)
  }
  for(const [base,r] of [[.77,1.88],[2.18,1.07]]){
    tier(base+.09,r*.49,.18,stone,.8)
    tier(base+.48,r*.34,.62,slate,.82)
    tier(base+.74,r*.38,.12,brass)
    tier(base+1,r*.41,.43,stone,2.38)
    tier(base+1.25,r,.12,brass)
    tier(base+1.34,r,.1,stone)
    tier(base+1.405,r*.94,.07,water)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+(r<1.5?Math.PI/8:0)
      const reach=r<1.5?.58:.78
      const arc=t=>[Math.sin(a)*(r*.89+t*reach),base+1.43+.68*t-2.1*t*t,20+Math.cos(a)*(r*.89+t*reach)]
      for(let j=0;j<7;j++)beam(j<2||j===6?foam:0x8fe6ff,arc(j/7),arc((j+1)/7),.07-j*.004)
      const [u,y,v]=arc(1)
      shape(chip,foam,u+.095,y+.16,v-.063,.048,.081,.048)
      shape(chip,0x7edffa,u-.12,y+.1,v+.075,.049,.064,.049)
      shape(gem,foam,...arc(1),.26,.09,.26)
    }
  }
  tier(3.73,.42,.29,brass,.7)
  const facet=i=>[.47*Math.sin(i*Math.PI/4),4.52,20+.47*Math.cos(i*Math.PI/4)]
  for(let i=0;i<8;i++){
    const l=facet(i),r=facet(i+1)
    tri([0x00a6df,0x0072cc,0x42dcff,0x087cb8][i%4],l,r,[0,5.36,20])
    tri(i%2?0x005896:0x0baddb,r,l,[0,3.84,20])
    if(i%2===0)beam(0xacf5ff,l,[0,5.36,20],.019)
  }
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    shape(chip,brass,.44*Math.sin(a),4.06,20+.44*Math.cos(a),.15,.49,.15)
  }
}

function gardens({tri,box,beam,post,shape,gem,chip,lantern,wood,oak,iron,pick}){
  for(const [x,z] of planters){
    const s=z<19?1:-1
    box(0x968273,x,.21,z,4.44,.42,3.5)
    box(0xe8d2ad,x,.47,z,4.6,.15,3.68)
    box(0x456a30,x,.56,z,4.18,.13,3.21)
    for(let j=0;j<18;j++){
      const a=j*Math.PI/9,u=x+Math.sin(a)*1.71,v=z+Math.cos(a)*1.27
      const leaf=pick([0x326339,0x547e2d,0x789b35])
      const bloom=pick([0xffe18c,0xc59aff,0xfff7dd,0x935acc])
      const h=1.16+.115*Math.cos(j*2.7+x)
      shape(gem,leaf,u,.81,v,.55,h-.83,.48)
      for(let k=0;k<5;k++){
        const t=k*Math.PI*.4+a
        const petal=(d,w,y)=>[u+d*Math.sin(t)+w*Math.cos(t),h+y,v+d*Math.cos(t)-w*Math.sin(t)]
        tri(bloom,[u,h,v],petal(.19,-.105,.075),petal(.19,.105,.075))
        tri(k%2?0x7da334:0x448338,petal(0,0,-.22),petal(.37,0,.045),petal(.18,.14,-.065))
      }
      shape(gem,0xffb832,u,h+.038,v,.074,.065,.074)
    }
    // Inset benches face the main promenade.
    for(const k of [-1,1]){
      box(iron,x+k*.92,.31,z+s*2.06,.13,.62,.48)
      beam(iron,[x+k*.92,.31,z+s*2],[x+k*.92,1.19,z+s*1.71],.085)
    }
    for(let j=0;j<3;j++)box(oak,x,.61,z+s*(1.89+j*.18),2.42,.1,.16)
    for(const y of [.91,1.13])box(wood,x,y,z+s*1.82,2.42,.18,.08)
    const u=x+(x>0?-1:1)*1.93,v=z+s*1.94
    post(slate,u,.32,v,.26,.64)
    post(iron,u,1.9,v,.079,2.6)
    post(brass,u,3.14,v,.16,.13)
    lantern(u,3.49,v,1.15)
    shape(chip,brass,u,4.23,v,.15,.31,.15)
  }
}

// A sealed gatehouse facing west. The crowned key is architectural decoration.
function gatehouse({box,beam,post,tri,shape,chip,lantern,wood,iron}){
  const sand=0xe3cda7,ash=0x9c8775,wine=0x8a2448,blue=0x29435a
  const wall=(c,x,y,z,d,h,w)=>box(c,x,y,19+z,d,h,w)
  for(let i=0;i<6;i++){
    wall(i%2?sand:ash,51+i*.19,.09+i*.18,0,6-i*.38,.18,10)
    wall(cream,48.07+i*.38,.15+i*.18,0,.13,.067,10.1)
  }
  wall(sand,52.25,4.3,0,3.5,8.6,16)
  for(let i=0;i<10;i++){
    const z=i*.56-2.52
    wall(i%2?wood:0x7f432d,50.4,3.29,z,.34,4.5,.54)
  }
  for(const s of [-1,1]){
    const z=s*6.83
    post(ash,51,.67,19+z,2.08,1.34,1,12)
    post(sand,51,4.61,19+z,1.91,6.57,1,12)
    for(const y of [1.43,6.48,7.74,8.4])post(ash,51,y,19+z,2.05,.24,1,12)
    post(blue,51,8.09,19+z,2,.47,1,12)
    for(let j=0;j<5;j++){
      const r=2.38-j*.43
      post(j%2?blue:slate,51,8.89+j*.65,19+z,r,.7,1-.47/r,12)
    }
    post(brass,51,12.02,19+z,.26,.94,.06)
    shape(chip,brass,51,12.55,19+z,.23,.34,.23)
    wall(wine,49,4.71,z,.12,3.47,1.43)
    tri(wine,[48.94,3,19+z-.72],[48.94,2.22,19+z],[48.94,3,19+z+.72])
    wall(brass,48.92,6.45,z,.15,.13,1.96)
    shape(chip,brass,48.89,4.95,19+z,.15,.95,.53)
    shape(chip,wine,48.78,4.95,19+z,.11,.54,.26)
    wall(ash,50,3.32,3.13*s,.74,4.52,.74)
    for(const y of [1.38,5.4])wall(cream,50,y,3.13*s,.93,.33,1)
    for(const y of [1.71,3.46,5.13]){
      wall(iron,50.17,y,1.43*s,.17,.21,2.76)
      for(const k of [.39,1.38,2.42])shape(chip,brass,50.06,y,19+k*s,.097,.093,.093)
    }
    wall(brass,50.13,3.36,.12*s,.1,4.56,.11)
    wall(iron,49.53,3.78,3.12*s,1.08,.11,.12)
    lantern(49.09,3.08,19+3.12*s,1.38)
  }
  // Alternating radial voussoirs outline the inset arch.
  const edge=(i,r,x)=>[x,5.36+Math.sin(i*Math.PI/18)*r,19+Math.cos(i*Math.PI/18)*r]
  for(let i=0;i<18;i++){
    tri(wood,[50.19,5.36,19],edge(i,2.82,50.19),edge(i+1,2.82,50.19))
    const a=(i+.5)*Math.PI/18
    const crown=i===8||i===9
    box(crown?blue:i%2?cream:sand,49.98,5.36+Math.sin(a)*3.12,19+Math.cos(a)*3.12,crown?.98:.81,.537,crown?.92:.72,0,0,-a)
    beam(brass,edge(i,2.72,50.05),edge(i+1,2.72,50.05),.088)
  }
  shape(chip,brass,49.48,8.46,19,.33,.86,.51)
  for(let i=0;i<10;i++)beam(brass,edge(i*3.6,.67,50.05),edge((i+1)*3.6,.67,50.05),.14)
  wall(brass,50,4.19,0,.17,1.31,.21)
  for(const y of [3.61,3.99])wall(brass,50,y,.24,.17,.19,.49)
  for(let i=0;i<3;i++)wall(i===2?brass:i?blue:slate,52.13,8.82+i*.44,0,4.64-i*.83,.44,12.85)
}


// The shop model is authored with its footprint centered at (0, 2.34).
function shopTools(tools,{cx,cz,c,s,yaw}){
  const point=([x,y,z])=>[cx+2*(c*x+s*(z-2.34)),y*1.5,cz+2*(c*(z-2.34)-s*x)]
  return {
    box:(color,x,y,z,w,h,d,a=0,...angles)=>tools.box(color,...point([x,y,z]),2*w,1.5*h,2*d,yaw+a,...angles),
    shape:(g,color,x,y,z,w,h,d,a=0,...angles)=>tools.shape(g,color,...point([x,y,z]),2*w,1.5*h,2*d,yaw+a,...angles),
    post:(color,x,y,z,r,h,...args)=>tools.post(color,...point([x,y,z]),2*r,1.5*h,...args),
    beam:(color,a,b,w)=>tools.beam(color,point(a),point(b),1.6*w),
    lantern:(x,y,z,size)=>tools.lantern(...point([x,y,z]),1.5*size),
    tri:(color,...points)=>tools.tri(color,...points.map(point)),
    quad:(color,...points)=>tools.quad(color,...points.map(point))
  }
}
export function buildSquare(tools){
  const {gem,chip,wood,oak,iron,pick}=tools
  fountain(tools)
  gardens(tools)
  // Seat the end boards between the existing stone rail piers.
  for(const z of BRIDGES){
    if(z<=0||z>=14)continue
    const span=bridgeBoards(z)*.27
    for(const side of [-1,1]){
      tools.box(0x66452e,riverX(z)+side*span,.018,z,.25,.068,1.96)
    }
  }
  gateDetail(tools)
  tradeDetail(tools)
  forgeDetail(tools)
  const east=([x,y,z])=>[x+54,y,z]
  gatehouse({...tools,
    box:(c,x,...a)=>tools.box(c,x+54,...a),post:(c,x,...a)=>tools.post(c,x+54,...a),
    shape:(g,c,x,...a)=>tools.shape(g,c,x+54,...a),lantern:(x,...a)=>tools.lantern(x+54,...a),
    tri:(c,...p)=>tools.tri(c,...p.map(east)),beam:(c,a,b,...rest)=>tools.beam(c,east(a),east(b),...rest)
  })
  for(const site of SHOP_SITES){
    const {lampX,lampZ,shopLabel:kind}=site
    tools.post(0x816c60,lampX,.32,lampZ,.35,.64,1,8)
    tools.post(iron,lampX,1.55,lampZ,.084,2.12)
    tools.post(brass,lampX,2.55,lampZ,.16,.09)
    tools.lantern(lampX,2.84,lampZ,.98)
    const {box,beam,post,tri,quad,shape,lantern}=shopTools(tools,site)
    const [cloth,dark,tile]=guilds[kind]
    const h=kind==='Magic'?4.36:kind==='Armor'?4.02:3.65
    const timber=(a,y,z,w,b,d,c=wood)=>box(c,a,y,z,w,b,d)
    const line=(c,a,y,b,v,z,w)=>beam(c,[a,y,z],[b,v,z],w)
    for(let i=-5;i<=5;i++)timber(i*.42,.02,2.34,.411,.08,3.94,i%2?oak:0x97522e)
    timber(0,.066,2.72,1.51,.02,3.26,brass)
    timber(0,.079,2.72,1.4,.012,3.15,cloth)
    for(const k of [-1,1]){
      timber(k*2.29,.17,2.34,.22,.34,3.95)
      timber(k*1.59,.51,2.02,.87,.92,1.7,oak)
      timber(k*1.59,1,2.02,.97,.12,1.8)
      for(const z of [1.55,2.35])emblem(k*1.59,1.46,z,.82)
      timber(k*1.67,.17,4.14,1.34,.34,.24)
    }
    timber(0,.17,.54,4.6,.34,.22)
    tools.shell(site)
    timber(0,h/2,.54,4.55,h,.19,0xeac791)
    for(const k of [-1,1]){
      timber(k*2.25,h/2,2.34,.19,h,3.74,0xeac791)
      timber(k*1.64,h/2,4.14,1.37,h,.2,0xeac791)
      timber(k*.96,1.45,4.24,.16,2.9,.24)
    }
    timber(0,(h+2.65)/2,4.14,2,h-2.65,.2,0xeac791)
    // Every side is visible from the square. Frame the back gable and workroom windows.
    for(const k of [-1,1]){
      timber(k*2.2,h/2,.57,.18,h,.2)
      timber(k*1.04,1.81,.55,1.18,1.5,.14)
      timber(k*1.04,1.81,.465,.95,1.25,.05,0xffba54)
      timber(k*1.04,1.81,.423,.08,1.29,.05)
      timber(k*1.04,1.81,.423,.99,.09,.05)
      timber(k*1.04,1.05,.43,1.4,.14,.33,oak)
      line(dark,k*2.26,h,0,h+1.78,.41,.15)
      line(wood,k*1.97,h-.1,k*1.18,h-.86,.397,.12)
      timber(k*2.29,h-.09,2,.14,.22,2.92)
      timber(k*2.29,.64,2,.14,.16,2.92)
      timber(k*2.3,1.91,2,.12,1.54,1.34)
      timber(k*2.377,1.91,2,.045,1.32,1.13,0xffb554)
      timber(k*2.422,1.91,2,.054,1.36,.085)
      timber(k*2.422,1.91,2,.054,.092,1.15)
      timber(k*2.36,1.12,2,.32,.13,1.55,oak)
    }
    timber(0,(h+1.76)/2,.54,.18,h+1.76,.17)
    for(const y of [.64,h])timber(0,y,.54,4.66,.18,.19)
    timber(0,h+.55,.43,1.04,.8,.09,cloth)
    shape(gem,brass,0,h+.55,.35,.28,.35,.08)
    for(const a of [-2.21,2.21])timber(a,h/2,4.22,.16,h,.23)
    for(const y of [2.67,h])timber(0,y,4.22,4.78,.18,.25)
    tri(cream,[-2.32,h,4.14],[2.32,h,4.14],[0,h+1.81,4.14])
    tri(cream,[2.32,h,.6],[-2.32,h,.6],[0,h+1.81,.6])
    for(const k of [-1,1]){
      const roof=(i,z,dy=0)=>[k*i*.39,h+1.94-i*.303+dy,z]
      for(let i=0;i<7;i++)for(let j=0;j<7;j++){
        // Slate courses break at alternating joints. Keep one palette draw per tile.
        const a=.21+j*.55+(j&&i%2?.18:0),b=.21+(j+1)*.55+(j<6&&i%2?.18:0)
        const glaze=pick([tile,dark,tile])
        const points=[roof(i,a),roof(i,b),roof(i+1,b,.06),roof(i+1,a,.06)]
        quad(glaze,...k===1?points:points.reverse())
        quad(dark,roof(i+1,a,.06),roof(i+1,b,.06),roof(i+1,b,-.025),roof(i+1,a,-.025))
        quad(dark,roof(i,b),roof(i+1,b,.06),roof(i+1,b-.012,.06),roof(i,b-.012,.002))
      }
      beam(wood,roof(0,4.07),roof(7,4.07),.15)
      // Gable outriggers, bronze pins and a weatherboard under the eaves.
      line(wood,0,h+1.84,k*2.5,h-.085,4.29,.115)
      line(oak,k*.84,h+.08,k*1.46,h+.63,4.29,.105)
      line(wood,k*1.25,h+.05,k*1.25,h+.79,4.28,.07)
      timber(k*2.17,h-.36,4.32,.18,.81,.16)
      line(oak,k*2.17,h-.65,k*2.52,h-.22,4.32,.11)
      for(const a of [.87,2.17])shape(gem,brass,k*a,h+.01,4.387,.055,.068,.042)
      timber(k*2.64,h-.18,2.14,.13,.17,3.9,dark)
      for(let j=0;j<7;j++)timber(k*2.46,h-.25,.44+j*.56,.38,.13,.08,oak)
      line(dark,k*2.27,h,k*1.13,h+.87,4.22,.135)
      timber(k*1.66,h-.47,4.27,.63,.68,.105,0xffb14f)
      timber(k*1.66,h-.47,4.34,.068,.72,.08)
      timber(k*1.66,h-.47,4.34,.68,.067,.08)
      timber(k*2.16,1.35,4.12,.108,2.7,.108)
      lantern(k*1.83,1.93,4.45,.72)
    }
    timber(0,h+1.95,2.14,.24,.17,4.04,dark)
    for(let j=-5;j<=5;j++){
      const c=Math.abs(j)===5?dark:j%2?cream:cloth
      box(c,j*.42,2.74,3.98,.416,.089,1.24,0,0,.34)
      timber(j*.42,2.41,4.54,.412,.254,.071,c)
      tri(c,[j*.42-.2,2.31,4.58],[j*.42,j===0?2.07:2.15,4.58],[j*.42+.2,2.31,4.58])
    }
    // Enamel trade signs and merchandise share each guild's silhouette.
    function emblem(a,y,z,s){
      const stroke=(c,l,t,r,b,w)=>line(c,a+l*s,y+t*s,a+r*s,y+b*s,z,w*s)
      if(kind==='Weapons'){
        for(const k of [-1,1]){
          stroke(0xe3eff8,-k*.26,-.26,k*.37,.41,.085)
          stroke(brass,-k*.35,-.09,-k*.08,-.35,.079)
          stroke(oak,-k*.25,-.25,-k*.4,-.43,.085)
        }
      }else if(kind==='Armor'){
        shape(gem,brass,a,y,z,.36*s,.43*s,.09*s)
        shape(gem,0x4a83bb,a,y,z+.04*s,.29*s,.35*s,.09*s)
        shape(chip,cream,a,y,z+.14*s,.13*s,.24*s,.046*s)
      }else if(kind==='Ranged'){
        for(const k of [-1,1]){
          stroke(brass,-.19,k*.42,.18,k*.19,.067)
          stroke(cream,-.19,k*.42,-.28,0,.022)
        }
        stroke(brass,.18,.19,.18,-.19,.07)
        stroke(cream,-.37,0,.39,0,.04)
        shape(chip,cream,a+.34*s,y,z,.115*s,.09*s,.057*s)
      }else if(kind==='Magic'){
        stroke(brass,-.16,-.42,.05,.1,.069)
        shape(chip,0x62ecff,a+.09*s,y+.23*s,z,.19*s,.27*s,.15*s,0,-.24)
      }else{
        post(brass,a,y+.17*s,z,.12*s,.39*s)
        shape(gem,0xff5254,a,y-.11*s,z,.29*s,.29*s,.18*s)
        post(cream,a,y+.36*s,z,.16*s,.068*s)
      }
    }
    timber(0,h+.25,4.28,1.67,1.5,.17,brass)
    timber(0,h+.25,4.39,1.52,1.35,.11,cloth)
    emblem(0,h+.25,4.51,1.32)
    for(const k of [-1,1]){
      timber(k*.785,h+.25,4.461,.048,1.44,.055,brass)
      timber(0,h+.25+k*.7,4.462,1.6,.044,.055,brass)
      for(const j of [-1,1])shape(gem,cream,k*.715,h+.25+j*.607,4.476,.043,.055,.027)
    }
    tradeDetail(tools,site)
    tools.shell(null)
  }
}
