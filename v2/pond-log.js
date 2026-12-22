export function logSuccess(level,required){
  if(!Number.isInteger(level)||level<required||level>99)return 0
  return Math.min(100,70+level-required)
}

// Crossings use the same surveyed endpoints in both directions. The round
// trunk sits below the travel line so the top meets the character's feet.
export function buildBalanceLog([[x,z,y],[u,v,h]],beam){
  const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
  const at=(t,side=0,lift=0)=>[x+(u-x)*t-dz*side,y+(h-y)*t-.43+lift,z+(v-z)*t+dx*side]
  beam(at(0),at(1),.43,0x66402a)
  // Long strips of peeling bark follow the grain, with a worn walking line.
  for(const sign of [-1,1]){
    for(let i=0;i<9;i++){
      const t=(i+.08)/9,end=t+.078+.018*Math.cos(3*i+sign)
      beam(at(t,sign*.28,.29),at(end,sign*.30,.28),.049,i%3?0x99613a:0xb17a47)
    }
    for(const i of [1,3,5]){
      const t=(i+sign*.25)/6,tip=at(t+.012,sign*.71,.24)
      beam(at(t,sign*.3,.03),tip,.104,0x56331f)
      beam(tip,at(t+.013,sign*.74,.255),.084,0xd69958)
    }
  }
  for(const t of [0,1]){
    const step=(t?1:-1)/length
    beam(at(t),at(t+.025*step),.36,0xc99255)
    beam(at(t+.025*step),at(t+.034*step),.22,0xa96f3c)
    for(const d of [.68,.8])beam(at(t-d*step),at(t-(d+.065)*step),.445,0xd9b273)
  }
}

// Field motion follows route progress. Each bound spans one post interval.
// Return shoulder pitch, spread, elbow flexion, thigh pitch, knee flexion,
// thigh roll, then torso pitch, twist and lean (radians).
function fieldAngles(pose,s,p=.5){
  const t=Math.PI*p,w=Math.sin(t),a=Math.abs(w),step=s*Math.sin(6*t)
  const turn=Math.sin(4*t),pull=s*Math.sin(8*t)
  switch(pose){
    case 'scramble': return [-1.97+.74*pull,.21,.67+.51*pull,-.81-.54*pull,.91+.59*pull,.21*s,.24,.19*s*pull,0]
    case 'mantle': return [-2.72+2.69*p,.22,.18+1.11*w,-.16-(1.06+.54*s)*w,.28+(1.13+.27*s)*w,.19*s*w,.73*w-.13*(1-p),0,0]
    case 'hurdle': return [-.21+s*1.06*w,.25+.23*w,.91,-(.62+.81*s)*w,(1.07-.64*s)*w,.11*s,.29*w,-.24*w,0]
    case 'duck': return [.14+.56*step,.21,1.09+.28*w,-.85*w-.42*step,1.27*w+.35*Math.max(0,step),.12*s,.81*w,0,0]
    case 'skid': return [.39+.54*s,1.03+.21*s*turn,.35,-.56-.42*s,.91-.64*s,.22*s,-.28,0,.12*turn]
    case 'crank': return [-1.09+.51*s*turn,.17,.77+.49*s*Math.cos(4*t),-.24-.13*s,.39-.09*s,.22*s,.21+.12*Math.cos(4*t),.21*turn,0]
    case 'brace': return [-.31+.27*s*w,.51+.89*w+.19*s*turn,.39,-.23-.35*w-.13*s,.32+.55*w-.09*s,.22*s,.14+.23*w,0,.18*w*turn]
    case 'traverse': return [-1.71+.32*step,.68+.29*Math.cos(6*t),.44,-.25-.28*Math.max(0,step),.42+.48*Math.max(0,step),s*(.26+.21*Math.cos(6*t)),.12,.56,.13*s*step]
    case 'plant': return [s<0?-1.23+.96*w:.51*w,s<0?.31:1.29*w+.18,s<0?.17:.49,-(1.22+.27*s)*w,(1.55-.22*s)*w,.53*w+s*.11,.61*w,0,-.28*w]
    case 'bound': return [-.37+.89*s*w,.43+.72*a,.62,-.62*a-.81*s*w,1.07*a-.64*s*w,.11*s,.13+.16*a,0,.13*w]
    case 'ignite': return [s>0?-.52-1.49*w:.23*w,s>0?.13:.34,s>0?.94-.74*w:.48,-.24-.13*s,.39-.09*s,.22*s,.34*w,.32*w,0]
  }
}

export function fieldTorso(chest,pose,p){
  const angles=fieldAngles(pose,1,p)
  if(!angles)return
  chest.rotation.x+=angles[6]
  chest.rotation.y+=angles[7]
  chest.rotation.z+=angles[8]
}

export function obstacleLeg(leg,shin,side,pose,time,progress){
  const angles=fieldAngles(pose,side,progress)
  if(angles){
    leg.rotation.set(angles[3],0,angles[5])
    shin.rotation.set(angles[4],0,0)
    return
  }
  const stride=side*Math.sin(time*(pose==='descend'?4.6:5.6))
  const tuck=Math.sin(Math.PI*(progress??.5))
  if(pose==='hop'){
    const wave=Math.sin(Math.PI*(progress??0))
    const bend=Math.abs(wave)
    leg.rotation.set(-.8*bend-.37*side*wave,0,side*.075)
    shin.rotation.set(1.03*bend-.34*side*wave,0,0)
  }else if(pose==='climb'){
    const lift=.5+.5*side*Math.sin((progress??0)*Math.PI*10)
    leg.rotation.set(-.23-.96*lift,0,side*.15)
    shin.rotation.set(.42+.93*lift,0,0)
  }else if(pose==='ascend'||pose==='descend'){
    const lift=pose==='ascend'?.5+.5*stride:.5-.5*stride
    leg.rotation.set(-.36-.91*lift,0,side*.12)
    shin.rotation.set(.58+.92*lift,0,0)
  }else if(pose==='vault'||pose==='hang'||pose==='fall'){
    const bend=pose==='fall'?1:pose==='hang'?.65*tuck:tuck
    leg.rotation.set(-(.94+.34*side)*bend,0,side*.1)
    shin.rotation.set((1.23-.23*side)*bend,0,0)
  }else if(pose==='slide'){
    leg.rotation.set(-.52+.16*side,0,side*.14)
    shin.rotation.set(.52-.19*side,0,0)
  }
}
export function balanceArms(arm,fore,side,pose,time,progress){
  const angles=fieldAngles(pose,side,progress)
  if(angles){
    arm.rotation.set(angles[0],0,side*angles[1])
    fore.rotation.set(-angles[2],0,0)
    return
  }
  if(pose==='hop'){
    const wave=Math.sin(Math.PI*(progress??0))
    arm.rotation.set(-.3+.63*side*wave,0,side*(.65+.53*Math.abs(wave)))
    fore.rotation.set(-.36-.35*Math.abs(wave),0,0)
    return
  }
  if(pose==='pet'||pose==='reach'){
    arm.rotation.set(side>0?-1.28+.14*Math.sin(time*9):.12,0,-side*.1)
    fore.rotation.set(side>0?-.32:-.08,0,0)
    return
  }
  if(pose==='ascend'||pose==='descend'){
    const pull=side*Math.sin(time*(pose==='descend'?4.6:5.6))
    arm.rotation.set(pose==='ascend'?-2.03+.64*pull:-2.12-.45*pull,0,-side*.18)
    fore.rotation.set(-.85+.32*pull,0,0)
    return
  }
  if(['hang','climb','slide','vault'].includes(pose)){
    const pull=side*Math.sin((progress??0)*Math.PI*10)
    const [lift,spread,bend]=pose==='hang'?[-2.88,.16,-.2]:pose==='climb'?[-1.72+.65*pull,.28,-.82]:pose==='slide'?[.62,.6,-.32]:[-1.06,.54,-.46]
    arm.rotation.set(lift,0,side*spread)
    fore.rotation.set(bend,0,0)
    return
  }
  const falling=pose==='fall'
  const sway=.13*Math.sin(time*4.2)+.06*Math.sin(time*7)
  arm.rotation.set(falling?-.55:-.12,0,side*(falling?1.85:1.43)+sway)
  fore.rotation.set(falling?-.76:-.24,0,0)
}
