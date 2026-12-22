import {foldedCloth} from '../mage-art.js'
// Rigid joints use the shared monster geometry baker. Positive Z faces the target.
export const vaultForms=new Set(['ashJackal','coinMimic','vaultGuard','oathMage','sealThief'])
const gold=0xebb453,bronze=0x925327,iron=0x364256,ink=0x171727,bone=0xffe3ac,ember=0xff632a
const sides=[-1,1]
export function buildVaultCreature(kind,kit){
  if(kind==='coinMimic')return mimic(kit)
  if(kind==='ashJackal')return jackal(kit)
  sentinel(kind,kit)
}

function mimic({part,core,cube,spike,gem}){
  const lid=part('lid',0,.64,-.37),tongue=part('tongue',0,.55,.13)
  core(ink,0,.42,0,1.19,.46,.78,0,0,cube)
  for(let i=0;i<3;i++)core(i%2?0x753721:0x994524,0,.27+i*.115,0,1.21,.106,.8,0,0,cube)
  for(let i=0;i<3;i++)for(const side of sides){
    const z=side*.401,y=.247+.118*i
    core.link(0x55271b,[-.378,y,z],[.087,y+.012,z],.007,.003)
    core.link(0xcf7b42,[.124,y+.039,z],[.38,y+.024,z],.006,.003)
    core(0x52261a,.095-i*.177,y+.019,z,.075,.024,.009,0,0,gem)
  }
  core(0x412828,0,.552,0,1.25,.056,.854,0,0,cube)
  core(0x57132a,0,.64,0,1.12,.055,.74,0,0,cube)
  lid(0x88381c,0,.15,.37,1.23,.29,.8,0,0,cube)
  lid(0xad5629,0,.3,.37,1.19,.13,.56,0,0,cube)
  for(const s of sides){
    for(let i=0;i<3;i++){
      lid(i===1?bronze:gold,s*(.19+i*.087),.37,.39+i*.03,.151,.045,.151,0,s*.126)
    }
    lid(bronze,s*.247,.247,.788,.34,.056,.059,0,s*.24,gem)
    core(bronze,s*.47,.42,0,.12,.46,.85,0,0,cube)
    core(iron,s*.47,.582,-.424,.178,.184,.059,0,0,cube)
    core.link(gold,[s*.369,.633,-.424],[s*.563,.633,-.424],.04)
    for(const y of [.313,.477])core(gold,s*.47,y,.425,.063,.064,.037,0,0,gem)
    if(s===1)for(const y of [.133,.219])lid.link(0x542615,[-.35,y,.771],[.39,y+.017,.771],.006,.003)
    lid(gold,s*.47,.18,.37,.12,.36,.84,0,0,cube)
    lid(gold,s*.47,.35,.37,.12,.075,.56,0,0,cube)
    lid(ink,s*.23,.15,.78,.23,.14,.05,0,s*.29,cube)
    lid(ember,s*.23,.15,.815,.15,.07,.04,0,s*.29,gem)
    for(const e of sides){
      const foot=part('foot'+s+','+e,s*.47,.29,e*.25)
      foot(ink,s*.085,-.1,0,.32,.35,.31)
      foot(bronze,s*.12,-.19,.04,.31,.2,.32)
      for(const k of sides)foot(bone,s*.12+k*.075,-.23,e*.16,.084,.218,.09,e*1.95,0,spike)
      foot.finish()
    }
  }
  core(gold,0,.59,0,1.27,.075,.87,0,0,cube)
  lid(gold,0,.06,.37,1.27,.07,.87,0,0,cube)
  lid(gold,0,.12,.82,.24,.31,.07,0,0,cube)
  lid(ink,0,.11,.865,.08,.14,.045,0,0,gem)
  for(let i=-3;i<=3;i++){
    core(bone,i*.15,.69,.36,.12,Math.abs(i)===2?.29:.19,.12,.12,0,spike)
    lid(bone,i*.15+.064,-.04,.73,.12,.23,.13,Math.PI,0,spike)
  }
  tongue(0xd52c55,0,.16,.37,.31,.16,.69,-.15)
  tongue(0xf8476f,0,.12,.69,.25,.14,.37,.63)
  tongue.finish()
  lid.finish()
}

function jackal({part,core,spike,cube,role}){
  const head=part('head',0,.95,.44),tail=part('tail',0,.86,-.6)
  if(role==='kennel'){
    core(iron,0,.892,.215,.853,.842,.211,-.332)
    for(const s of sides)core(gold,s*.319,.953,.233,.177,.145,.232,0,0,cube)
  }
  core(0x553539,0,.78,-.13,.62,.6,1.32)
  core(ink,0,.87,.27,.74,.85,.79)
  core(bronze,0,.85,.44,.68,.69,.23,-.42)
  for(let i=0;i<5;i++)core(i%2?ember:0x983b24,0,1.24-i*.064,.23-i*.18,.23,.47-i*.04,.23,-.94,0,spike)
  tail(ink,0,.08,-.31,.32,.35,.84,.31)
  tail(ember,0,.25,-.74,.27,.58,.27,-1.03,0,spike)
  tail.finish()
  head(iron,0,.13,.17,.59,.58,.6)
  head(0xb9713c,0,.025,.46,.35,.26,.56)
  head(ink,0,.057,.71,.18,.14,.14)
  for(const s of sides){
    core(0x694043,s*.209,.766,-.503,.362,.536,.509)
    for(let k=0;k<3;k++){
      core([0xb86630,0x64302b,ink][k],s*(.263+.031*k),.866+.087*k,.337-.113*k,.185,.442,.205,-2.37,-s*.43,spike)
    }
    head(0x9f542b,s*.202,.113,.305,.156,.341,.215,.31,s*.48)
    head(ink,s*.15,.239,.402,.204,.068,.093,0,s*.34,cube)
    head(ink,s*.19,.46,.09,.26,.63,.25,-.23,-s*.25,spike)
    head(ember,s*.19,.46,.16,.15,.44,.12,-.23,-s*.25,spike)
    head(gold,s*.15,.19,.4,.15,.065,.08,0,s*.35,cube)
    head(bone,s*.11,-.084,.57,.075,.17,.08,Math.PI,0,spike)
    for(const e of sides){
      const leg=part('leg'+s+','+e,s*.21,.76,e*.43-.07)
      leg(iron,0,-.17,.05,.27,.56,.33,-.27)
      const hock=e===1?.088:-.104
      leg(iron,0,-.353,hock*.5,.169,.297,.18,e===1?.05:.68)
      leg(ink,0,-.497,hock*.64,.144,.39,.158,hock*2.9)
      leg(bronze,s*.061,-.391,hock,.074,.16,.13)
      for(const k of sides)leg(bone,k*.052,-.686,.204,.063,.153,.073,1.81,0,spike)
      leg(bronze,0,-.56,hock*.47,.18,.11,.21,0,0,cube)
      leg(ink,0,-.665,.06,.23,.19,.35)
      leg.finish()
    }
  }
  head.finish()
}

function sentinel(kind,{part,core,cube,spike,gem,luminous,role}){
  const guard=kind==='vaultGuard',mage=kind==='oathMage'
  const cloth=({judge:0x6d2043,lock:0x173d51,relief:0x315354,revenue:0x795221,escort:0x274574,prism:0x383a89})[role]??(guard?0x912c26:mage?0x763e98:0x16636d),light=mage?0xf497ff:guard?ember:0x8cffec
  const head=part('head',0,1.43,0)
  core(ink,0,1,0,.55,.84,.4)
  core(guard?iron:cloth,0,1.19,0,guard?.84:.66,.62,.5)
  core(bronze,0,.9,0,.56,.12,.41,0,0,cube)
  core(gold,0,.9,.22,.18,.18,.055,0,0,gem)
  core(gold,0,1.23,.24,.24,.34,.07,0,0,gem)
  core(cloth,0,1.23,.27,.12,.21,.04,0,0,gem)
  if(role==='judge')for(let i=-2;i<=2;i++)head(gold,i*.102,.459-.033*Math.abs(i),.048,.109,.42-.061*Math.abs(i),.133,-.11,-i*.172,gem)
  if(role==='prism')for(const s of sides)for(let i=0;i<3;i++)core(i===1?0x8bdcff:0xbaacef,s*(.241+i*.092),1.422-i*.056,-.06,.107,.659-i*.071,.161,-.39,-s*(.41+.189*i),gem)
  if(role==='relief'||role==='escort'){
    core(cloth,0,1.127,-.207,.612,.798,.128,.191,0,cube)
    core(gold,0,.847,-.341,.62,.063,.064,.191,0,cube)
  }
  if(role==='revenue')core(bronze,.234,.84,.133,.316,.311,.239)
  head(guard?iron:cloth,0,.18,0,.53,.57,.51)
  head(ink,0,.145,.156,.4,.38,.24)
  for(const s of sides){
    head(guard?gold:mage?0xaa72bb:0x3da49e,s*.117,.279,.238,.288,.073,.086,0,-s*.39,gem)
    head(guard?iron:ink,s*.176,.102,.204,.109,.302,.128,0,-s*.29,gem)
    core(guard?0x627186:cloth,s*.208,1.274,.119,.278,.297,.196,0,-s*.34)
    core(bronze,s*.205,.902,.151,.106,.16,.102,0,0,cube)
    head(light,s*.087,.18,.272,.1,.04,.034,0,s*.21,cube)
    const arm=part('arm'+s,s*.325,1.32,0)
    arm(guard?iron:cloth,0,-.18,.04,.24,.57,.28,-.22)
    arm(bronze,0,-.32,.13,.23,.16,.24,-.39)
    arm(ink,0,-.42,.19,.22,.23,.23)
    if(guard){
      arm(gold,s*.055,.04,0,.43,.32,.5)
      arm(iron,s*.055,.095,0,.445,.3,.51)
      arm(0x738195,s*.071,-.227,.044,.266,.214,.319)
      arm(gold,s*.154,-.241,.049,.139,.205,.264,0,-s*.34,gem)
      arm(iron,0,-.348,.164,.278,.148,.28,-.42)
      head(gold,s*.16,.119,.239,.034,.196,.051,0,s*.18,cube)
      if(s===1){
        // Tall kite shield with a raised boss.
        arm(gold,.09,-.27,.35,.78,1.13,.26,0,0,gem)
        arm(iron,.09,-.27,.39,.68,1,.27,0,0,gem)
        for(const k of sides)arm(cloth,.09+k*.125,-.245,.461,.09,.435,.062,0,-k*.53,gem)
        arm(gold,.09,-.27,.51,.23,.31,.12,0,0,gem)
        if(role==='lock'){
          arm(gold,.09,-.32,.552,.316,.334,.089,0,0,cube)
          arm(ink,.09,-.31,.604,.073,.181,.039,0,0,cube)
        }
        if(role==='judge')for(const n of sides)arm(gold,.09+n*.131,-.147,.509,.076,.372,.083,0,-n*.47,gem)
      }else{
        arm(bronze,0,-.36,.24,.085,.68,.085,0,0,cube)
        arm(gold,0,-.1,.24,.37,.08,.12,0,0,cube)
        arm(gold,0,-.675,.24,.152,.19,.15,0,0,gem)
        arm(iron,0,.24,.302,.049,.65,.039,0,0,gem)
        arm(0xd2dfed,0,.32,.24,.24,.9,.14,0,0,gem)
      }
    }else if(mage){
      arm.link(cloth,[0,-.1,0],[0,-.34,.148],.102,.166)
      arm.link(gold,[0,-.314,.125],[0,-.353,.156],.169,.169)
      arm(ink,0,-.36,.16,.305,.142,.26,-.65)
      arm(bone,0,-.423,.225,.142,.168,.156)
      for(const finger of [-1,0,1])arm(bone,finger*.043,-.479,.274,.038,.103,.05,-.49,finger*.139,cube)
      arm(bone,-s*.071,-.433,.253,.055,.102,.058,-.78,-s*.47)
      head(gold,s*.179,.192,.211,.047,.312,.061,0,s*.28,cube)
      head(cloth,s*.126,.331,.194,.299,.121,.186,.12,-s*.33)
      if(s===1){
        arm(gold,.085,-.34,.22,.076,1.74,.076,0,0,cube)
        for(const k of sides)arm(gold,.085+k*.115,.52,.22,.068,.42,.07,0,-k*.57,cube)
        arm(ink,.085,-.406,.22,.094,.373,.094,0,0,cube)
        arm(gold,.085,.391,.22,.204,.225,.204,0,0,gem)
        arm(light,.085,.73,.22,.23,.4,.23,0,0,gem)
      }
    }else if(s===1){
      // Crossbow stock, transverse limbs and bolt.
      arm(bronze,-.12,-.37,.36,.14,.13,.79,0,0,cube)
      // Swept bow arms and taut string converge on the nock.
      for(const k of sides){
        arm.link(0xa6c9d0,[-.12,-.35,.66],[-.12+k*.441,-.348,.407],.061,.031)
        arm(gold,-.12+k*.441,-.348,.407,.085,.129,.094)
        arm.link(bone,[-.12,-.313,.13],[-.12+k*.441,-.348,.407],.009,.009)
        arm(0x55e7cf,-.12+k*.041,-.267,.282,.043,.081,.169,0,0,gem)
      }
      arm(iron,-.12,-.352,.621,.213,.178,.184)
      arm(ink,-.072,-.415,.211,.236,.156,.167)
      const quarrel=part('quarrel',0,0,0)
      quarrel(bone,-.12,-.28,.55,.04,.04,.57,0,0,cube)
      quarrel(gold,-.12,-.28,.87,.1,.21,.1,1.57,0,spike)
      quarrel.finish()
    }
    arm.finish()
    if(!mage){
      const leg=part('leg'+s,s*.15,.79,0)
      leg(ink,0,-.22,0,.27,.56,.32)
      leg(guard?iron:bronze,0,-.51,0,.26,.46,.3)
      leg(ink,0,-.68,.05,.29,.22,.43)
      leg(guard?0x718199:cloth,0,-.369,.115,.224,.242,.13,0,0,gem)
      leg(bronze,0,-.601,.023,.273,.082,.313,0,0,cube)
      leg.finish()
    }
  }
  if(guard){
    head(gold,0,.29,.19,.07,.34,.18,0,0,cube)
    head(cloth,0,.49,-.06,.14,.33,.55,.32)
    core(cloth,0,.91,-.235,.67,1.07,.12,.18,0,cube)
  }else if(mage){
    core(ink,0,.55,0,.83,.864,.664,0,0,foldedCloth)
    core(cloth,0,.56,0,.953,.879,.804,0,0,foldedCloth)
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6
      core(k%2?gold:0xb566c8,.44*Math.sin(a),.243,.374*Math.cos(a),.092,k%2?.184:.329,.097,0,0,gem)
    }
    head(ink,0,.264,.181,.438,.136,.236)
    head(gold,0,.335,.244,.104,.173,.054,0,0,gem)
    for(const s of sides){
      core(cloth,s*.18,.5,.235,.282,.72,.134,-.19,-s*.147,cube)
      core(gold,s*.062,.5,.311,.028,.712,.032,-.19,-s*.137,cube)
      core(bronze,s*.211,.166,.239,.28,.044,.142,0,0,cube)
      core(gold,s*.198,.237,.324,.075,.117,.032,0,0,gem)
    }
    head(cloth,0,.4,-.065,.56,.6,.57,-.39,0,spike)
    const halo=part('halo',0,1.7,-.22)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      halo(light,.435*Math.sin(a),.435*Math.cos(a),0,.076,.18,.08,0,-a,gem)
    }
    halo.finish(luminous)
  }else{
    head(ink,0,.065,.19,.45,.22,.22)
    head(cloth,0,.34,-.12,.48,.5,.48,-.82,0,spike)
    core(0xbc7038,0,1.16,.21,.09,.68,.1,0,.65,cube)
    core(bronze,-.27,.85,0,.29,.32,.31)
    core(cloth,0,1.32,-.34,.19,.77,.12,.82,.31,cube)
  }
  head.finish()
}

export function poseVaultCreature(kind,j,body,time,step,hit,hurt,breath,wind=0,drive=hit,recoil=0,elapsed=0){
  const bite=drive-.32*wind-.12*recoil
  body.position.set(0,.012*breath+.054*Math.abs(step),bite*.16)
  body.rotation.set(.08*hit-.13*hurt,.05*step,.07*hurt)
  if(kind==='coinMimic'){
    j.lid.rotation.x=-.38-.085*breath-.25*Math.abs(step)-.73*wind+.18*drive-.24*recoil
    j.tongue.scale.set(1,.55+.45*drive,.34+.74*drive)
    j.tongue.rotation.y=.17*breath+.12*recoil
    for(const s of sides)for(const e of sides)j['foot'+s+','+e].rotation.x=s*e*.56*step
    return
  }
  j.head.rotation.x=.04*breath+.16*hit-.15*hurt
  if(kind==='ashJackal'){
    j.tail.rotation.y=.43*Math.sin(time*5)+.27*step
    j.head.position.z=.44+.22*bite
    j.head.rotation.x+=.19*drive-.24*wind
    body.position.y+=.045*drive-.036*wind
    body.rotation.y+=.116*wind-.084*recoil
    for(const s of sides)for(const e of sides)j['leg'+s+','+e].rotation.x=s*e*.59*step-.28*drive+.19*wind*e
    return
  }
  if(kind==='oathMage'){
    body.position.y=.06*breath+.06
    j.halo.rotation.z=time*.56+hit*.37+.32*drive
    j.arm1.rotation.x=.13*breath+.54*drive-.24*wind
    j['arm-1'].rotation.x=-.44-1.03*drive-.32*wind
    return
  }
  for(const s of sides)j['leg'+s].rotation.x=-s*.46*step
  if(kind==='vaultGuard'){
    // Turn the shield toward the shoulder on the gather and open the sword lane.
    j['arm-1'].rotation.set(-.42+.18*step+1.81*drive-.48*wind+.24*recoil,.21*wind-.18*drive,-.37*wind+.1*recoil)
    j.arm1.rotation.z=.24*wind+.12*drive
    j.arm1.rotation.x=-.15-.18*hit
    body.rotation.y+=.36*drive-.31*wind+.09*recoil
  }else{
    if(j.quarrel.parent!==j.arm1)j.arm1.add(j.quarrel)
    j.quarrel.visible=elapsed<=.5||elapsed>=.92
    body.position.z=.04*drive-.06*recoil
    body.rotation.x+=.19-.22*hit
    j.arm1.rotation.x=-.29-.37*hit-.14*recoil
    j['arm-1'].rotation.set(-.42-.47*hit,0,-.62)
  }
}

