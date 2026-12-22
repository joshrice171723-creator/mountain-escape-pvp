import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {paintBeast} from './beast-material.js'
import {relief} from './beast-relief.js'

// All surfaces are built once per cached template. Narrow straps and flat
// steel keep a bevel. A full radius rounds shoulders, muzzles and paws.
export const bevel=new RoundedBoxGeometry(1,1,1,1,.135)
export const wornStone=new RoundedBoxGeometry(1,1,1,1,.265)
export const muscle=new T.IcosahedronGeometry(.5,1)
const pelts=new Set(['wolf','boar','stag','ashJackal','rat','gearRat','candleRat'])
const shell=new Set(['spider','cricket','crawler','beetle','mite','grub','larva','leech'])
const robe=new Set(['binder','emberMage','iceMage','wraith','spirit','oathMage'])
const materials=new Map()
function surface(kind,part,base){
  const type=pelts.has(kind)?'fur':kind==='golem'||kind==='giant'?'stone':shell.has(kind)?'shell':
    kind==='eel'||kind==='viper'||kind==='wyrm'?'scale':robe.has(kind)?'weave':kind==='miner'&&part==='core'?'leather':'steel'
  const key=base.uuid+type
  if(!materials.has(key)){
    const m=base.clone()
    const [frequency,depth,rough,metal]={
      fur:[1.26,.82,.83,.015],stone:[1.38,1.07,.7,.09],shell:[1.85,1.13,.37,.22],
      scale:[2.36,1,.48,.085],weave:[1.36,.71,.68,.065],steel:[1.89,.88,.44,.29],leather:[1.61,.93,.71,.05]
    }[type]
    m.roughness=rough;m.metalness=metal
    materials.set(key,paintBeast(m,type,frequency,depth))
  }
  return materials.get(key)
}
const shade=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t)
function mane(r,kind,part,base,accent,pale){
  const {sweep,oval}=r,boar=kind==='boar',jackal=kind==='ashJackal'
  const root=shade(base,0x100f1c,.47),tip=shade(base,accent,.37)
  if(part==='head'){
    for(const s of [-1,1]){
      const scale=jackal?.71:1
      for(let j=0;j<7;j++){
        const x=s*scale*(.296+.031*Math.sin(j)),y=scale*(.242-j*.072),z=.236+.072*Math.sin(j*.74)
        sweep([root,j%2?tip:base,j%3?base:accent],[[x*.81,y,z,.073*scale],[x,y-.023,z-.086,.087*scale],[x+s*.052*scale,y-.078,z-.179,.056*scale],[x+s*(.084+.025*Math.cos(j))*scale,y-.181,z-.294,.001]],6)
      }
      if(boar){
        sweep([0x896044,0xc8a573,0xead6a0,0xffefbf],[[s*.25,-.215,.584,.096],[s*.34,-.244,.732,.091],[s*.418,-.16,.817,.065],[s*.449,.015,.874,.042],[s*.421,.162,.891,.001]],10)
        sweep([base,root],[[s*.136,.109,.497,.042],[s*.29,.166,.498,.047],[s*.372,.198,.339,.005]])
      }else if(!jackal){
        // Folded outer ear, recessed interior and a lighter inner fringe.
        sweep([base,tip,root],[[s*.197,.186,.087,.121,.112],[s*.236,.312,.078,.113,.082],[s*.286,.455,.036,.064,.043],[s*.313,.576,-.015,.002]],8)
        sweep([root,root,base],[[s*.233,.254,.159,.055,.022],[s*.25,.336,.156,.067,.023],[s*.284,.442,.09,.035,.019],[s*.306,.528,.039,.001]],7)
        sweep([root,base],[[s*.051,.071,.482,.041],[s*.078,.046,.586,.039],[s*.072,.021,.689,.01]])
        oval(0x16121b,s*.058,-.021,.778,.027,.021,.011,s*.1)

        oval(root,s*.207,.097,.476,.111,.061,.032,s*.31,s*.32)
        oval(0xffc346,s*.201,.099,.502,.049,.023,.014,s*.32,s*.27)
        oval(0x181323,s*.2,.099,.516,.01,.021,.007,0,s*.27,6)
        sweep([base,accent,root],[[s*.055,.095,.498,.028],[s*.165,.151,.494,.038],[s*.274,.189,.411,.046],[s*.353,.22,.253,.006]])
        sweep([root,base,pale],[[s*.093,-.102,.425,.063],[s*.126,-.118,.56,.046],[s*.105,-.111,.686,.032],[s*.046,-.106,.719,.012]])
        for(let i=0;i<3;i++)sweep(0xffe9b8,[[s*(.137-i*.007),-.116,.53+i*.048,.021],[s*(.133-i*.008),-.171-(i===1?.048:0),.537+i*.048,.001]],6)
      }
    }
  }else if(part==='core'&&!jackal){
    for(const s of [-1,1])for(let i=0;i<9;i++){
      const f=i/8,z=.41-1.06*f,y=(boar?1.376:1.33)-.171*f+.037*Math.sin(i*3.3)
      const x=s*(boar?.277:.233)
      sweep([base,i%2?tip:accent,root],[[x*.55,y-.109,z,.099],[x,y-.033,z-.063,.083],[x+s*.078,y-.019,z-.168,.061],[x+s*.122,y-.092,z-.291,.001]],6)
    }
    if(!boar)for(let i=-3;i<=3;i++){
      const x=i*.065
      sweep([pale,shade(pale,base,.32),accent],[[x,1.191,.713,.084],[x*1.2,1.02,.812,.081],[x*1.27,.859,.821,.072],[x*1.36,.631+.057*Math.abs(i),.745,.001]],6)
    }
  }
}
function carapace(r,part,base,accent,glow){
  const {sweep,oval}=r
  if(part==='core'){
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const z=-.839+.172*i,y=1.084+.112*Math.sin(i*.8)
        sweep([base,accent,base],[[0,y,z,.056],[s*.173,y-.012,z+.022,.041],[s*.37,y-.087,z+.071,.029],[s*.478,y-.195,z+.139,.002]],7)
      }
      for(let i=0;i<3;i++){
        const x=s*(.064+.098*i),y=.64+.053*i,z=.741-.054*i
        oval(0x12101c,x,y,z,.074-i*.011,.074-i*.011,.049)
        oval(glow,x,y,z+.028,.043-i*.007,.042-i*.007,.026)
      }
      sweep([base,accent,0xe1cba4],[[s*.195,.534,.634,.081],[s*.211,.452,.73,.081],[s*.181,.335,.8,.053],[s*.104,.242,.828,.001]],9)
    }
  }else if(part.startsWith('leg')){
    const [s,pair]=part.slice(3).split(',').map(Number)
    for(const i of [0,2]){
      const n=i+(pair+1)/2,z=(n-1.5)*.6,x=s*(Math.abs(z)>.5?.66:.94),y=.38-.07*(n%2)
      for(let j=0;j<3;j++){
        const f=.15+j*.21,u=x+s*f*.19,v=y+(-.31-y)*f,w=z*(.78+.26*f)
        sweep([base,accent],[[u,v,w,.085-j*.008],[u+s*.016,v-.035,w,.079-j*.008],[u+s*.085,v-.112,w-.035,.002]],6)
      }
    }
  }
}
function guardian(r,part,base,accent,pale,glow){
  const {plate,sweep,oval}=r,deep=shade(base,0x0d1221,.68)
  if(part==='core'){
    for(const s of [-1,1]){
      plate(base,deep,s*.176,1.94,.431,.411,.24,.062,s*.25,s*.27)
      oval(glow,s*.139,1.816,.453,.109,.027,.021,s*.168)
      for(let i=0;i<3;i++){
        plate(i===1?base:accent,deep,s*(.398-i*.054),1.553-i*.157,.465,.332,.328,.063,-s*.417,s*.35)
        sweep(glow,[[s*.198,1.537-i*.157,.524,.009],[s*.364,1.47-i*.157,.522,.015],[s*.477,1.502-i*.157,.49,.001]],5)
      }
    }
    plate(deep,accent,0,1.701,.461,.21,.369,.061)
    plate(glow,deep,0,1.329,.603,.239,.322,.043)
  }else if(part.startsWith('arm')){
    const s=Number(part.slice(3))
    for(let i=0;i<3;i++){
      const x=s*(i*.128-.061)
      sweep([deep,base,accent],[[x,.005,.047,.179],[x+s*.065,.228,.028,.134],[x+s*.127,.377-i*.066,-.044,.092],[x+s*.194,.523-i*.069,-.109,.004]],6)
      plate(base,deep,x,-.02+i*.041,.364,.223,.41,.072,-s*.335)
      oval(accent,x+s*.124,-.822,.433,.09,.129,.075)
    }
  }
}
function regalia(r,kind,part,base,accent,pale,glow){
  const {plate,oval,sweep}=r
  const ink=0x181925,gold=0xd89946
  if(part==='head'&&kind==='giant'){
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const x=s*(.023+i*.047),z=.287-i*.019
        sweep([0x271b21,0x56332a,0x302430],[[x,-.158,z,.058],[x*1.12,-.247,z+.022,.05],[x,-.317+i*.013,z+.032,.039],[x*.78,-.474+i*.036,z+.009,.001]],7)
      }
      sweep([0x563633,0x34242c],[[s*.021,-.081,.299,.042],[s*.126,-.111,.327,.058],[s*.256,-.151,.236,.009]])
      plate(0x414354,gold,s*.263,.247,.179,.236,.254,.061,-s*.31,s*.57)
    }
    plate(0x3d3540,gold,0,.283,.232,.414,.203,.039)
    plate(glow,ink,0,.287,.277,.106,.125,.021)
  }
  if(part==='core'&&kind==='giant'){
    for(const s of [-1,1])for(let j=0;j<3;j++)
      plate(j===0?ink:base,0x896340,s*(.425-.05*j),1.637-.138*j,.485,.509-.057*j,.298,.063,-s*.237,s*.324)
    plate(0x69503d,gold,0,1.012,.531,.261,.212,.045)
  }
  if(kind==='giant'&&part.startsWith('arm')){
    const side=Number(part.slice(3))
    oval(0x302633,0,-.612,.433,.253,.248,.256)
    for(let j=-1;j<=2;j++){
      const x=(j-.5)*.102
      sweep([0x382c29,0x694332,0x50312a],[[x,-.505,.503,.067],[x,-.587,.644,.069],[x,-.684,.63,.063],[x,-.711,.566,.039]],7)
      oval(0xb3855c,x,-.588,.694,.049,.057,.017,0,0,6)
    }
    oval(0x593827,-side*.216,-.548,.535,.071,.125,.096,-side*.49)
    plate(0x3b3741,0xb89961,0,-.024,.346,.399,.348,.067,side*.13)
  }
  if(kind==='giant'&&part.startsWith('leg')){
    oval(0x352732,0,-.735,.126,.254,.119,.287)
    plate(0x373342,0xa87d45,0,-.48,.247,.32,.432,.073)
    for(let j=-1;j<=1;j++)oval(0x826142,j*.131,-.766,.314,.078,.071,.105)
  }
  if(part==='head'&&kind==='skeleton')for(const s of [-1,1]){
    oval(0xb19b80,s*.16,-.081,.216,.091,.044,.042,-s*.44)
    sweep([0x887258,0xeedebc],[[s*.126,-.162,.25,.047],[s*.183,-.109,.199,.028],[s*.217,-.066,.128,.016]])
    sweep([ink,0x5c5146],[[s*.042,.09,.264,.014],[s*.133,.122,.263,.027],[s*.219,.139,.179,.005]])
  }
  if(kind==='skeleton'&&part==='arm-1'){
    for(let i=0;i<10;i++){
      const t=i*Math.PI/5
      oval(0xc69f63,.351*Math.cos(t),-.47+.393*Math.sin(t),.629,.029,.029,.032,0,0,6)
    }
  }
  if((kind==='binder'||kind==='emberMage'||kind==='iceMage')&&part==='core'){
    const cold=kind==='iceMage',metal=cold?0xa1e1ff:0xe7ad60,dye=cold?0x16497c:kind==='binder'?0x5a285c:0x86291f
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const x=.11+.024*i
        plate(dye,metal,s*x,1.012-i*.206,.319+i*.042,.108,.163,.019,s*.105)
      }
      for(let i=0;i<3;i++)plate(i%2?ink:dye,metal,s*(.338+.061*i),1.542-.065*i,.248,.202,.153,.036,-s*.39,s*.296)
    }
    plate(ink,metal,0,1.421,.247,.217,.237,.04)
    plate(cold?0x63ffff:0xffb955,dye,0,1.42,.286,.091,.145,.026)
  }
  if(part==='core'&&['vaultGuard','sealThief','oathMage','miner'].includes(kind)){
    const miner=kind==='miner'
    for(const s of [-1,1]){
      const y=miner?1.357:1.327
      for(let i=0;i<3;i++)plate(i===1?0x43323a:0x394252,miner?0xb88449:gold,s*(.233+i*.032),y-.06*i,miner?.173:.19,.167,.118,.023,-s*.298,s*.32)
    }
  }
  if(part==='head'&&(kind==='eel'||kind==='viper')){
    const eel=kind==='eel',z=eel?.392:.479,y=eel?.141:1.014
    for(const s of [-1,1]){
      sweep([0x144359,0x46aca3],[[s*.078,y,z+.057,.011],[s*(eel?.165:.222),y+.019,z,.035],[s*(eel?.237:.324),y+.082,z-.169,.002]])
      for(let j=0;j<3;j++)sweep([0x1b556d,0x65bfae],[[s*(eel?.174:.239),y-.09-j*.039,z-.19,.037],[s*(eel?.273:.301),y-.082-j*.065,z-.28,.022],[s*(eel?.371:.407),y-.04-j*.105,z-.47,.001]])
    }
  }
}
export function finishField(g,material,kind,part,base,accent,pale,glow){
  const c=g.attributes.color,n=g.attributes.normal
  // Smooth only coincident vertices in the same rigid part. Adjacent
  // joints and the silhouettes of separate fingers remain independent.
  const p=g.attributes.position,pool=new Map(),refs=[]
  for(let i=0;i<p.count;i++){
    const key=Math.round(p.getX(i)*4096)*268435456+Math.round(p.getY(i)*4096)*16384+Math.round(p.getZ(i)*4096)
    let v=pool.get(key)
    if(!v){v=new T.Vector3();pool.set(key,v)}
    v.x+=n.getX(i);v.y+=n.getY(i);v.z+=n.getZ(i);refs.push(v)
  }
  const v=new T.Vector3(),amount=pelts.has(kind)?.78:kind==='golem'?.39:.62
  for(const q of pool.values())q.normalize()
  for(let i=0;i<n.count;i++){
    v.fromBufferAttribute(n,i)
    if(v.dot(refs[i])>.09)v.lerp(refs[i],amount).normalize()
    n.setXYZ(i,v.x,v.y,v.z)
    const edge=Math.max(0,v.y*.49-v.z*.69+Math.abs(v.x)*.32)**3
    c.setXYZ(i,c.getX(i)+edge*.037,c.getY(i)+edge*.041,c.getZ(i)+edge*.055)
  }
  g.userData.finish=kind
  if(['wolf','boar','ashJackal','spider','golem','giant','skeleton','iceMage','binder','emberMage','miner','vaultGuard','sealThief','oathMage','eel','viper'].includes(kind)){
    const r=relief(g)
    if(kind==='golem')guardian(r,part,base,accent,pale,glow)
    else if(kind==='spider')carapace(r,part,base,accent,glow)
    else if(pelts.has(kind))mane(r,kind,part,base,accent,pale)
    else regalia(r,kind,part,base,accent,pale,glow)
    r.finish(kind)
  }
  return surface(kind,part,material)
}
