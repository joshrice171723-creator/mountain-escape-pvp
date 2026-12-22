// Physical cover follows the surveyed cells. The low edge is shootable.
// Each adjoining pier interrupts sight and stays inside its own tile.
const bark=[0x57372d,0x845235,0xa86c3d,0x744333,0x62372b]
const moss=[0x46612e,0x67813c,0x97a94e,0x485e29]
const brass=[0x77442b,0xb67136,0xf2bd68,0xcd8442]
const iron=[0x20343a,0x405360,0x627783,0x3c5053]
const copper=[0x195254,0x327f78,0x65a695,0x397268]
const ochre=[0x62393b,0x874638,0xa15f42,0xc27d55,0x6f3941]
const shale=[0x251e3d,0x37315a,0x58517e,0x474069]
const violet=[0x7353ca,0x9866e8,0xdabaff,0x6d64c9,0x647de3]
export function detailCover({box,beam,tri,quad,layer},group,index){
  const [x,z]=group.screen,[cx,cz]=group.rail[2]
  const vertical=group.rail[0][0]===cx
  const id=Number(group.card.split('G').pop())
  const post=(u,y,v)=>[x+u,y,z+v]
  const rail=(u,y,v)=>[cx+(vertical?v:u),y,cz+(vertical?u:v)]
  // Draw directly into the existing static batches. Profiles are ordered
  // by height, or distance along the rail for the lying timbers and pipe.
  function profile(at,colors,rings,n=7,phase=.19){
    let prev
    for(const [h,r,u=0,v=0,tilt=0] of rings){
      const ring=[]
      for(let k=0;k<n;k++){
        const t=phase+k*Math.PI*2/n
        ring.push(at(u+r*Math.cos(t),h+tilt*Math.sin(t),v+r*Math.sin(t)))
      }
      if(prev)for(let j=0;j<n;j++){
        const k=(j+1)%n
        quad(colors[(j+id)%colors.length],prev[j],prev[k],ring[k],ring[j])
      }
      prev=ring
    }
    for(let k=1;k<n-1;k++)tri(colors[2],prev[0],prev[k],prev[k+1])
    return prev
  }
  function crystal(at,u,y,v,r,h,dx,dz,colors){
    const edges=profile(at,colors,[[y,r,u,v],[y+h*.71,r*.74,u+dx*.67,v+dz*.67,h*.045]],5,.6+v*2)
    const tip=at(u+dx,y+h,v+dz)
    for(let i=0;i<5;i++)tri(colors[(i+1)%colors.length],edges[i],edges[(i+1)%5],tip)
  }
  function leaves(at,u,y,v,scale){
    for(let j=0;j<6;j++){
      const t=j*2.4+id,a=scale*Math.cos(t),b=scale*Math.sin(t)
      const mid=at(u+.48*a,y+.45*scale,v+.48*b)
      const end=at(u+a,y+(.42+.18*(j%3))*scale,v+b)
      for(const s of [-1,1]){
        const side=at(u+.48*a+s*.24*b,y+.24*scale,v+.48*b-s*.24*a)
        tri(s>0?0x73933c:0x45692c,at(u,y,v),mid,side)
        tri(s>0?0xb7c957:0x84a446,end,mid,side)
      }
    }
  }
  function band(at,y,r,colors=brass,n=8){
    profile(at,colors,[[y-.074,r-.04],[y-.048,r],[y+.048,r],[y+.074,r-.04]],n)
  }
  const along=(y,v=0)=>(u,s,h)=>rail(s,y+u,h+v)
  function gem(at,u,y,v,w,h,side){
    const corners=[at(u,y+h,v),at(u+w,y,v),at(u,y-h,v),at(u-w,y,v)]
    for(let j=0;j<4;j++)tri([0xffecb7,0xe79f4e,0xa36434,0xf4c074][j],corners[j],corners[(j+1)%4],at(u,y,v+.05*side))
  }
  if(index===0){
    // The timber split along the grain. Amber shelf fungi, sprouts and a
    // branching root distinguish the standing trunk from the fallen one.
    profile(post,bark,[[0,.47],[.5,.36],[1.4,.28,.05,.02],[2.37,.335,-.035,0],[2.62,.315,-.025,.02,.145]],9)
    for(let i=0;i<5;i++){
      const t=i*1.255+id,a=Math.cos(t),b=Math.sin(t)
      beam(0x77503a,post(a*.14,1.02,b*.14),post(.405*a,.06,.405*b),.115,.17)
    }
    for(const s of [-1,1]){
      beam(0x73432a,post(.025,1.59,0),post(s*.361,2.25,-s*.24),.133)
      leaves(post,s*.269,2.15,-s*.18,.205)
    }
    profile(post,moss,[[2.56,.342,-.025,.02,.145],[2.7,.27,-.018,.02,.105]],8)
    for(let i=0;i<3;i++){
      const a=.22+2.29*i
      profile(post,[0xbc582b,0xe77931,0xffbd58,0xda7d3f],[[.82+i*.36,.107],[.9+i*.36,.139],[.94+i*.36,.056]]
        .map(([h,r])=>[h,r,Math.cos(a)*.315,Math.sin(a)*.315]),6)
    }
    const log=along(.337)
    profile(log,bark,[[-2.45,.27],[-1.86,.31],[-.21,.285],[.98,.339],[2.45,.288]],9)
    for(const s of [-1,1]){
      const end=s*2.46
      profile(log,[0xa37544,0xe3aa63,0xf0c281],[[end,.23],[s*2.47,.211]],9)
      for(let k=0;k<3;k++)beam(0x593123,rail(s*.12,.56,k*.11-.135),rail(s*2.2,.585,k*.115-.15),.027)
    }
    for(let j=0;j<5;j++){
      const u=j-2,v=Math.sin(j+id)*.117
      profile(rail,moss,[[.52,.255,u,v],[.667+(j%2)*.046,.21,u,v,.04]],6)
      if((id+j)%2)leaves(rail,u,.642,v,.22)
      else beam(0x885439,rail(u-.18,.4,v),rail(u+.17,.745,v+.07),.108)
    }
  }else if(index===1){
    const drum=group.card==='M12X-1-G4'||group.card==='M12X-1-G10'
    if(drum){
      // Working winding drums keep the copper rail clear of the wheel.
      box(0x263140,x,.29,z,.993,.58,.993)
      for(const s of [-1,1]){
        box(0x88512e,x+s*.38,1.4,z,.2,2.28,.77)
        beam(0xceb073,post(s*.38,.68,-.3),post(s*.38,2.28,.3),.105)
      }
      profile((u,h,v)=>post(h,u+1.53,v),brass,[[-.29,.37],[.29,.37]],12)
      box(0x3f4047,x,2.49,z,.98,.25,.91)
      box(0xffbc6a,x,2.35,z+.417,.54,.11,.06)
    }else{
      profile(post,iron,[[.015,.47],[.31,.46],[.54,.35],[2.14,.35],[2.38,.465],[2.49,.43]],8)
      profile(post,copper,[[.49,.366],[2.13,.366]],8)
      for(const h of [.415,1.99,2.39])band(post,h,h===2.39?.489:.411)
      for(const s of [-1,1]){
        beam(0xc88844,post(s*.39,.26,0),post(s*.39,2.3,0),.088)
        gem(post,0,1.33,s*.369,.22,.38,s)
      }
      layer('light')
      profile(post,[0x7ac9d8,0xc3faff,0x8ee3ef],[[2.49,.275],[2.66,.26]],8)
      layer('base')
      profile(post,iron,[[2.652,.34],[2.71,.36],[2.84,.13]],8)
    }
    for(const [y,v,r] of [[.245,-.145,.184],[.446,.067,.225]]){
      const tube=along(y,v)
      profile(tube,y>.3?copper:iron,[[-2.48,r],[2.48,r]],8)
      for(const j of [-2.32,0,2.32])band(tube,j,r+.049)
    }
    for(const u of [-1.55,1.55]){
      beam(0x4d3631,rail(u,.1,-.32),rail(u,.615,-.095),.138)
      beam(0x4d3631,rail(u,.1,.36),rail(u,.615,.22),.138)
      beam(0xd39146,rail(u,.63,-.24),rail(u,.68,.273),.103)
    }
  }else if(index===2){
    // Chisel-cut basalt, hammered gold setting and the Ledger's triple lozenge.
    profile(post,ochre,[[0,.49],[.32,.49],[.67,.398],[2.13,.38],[2.37,.482],[2.53,.44]],8,Math.PI/8)
    for(const y of [.31,.63,2.22,2.5])band(post,y,y===.63?.424:.489)
    for(const s of [-1,1]){
      for(const swap of [false,true]){
        const face=(u,y,v)=>swap?post(v,y,u):post(u,y,v)
        gem(face,0,1.49,s*.38,.212,.365,s)
        beam(0x8f572f,face(0,.7,.371*s),face(0,1.15,.371*s),.072)
        beam(0x8f572f,face(0,1.83,.371*s),face(0,2.22,.371*s),.072)
      }
    }
    profile(post,brass,[[2.53,.349],[2.65,.334],[2.81,.102]],8)
    for(let j=-2;j<=2;j++){
      const h=.56+.072*((j+id+6)%3)
      profile(rail,ochre,[[.024,.49,j],[h-.146,.48,j],[h,.353,j,.024,.034]],8,Math.PI/8)
      for(const s of [-1,1])gem(rail,j,.317,s*.444,.085,.136,s)
      if(!(j%2))profile(rail,brass,[[h-.06,.322,j],[h+.049,.287,j]],8)
    }
    for(const s of [-1,1])beam(0xd1a366,rail(-2.27,.172,s*.429),rail(2.27,.172,s*.429),.044)
  }else{
    // Nightfall. Angular amethyst seams grow from dark, fractured basalt.
    profile(post,shale,[[.01,.47],[.66,.485],[1.61,.316,.025,.054,.185]],7)
    crystal(post,.02,.9,.035,.338,1.973,.035,-.04,violet)
    for(let j=0;j<5;j++){
      const t=j*1.2566+id,a=Math.cos(t),b=Math.sin(t)
      crystal(post,a*.276,.265,b*.276,.177,1.02+(j%3)*.382,a*.15,b*.155,j%2?shale:violet)
    }
    for(let j=-2;j<=2;j++){
      const h=.34+((id+j+3)%3)*.068
      profile(rail,shale,[[.03,.475,j],[h,.414,j,.02,.09]],7)
      crystal(rail,j-.155,h-.16,.046,.207,.392+.058*((id+j+3)%3),-.103,-.024,violet)
      crystal(rail,j+.166,h-.16,-.103,.158,.33,.129,-.056,shale)
      if((j+id)%2){
        layer('light')
        crystal(rail,j+.17,h-.094,.22,.082,.23,.075,.05,[0x7d65c8,0xb09bec,0xbfa0fa,0xa180df,0x9a76d4])
        layer('base')
      }
    }
  }
}
