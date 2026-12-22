import {minerFit} from './mine-tailor.js'
// Each name selects a rig, regional material set, and one physical tool or marking.
// These are art choices only. Attacks, recovery and occupancy come from the actor.
export const mineLooks={
  Scavenger:['miner','pine','hook'], 'The Hollow Stag':['stag','pine','antlers'],
  Rootback:['boar','pine','roots'], 'Candle rat':['candleRat','pine'],
  'Ore cricket':['cricket','pine'], 'Wick slinger':['miner','pine','sling'], 'Sap widow':['spider','pine','sap'],
  Worker:['miner','clay','pick'], Foreman:['miner','clay','foreman'],
  'The Last Engineer':['miner','clay','engine'], 'Crank hound':['wolf','clay','crank'],
  'Oil grub':['grub','clay'], 'Gear rat':['gearRat','clay'],
  'Rivet thrower':['miner','clay','rivet'], 'Bell thief':['miner','moor','bell'], 'Rust diver':['miner','clay','diver'],
  Construct:['golem','frost','rivet'], Keeper:['miner','frost','maul'],
  'The Auditor':['miner','frost','scales'], 'Ink wraith':['wraith','moor','ink'],
  'Chalk crawler':['crawler','frost'], 'Stamp beetle':['beetle','frost'],
  'Bond archer':['miner','frost','bow'], 'Slate brute':['giant','frost','slate'],
  'Blind clerk':['miner','frost','book'], 'Balance hound':['wolf','frost','balance'],
  Shade:['wraith','moor','shade'], Sentinel:['golem','moor','night'],
  'The Eclipse':['wraith','moor','eclipse'], 'Pale hunter':['miner','moor','pike'],
  'Bone mite':['mite','moor'], 'Lamp leech':['leech','moor'],
  'Gloom archer':['miner','moor','bow'], 'Echo knight':['miner','moor','sword'],
  'Wyrm larva':['larva','moor'], 'Hollow seer':['wraith','fire','seer'], 'Night stalker':['wolf','moor','night']
}
export const arthropods=new Set(['cricket','crawler','beetle','mite','grub','larva','leech'])
export const throwers=new Set(['sling','rivet','rock','crossbow'])
const sides=[-1,1],iron=0x374052,ivory=0xece0c5,brass=0xc8843d,silver=0xc4def6,oak=0x633921,black=0x141425

export function buildMiner(role,{part,core,cube,gem,spike,base,accent,pale,glow,biome}){
  const bow=role==='bow',caster=throwers.has(role),captain=role==='engine'||role==='scales'
  const metal=captain?silver:brass
  if(role==='rock'){
    // Slag throwers have short bowed legs, a forward jaw and an overgrown casting arm.
    const skin=0x934e41,fold=0x58313a,hot=0xe37442,coal=0x342434
    core(fold,0,1.152,-.126,1.279,1.251,.978,.246)
    core(skin,0,1.05,.077,1.077,.977,.967,.216)
    core(skin,0,1.471,-.103,1.454,.762,.927)
    core(coal,0,.713,.026,1.022,.261,.878)
    core(oak,0,.692,.066,1.045,.132,.895)
    core(brass,-.104,.704,.486,.231,.211,.083,0,.138,cube)
    for(let j=-2;j<=2;j++)core(j%2?oak:fold,j*.135,.508,.391,.224,.455-.057*Math.abs(j),.119,-.221,j*.126,gem)
    const head=part('head',-.058,1.443,.384)
    head(skin,0,.195,.02,.817,.787,.761)
    head(fold,0,.002,.22,.823,.416,.576)
    head(black,0,.036,.45,.536,.119,.128)
    head(skin,0,-.061,.348,.699,.239,.362)
    head(hot,0,.167,.399,.277,.228,.198)
    for(const side of sides){
      head(coal,side*.179,.238,.325,.244,.151,.14)
      head(0xffbc3a,side*.178,.236,.379,.137,.086,.073,0,side*.274,gem)
      head(fold,side*.189,.32,.312,.419,.165,.22,0,side*.328)
      head(black,side*.061,.121,.482,.062,.047,.039)
      head.link(ivory,[side*.224,-.032,.462],[side*.273,.179,.509],.068,.005)
      head.link(skin,[side*.265,.198,.038],[side*.555,.314,-.054],.155,.012)
      head.link(coal,[side*.222,.377,-.094],[side*.376,.532,-.192],.157,.112)
      head.link(ivory,[side*.376,.532,-.192],[side*.447,side>0?.792:.629,-.252],.113,side>0?.007:.076)
      core(skin,side*.283,1.303,.296,.658,.457,.374,-.153,side*.184)
      core(fold,side*.307,1.631,-.209,.661,.499,.724,-.341,side*.263)
      const leg=part('leg'+side,side*.264,.65,0)
      leg(skin,side*.061,-.139,.05,.526,.515,.527)
      leg(fold,side*.119,-.31,.133,.396,.347,.398)
      leg.link(skin,[side*.117,-.305,.076],[side*.058,-.552,0],.173,.145)
      leg(skin,side*.068,-.533,.079,.444,.242,.515)
      for(let j=-1;j<=1;j++)leg(ivory,side*.068+j*.112,-.555,.296,.111,.121,.186,.128,0,gem)
      leg.finish()
      const arm=part('arm'+side,side*.565,1.436,0),big=side>0
      const elbow=[side*.13,-.408,-.063],hand=[side*.07,-.702,.246]
      arm(skin,0,0,0,big?.741:.594,big?.731:.567,.665)
      arm.link(skin,[0,0,0],elbow,big?.322:.241,.189)
      arm(fold,...elbow,.456,.429,.433)
      arm.link(skin,elbow,hand,big?.276:.227,.154)
      arm(skin,...hand,.429,.434,.422)
      if(!big){
        arm(coal,-.032,.12,0,.683,.427,.715)
        for(let j=-1;j<=1;j++)arm.link(ivory,[-.153,.228,j*.166],[-.351,.481-.054*Math.abs(j),j*.222],.092,.006)
      }else{
        for(let j=0;j<3;j++)arm(hot,.229,-.163+j*.099,.196,.103,.254,.113,-.259,-.71,gem)
        const slag=part('slag',.065,-.629,.563)
        slag(coal,0,0,0,.579,.548,.572)
        for(let j=0;j<7;j++){
          const t=j*Math.PI*2/7
          slag(0xff7a28,.222*Math.cos(t),.218*Math.sin(t),.083,.153,.185,.275,0,t,gem)
          slag(0xffda76,.143*Math.cos(t),.136*Math.sin(t),.196,.121,.127,.134,0,t,gem)
        }
        slag.finish()
      }
      for(let j=-1;j<=1;j++)arm(hot,side*.075+j*.106,-.761,.395,.129,.236,.132,.273,0)
      arm.finish()
    }
    head.finish()
    return
  }
  const head=part('head',0,1.561,.034)
  if(bow&&biome==='moor')for(const s of sides){
    // Overlapping night-feather mantle stays behind the moving draw hand.
    for(let j=0;j<3;j++)core(j===1?0xac87d3:0x352946,s*(.156+.063*j),1.464-j*.084,-.242,.16,.503,.149,-.54,-s*.416,gem)
  }
  minerFit(role,{head,core,base,accent,pale,gem,glow,spike})
  for(const s of sides){
    const shooter=bow||caster
    const leg=part('leg'+s,s*(shooter?.218:.178),.858,shooter?-.117*s:0)
    leg(base,0,-.239,0,.289,.568,.318)
    leg(iron,0,-.567,.012,.268,.453,.289)
    leg(metal,0,-.416,.112,.212,.188,.135,0,0,gem)
    // Shaped boots shared by every mine profession.
    {
      // Bellows boots, a shaped toe, separate knee cup and buckled gaiter.
      leg(black,0,-.796,.071,.318,.124,.481,0,0,gem)
      leg(oak,0,-.735,.087,.313,.213,.447,-.11)
      leg(iron,0,-.741,.203,.305,.163,.282)
      leg(black,0,-.813,.093,.292,.088,.424)
      leg.link(oak,[0,-.621,0],[0,-.471,.049],.141,.164)
      for(const y of [-.617,-.501]){
        leg.link(black,[0,y,.024],[0,y+.041,.033],.163,.16)
        leg(brass,s*.118,y+.019,.136,.067,.063,.048,0,0,cube)
      }
      leg(iron,0,-.37,.123,.322,.343,.159,0,0,gem)
      leg(metal,0,-.36,.188,.195,.203,.059,0,0,gem)
      leg(accent,0,-.331,.208,.107,.093,.042,0,0,gem)
      core(base,s*.191,.869,-.169,.373,.476,.201,.31,s*.176,gem)
      core(accent,s*.198,.771,-.221,.316,.262,.132,.31,s*.176,gem)
    }
    leg.finish()
    const arm=part('arm'+s,s*.409,1.451,0)
    arm(iron,0,.003,0,.376,.392,.415)
    arm(metal,0,.061,.021,.402,.182,.428,0,-s*.101)
    if(shooter){
      arm(base,s*.031,.119,-.044,.404,.188,.491,-.11,-s*.175)
      arm(metal,s*.054,.154,-.042,.286,.133,.402,-.21,-s*.17,gem)
      for(let k=-1;k<=1;k++)arm(brass,s*.186,.062,k*.104,.056,.062,.058)
    }
    if((role==='rivet'||role==='crossbow')&&s<0){
      // Both arms pivot about the shoulder line. The palm follows the underside.
      arm.link(base,[0,0,0],[.123,-.434,.219],.148,.114)
      arm(iron,.123,-.434,.219,.247,.253,.271)
      arm.link(accent,[.123,-.434,.219],[.584,-.548,.579],.13,.102)
      arm.link(metal,[.481,-.523,.501],[.542,-.539,.551],.127,.132)
      arm(iron,.602,-.529,.601,.236,.204,.219)
      for(let j=-1;j<=1;j++)arm(oak,.56,-.471,.605+j*.058,.095,.151,.057,0,0,cube)
    }else if(bow){
      // Keep the forward fist on the wrapped grip and the draw hand on the nock.
      const elbow=s<0?[.018,-.149,.283]:[.062,.009,.336]
      arm.link(base,[0,0,0],elbow,.142,.104)
      arm(iron,...elbow,.232,.235,.237)
      if(s<0){
        arm.link(oak,elbow,[.147,.009,.699],.122,.084)
        arm(iron,.147,.009,.699,.185,.217,.194)
      }else{
        const fore=part('fore',.471,1.46,.336)
        fore.link(accent,[0,0,0],[0,0,1],.109,.082)
        fore.link(metal,[0,0,.72],[0,0,.82],.107,.11)
        fore(iron,0,0,1,.181,.18,.201)
        fore.finish()
      }
    }else if((role==='rivet'||role==='crossbow')&&s===1){
      const elbow=[.087,-.361,-.121],hand=[-.214,-.518,.255]
      arm.link(base,[0,.02,0],elbow,.159,.107)
      arm(iron,...elbow,.251,.25,.254)
      arm.link(oak,elbow,hand,.132,.081)
      arm.link(brass,[-.113,-.465,.127],[-.151,-.485,.174],.121,.118)
      arm.link(black,[-.216,-.592,.227],[-.216,-.374,.282],.067)
      arm(iron,...hand,.192,.192,.195)
      for(let k=-1;k<=1;k++)arm(oak,-.248,-.514+k*.041,.324,.135,.041,.061,0,.09)
    }else if(role==='sling'&&s===1){
      arm.link(base,[0,0,0],[.226,-.254,.017],.142,.1)
      arm.link(oak,[.226,-.254,.017],[.328,-.054,.277],.122,.081)
      arm.link(brass,[.29,-.114,.188],[.312,-.088,.235],.106,.108)
      arm(iron,.328,-.054,.277,.196,.209,.205)
    }else{
    const grip=[0,-.508,.351]
    arm.link(base,[0,.045,0],[0,-.418,.052],.154,.097)
    arm.link(accent,[0,-.421,.051],grip,.144,.093)
    arm(iron,...grip,.193,.183,.211)
    for(let k=-1;k<=2;k++)arm(oak,-s*.064,-.525+k*.039,.412,.132,.042,.082,.12)
    arm(brass,s*.074,-.47,.376,.082,.082,.118)
    arm.link(metal,[0,-.465,.199],[0,-.485,.255],.131,.129)
    }
    if(bow&&s===-1){
      const stave=part('stave',-.262,1.46,.699),draw=part('draw',-.262,1.46,.699)
      stave.link(oak,[0,-.162,0],[0,.162,0],.041)
      for(const k of [-1,0,1])arm(oak,.134,.022+k*.052,.778,.126,.049,.063)
      for(let i=0;i<4;i++)core.link(oak,[.084+i*.069,1.12,-.312],[.212+i*.071,1.63,-.424],.065,.053)
      core.link(brass,[.122,1.512,-.399],[.421,1.512,-.399],.042,.042)
      for(const sign of sides){
        const tip=[0,.811*sign,-.077],mid=[0,.383*sign,.078]
        stave.link(metal,[0,0,0],mid,.045,.033)
        stave.link(oak,mid,tip,.054,.024)
        stave.link(accent,[0,.246*sign,.077],[0,.511*sign,.106],.054,.018)
        stave.link(metal,[0,.698*sign,-.035],[0,.873*sign,.056],.037,.004)
        draw.link(ivory,[0,.811*sign,0],[0,0,-.443],.009)
      }
      const arrow=part('arrow',-.262,1.46,.265)
      arrow.link(ivory,[0,0,0],[0,0,.739],.02)
      arrow(silver,0,0,.768,.11,.185,.107,1.57,0,spike)
      for(const n of sides){
        arrow(accent,0,n*.035,.089,.042,.077,.181,0,0,gem)
        stave(metal,0,n*.783,-.069,.081,.144,.078,0,0,gem)
        stave.link(ivory,[0,n*.182,.036],[0,n*.249,.05],.048,.046)
      }
      arrow.finish()
      stave.finish()
      draw.finish()
      for(let i=0;i<3;i++){
        core.link(oak,[.149,1.18,-.372],[.237+i*.079,1.881,-.465],.018)
        core(pale,.237+i*.079,1.81,-.465,.064,.184,.063,0,-.19,gem)
      }
    }else if(!bow&&s===1){
      if(caster){
        if(role==='crossbow'){
          arm(oak,-.216,-.428,.448,.164,.179,.911,0,0,cube)
          arm(iron,-.216,-.331,.511,.104,.048,.756,0,0,cube)
          arm(brass,-.216,-.41,.794,.199,.224,.171,0,0,gem)
          for(const side of sides){
            arm.link(oak,[-.216,-.388,.759],[-.216+side*.357,-.38,.623],.064,.046)
            arm.link(brass,[-.216+side*.325,-.38,.633],[-.216+side*.395,-.38,.597],.059,.044)
          }
          for(const side of sides){
            const tip=[-.216+side*.508,-.383,.521]
            arm.link(iron,[-.216,-.383,.789],tip,.073,.026)
            arm.link(ivory,tip,[-.216,-.306,.208],.012)
            arm(brass,...tip,.068,.111,.077)
          }
          const bolt=part('bolt',.193,1.451,0)
          bolt.link(oak,[0,-.292,.208],[0,-.292,.938],.026)
          bolt(silver,0,-.292,.958,.114,.186,.127,1.571,0,spike)
          bolt.finish()
        }else if(role==='sling'){
          const pouch=part('sling',.737,1.397,.277)
          for(const side of sides){
            pouch.link(ivory,[0,0,0],[.18,.508,.041+side*.135],.025,.019)
            pouch.link(oak,[.18,.508,.041+side*.135],[.208,.599,.041],.049,.065)
          }
          pouch(oak,.198,.546,.041,.269,.148,.365,0,.53)
          // The live projectile is separate. Hide the carried charge on release.
          const wick=part('wick',0,0,0)
          wick(0x632b20,.193,.654,.041,.311,.342,.321)
          wick(0xff8421,.193,.697,.041,.294,.306,.307)
          wick(0xffed94,.192,.83,.041,.143,.264,.154,0,.3,spike)
          wick.link(black,[.193,.734,.041],[.238,.891,.101],.029,.014)
          wick(0xffe99c,.238,.891,.101,.081,.087,.08)
          wick.finish()
          for(const side of sides){
            pouch.link(brass,[.123,.376,.03+side*.103],[.154,.421,.034+side*.116],.035,.035)
            pouch.link(oak,[.18,.508,.041+side*.135],[.18,.634,.041+side*.154],.046,.026)
          }
          pouch.finish()
        }
        else{
          // Flared rivet gun and a braced pressure cylinder.
          arm.link(iron,[-.216,-.39,.104],[-.216,-.39,.874],.201,.151)
          for(const z of [.214,.586,.83])arm.link(brass,[-.216,-.39,z],[-.216,-.39,z+.081],.196,.198)
          arm.link(black,[-.216,-.39,.908],[-.216,-.39,.921],.159,.159)
          arm(silver,-.216,-.39,.957,.18,.263,.18,1.57,0,spike)
          arm.link(0xaa3923,[-.045,-.326,.213],[-.045,-.326,.629],.105)
          for(const z of [.249,.581])arm(brass,-.046,-.326,z,.234,.222,.066)
          core(iron,-.16,1.282,-.463,.463,.842,.342)
          for(const y of [1.012,1.519])core(brass,-.16,y,-.463,.493,.101,.39)
        }
      }else{
        if(role==='book'){
          // A short brass seal leaves the blindfold readable from above.
          arm.link(oak,[0,-.633,.324],[.069,-.209,.467],.041)
          arm(brass,.069,-.224,.473,.174,.196,.191)
          arm(iron,.075,-.145,.48,.269,.061,.262)
        }else arm.link(oak,[0,-.788,.289],[0,.358,.497],.052)
        if(role==='hook'){
          arm.link(iron,[0,.328,.494],[0,.159,.794],.07,.041)
          arm.link(silver,[0,.159,.794],[0,-.021,.717],.05,.006)
          core(oak,-.24,1.073,-.343,.619,.816,.509)
        }else if(role==='pick'){
          for(const n of sides)arm.link(silver,[0,.296,.487],[0,.104,.487+n*.411],.104,.008)
        }else if(role==='foreman'){
          arm(iron,0,.188,.486,.51,.391,.636,0,0,cube)
          for(const side of sides){
            arm(brass,0,.188,.486+side*.268,.565,.456,.112,0,0,cube)
            arm(black,0,.188,.486+side*.331,.31,.25,.04,0,0,gem)
          }
        }else if(role==='bell'){
          arm.link(metal,[0,-.124,.471],[0,.282,.477],.255,.078)
          arm(iron,0,-.121,.472,.511,.059,.506)
          arm(metal,0,-.179,.477,.126,.177,.135)
        }else if(role==='pike'||role==='sword'){
          arm(metal,0,-.361,.391,.387,.061,.091,0,0,cube)
          arm(silver,0,.137,.491,role==='pike'?.147:.248,1.026,.113,.137,0,gem)
        }else if(role==='scales'){
          // The Auditor carries a seal topped by a suspended sapphire.
          for(const side of sides){
            arm.link(brass,[0,-.06,.423],[side*.178,.11,.472],.044,.025)
            arm.link(brass,[side*.178,.11,.472],[side*.077,.38,.51],.029,.007)
          }
          arm(glow,0,.16,.545,.201,.361,.158,0,0,gem)
          arm.link(brass,[0,-.17,.405],[0,.052,.448],.069,.051)
        }else if(role!=='book'){
          arm.link(iron,[0,.197,.25],[0,.197,.696],.157,.17)
          for(const n of sides){
            const z=.48+n*.196
            arm.link(brass,[0,.197,z],[0,.197,z+n*.045],.191,.189)
            arm.link(metal,[0,.197,z+n*.046],[0,.197,z+n*.12],.171,.121)
          }
          for(const n of sides)arm(glow,n*.141,.196,.49,.059,.123,.152,0,0,gem)
        }
      }
    }else if(s<0&&role==='book'){
      arm(oak,0,-.389,.476,.494,.657,.181,0,.12,cube)
      arm(ivory,0,-.389,.515,.456,.58,.138,0,.12,cube)
      arm(brass,0,-.389,.601,.445,.091,.047,0,.12,cube)
    }else if(s<0&&role==='scales'){
      arm(silver,0,-.049,.529,.815,.038,.042,0,0,cube)
      arm(silver,0,-.313,.414,.052,.691,.055,.27,0,cube)
      for(const n of sides){
        arm.link(metal,[n*.358,-.05,.518],[n*.358,-.394,.517],.017)
        arm(brass,n*.358,-.416,.511,.312,.107,.311)
      }
    }else if(s<0&&role==='engine'){
      arm.link(iron,[0,-.409,.41],[0,-.409,.533],.328,.337)
      for(let k=0;k<12;k++){
        const point=(j,r,z)=>[r*Math.cos(j*Math.PI/6),-.409+r*Math.sin(j*Math.PI/6),z]
        arm.link(brass,point(k,.308,.554),point(k+1,.308,.554),.04)
        arm.link(metal,point(k,.292,.504),point(k,.377,.504),.057)
        if(k%2===0)arm.link(brass,point(k,.093,.56),point(k,.276,.56),.019)
      }
      arm(brass,0,-.409,.581,.322,.322,.115)
      arm(0x6feafa,0,-.409,.636,.196,.196,.119,0,0,gem)
    }else if(s<0&&['diver','sword','maul'].includes(role)){
      arm(metal,0,-.381,.482,.754,.904,.145,0,0,gem)
      arm(iron,0,-.381,.521,.627,.782,.148,0,0,gem)
      arm(glow,0,-.381,.577,.277,.391,.129,0,0,gem)
    }
    if(s===1&&(role==='crossbow'||role==='rivet')){
      // Bring the stock inboard. Palm centre is at x=.193 in body space.
      arm.link(oak,[0,-.49,.35],[-.216,-.426,.369],.088,.067)
      arm.link(iron,[-.216,-.418,.235],[-.216,-.418,.698],.073,.086)
    }
    arm.finish()
  }
  head.finish()
}

export function buildCreeper(kind,{artRole,part,core,gem,cube,spike,base,accent,pale,glow}){
  const worm=['larva','grub','leech'].includes(kind),cricket=kind==='cricket',beetle=kind==='beetle'
  if(worm)return buildBurrower(kind,{part,core,gem,spike})
  if(beetle){
    const thorn=artRole==='thorn',lacquer=thorn?0x394d29:0x164456,ridge=thorn?0x799442:0x278591
    const bronze=thorn?0xa17c42:0xc98239,gold=thorn?0xdac987:0xffcd72
    // Separate wing cases meet on the dark sagittal seam. Rings run rear to front.
    core(black,0,.369,-.111,.917,.559,1.376)
    core(lacquer,0,.473,.264,.948,.621,.531,.117)
    core(bronze,0,.492,.368,.913,.56,.293,.177)
    core(lacquer,0,.47,.414,.836,.511,.279,.128)
    const head=part('head',0,.384,.461)
    head(black,0,.016,.137,.699,.413,.566)
    head(lacquer,0,.073,.154,.645,.369,.527)
    head(bronze,0,-.018,.361,.538,.189,.209)
    head(black,0,-.085,.389,.492,.092,.153)
    for(const s of sides){
      const rings=[]
      for(const [z,w,h] of [[-.883,.019,.034],[-.839,.141,.148],[-.692,.338,.278],[-.421,.471,.349],[-.132,.495,.349],[.093,.439,.299],[.193,.366,.237],[.216,.022,.039]]){
        rings.push(Array.from({length:16},(_,j)=>{
          const a=j*Math.PI/8
          return [s*(.012+w*(1+Math.cos(a))/2),.464-s*h*Math.sin(a),z]
        }))
      }
      core.skin(rings,(i,j)=>i===6?bronze:(j===3||j===12)?ridge:lacquer)
      for(let i=0;i<3;i++){
        const z=.015-i*.234,y=.791-.023*i
        core(bronze,s*.224,y,z,.226,.078,.161,0,-s*.048,gem)
        core(gold,s*.224,y+.029,z,.121,.043,.081,0,0,gem)
        if(thorn)core.link(ivory,[s*.253,y,z],[s*.427,y+.247,z-.202],.087,.005)
      }
      head(black,s*.291,.069,.215,.132,.174,.177)
      head(gold,s*.321,.092,.256,.054,.083,.074,0,0,gem)
      // Elbowed feelers with a three-leaf club, above a blunt digging lip.
      const elbow=[s*.412,.185,.354],club=[s*.456,.303,.552]
      head.link(bronze,[s*.204,.108,.312],elbow,.039,.023)
      head(gold,...elbow,.075,.076,.077)
      head.link(iron,elbow,club,.028,.021)
      for(let k=0;k<3;k++)head(k===1?bronze:gold,s*(.447+.017*k),.278+.027*k,.519+.051*k,
        .177-.018*k,.113,.063,-.412,s*.274)
      for(let i=0;i<3;i++){
        const n=i-1,leg=part('limb'+s+':'+i,s*.311,.351,.053+n*.338)
        const hip=[s*.115,.018,n*.057],knee=[s*(.354-.072*Math.abs(n)),.103,n*.239]
        const ankle=[s*(.479-.088*Math.abs(n)),-.248,n*.327],toe=[s*(.564-.117*Math.abs(n)),-.31,n*.456+.029]
        leg.link(iron,[0,0,0],hip,.104,.083)
        leg.link(lacquer,hip,knee,.103,.067)
        leg(bronze,...knee,.168,.156,.175)
        leg.link(iron,knee,ankle,.075,.047)
        leg.link(bronze,ankle,toe,.057,.041)
        leg(gold,...toe,.146,.081,.177,0,0,gem)
        leg.finish()
      }
    }
    head.finish()
    return
  }
  const shell=kind==='mite'?ivory:kind==='crawler'?0xeee2cf:base
  const head=part('head',0,.352,.378)
  head(base,0,0,.147,.539,.433,.503)
  {
    core(black,0,.377,-.127,.805,.552,1.323)
    for(const s of sides){
      core(shell,s*.186,.512,-.164,.414,.506,1.078,-.043,s*.09)
      core(accent,s*.177,.69,-.18,.152,.169,.695,-.043,s*.19,gem)
      if(kind==='mite'||kind==='crawler'){
        const coal=glow===0xff6925, chalk=kind==='crawler'
        const edge=chalk?0x84d8ed:coal?0xfa5722:0xe1bde8
        for(let k=0;k<4;k++){
          const z=.158-k*.221,h=chalk?.19+k*.045:coal?.196:.135
          core(chalk?0xc8dbe2:coal?0x332632:0xd2c1a2,s*.218,.632,z,.371,.221,.298,-.25,-s*.42,gem)
          core(edge,s*.229,.696,z,.154,h,.179,-.73,-s*(chalk?.51:.96),gem)
        }
        if(chalk)head.link(silver,[s*.162,.077,.241],[s*.362,.263,.615],.035,.009)
        else{
          head.link(coal?iron:ivory,[s*.159,.031,.242],[s*.33,.124,.415],.083,.039)
          head.link(edge,[s*.33,.124,.415],[s*.241,.171,.528],.042,.004)
        }
      }
      if(cricket)head.link(iron,[s*.088,.155,.191],[s*.313,.639,.531],.018,.006)
      const count=kind==='mite'?4:kind==='crawler'?6:3
      for(let i=0;i<count;i++){
        const n=i/(count-1)-.5,jump=cricket&&i===0
        const leg=part('limb'+s+':'+i,s*.257,.356,n*.729-.065)
        const knee=[s*(jump?.261:.327),jump?.571:.145,n*.467],toe=[s*.485,-.354,n*.734]
        leg.link(shell,[0,0,0],knee,jump?.133:.063,.053)
        leg(accent,...knee,.142,.141,.126)
        leg.link(iron,knee,toe,.056,.009)
        if(!cricket){
          leg.link(accent,knee,toe,.069,.018)
          leg(shell,...toe,.092,.052,.136,0,0,gem)
        }
        if(cricket){
          leg.link(accent,toe,[toe[0]+s*.074,-.342,toe[2]+.051],.036,.019)
          leg.link(ivory,[toe[0]+s*.074,-.342,toe[2]+.051],[toe[0]+s*.101,-.352,toe[2]+.121],.021,.003)
        }
        leg.finish()
      }
    }
  }
  for(const s of sides){
    head(glow,s*.139,.092,.319,.103,.107,.103)
    if(kind!=='leech')head.link(pale,[s*.183,-.041,.301],[s*.065,-.115,.523],.069,.014)
  }
  head.finish()
}

// Ring pivots follow the animal's resting arch. Motion offsets the arch
// without resetting the height or width of each anatomical section.
function buildBurrower(kind,{part,core,gem,spike}){
  const grub=kind==='grub',leech=kind==='leech'
  const [shell,fold,edge,eye]=grub?[0xb0824d,0x33232c,0xf5d48b,0xf7ac2a]:
    leech?[0x263e59,0x141c33,0x74c7c7,0xffbb40]:[0x673b79,0x261c38,0xd899ac,0xff6863]
  const profile=grub?[.257,.331,.369,.333,.251,.141]:
    leech?[.213,.18,.174,.212,.172,.101]:[.277,.294,.262,.204,.142,.077]
  const head=part('head',0,leech?.441:grub?.278:.391,.346)
  head(shell,0,.012,.138,.568,leech?.491:.421,.511)
  head(fold,0,.009,.232,.487,.387,.412)
  // The breast closes the seam behind the moving head.
  core(fold,0,leech?.348:.279,.339,.449,.382,.379)
  for(let i=0;i<6;i++){
    const r=profile[i],z=.239-i*.198
    const x=(grub?.067:leech?.189:-.121)*Math.sin(i*.85)
    const y=(leech?[.337,.236,.161,.148,.132,.109]:grub?[.253,.305,.333,.303,.229,.153]:[.321,.307,.27,.198,.154,.121])[i]
    const ring=part('ring'+i,x,y,z)
    ring(fold,0,0,0,2*r,r*1.63,.396)
    ring(shell,0,.038,-.026,r*2.04,r*1.52,.343,.12)
    if(grub){
      ring(0x393e3a,0,.675*r,-.03,1.54*r,.612*r,.273,.115)
      ring(0x94ac74,-.194*r,.91*r,.005,.623*r,.111*r,.163,.09,0,gem)
    }else if(!leech){
      ring(i%2?0x95608e:0xc28498,0,.62*r,-.04,1.53*r,.73*r,.311,-.236,0,gem)
      ring(ivory,0,.983*r,-.046,.102,.247-i*.023,.123,-.829,0,spike)
    }else{
      ring(edge,0,.806*r,0,.094,.043,.24,.28,0,gem)
      if(i===5)ring(shell,0,-.029,-.053,.348,.147,.347)
    }
    for(const s of sides){
      if(leech){
        ring(0x507c91,s*r*.84,.015,.019,.108,.14,.287,.359,s*.43,gem)
        ring(edge,s*r*.86,.058,.043,.067,.075,.098,0,0,gem)
      }else{
        ring(edge,s*r*.831,.074,.042,.11,.113,.191,.532,s*.146)
        ring(fold,s*r*.939,.077,.065,.058,.062,.083)
        if(i<(grub?4:3)){
          const foot=part('limb'+s+':'+i,x+s*r*.676,y-.051,z)
          const knee=[s*.157,-.055,.052],toe=[s*.202,-y+.073,.113]
          foot.link(fold,[0,0,0],knee,.061,.046)
          foot(edge,...knee,.099,.103,.116)
          foot.link(shell,knee,toe,.044,.026)
          foot.link(ivory,toe,[s*.203,-y+.054,.197],.03,.004)
          foot.finish()
        }
      }
    }
    for(const s of sides){
      if(leech){
        ring(0x286075,s*r*.89,.007,-.037,.169,.099,.332,-.13,s*.31,gem)
        ring.link(edge,[s*r*.81,.041,.057],[s*(r+.108),.068,-.146],.034,.004)
      }else if(grub){
        ring(0x202d38,s*.443*r,.736*r,-.025,.892*r,.521*r,.294,.19,-s*.38)
        ring(0x8fb07e,s*.471*r,.928*r,-.027,.179*r,.121*r,.218,.12,-s*.28,gem)
      }else{
        ring.link(0xeba572,[s*.63*r,.49*r,.01],[s*1.23*r,1.13*r,-.129],.062,.003)
        ring(0x892f5b,s*.55*r,.58*r,-.023,r*.733,r*.581,.272,.32,s*.27,gem)
      }
    }
    ring.finish()
  }
  if(leech){
    // Lip folds, recessed sucker, hooked denticles and an amber lure.
    head(0xa94754,0,.002,.354,.522,.472,.192)
    head(0x290e2b,0,.002,.399,.392,.372,.121)
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6,u=Math.sin(t),v=Math.cos(t)
      head.link(ivory,[u*.191,v*.177,.434],[u*.119,v*.112,.474],.027,.004)
    }
    head.link(fold,[0,.141,.073],[0,.491,.163],.047,.031)
    head.link(edge,[0,.491,.163],[0,.516,.374],.034,.021)
    head(eye,0,.446,.402,.195,.244,.187)
    head(0xfff4bd,0,.454,.471,.103,.157,.078)
  }else{
    head(grub?0x594027:0xd7b8c5,0,.125,.203,.563,.234,.469,-.133)
    for(const s of sides){
      const joint=[s*.221,-.102,.424]
      head.link(edge,[s*.164,-.061,.283],joint,.076,.054)
      head.link(ivory,joint,[s*.083,-.083,.556],.054,.003)
      if(grub){
        head.link(fold,[s*.095,.187,.217],[s*.19,.326,.408],.023,.013)
        head(eye,s*.191,.329,.407,.058,.067,.064)
      }else{
        head.link(ivory,[s*.172,.173,.099],[s*.327,.371,-.122],.071,.007)
        for(let j=0;j<3;j++)head(edge,s*(.202+j*.021),.092-.056*j,.07-.077*j,.161,.317,.108,-.937,-s*.672,gem)
      }
    }
  }
  for(const s of sides){
    head(black,s*.164,.084,.354,.147,.139,.135)
    head(eye,s*.172,.096,.391,.089,.077,.081)
  }
  head.finish()
}

export function buildWraith(role,{part,core,gem,spike,base,accent,pale,glow}){
  const seer=role==='seer',eclipse=role==='eclipse',ink=role==='ink'
  const trim=seer?0xf29243:eclipse?silver:ink?0x72c0be:0xc1a3e1
  const lining=seer?0x81332b:ink?0x24465c:0x563967
  const head=part('head',0,1.409,.072)
  core(black,0,.876,0,.461,.404,.364)
  core(base,0,1.176,0,.682,.618,.462)
  core(lining,0,1.283,-.124,.79,.347,.384)
  core(iron,0,.917,0,.514,.118,.413)
  core(trim,0,.92,.215,.124,.163,.076,0,0,gem)
  for(let i=-1;i<=1;i++)core(i===0?lining:base,i*.178,.895,-.213,.24,.86-.113*Math.abs(i),.18,-2.73,i*.239,spike)
  head(base,0,.132,-.042,.589,.671,.545)
  head(lining,0,.266,-.072,.621,.442,.558,-.243)
  head(black,0,.104,.164,.462,.436,.307)
  head(trim,0,-.007,.257,.216,.115,.138,-.481,0,gem)
  if(eclipse){
    for(let k=0;k<32;k++){
      const pt=t=>[.673*Math.cos(t*Math.PI/16),.24+.673*Math.sin(t*Math.PI/16),-.29]
      head.link(0xffcc69,pt(k),pt(k+1),.033)
      if(k%4===0)head(0xffbaff,...pt(k),.112,.186,.105,0,k*Math.PI/16-Math.PI/2,gem)
    }
  }
  for(let k=-4;k<=4;k++){
    const a=k*.44
    core(k%2?lining:base,.294*Math.sin(a),.683,.23*Math.cos(a),.163,.684+.19*Math.cos(4*a),.085,-.16*Math.cos(a),.12*Math.sin(a),gem)
  }
  for(const d of sides){
    head.link(trim,[d*.186,.25,.209],[0,.399,.193],.024,.042)
    head.link(lining,[d*.24,.245,.125],[d*.168,-.139,.216],.089,.009)
    for(let k=0;k<3;k++)core(k===1?trim:lining,d*(.323+.057*k),1.328-k*.048,.024,.137,.38,.291,-.32,-d*.45,gem)
  }
  if(eclipse)for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    head(silver,.557*Math.cos(a),.553*Math.sin(a)+.14,-.196,.11,.254,.111,0,a,gem)
  }
  if(seer){
    head(trim,0,.157,.297,.327,.228,.116,0,0,gem)
    head(black,0,.159,.344,.198,.144,.069)
    head(0xffbf51,0,.162,.374,.056,.104,.034)
  }
  for(const s of sides){
    for(let i=0;i<3;i++){
      const x=s*(.221+i*.067)
      core(lining,x,1.156,-.212,.194,.716-i*.092,.139,-.441,s*(.138+i*.13),gem)
      core(trim,x,1.359-i*.037,-.118,.142,.146,.215,0,s*.42,gem)
    }
    if(!seer)head(glow,s*.09,.158,.307,.127,.054,.043,0,s*.214)
    head(lining,s*.171,.243,.222,.229,.108,.179,.103,s*.291)
    if(ink)head(accent,s*.189,.33,-.028,.139,.598,.171,-.48,-s*.492,spike)
    core(trim,s*.144,1.264,.181,.057,.363,.087,-.09,-s*.849,gem)
    const leg=part('leg'+s,s*.142,.808,0)
    const knee=[s*.053,-.317,.098],heel=[s*.069,-.592,-.076]
    leg.link(lining,[0,0,0],knee,.119,.082)
    leg(black,...knee,.211,.192,.212)
    leg(trim,s*.055,-.301,.176,.132,.142,.088,.123,0,gem)
    leg.link(base,knee,heel,.084,.059)
    leg(iron,...heel,.137,.141,.162)
    leg.link(lining,heel,[s*.068,-.72,.011],.065,.078)
    leg(black,s*.068,-.72,.083,.205,.163,.293)
    for(let toe=-1;toe<=1;toe++)leg.link(trim,[s*.065+.052*toe,-.715,.134],[s*.067+.071*toe,-.79,.269-.026*Math.abs(toe)],.032,.004)
    leg.finish()
    const arm=part('arm'+s,s*.299,1.312,0)
    const elbow=[s*.172,-.282,-.046],palm=[s*.177,-.469,.242]
    arm(lining,s*.042,0,0,.319,.334,.352)
    arm.link(base,[0,0,0],elbow,.121,.081)
    arm(black,...elbow,.182,.19,.174)
    arm.link(accent,elbow,palm,.094,.112)
    arm.link(trim,[s*.176,-.395,.119],[s*.177,-.427,.176],.118,.124)
    arm(black,...palm,.228,.213,.227)
    for(let i=-1;i<=1;i++){
      const joint=[s*.174+i*.085,-.451,.383]
      arm.link(pale,[s*.17+i*.061,-.438,.281],joint,.039,.028)
      arm.link(trim,joint,[s*.19+i*.099,-.539,.525],.032,.004)
    }
    arm.finish()
  }
  head.finish()
}
