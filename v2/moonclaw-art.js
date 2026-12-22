import {paintBeast} from './beast-material.js'
import * as T from 'three'

const templates=new Map()
const cloth=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.68})
paintBeast(cloth,'weave',2.3,.65)
const gold=0xffbd56, ink=0x281932, cream=0xffe1bc
const orb=new T.SphereGeometry(1,10,7).toNonIndexed()
const jewel=new T.OctahedronGeometry(1)
const up=new T.Vector3(0,1,0)
const colors={
  nyra:[0x502051,0x913976,0x087179,0xff3447,0xed975e],
  kaia:[0x932d1b,0xf15a22,0xb82d20,0xff2428,0xe77c32],
  selene:[0xb49dd9,0xfff5ff,0x43308b,0x42dcff,0xffdbca]
}

function sculpt(key){
  const [hair,shine,dress,stone,fur]=colors[key], mage=key==='selene', warrior=key==='kaia'
  const root=new T.Group(), body=new T.Group()
  root.add(body)
  body.name='body'
  // Flatten each rigid assembly into one draw call.
  function joint(name,x,y,z){
    const positions=[],colors=[],geo=new T.BufferGeometry(),mesh=new T.Mesh(geo,cloth)
    body.add(mesh)
    mesh.name=name
    mesh.position.set(x,y,z)
    mesh.castShadow=true
    function add(shape,tint,p,scale,q){
      const v=new T.Vector3(),c=new T.Color(tint),a=shape.attributes.position
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i).multiply(scale)
        if(q)v.applyQuaternion(q)
        positions.push(v.x+p.x,v.y+p.y,v.z+p.z)
        colors.push(c.r,c.g,c.b)
      }
    }
    function bulb(c,x,y,z,w,h,d,angle=0,shape=orb){
      add(shape,c,new T.Vector3(x,y,z),new T.Vector3(w,h,d),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle))
    }
    function rod(c,a,b,r,t=r,n=8){
      const p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p)
      const g=new T.CylinderGeometry(t,r,v.length(),n).toNonIndexed()
      add(g,c,p.addScaledVector(v,.5),new T.Vector3(1,1,1),new T.Quaternion().setFromUnitVectors(up,v.normalize()))
    }
    function lock(c,...points){
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i]
        rod(c,a,b,a[3],b[3],7)
        if(i>1)bulb(c,...a,a[3],a[3])
      }
    }
    function finish(){
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.computeVertexNormals()
    }
    return {bulb,rod,lock,finish}
  }
  {
    const {bulb,rod,finish}=joint('torso',0,0,0)
    rod(fur,[0,1.48,0],[0,1.77,0],.106)
    rod(dress,[0,1.08,0],[0,1.52,0],.15,.255)
    bulb(warrior?ink:dress,0,1.435,.036,.266,.18,.194)
    rod(ink,[0,1.01,0],[0,1.28,0],.216,.18)
    for(const y of [1.06,1.21,1.53])rod(gold,[0,y,0],[0,y+.035,0],y>1.4?.259:.218)
    rod(dress,[0,mage?.12:.86,0],[0,1.09,0],mage?.467:.335,.207,12)
    rod(gold,[0,mage?.11:.84,0],[0,mage?.14:.89,0],mage?.478:.347,mage?.46:.326,12)
    for(const s of [-1,1]){
      bulb(gold,s*.11,1.36,.196,.023,.2,.022,-s*.58)
      bulb(ink,s*.223,1,.045,.154,.08,.23,s*-.34)
      if(mage)bulb(shine,s*.237,.57,.233,.121,.466,.067,s*.27,jewel)
    }
    for(const [y,z,w,h,c] of [[.81,mage?.43:.34,.168,mage?.65:.356,dress],[1.11,.26,.118,.146,stone],[1.385,.24,.066,.099,stone]]){
      bulb(gold,0,y,z,w,h,.036,0,jewel)
      bulb(c,0,y,z+.021,w*.74,h*.79,.031,0,jewel)
    }
    finish()
  }
  {
    const {bulb,rod,lock,finish}=joint('head',0,1.83,0)
    bulb(hair,0,.056,-.077,.32,.304,.276)
    bulb(fur,0,0,.029,.266,.246,.244)
    for(const s of [-1,1]){
      rod(hair,[s*.18,.166,0],[s*.336,.422,0],.15,0,4)
      rod(0xff9c91,[s*.201,.19,.08],[s*.317,.384,.041],.096,0,4)
      bulb(gold,s*.29,.142,.114,.032,.056,.027)
      bulb(stone,s*.29,.073,.115,.031,.053,.03,0,jewel)
      bulb(ink,s*.112,.023,.251,.089,.048,.023,s*.27)
      bulb(mage?stone:gold,s*.11,.016,.266,.065,.032,.018,s*.27)
      bulb(ink,s*.103,.017,.282,.012,.03,.008)
      bulb(cream,s*.087,.029,.291,.009,.009,.006)
      bulb(cream,s*.051,-.073,.243,.084,.061,.058)
      for(let i=0;i<2;i++)bulb(hair,s*.192,-.038-i*.048,.199,.051,.014,.021,s*.4,jewel)
      lock(shine,[s*.033,.27,.077,.09],[s*.165,.196,.184,.078],[s*.246,.068,.151,0])
      lock(hair,[s*.214,.14,-.151,.113],[s*.333,-.061,-.228,.113],[s*.236,mage?-.197:-.486,-.376,0])
    }
    bulb(ink,0,-.049,.306,.04,.025,.022,0,jewel)
    bulb(gold,0,.126,.256,.034,.062,.021,0,jewel)
    if(!mage)for(let i=-1;i<=1;i++){
      const x=i*.115
      lock(i?hair:shine,[0,.192,-.215,.133],[x,.128,-.445,.16],[x-.119,-.136,-.572,.139],[x+.075,-.427,-.583,.092],[x-.093,-.61,-.721,0])
    }
    finish()
  }
  {
    const {rod,bulb,finish}=joint('tail',0,.943,-.154)
    let a=[0,0,0]
    for(let i=1;i<=15;i++){
      const u=i/15,theta=u*4.43
      const b=[.376*(1-Math.cos(theta)),-.37*Math.sin(theta)-.15*u,-.73*Math.min(1,u*2)]
      const c=warrior?(i%3?fur:hair):(i>11?shine:hair),r=.066+.052*Math.sin(Math.PI*u)
      rod(c,a,b,r,i===15?.008:r)
      if(i<15)bulb(c,...b,r,r,r)
      a=b
    }
    finish()
  }
  for(const s of [-1,1]){
    const {rod,bulb,finish}=joint('leg'+s,s*.147,.957,0)
    rod(warrior?fur:ink,[0,0,0],[s*.087,-.465,.041],.147,.102)
    rod(ink,[s*.087,-.46,.041],[s*.122,-.874,0],.117,.078)
    for(const y of [-.466,-.797])rod(gold,[s*.104,y,0],[s*.104,y+.048,0],.124,.135)
    bulb(gold,s*.091,-.47,.138,.115,.168,.049,0,jewel)
    bulb(hair,s*.091,-.47,.17,.078,.121,.038,0,jewel)
    bulb(ink,s*.122,-.867,.065,.117,.091,.171)
    finish()
  }
  for(const s of [-1,1]){
    const {rod,bulb,finish}=joint('arm'+s,s*.269,1.522,0)
    const hand=[s*.212,-.404,.246], elbow=[s*.169,-.246,.026]
    rod(mage?dress:fur,[0,0,0],elbow,.11,.077)
    rod(mage?dress:ink,elbow,hand,mage?.172:.096,.069)
    bulb(ink,...hand,.081,.084,.083)
    bulb(gold,0,0,0,warrior?.221:.173,warrior?.155:.098,.179)
    bulb(warrior?ink:dress,0,.037,0,warrior?.216:.17,warrior?.142:.079,.173)
    bulb(stone,0,.013,.178,.058,.063,.024,0,jewel)
    rod(gold,elbow,[s*.18,-.288,.075],mage?.181:.103)
    if(mage&&s===1){
      rod(ink,[.214,-1.45,.25],[.214,.468,.25],.035)
      rod(gold,[.214,-1.475,.25],[.214,-1.305,.25],0,.059)
      for(const d of [-1,1]){
        rod(gold,[.214,.41,.25],[.214+d*.167,.591,.25],.059,.042)
        rod(gold,[.214+d*.167,.591,.25],[.214+d*.113,.756,.25],.042,0)
      }
      bulb(stone,.214,.608,.25,.103,.166,.099,0,jewel)
    }else if(warrior&&s===1){
      rod(ink,hand,[.292,-.139,.41],.041)
      rod(gold,[.035,-.109,.42],[.541,-.189,.42],.042)
      bulb(gold,.29,-.143,.432,.162,.155,.078,0,jewel)
      bulb(stone,.29,-.143,.497,.081,.082,.051,0,jewel)
      rod(0xced8fa,[.29,-.117,.42],[.46,.693,.548],.112,.131,4)
      rod(0xe5edff,[.46,.693,.548],[.49,.878,.575],.131,0,4)
    }else if(!mage&&!warrior){
      rod(gold,[s*.23,-.536,.309],[s*.399,-.32,.309],.032)
      rod(0xc5c8ef,[s*.3,-.435,.302],[s*.532,-.59,.356],.082,.057,4)
      rod(0xf7ecff,[s*.532,-.59,.356],[s*.724,-.59,.389],.057,0,4)
    }
    finish()
  }
  return root
}

// The warning owns the approach to contact. The event countdown then
// supplies only the recovery half. Ordinary attacks keep the full cycle.
export function warningPoseClock(){
  let warned=false
  return (attack,w)=>{
    if(w){
      warned=true
      const remaining=w.remaining-(w.name==='Dragonfire'?.65:0)
      if(remaining>0&&!w.fired){
        const u=Math.min(1,remaining/.72)
        return .5+.5*u*u*(3-2*u)
      }
    }
    if(!attack&&!w)warned=false
    return warned?.5*attack:attack
  }
}
export function makeMoonclaw(key){
  if(!templates.has(key))templates.set(key,sculpt(key))
  const root=templates.get(key).clone(),body=root.children[0]
  const joints=Object.fromEntries(body.children.map(mesh=>[mesh.name,mesh]))
  const poseClock=warningPoseClock()
  let phase=0,run=0
  function update({time=0,dt=.016,moving=false,attack=0,hurt=0,dead=0,warning}={}){
    attack=poseClock(attack,warning)
    run=T.MathUtils.damp(run,moving?1:0,14,dt)
    phase+=dt*10*run
    const step=Math.sin(phase)*run,hit=Math.sin(Math.PI*attack),breath=Math.sin(time*3)
    const wind=attack>.5?Math.sin(2*Math.PI*(1-attack))**2:0
    const follow=attack<.5?Math.sin(2*Math.PI*attack)**2:0
    const strike=hit*hit*hit
    const leap=warning?.name==='Moonclaw leap'&&warning.remaining<=.4?1.2*Math.sin(warning.remaining*Math.PI/.4):0
    body.position.set(0,leap+.011*breath+.051*Math.abs(step),.226*hit)
    body.scale.y=1-.8*dead
    body.rotation.set(.124*hit-.144*hurt,.09*step-.38*hit+.48*wind-.16*follow,.084*hurt)
    joints.head.rotation.set(.038*breath+.117*hit,.105*Math.sin(time*1.7)+.25*hit-.31*wind+.09*follow,.055*hurt)
    joints.tail.rotation.y=.38*Math.sin(time*3)+.24*step-.39*wind+.24*follow
    for(const s of [-1,1]){
      joints['leg'+s].rotation.x=-s*.49*step
      const swing=key==='selene'&&s===1?.08:.35
      const arm=joints['arm'+s],rest=s*swing*step-.04*breath
      if(key==='kaia'&&s===1){
        // The blade points upward at rest. Pitch it forward over the guard.
        arm.rotation.set(rest-.84*wind+.93*strike+.68*follow,.34*wind-.42*strike-.49*follow,.25*wind)
      }else if(key==='selene'&&s===1){
        arm.rotation.set(rest-.33*wind+.42*strike+.12*follow,-.15*strike,.13*wind+.11*strike)
      }else if(key==='nyra'){
        const lead=s===1
        arm.rotation.set(rest+.36*wind-(lead?.75:.46)*strike-.32*follow,
          s*(.36*wind-(lead?.86:.53)*strike-.39*follow),s*.19*wind)
      }else{
        arm.rotation.set(rest-.49*hit+.17*wind,-s*.35*hit,s*.05*breath)
      }
    }
  }
  return {root,update}
}

