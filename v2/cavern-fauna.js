// +Z is forward. The monster baker merges all marks into the moving part.
const sides=[-1,1],ink=0x1b1725,bone=0xf7e1b9,brass=0xc18438

export function buildRat(kind,{part,core,gem,cube,spike}){
  const gear=kind==='gearRat',wax=kind==='candleRat'
  const coat=gear?0x3d4955:wax?0x935132:0x64505a
  const guard=gear?0x798c90:wax?0xe7a462:0xa98979
  const skin=gear?0xc48b79:0xda8c82
  core(coat,0,.421,-.182,.709,.713,.947)
  core(guard,0,.402,.167,.51,.5,.667)
  core(coat,0,.493,.132,.55,.487,.704)
  // The hindquarters carry the arch. Guard hairs sweep back from the shoulders.
  for(const s of sides){
    core(coat,s*.181,.413,-.343,.413,.554,.592,-.29)
    for(let j=0;j<4;j++)core(j===1?guard:coat,s*(.152+.029*j),.664-.034*j,-.065-.085*j,
      .113,.285,.117,-1.97,-s*.26,spike)
  }
  // Broken stripes follow the flank, thinning into the haunch.
  for(const s of sides)for(let j=0;j<5;j++){
    const z=.065-.119*j,x=.213+.033*j
    core(j%2?coat:guard,s*x,.606-.015*j,z,.093,.235,.119,-.601,s*.449,gem)
    core(guard,s*(x+.028),.541-.014*j,z-.032,.049,.146,.079,-.611,s*.39,gem)
  }
  const head=part('head',0,.468,.338)
  head(coat,0,.021,.101,.558,.494,.523)
  head.link(guard,[0,-.01,.155],[0,-.09,.544],.196,.054)
  head(bone,0,-.134,.351,.21,.134,.302,-.084)
  head(skin,0,-.066,.544,.122,.094,.099)
  for(const s of sides){
    head(coat,s*.206,.188,-.031,.299,.361,.129,-.35,-s*.32)
    head(skin,s*.207,.195,.005,.211,.269,.098,-.35,-s*.32)
    head(0x81434a,s*.214,.181,.049,.126,.179,.054,-.35,-s*.32)
    head(guard,s*.112,-.081,.351,.199,.154,.224,-.19)
    head(ink,s*.033,-.047,.577,.023,.018,.024)
    head.link(coat,[s*.097,.123,.297],[s*.23,.102,.167],.029,.013)
    head(ink,s*.15,.061,.275,.129,.135,.124)
    head(bone,s*.163,.092,.317,.036,.036,.036)
    head(bone,s*.033,-.186,.47,.045,.094,.047,-.22,0,cube)
    for(let i=0;i<3;i++)head.link(bone,[s*.065,-.087,.456],[s*(.345+i*.029),-.141+i*.071,.361+i*.081],.008,.002)
    for(const end of sides){
      const back=end===-1,leg=part('leg'+s+','+end,s*(back?.226:.168),.36,end*.302)
      leg(coat,0,.015,.028,back?.282:.159,back?.471:.323,back?.451:.24,-.26)
      leg.link(guard,[0,0,.064],[0,-.216,-.075],back?.114:.069,.047)
      leg.link(skin,[0,-.217,-.075],[0,-.301,.024],.047,.039)
      leg(skin,0,-.306,.066,.149,.105,.221)
      for(const i of [-1,0,1])leg(bone,i*.038,-.329,.155,.034,.039,.111,.1,0,gem)
      leg.finish()
    }
  }
  head.finish()
  const tail=part('tail',0,.328,-.52)
  let last=[0,0,0]
  for(let i=1;i<=13;i++){
    const t=i/13,next=[.473*(1-Math.cos(3.7*t))*.69,-.251*Math.sin(t*2.56),-.59*Math.sin(3.48*t)]
    tail.link(i%3?skin:guard,last,next,.064-.004*(i-1),.064-.004*i)
    last=next
  }
  tail.finish()
  if(wax||gear){
    core(ink,0,.507,-.219,.754,.632,.142,0,0,cube)
    core(brass,0,.796,-.205,.385,.068,.348,0,0,cube)
    if(wax){
      core.link(bone,[0,.799,-.2],[0,1.034,-.2],.098,.084)
      core(ink,0,1.046,-.2,.026,.111,.026,0,0,cube)
      core(0xffb42a,0,1.129,-.201,.119,.211,.11,-.26,0,gem)
    }else{
      for(let i=0;i<6;i++)core(brass,0,.909,-.2,.058,.46,.076,0,i*Math.PI/6,cube)
      core(ink,0,.909,-.2,.256,.26,.099)
      core(guard,0,.909,-.154,.091,.096,.126)
    }
  }
}

export function buildViper({part,core,gem,cube}){
  const sea=0x115368,scale=0x279d9d,foam=0xc2ffda,venom=0xd5ec51
  const coil=[]
  for(let i=0;i<=38;i++){
    const t=i/38,a=t*8.4,r=.19+.61*t,rad=.189-.176*t
    const x=r*Math.sin(a),y=.201-.128*t,z=r*Math.cos(a)-.161
    coil.push(Array.from({length:10},(_,k)=>{
      const q=k*Math.PI/5
      return [x+rad*Math.sin(a)*Math.cos(q),y+rad*Math.sin(q),z+rad*Math.cos(a)*Math.cos(q)]
    }))
  }
  core.skin(coil,(i,k)=>k===2&&i%4===1?foam:k>4?sea:i%4===0?0x23767e:scale)
  // Two broken rows of pale dorsal scales follow the outer turn.
  for(let i=3;i<33;i+=3){
    const [x,y,z]=coil[i][2],r=1-i/40
    core(foam,x,y,z,.117*r,.056*r,.157*r,-.21,0,gem)
  }
  const spit=part('venom',0,.777,.599)
  spit(venom,0,0,.021,.137,.105,.158)
  for(const s of sides){
    spit.link(venom,[s*.027,0,.051],[s*.079,.061,.289],.042,.014)
    spit(foam,s*.088,.068,.317,.054,.056,.107)
  }
  spit.finish()
  const head=part('head',0,.24,.023)
  const hood=[]
  for(let i=0;i<=13;i++){
    const t=i/13,y=-.113+t*1.052,w=.158+.323*Math.pow(Math.sin(Math.PI*Math.pow(t,1.86)),1.37)
    hood.push(Array.from({length:16},(_,j)=>{
      const a=j*Math.PI/8
      return [w*Math.cos(a),y,.165*Math.sin(a)+.125*t*t-.092*Math.abs(Math.cos(a))*t]
    }))
  }
  head.skin(hood,(i,j)=>j===3||j===4?i%2?0x9bdac1:foam:
    j===0||j===7||j===8||j===15?0x56c0b0:(i+j)%4===0?0x207f88:sea)
  head(sea,0,.882,.194,.702,.44,.769)
  head(scale,0,.932,.367,.611,.301,.507)
  head(ink,0,.777,.409,.547,.11,.4)
  head(foam,0,.704,.397,.491,.104,.371)
  for(const s of sides){
    // Paired eye spots live on the back of the raised hood.
    head(ink,s*.234,.611,-.121,.265,.362,.069,.07,-s*.339,gem)
    head(foam,s*.234,.626,-.154,.194,.276,.039,.07,-s*.339,gem)
    head(sea,s*.234,.621,-.17,.106,.183,.037,.07,-s*.339,gem)
    for(let j=0;j<4;j++)head(foam,s*(.09+.053*j),1.088-.012*j,.19-.064*j,.091,.038,.131,.36,s*.31,gem)
    head(venom,s*.222,.936,.48,.132,.144,.111)
    head.link(scale,[s*.177,1.014,.498],[s*.347,1.048,.213],.044,.016)
    head(ink,s*.105,.94,.581,.054,.027,.061,-.44)
    for(let j=0;j<3;j++){
      head(scale,s*(.329-.04*j),.692-.104*j,.061,.147,.196,.105,-.24,-s*.41,gem)
      head(foam,s*(.334-.04*j),.702-.104*j,.098,.051,.094,.043,-.24,-s*.41,gem)
    }
    head(ink,s*.222,.936,.527,.039,.109,.032,0,0,cube)
    head(venom,s*.259,.708,.369,.183,.264,.221,0,s*.328)
    head.link(bone,[s*.166,.814,.549],[s*.13,.571,.614],.05,.005)
    head(foam,s*.28,.621,.122,.157,.304,.09,0,-s*.227,gem)
    head(sea,s*.28,.621,.155,.082,.193,.043,0,-s*.227,gem)
  }
  head.finish()
}

export function buildStag({part,core,gem,spike,cube}){
  const fur=0x654332,flank=0xaa794f,cream=0xf3ddb2,felt=0x38534c,silver=0xc1d7de
  core(fur,0,1.031,-.111,.764,.68,1.526)
  core(flank,0,1.098,.237,.72,.87,.881)
  core(fur,0,1.07,-.559,.741,.767,.774)
  core.link(flank,[0,1.146,.284],[0,1.889,.614],.283,.155)
  core.link(cream,[0,1.085,.487],[0,1.805,.74],.131,.082)
  const head=part('head',0,1.842,.603)
  head(flank,0,.041,.107,.448,.429,.528)
  head.link(fur,[0,.025,.162],[0,-.174,.556],.154,.094)
  head(ink,0,-.169,.559,.207,.174,.155)
  const tail=part('tail',0,1.212,-.835)
  tail(cream,0,-.041,-.069,.204,.131,.341,-.34)
  tail.finish()
  for(const s of sides){
    head(flank,s*.251,.151,.019,.369,.111,.149,-.227,s*.47)
    core(flank,s*.221,1.104,.217,.379,.663,.538,.225)
    for(let j=0;j<4;j++){
      core(cream,s*(.321-.008*j),1.233-.027*(j%2),-.236-.109*j,.062,.064,.083,0,0,gem)
      core(fur,s*.068,1.354+.128*j,.149+.059*j,.137,.348,.135,-1.946,s*.231,spike)
    }
    head.link(cream,[s*.144,.091,.24],[s*.104,-.088,.446],.03,.012)
    head(fur,s*.132,.192,.018,.178,.139,.182)
    head(cream,s*.254,.149,.072,.265,.072,.084,-.227,s*.47)
    head(ink,s*.169,.041,.227,.081,.107,.083)
    head(cream,s*.17,.055,.258,.03,.031,.032)
    for(let k=0;k<5;k++){
      core(k%2?0x29644e:0x589049,s*(.337-.009*k),1.31-.042*k,.29-k*.134,.124,.355,.211,-.62,-s*.32,gem)
      core(brass,s*.387,1.34-.042*k,.325-k*.134,.042,.054,.055)
    }
    core.link(brass,[s*.286,1.498,.428],[0,1.164,.701],.021)
    head(0xffdf66,s*.175,.045,.264,.074,.072,.038)
    for(let k=0;k<3;k++){
      const start=[s*(.228+k*.151),.294+k*.164,-.042-k*.08]
      head.link(brass,start,[start[0]+s*.087,start[1]+.087,start[2]-.044],.053,.048)
      head(0xffed83,s*(.173+k*.14),.656+k*.18,.159,.105,.166,.094,0,0,gem)
    }
    head.link(bone,[s*.117,.174,.018],[s*.623,.722,-.254],.084,.058)
    head.link(bone,[s*.623,.722,-.254],[s*.691,1.102,.036],.058,.011)
    for(let i=0;i<3;i++)head.link(silver,[s*(.228+i*.151),.294+i*.164,-.042-i*.08],[s*(.173+i*.14),.656+i*.18,.159],.051,.015)
    core(felt,s*.263,1.174,.197,.235,.413,.477,-.383,s*.366)
    core(silver,s*.37,1.241,.211,.153,.304,.274,-.312,s*.314,gem)
    for(let i=0;i<4;i++)core(cream,s*.316,1.19-i%2*.103,-.111-i*.139,.082,.072,.062,0,0,gem)
    for(const n of sides){
      const leg=part('leg'+s+','+n,s*.201,1.064,n*.477-.069)
      const knee=[0,-.441,n===1?-.021:.156],ankle=[0,-.757,n===1?.039:-.127]
      leg(fur,0,-.101,.037,.259,.581,.333)
      leg.link(flank,[0,0,0],knee,.117,.064)
      leg.link(fur,knee,ankle,.068,.049)
      leg.link(cream,ankle,[0,-.981,.03],.054,.042)
      leg(ink,0,-.996,.048,.13,.13,.198,-.201,0,cube)
      leg.finish()
    }
  }
  head.finish()
}

// Sections run along +Z, with a narrow waist between the hindquarters and shield.
export function buildBoar(role,{part,core,base,accent,pale,glow,gem,spike,biome}){
  const rings=[
    [-1.013,.873,.038,.068],[-.926,.841,.284,.326],[-.712,.812,.456,.448],
    [-.485,.823,.472,.476],[-.258,.911,.432,.424],[-.046,.926,.489,.509],
    [.195,.945,.572,.578],[.369,.962,.561,.551],[.512,.997,.456,.434],[.681,1,.182,.233]
  ]
  core.skin(rings.map(([z,y,w,h])=>Array.from({length:16},(_,j)=>{
    const a=j*Math.PI/8
    return [w*Math.cos(a),y-h*Math.sin(a),z]
  })),(i,j)=>j===3||j===4?0x463138:j===11||j===12?ink:j===10||j===13?base:i>5?accent:base)
  for(let i=0;i<11;i++){
    const t=i/10,z=.47-t*1.28,y=1.488-.279*t+.038*Math.sin(t*6)
    core(i%3?0x2e2430:base,0,y,z,.224,.434-.218*t,.254,-.897-.238*t,0,spike)
    for(const s of sides)core(i%2?base:ink,s*(.114+.037*Math.sin(i)),y-.054,z,.119,.357-.17*t,.165,-.912,-s*.412,spike)
  }
  const head=part('head',0,1,.467)
  head(base,0,-.008,.192,.927,.819,.862)
  head.link(accent,[0,.061,.203],[0,-.143,.807],.354,.187)
  head(ink,0,-.247,.592,.481,.172,.484,-.131)
  head(base,0,-.289,.522,.473,.194,.573,-.124)
  head(0x723b3b,0,-.15,.841,.51,.333,.168,-.167)
  head(0xbc7161,0,-.121,.89,.416,.211,.1,-.127)
  for(const s of sides){
    head(ink,s*.089,-.124,.936,.091,.137,.038,-.153,-s*.186)
    head(base,s*.328,.328,.121,.342,.514,.245,-.528,-s*.781,spike)
    head(0x9e5c50,s*.356,.362,.18,.198,.315,.118,-.529,-s*.76,spike)
    head(ink,s*.273,.103,.478,.205,.143,.114,.034,s*.223)
    head(glow,s*.266,.105,.529,.114,.066,.042,.034,s*.223)
    head(base,s*.272,.173,.46,.316,.129,.196,-.16,s*.32)
    head(0x362634,s*.274,-.217,.572,.211,.202,.236)
    head(pale,s*.314,-.227,.445,.251,.175,.323,-.148)
    head.link(accent,[s*.121,.237,.508],[s*.347,.198,.397],.044,.068)
    for(let j=0;j<3;j++){
      core(accent,s*(.428+.023*j),1.141-.087*j,-.48-.082*j,.175,.412,.19,-2.24,s*.279,spike)
    }
    const root=[s*.275,-.22,.602],bend=[s*.392,-.16,.788],point=[s*.427,.115,.914]
    head.link(0xc9a16f,root,bend,.093,.073)
    head(bone,...bend,.149,.151,.147)
    head.link(bone,bend,point,.074,.004)
    for(let j=0;j<5;j++){
      head(j%2?base:accent,s*(.346+.014*j),.141-.083*j,.257-.036*j,.164,.371,.201,-2.167,s*.426,spike)
      core(j%2?base:accent,s*(.413+.023*j),1.237-.076*j,.236-.05*j,.223,.531,.231,-2.237,s*.377,spike)
    }
    for(let j=0;j<3;j++)core(j===1?base:accent,s*.384,1.05-j*.103,-.595-.053*j,.154,.334,.185,-2.141,s*.362,spike)
    if(!role){
      if(biome==='pine')for(let j=0;j<3;j++)core(j===1?accent:base,s*.176,1.483-j*.077,.193-j*.247,.149,.58-j*.067,.251,-.661,-s*.286,spike)
      if(biome==='clay')head(ink,s*.38,-.016,.27,.282,.514,.318,-.558,-s*.187,gem)
      if(biome==='scrub')head.link(bone,bend,[s*.557,.121,.682],.058,.009)
      if(biome==='frost')head(pale,s*.314,-.24,.214,.323,.444,.491,-.373,s*.21)
    }
    if(role==='splitTusk'){
      const fork=[s*.465,-.027,.735]
      head.link(0x876044,bend,fork,.076,.061)
      head.link(0xffebbf,fork,[s*.495,.258,.662],.068,.009)
      head.link(0xe9ad55,[s*.353,-.178,.72],[s*.427,-.12,.785],.092,.081)
      for(let i=0;i<3;i++)core(i===1?0xccc4ac:0x393542,s*(.223+i*.091),1.442-.05*i,.095,.211,.496,.271,-.656,-s*.446,gem)
    }
    if(role==='flint')for(let j=0;j<2;j++)core(j?silverTint:ink,s*(.492+.042*j),1.126-j*.127,.219,.226,.371,.591,.28,-s*.248,gem)
    if(role==='roots'){
      core.link(0x633d2b,[s*.401,.876,-.632],[s*.529,1.349,-.283],.087,.063)
      core.link(0x876035,[s*.529,1.349,-.283],[s*.387,1.681,-.49],.073,.025)
      for(let j=0;j<3;j++)core(j===1?0x9caf54:0x5b7239,s*(.395+.077*j),1.472+j*.069,-.433,.183,.391,.124,-.873,-s*.59,gem)
    }
    for(const end of sides){
      const leg=part('leg'+s+','+end,s*.326,.772,end*.471-.086),back=end<0
      const knee=[0,-.267,back?.126:-.062],hock=[0,-.491,back?-.124:.012]
      leg(base,0,-.002,back?.041:0,back?.377:.351,.637,back?.492:.391,back?-.22:.081)
      leg.link(base,[0,.066,0],knee,.163,.137)
      leg.link(accent,knee,hock,.126,.074)
      leg(base,...hock,.172,.18,.176)
      leg.link(base,hock,[0,-.658,.032],.078,.085)
      leg(ink,0,-.634,.012,.202,.152,.193)
      for(const toe of sides){
        leg(0x292233,toe*.057,-.69,.081,.12,.16,.23,-.213,-toe*.117)
        leg(0x564a4a,toe*.057,-.697,.151,.088,.106,.091,-.129,-toe*.127,gem)
      }
      leg.finish()
    }
  }
  head.finish()
  const tail=part('tail',0,.972,-.931)
  let prev=[0,0,0]
  for(let i=1;i<=9;i++){
    const a=i*.683,next=[.081*(Math.cos(a)-1),.083*Math.sin(a),-.039*i]
    tail.link(base,prev,next,.026,.026)
    prev=next
  }
  tail(ink,...prev,.123,.214,.132,-.676,0,spike)
  tail.finish()
}
const silverTint=0xb8c4df

// Build a curved section perpendicular to the eel's local spine.
export function buildEel(role,{core,part,gem,spike}){
  const mill=role==='crest',back=mill?0x16345c:0x144452,flank=mill?0x3365a5:0x20878c
  const ventral=mill?0xbddefa:0xa6e6ca,fin=mill?0x64b8f2:0x5dc5ae,eye=mill?0xffcb58:0xa9ffd2
  const spine=[
    [-.38,.141,-1.042,.014],[-.285,.166,-.911,.052],[-.116,.179,-.792,.081],
    [.162,.183,-.682,.109],[.317,.184,-.516,.126],[.332,.198,-.327,.152],
    [.205,.206,-.148,.175],[.011,.246,-.026,.19],[-.134,.355,.061,.184],
    [-.192,.541,.095,.181],[-.155,.72,.114,.175],[-.061,.879,.119,.174],
    [.019,1.029,.137,.177],[.045,1.166,.197,.178],[.025,1.228,.318,.188],[0,1.239,.437,.162]
  ]
  // A Catmull-Rom midpoint smooths the bend between each pair of vertebrae.
  const sections=spine.flatMap((p,i)=>{
    if(i===spine.length-1)return [p]
    const prev=spine[Math.max(0,i-1)],next=spine[i+1],end=spine[Math.min(i+2,spine.length-1)]
    return [p,p.map((v,k)=>(9*(v+next[k])-prev[k]-end[k])/16)]
  })
  const rings=sections.map(([x,y,z,r],i)=>{
    const a=sections[Math.max(0,i-1)],b=sections[Math.min(i+1,sections.length-1)]
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],m=Math.hypot(dx,dy,dz),p=Math.hypot(dy,dz)
    return Array.from({length:16},(_,j)=>{
      const angle=j*Math.PI/8,u=r*Math.cos(angle),v=r*Math.sin(angle)
      return [x+u*p/m,y-u*dx*dy/(m*p)-v*dz/p,z-u*dx*dz/(m*p)+v*dy/p]
    })
  })
  core.skin(rings,(i,j)=>j===3||j===4?ventral:j>=10&&j<=13?back:j===1||j===6?i%3?fin:ventral:flank)
  const web=[]
  for(let i=0;i<rings.length;i++){
    const [x,y,z]=rings[i][12],rise=.028+.127*Math.sin(Math.PI*i/(rings.length-1))
    const rib=rise*(i%3===1?1.2:.87)
    const dy=i<16?rib:rib*.22,dz=i<16?-.052:-rib
    web.push([[x-.032,y-.029,z+.021],[x+.032,y-.029,z+.021],[x+.008,y+dy,z+dz],[x-.008,y+dy,z+dz]])
  }
  core.skin(web,(i,j)=>j===2?ventral:i%3===1?fin:flank)
  const head=part('head',0,1.211,.336)
  head(back,0,.031,.136,.526,.415,.698)
  head(flank,0,.033,.327,.471,.296,.414)
  head(ink,0,-.082,.348,.419,.091,.35)
  head(ventral,0,-.123,.311,.402,.107,.382)
  for(const s of sides){
    head(ink,s*.161,.083,.398,.147,.13,.089)
    head(eye,s*.169,.092,.426,.089,.083,.063)
    head(ink,s*.168,.089,.453,.024,.056,.02)
    head.link(fin,[s*.197,.026,.104],[s*.413,.143,-.18],.076,.006)
    head.link(flank,[s*.154,-.044,.419],[s*.336,-.19,.558],.024,.003)
    for(let j=0;j<3;j++)head.link(ventral,[s*.226,.065,.205-.053*j],[s*.222,-.068,.162-.053*j],.012,.006)
    head.link(bone,[s*.131,-.051,.489],[s*.105,-.181,.531],.031,.003)
    for(let j=0;j<3;j++)head(fin,s*.199,.037-.017*j,.04-.071*j,.079,.248,.219,-.598,-s*.592,gem)
    if(mill)head.link(0xe4a553,[s*.114,.118,.138],[s*.263,.541,-.063],.069,.009)
  }
  if(mill){
    head(0xc68a39,0,.181,.194,.284,.301,.202,0,0,gem)
    head(0x79eeff,0,.218,.232,.198,.301,.159,0,0,gem)
    head(0xedfeff,0,.223,.301,.074,.153,.056,0,0,gem)
  }else head(fin,0,.21,.109,.082,.327,.181,-.751,0,spike)
  head.finish()
}

export function buildSpirit(role,{part,core,gem,spike,luminous}){
  const ember=role==='ember',choir=role==='choir'
  const [deep,middle,trim,bright]=ember?[0x421f30,0xa23726,0xff8426,0xffed86]:
    choir?[0x322140,0x7a468e,0xe58ce3,0xffd8eb]:[0x212343,0x475387,0x58d6d0,0xbdfbfc]
  const mask=part('head',0,1.072,0),lens=part('lens',0,1.09,.302)
  const ring=part('circlet',0,1.148,-.158)
  for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3
    let prev=[.212*Math.cos(a),.845,.212*Math.sin(a)]
    for(let i=1;i<=8;i++){
      const t=i/8,r=.24*(1-t)+.025,twist=a+t*2.68
      const next=[r*Math.cos(twist)+.139*t*t,.863-.674*t,r*Math.sin(twist)-.126*t]
      core.link(i>5?trim:middle,prev,next,.101-.011*i,.09-.011*i)
      prev=next
    }
  }
  core(deep,0,.968,0,.737,.731,.65)
  mask(ink,0,.032,.094,.706,.627,.432)
  for(const s of sides){
    mask(middle,s*.234,.046,.098,.318,.662,.449,-.291,-s*.257)
    for(let i=0;i<3;i++){
      const edge=[s*(.428+.061*i),.114-.102*i,-.106-.038*i]
      mask.link(middle,[s*.194,.178-.071*i,.086],edge,.107,.033)
      mask.link(trim,edge,[edge[0]+s*.058,edge[1]-.135,edge[2]-.099],.034,.002)
    }
    mask(trim,s*.211,.121,.291,.137,.434,.145,-.327,-s*.389,gem)
    mask(deep,s*.181,-.13,.263,.212,.311,.153,.46,s*.371,gem)
    if(ember){
      for(let i=0;i<3;i++)mask(i===1?trim:middle,s*(.174+.096*i),.343-.089*i,-.064,.241,.745-.135*i,.262,-.478,-s*(.155+i*.322),spike)
      mask(bright,s*.141,.257,.167,.134,.398,.13,-.36,-s*.328,spike)
    }else if(choir){
      for(let j=0;j<3;j++)mask(j===1?bright:trim,s*(.342+.105*j),-.007-.092*j,-.056,.134,.526-.081*j,.165,-.441,-s*.665,gem)
    }
  }
  if(ember){
    mask(middle,0,.331,-.073,.534,.94,.437,-.479,0,spike)
    mask(trim,0,.325,.091,.292,.689,.304,-.388,0,spike)
    for(const s of sides)for(let j=0;j<3;j++)ring(j===1?trim:deep,s*(.369+.067*j),-.122+j*.176,.104,.115,.216,.138,-.274,-s*.34,gem)
  }else{
    for(let j=0;j<28;j++){
      const a=j*Math.PI/14,b=(j+1)*Math.PI/14,r=choir?.694:.612
      if(choir&&j>=17&&j<25)continue
      ring.link(j%7===0?bright:trim,[r*Math.cos(a),r*Math.sin(a),0],[r*Math.cos(b),r*Math.sin(b),0],.037)
      if(j%4===0)ring(bright,r*Math.cos(a),r*Math.sin(a),0,.078,.158,.09,0,a-Math.PI/2,gem)
    }
  }
  mask.finish()
  ring.finish()
  lens(trim,0,0,.002,.319,.383,.178,0,0,gem)
  lens(bright,0,0,.074,.175,.264,.139,0,0,gem)
  lens(ember?0xff8d25:deep,0,0,.126,.066,.162,.058,0,0,gem)
  lens.finish(luminous)
}
