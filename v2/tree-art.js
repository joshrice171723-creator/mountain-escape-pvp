// Each tree has its own stable seed so removing a neighbor never reshapes the grove.
const pineColors = {
  'Briar Vale': [0x173e36,0x24573e,0x396f44,0x548741,0x85a74d],
  'Tusk Run': [0x303f28,0x445c2d,0x617e37,0x859541,0xb6ad54],
  Thornwood: [0x172f32,0x21473f,0x326151,0x497a58,0x7e9a62],
  'Copper Rise': [0x343b28,0x4e5930,0x6f7737,0x949144,0xb9a253],
  Stoneford: [0x1f353a,0x294948,0x386359,0x548270,0x85a880],
  'Bone Hollow': [0x253533,0x394c3c,0x516648,0x738156,0xadb377],
  'Flint Ridge': [0x353436,0x474d47,0x657063,0x829076,0xadb493],
  'Old Cairns': [0x1e3039,0x2b4247,0x3e5e5a,0x5d7970,0x8c9f8a],
  'Crag Pass': [0x323439,0x414b48,0x606f59,0x818974,0xa79e84],
  'Dusk Fen': [0x172e31,0x254441,0x3b5e4b,0x60794e,0x929f62],
  'Iron Reach': [0x262c39,0x343e4b,0x475862,0x63777a,0x859989],
  'Cinder Gulch': [0x352d30,0x4c4036,0x685740,0x907448,0xc79754],
  'Grave March': [0x211f31,0x373146,0x51485c,0x6c6476,0x96849a],
  'High Scar': [0x31272c,0x463438,0x67443a,0x8d5841,0xb9834f],
  'Pale Watch': [0x203043,0x30495e,0x45667b,0x829fae,0xc0d6de],
  'Cold Barrow': [0x212f40,0x384a5d,0x516678,0x8599ad,0xd2dbe4]
}
const frostColors = {
  'Pale Watch': [0x263c4a,0x375364,0x608293,0x9ab5c6,0xd6e4ec],
  'Cold Barrow': [0x303849,0x475064,0x697e93,0x9aafc0,0xd2dfea],
  Icefall: [0x1d354a,0x34566c,0x527d95,0x8ab8cb,0xc8e6ef],
  'Rime Peaks': [0x2d344d,0x434e6c,0x657e9e,0x9fbbd7,0xd5e5f9]
}
const snow=[0x96b2ce,0xb5cee2,0xd1e1ef,0xe1eff7,0xf6fbff]
const reed=[0x61612f,0x879045,0xb2a554,0xe1c376]
const fenBark=[0x302b2d,0x433c32,0x554b3b,0x766348]
const winterBark=[0x383341,0x49424b,0x675e64,0x82767a]
const ashBark=[0x30252a,0x443133,0x63413a,0x775046]
const scrub = [0x324929,0x526b2b,0x7e9233,0xa7b341,0xd2c66a]
const clay = [0x602f24,0x944426,0xbf5d27,0xe1862d,0xf2b949]
const moor = [0x393044,0x504252,0x745569,0x966f83,0xc59198]
const heather = [0x36323e,0x4d4353,0x666075,0x897b93,0xb0a4ae]
const moorColors = {
  'Crag Pass': heather,
  'Dusk Fen': [0x263637,0x364f46,0x537054,0x718854,0xa7ab69],
  'Broken Tor': [0x3a3139,0x524044,0x785452,0xa07260,0xc99876],
  'Iron Reach': heather,
  'Cinder Gulch': [0x493131,0x69413b,0x874738,0xac6249,0xd68a50],
  'Grave March': [0x302738,0x45354c,0x5e446a,0x805d84,0xaa839e],
  'Pale Watch': [0x3a394c,0x505069,0x737690,0x939db6,0xbcc7d5]
}
const dryScrub=[0x52402c,0x765635,0x976d39,0xb78b47,0xd4ae61]
const lichen=[0x4b4631,0x656236,0x89834b,0xab9a5b,0xcdb57b]
const emberLeaves=[0x562125,0x88352b,0xb24a28,0xdc702a,0xfaab43]
const copperLeaves=[0x513a36,0x744e3e,0x92674e,0xb38867,0xd7b493]
const summerBark = [0x4d3429,0x644332,0x714832,0x82583d]
const tau = Math.PI*2

export function plant(tree, district, {ground,triangle}) {
  const {x,z,height_target:h,radius:r,biome} = tree
  const y = ground(x,z) ?? tree.ground_Y
  const t = tree.trunkRadius ?? Math.max(.22,h*.045)
  const frost=biome==='frost',pine=biome==='pine'||frost,heath=biome==='moor'
  const fen=district==='Dusk Fen',winter=!!frostColors[district]
  const scorched=district==='Cinder Gulch'||district==='High Scar'
  const bark=fen?fenBark:winter?winterBark:scorched?ashBark:summerBark
  const colors = frost ? frostColors[district]??frostColors.Icefall
    : pine ? pineColors[district]??pineColors.Stoneford
    : heath ? moorColors[district]??moor
    : biome==='clay' ? (winter?copperLeaves:scorched?emberLeaves:clay)
    : district==='Broken Tor'?lichen:scorched?dryScrub:scrub
  let seed = (Math.imul(Math.round(2*x),73856093)^Math.imul(Math.round(2*z),19349663))>>>0
  function rand() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const phase = tau*rand()
  const {cos,sin,max,min}=Math
  function at(a,d,height) {
    return [x+cos(a)*d,y+height,z+sin(a)*d]
  }
  function foot(a,d) {
    const p=at(a,d,0)
    // A root can cross the edge of a separate cliff or bridge surface.
    // Sink into that edge instead of stretching up to its travel height.
    p[1]=max(y-1.6*t,min(y+t,ground(p[0],p[2])??y))-.035
    return p
  }
  function between(a,b,f) {
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]
  }

  // Hold the trunk on its collision axis up to the first fork. Flutes twist
  // into a narrower, off-centre leader high above the path.
  const fork=max(2.46,h*(pine?.34:.39))
  const lean=heath?.19:pine?.035:.09
  const wind=heath?.22*sin(phase):phase
  const head=at(wind,r*lean,h*(pine?.8:.73))
  function trunk(a) {
    const p=at(a+.32,t*.42,0)
    return [at(a,t*1.16,-.43),at(a+.12,t*.87,fork),[head[0]+p[0]-x,head[1],head[2]+p[2]-z]]
  }
  let prev=trunk(phase)
  for(let i=1;i<=6;i++){
    const next=trunk(phase+tau*i/6),shade=[1,2,1,0,1,2][i-1]
    for(let k=0;k<2;k++){
      triangle(prev[k],prev[k+1],next[k],bark[shade])
      triangle(next[k],prev[k+1],next[k+1],bark[k?shade:shade+1])
    }
    prev=next
  }
  for(let j=0;j<4;j++){
    const a=phase+j*tau/4+.2*rand(),end=foot(a,t*(1.86+rand()*.56))
    const crest=at(a,t*.88,t*(1.75+rand()))
    triangle(foot(a-.58,t),crest,end,bark[2])
    triangle(end,crest,foot(a+.58,t),bark[0])
    if(j%2)continue
    for(let k=-1;k<=1;k++){
      const leaf=at(a+.32*k,t*(fen?2.8:2.25),end[1]-y+(.25+rand()*.36)*(fen?2.4:1))
      const side=[end[0]-.16*sin(a),end[1],end[2]+.16*cos(a)]
      triangle(end,leaf,side,fen?reed[k+2]:frost?snow[k+1]:colors[k+2])
      if(fen&&!k)triangle(leaf,[leaf[0],leaf[1]+.36,leaf[2]],[leaf[0]+.1,leaf[1]+.14,leaf[2]+.07],0x9a5e34)
    }
  }

  if(pine){
    // Fold each spray along its own spine. The inner valleys interlock
    // between levels, while the outer ends swing free of the next tier.
    const skirt=max(2.56,h*(.28+.05*rand())),span=h-skirt
    const taper=frost?.18:.163, slope=.035+.035*rand()
    for(let j=0;j<5;j++){
      const count=[5,5,4,3,3][j],step=tau/count,angle=phase+j*2.4
      const base=skirt+span*j*.168,spread=r*(1-j*taper)
      const drift=r*slope*(j/4)**2
      const peak=at(wind,drift,j===4?h:base+span*(.33+.035*rand()))
      const pit=at(wind,drift,base+.065*span)
      const valleys=[]
      for(let i=0;i<count;i++){
        const a=angle+step*(i-.5)
        valleys.push(at(a,spread*(.42+.17*rand()),base+span*(.065+.045*rand())))
      }
      for(let i=0;i<count;i++){
        const a=angle+step*(i+.15*(rand()-.5))
        const left=valleys[i],right=valleys[(i+1)%count]
        const tip=at(a,spread*(.82+.18*rand()),base+span*rand()*.058)
        const ridge=at(a+.11,spread*(.57+.1*rand()),base+span*(.145+.055*rand()))
        const shade=min(3,Math.floor(j*.74+rand()+.33))
        const load=frost?.55+.31*rand():winter&&j>1?.4:0
        const top=load?snow:colors
        const light=load?min(4,2+Math.floor(j*.45+rand())):shade+1
        triangle(left,peak,ridge,top[light])
        triangle(ridge,peak,right,top[light-1])
        if(load){
          // A broken snow lip leaves a blue needle fringe at each tip.
          const lip=between(ridge,tip,load)
          lip[1]+=.026*span
          triangle(left,ridge,lip,snow[light-1])
          triangle(lip,ridge,right,snow[light])
          triangle(left,lip,tip,colors[shade])
          triangle(tip,lip,right,colors[max(0,shade-1)])
        }else{
          triangle(left,ridge,tip,colors[shade+1])
          triangle(tip,ridge,right,colors[shade])
        }
        triangle(left,tip,pit,colors[max(0,shade-1)])
        triangle(tip,right,pit,colors[max(0,shade-2)])
        if(!j&&i%2===0){
          const joint=at(a,0,skirt-.09)
          triangle(at(a-1.15,t*.55,skirt+.21),joint,tip,bark[1])
          triangle(tip,joint,at(a+1.15,t*.55,skirt+.21),bark[2])
        }
      }
    }
    return
  }

  // Sweep the crown across the moor, lift the copper fans, and keep
  // scrub wide and low. Shoulder facets break the outline of each tuft.
  const copper=biome==='clay'
  const lobes=copper?5:4
  for(let j=0;j<=lobes;j++){
    const leader=j===lobes,a=phase+j*tau/lobes+.24*rand()
    const lee=heath?cos(a-wind):0
    const reach=leader?lean:.46+.09*rand()+.14*lee
    const center=at(leader?wind:a,r*reach,0)
    const width=r*(1-reach)*(leader?.69:1)
    const cy=leader?.835:copper?.6+.15*rand():heath?.61-.065*lee+.085*rand():.55+.13*rand()
    const rise=leader?1-cy:heath?.12:copper?.185:.155
    const depth=heath?.095:.135
    const pit=[center[0],y+max(2.53,h*(cy-depth)),center[2]]
    const peak=[center[0]+width*.14*cos(wind),y+h*(cy+rise),center[2]+width*.14*sin(wind)]
    if(!leader){
      // Bent branch with a tapering triangular cross-section.
      const elbow=at(a+.17,r*reach*.63,max(fork+.08,h*(cy-depth*.9)))
      const end=between(pit,peak,.36)
      const joint=at(a,0,fork-.07),high=at(a,0,fork+t*1.1)
      const edges=[]
      for(const side of [-1,1]){
        const root=at(a+side*1.25,t*.63,fork)
        const edge=[elbow[0]-side*t*.34*sin(a),elbow[1]+t*.53,elbow[2]+side*t*.34*cos(a)]
        triangle(root,joint,elbow,bark[1])
        triangle(root,elbow,edge,bark[side<0?2:1])
        triangle(root,edge,high,bark[3])
        triangle(edge,elbow,end,bark[2])
        edges.push(edge)
      }
      triangle(edges[0],edges[1],high,bark[2])
      triangle(edges[0],edges[1],end,bark[3])
    }
    function leaf(angle,size,level){
      return [center[0]+width*size*cos(angle),y+h*level,center[2]+width*size*sin(angle)]
    }
    const rim=[],cap=[]
    for(let i=0;i<6;i++){
      const angle=a+i*tau/6
      rim.push(leaf(angle,.74+.26*rand(),cy+.055*(rand()-.5)))
      if(!(i%2))cap.push(leaf(angle+.31,.46+.26*rand(),cy+rise*(.56+.31*rand())))
    }
    const tint=leader?3:1+Math.floor(rand()*2)
    for(let i=0;i<3;i++){
      const l=rim[2*i],m=rim[2*i+1],n=rim[(2*i+2)%6],p=cap[i],q=cap[(i+1)%3]
      triangle(l,m,pit,colors[0])
      triangle(m,n,pit,colors[1])
      triangle(l,p,m,colors[tint])
      triangle(m,p,q,colors[tint+1])
      triangle(m,q,n,colors[tint])
      triangle(p,peak,q,winter?snow[2+i%2]:colors[leader||i===1?4:3])
      if(heath&&!leader){
        const drop=between(l,m,.44)
        drop[1]=max(y+2.55,drop[1]-(fen?1.64:.82)*(.7+.56*rand()))
        triangle(l,m,drop,colors[1+i%2])
      }else if(i===0||leader){
        const bud=between(l,m,.5)
        bud[1]+=.075*h
        triangle(l,bud,m,colors[tint+1])
        triangle(l,p,bud,colors[tint])
        triangle(bud,p,m,colors[tint+1])
      }
    }
  }
}
