// All geometry is baked into six rigid pieces per template by monsters.js.
// Forward is +Z. Only the sigil uses an unlit material.
import * as T from 'three'

// Open pleats have a separate lining. Alternate ridge depths and scallop the hem.
const pleats=new T.CylinderGeometry(.27,.5,1,24,2,true)
{
  const v=pleats.attributes.position
  for(let i=0;i<v.count;i++){
    const k=i%25,y=v.getY(i),r=k%2?.81:1
    v.setXYZ(i,v.getX(i)*r,y-(y<0?.052*Math.cos(k*Math.PI/3):0),v.getZ(i)*r)
  }
}
export const foldedCloth=pleats.toNonIndexed()
const skirt=new T.CylinderGeometry(.24,.5,1,10).toNonIndexed()
const ring=new T.TorusGeometry(.5,.035,4,24).toNonIndexed()
const rod=new T.CylinderGeometry(.5,.5,1,6).toNonIndexed()
const crystal=new T.OctahedronGeometry(.5)

export function buildMage(kind,{core,part,cube,spike,luminous,ashfall}){
  const ice=kind==='iceMage',ember=kind==='emberMage'
  const [cloth,lining,metal,light,glow]=ashfall?
    [0x263449,0x91273b,0xb1c8d5,0xffdda5,0xff7044]:ember?
    [0x301a29,0x962c24,0xbb7140,0xffdd7e,0xff6b19]:ice?
    [0x143160,0x2879ae,0x93dcff,0xf1ffff,0x41f7ff]:
    [0x281331,0x753277,0xd2904d,0xffdc93,0xff64d8]
  const shadow=0x100e21
  // Stepped, flared hem and a split stole running over the belt.
  core(shadow,0,.68,0,.89,1.04,.74,0,0,skirt)
  core(cloth,0,.705,0,1.06,1,.89,0,0,foldedCloth)
  core(ice?0x09204a:shadow,0,1.52,0,.91,.31,.65,0,0,rod)
  for(let i=1;i<12;i++){
    const a=i*Math.PI/6
    core(i%2?lining:metal,Math.sin(a)*.506,.246,Math.cos(a)*.421,.105,i%2?.29:.17,.096,0,0,crystal)
  }
  core(metal,0,.205,0,1.05,.075,.89,0,0,rod)
  core(lining,0,.32,0,.993,.15,.83,0,0,skirt)
  core(cloth,0,1.29,0,.68,.74,.47)
  core(metal,0,1.095,0,.6,.105,.5,0,0,rod)
  core(light,0,1.11,.27,.18,.22,.075,0,0,crystal)
  for(const s of [-1,1]){
    // Diverging lapels leave a strip of the recessed underdress visible.
    core(lining,s*.175,.78,.345,.17,.93,.04,-.205,s*.16,cube)
    core(metal,s*.265,.78,.345,.025,.945,.043,-.205,s*.16,cube)
    core(lining,s*.19,.91,-.301,.28,1.15,.095,.2,s*.12,crystal)
    core(light,s*.22,1.49,.216,.19,.09,.09,0,-s*.37,crystal)
    core(metal,s*.147,1.35,.226,.055,.46,.04,0,-s*.59,cube)
    core(lining,s*.27,1.51,-.05,.52,.29,.56,0,-s*.18)
    core(metal,s*.38,1.51,.017,.34,.155,.55,0,-s*.18)
    if(ice){
      for(let i=0;i<3;i++)core(i===1?light:metal,s*(.3+.093*i),1.66-i*.039,-.075,.15,.52-i*.066,.17,-.4,-s*(.28+.26*i),crystal)
    }else{
      core(metal,s*.33,1.66,-.19,.18,.53,.13,-.19,-s*.76,spike)
      for(let j=0;j<3;j++)core(light,s*(.28+.078*j),1.41-.045*j,.233,.056,.081,.044,0,0,crystal)
    }
  }
  const head=part('head',0,1.62,0)
  head(lining,0,.18,-.045,.63,.68,.59)
  head(metal,0,.165,.146,.536,.55,.28)
  head(shadow,0,.161,.181,.474,.495,.269)
  head(light,0,.374,.29,.102,.177,.05,0,0,crystal)
  for(const s of [-1,1]){
    head(ice?light:metal,s*.136,.33,.277,.327,.067,.074,0,-s*.47,crystal)
    head(lining,s*.142,.004,.257,.27,.13,.099,0,s*.46,crystal)
    head(glow,s*.09,.184,.311,.106,.045,.035,0,s*.23,cube)
    head(metal,s*.205,.083,.214,.055,.45,.073,0,-s*.17,cube)
    if(ice)head(light,s*.17,.438,.08,.142,.503,.14,0,-s*.32,crystal)
  }
  if(ice)head(glow,0,.535,.025,.164,.596,.18,0,0,crystal)
  else head(cloth,0,.477,-.193,.56,.604,.57,-.69,0,spike)
  head.finish()
  // The binder carries a double shackle. The ice mage carries a spear of ice.
  for(const s of [-1,1]){
    const arm=part('arm'+s,s*.388,1.427,0)
    arm(cloth,s*.047,-.175,.06,.273,.48,.3,-.25)
    arm(lining,s*.089,-.334,.205,.33,.39,.34,-1.12,0,skirt)
    arm(metal,s*.089,-.384,.365,.34,.064,.34,-1.12,0,rod)
    arm(shadow,s*.089,-.392,.444,.176,.202,.231)
    arm(lining,s*.155,-.248,.123,.18,.22,.21)
    arm(metal,s*.034,-.365,.49,.087,.102,.115)
    if(!ice&&!ember){
      // The broken end hangs outside the cuff and follows the forearm.
      arm(metal,s*.23,-.468,.349,.137,.179,.137,0,s*.21,ring)
      arm(light,s*.246,-.58,.349,.072,.172,.105,0,-s*.1,ring)
      for(const k of [-1,1])arm(metal,s*.25+k*.042,-.689,.349,.032,.109,.036,0,k*.36,rod)
    }
    if(ember&&s<0){
      arm(light,-.094,-.42,.526,.183,.184,.134)
      for(const i of [-1,0,1])arm(light,-.094+.057*i,-.35,.572,.041,.157,.046,.18,-i*.245,rod)
    }
    if(s===1){
      arm(metal,.102,-.249,.48,.052,1.93,.052,0,0,rod)
      arm(lining,.102,-.399,.48,.081,.42,.081,0,0,rod)
      arm(metal,.102,-1.191,.48,.113,.179,.113,0,0,crystal)
      arm(light,.102,.63,.48,.114,.12,.114,0,0,rod)
      if(ember){
        for(const k of [-1,1])arm(metal,.102+k*.118,.745,.48,.089,.412,.093,.024,-k*.52,spike)
        arm(glow,.102,.914,.48,.224,.466,.241,-.242,0,crystal)
        arm(light,.102,.869,.558,.114,.22,.137,.123,0,crystal)
      }else if(ice){
        arm(glow,.102,.88,.48,.236,.66,.225,0,0,crystal)
        for(const side of [-1,1])arm(light,.102+side*.117,.793,.48,.098,.42,.114,0,-side*.44,crystal)
      }else{
        arm(metal,.102,.85,.48,.47,.47,.47,0,0,ring)
        arm(light,.102,.85,.48,.34,.34,.34,0,0,ring)
        arm(glow,.102,.85,.48,.17,.293,.14,0,0,crystal)
      }
    }
    arm.finish()
  }
  const seal=part('seal',-.49,1.167,.544)
  seal(glow,0,0,0,.396,.396,.396,0,0,ring)
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3
    seal(i%2?light:glow,-Math.sin(angle)*.19,Math.cos(angle)*.19,0,.058,ice?.236:.1,.056,0,angle,crystal)
  }
  seal.finish(luminous)
  const mantle=part('mantle',0,1.51,-.27)
  if(ember){
    for(const s of [-1,1])for(let j=0;j<3;j++)mantle(j===1?metal:lining,s*(.258+.088*j),.093-j*.044,-.02,.173,.627-j*.083,.164,-.63,-s*(.43+.201*j),crystal)
  }else if(ice){
    for(let i=-3;i<=3;i++){
      const a=i*.415
      mantle(i%2?metal:light,-Math.sin(a)*.77,Math.cos(a)*.77,0,.116,.34,.124,0,a,crystal)
    }
  }else{
    mantle(metal,0,.216,0,1.43,1.43,1.43,0,0,ring)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      mantle(i%3?light:glow,-Math.sin(a)*.716,.216+Math.cos(a)*.716,0,.093,i%3?.139:.282,.095,0,a,crystal)
    }
  }
  mantle.finish()
}

export function poseMage(kind,j,body,time,run,step,hit,hurt,wind=0,drive=hit,recoil=0){
  const ice=kind==='iceMage',hover=Math.sin(time*2.45)
  body.position.set(0,.042*hover+.033*run,.115*drive-.042*wind)
  body.rotation.set(.13*run+.084*hit-.137*hurt,-.18*drive+.16*wind+.054*step,.052*hurt)
  j.head.rotation.set(-.06*run+.12*hit+.031*hover,.092*Math.sin(time*1.4),0)
  j.arm1.rotation.set((ice?.46:-.2)*drive-.18*wind+.036*hover,0,-.072*hit)
  j['arm-1'].rotation.set(-.37-.6*drive-.19*wind+.041*hover,0,-.12-.2*hit)
  j.seal.position.set(-.51-.09*hit,1.28+.36*hit+.05*hover,.57+.28*drive-.09*wind)
  j.seal.rotation.z=(ice?1:-1)*time*1.31+hit*.81
  j.seal.scale.setScalar(.62+.09*hover+drive*1.14+.52*wind+.13*recoil)
  j.mantle.position.y=1.51+.038*hover+.08*hit
  j.mantle.rotation.z=ice?.067*hover:0
  j.mantle.rotation.x=-.13*run-.2*hit
}
