import {Quaternion,Vector3} from 'three'
import {PENTAGON} from './prison-site.js'
import {makeVesperModel} from './vesper-model.js'

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
function ease(a,b,x){
  const u=clamp((x-a)/(b-a),0,1)
  return u*u*(3-2*u)
}
const hold=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))

// Each foot has a fixed rest position in root space. Solve the limb back
// into the moving chest's local frame, then level the claws independently.
function stance({body,legs,feet}){
  const axis=feet.map(foot=>foot.position.clone().normalize())
  const reach=feet.map(foot=>foot.position.length())
  const rest=feet.map((foot,i)=>foot.position.clone().add(legs[i].position).add(body.position))
  const inverse=new Quaternion(),v=new Vector3()
  // Diagonal pairs trade support. Keep the bearing of the supporting
  // claws in world space while the other pair reaches ahead of the hips.
  const up=new Vector3(0,1,0),anchors=[0,0],lift=[0,0]
  let pair=0,progress=1,from,to,initialized=false
  return (air,tuck,beat,step,yaw,speed,dt)=>{
    if(!initialized||tuck>.8){
      initialized=true
      anchors.fill(yaw)
      lift.fill(0)
      progress=1
    }
    if(progress===1){
      if(Math.abs(anchors[1-pair]-yaw)>Math.abs(anchors[pair]-yaw))pair=1-pair
      if(Math.abs(anchors[pair]-yaw)>.052){
        from=anchors[pair]
        to=yaw+speed*.125
        progress=0
      }
    }
    if(progress<1){
      progress=Math.min(1,progress+dt*(5.3+1.35*Math.abs(speed)))
      anchors[pair]=from+(to-from)*ease(0,1,progress)
      lift[pair]=.115*Math.sin(Math.PI*progress)**2
      if(progress===1)pair=1-pair
    }
    inverse.copy(body.quaternion).invert()
    for(let i=0;i<4;i++){
      const leg=legs[i],foot=feet[i],front=i<2
      const side=i===0||i===3?0:1
      const stride=(side?-1:1)*step
      const pivot=(anchors[side]-yaw)*(1-tuck)
      v.copy(rest[i]).applyAxisAngle(up,pivot)
      v.y+=lift[side]*(1-tuck)+air+tuck*(front?.39:.29)+Math.max(0,stride)*.125
      v.z+=stride*.14-tuck*(front?.32:.41)+beat*(front?.13:-.1)
      v.sub(body.position).applyQuaternion(inverse).sub(leg.position)
      const length=v.length()/reach[i]
      leg.scale.setScalar(length)
      leg.quaternion.setFromUnitVectors(axis[i],v.normalize())
      foot.quaternion.copy(leg.quaternion).invert().multiply(inverse)
      foot.rotateY(pivot)
      foot.rotateX(.55*tuck+.19*Math.max(0,stride))
      foot.scale.setScalar(1/length)
    }
  }
}

// Interpolate between authoritative samples, retaining the last tell for
// follow-through. A later snapshot of the same cast cannot rewind a wing.
function castClock(){
  let name,point,previous,stamp,end
  return (w,t)=>{
    if(w){
      if(w.name!==name||previous==null||w.remaining>previous+.05){
        name=w.name
        point=w.name==='Dragonfire'?w.circles.at(-1):w.circles[0]
        stamp=t
      }else if(w.remaining!==previous){
        stamp=t-Math.max(0,Math.min(.6,t-stamp)-(previous-w.remaining))
      }
      previous=w.remaining
      end=t+Math.max(0,previous-Math.min(.6,t-stamp))
    }else if(previous!=null){
      if(end-t>.32)name=null // interrupted cast
      previous=null
      end=t
    }
    return {name,point,t:t-(end??t)}
  }
}

export function makeVesper(){
  const rig=makeVesperModel()
  const {root,body,neck,head,jaw,mouth,wings,wrists,tail,glow}=rig
  const plant=stance(rig),clock=castClock(),base=body.position.clone()
  // Absolute angles keep the blade above the floor as the torso banks.
  const tailYaw=[.46,.94,1.42,1.89,2.37,2.88,3.4,3.94]
  const tailHeight=[.89,.645,.421,.292,.229,.187,.154,.143]
  const pitchAxis=new Quaternion(),previous=new Quaternion(),pose=new Quaternion(),origin=new Vector3()
  let phase,release=-10,yaw,speed=0,look=0,pitch=0,gait=0,flinch=0
  function update(state){
    const {time:t=0,dt=.016,prisonPhase,prisonChannel=0,warning:w}=state
    const blend=1-Math.exp(-Math.min(.14,dt)*9)
    if(phase!==prisonPhase){
      phase=prisonPhase
      if(phase==='break')release=t
    }
    const age=t-release
    const {name,point,t:u}=clock(w,t)
    const fire=name==='Dragonfire',stars=name==='Falling stars'
    const slam=name==='Skyfall slam',sweep=name==='Tail sweep'
    const inhale=fire?hold(u,-2.4,-1,-.88,-.54):0
    const jet=fire?hold(u,-.93,-.61,-.08,.43):0
    const call=stars?hold(u,-2.7,-1.36,-1.02,-.19):0
    const coil=sweep?hold(u,-2.6,-.83,-.59,-.07):0
    const lash=sweep?hold(u,-.56,.04,.09,.97):0
    const rise=slam?ease(-2.85,-1.63,u):0
    const dive=slam?clamp(1+u/.83,0,1):0
    const hover=rise*(1-dive*dive)
    const brace=slam?hold(u,-3.6,-3.02,-2.96,-2.41):0
    const land=slam?hold(u,-.12,.085,.11,.66):0
    const tuck=slam?hold(u,-2.84,-2.23,-.75,-.14):0
    const execute=hold(age,0,.105,.52,.83)
    const roar=hold(age,.52,1.18,1.65,2.49)
    const breathe=Math.sin(t*1.72),sway=Math.sin(t*1.11+.3)
    gait+=((state.moving?1:0)-gait)*blend
    flinch+=((state.hurt||0)-flinch)*blend
    const step=Math.sin((state.reviewGait||0)*.45)*gait
    // Turn to the surviving channeler before the seal breaks. During
    // Dragonfire the neck follows the locked lane, never a dodging player.
    const channel=phase==='mages'||phase==='break'
    const target=channel?PENTAGON[prisonChannel]:fire&&u<.35?point:state.aim
    const dx=target?.x-root.position.x,dz=target?.z-root.position.z
    const bearing=Number.isFinite(dx+dz)&&Math.hypot(dx,dz)>.1?Math.atan2(dx,dz):root.rotation.y
    const desired=channel||fire&&u<.35?bearing:root.rotation.y
    yaw??=desired
    // Brake into the target. Commit to one shoulder near the rear seam.
    const delta=clamp(dt,0,.1)
    let error=angle(desired-yaw)
    if(Math.abs(error)>2.92&&Math.abs(speed)>.15)error=Math.sign(speed)*Math.abs(error)
    const limit=fire&&u<.35?3.3:channel?2.4:1.94
    const rate=clamp(error*5.8,-limit,limit)
    speed+=(rate-speed)*(1-Math.exp(-delta*17))
    yaw+=speed*delta
    root.rotation.y=yaw
    let focus=angle(bearing-yaw)
    if(Math.abs(focus)>2.88)focus=Math.sign(speed||look||focus)*Math.abs(focus)
    look+=clamp((clamp(focus,-.76,.76)-look)*blend,-delta*3.2,delta*3.2)
    const turn=clamp(speed/2.4,-1,1)*(1-tuck)
    const dist=Math.hypot(dx,dz)
    pitch+=((Number.isFinite(dist)?clamp(Math.atan2(11.6,Math.max(1,dist-6)),.14,.88):.22)-pitch)*blend
    const air=hover*(1.23+.045*Math.sin(6*u))
    const shock=slam?hold(u,.12,.47,.51,.98):0
    const crouch=.16*brace+.21*land+.055*coil
    const arch=.1*inhale+.18*call+.17*roar+.06*shock
    const twist=lash*.78-coil*.51
    body.position.set(.018*sway+.1*(coil-lash)+.042*turn,
      base.y+air-.04*turn*turn+.017*breathe+.034*Math.abs(step)-crouch+arch*.37,
      base.z-.05*inhale+.09*(jet+execute)-.08*brace+.045*land)
    body.rotation.set(.018*breathe-arch+.14*land+.06*jet+.065*flinch-.15*tuck,
      twist*.33+.072*turn,-.042*turn+.013*sway+.067*(lash-coil)+.026*step)
    plant(air,tuck,brace+land,step,yaw,speed,delta)

    const sky=call+roar
    const aim=jet+execute
    neck.rotation.set(.032*breathe-.17*inhale-.33*sky+.16*aim+.085*land,
      .39*look+.038*sway*(1-aim)-.25*twist,.035*sway-.064*coil)
    head.rotation.set(pitch*(.52+.48*aim)-.19*aim-.27*inhale-.67*sky
      +.021*Math.sin(t*1.72-.73)+.12*land-.1*flinch,
      .61*look-.072*turn-.024*sway*(1-aim)-.09*twist,.04*Math.sin(.9*t)-.048*look)
    jaw.rotation.x=.053+.023*breathe+.16*inhale+.56*aim+.68*sky+.24*land+.16*lash
    const charge=Math.min(1,inhale*.84+aim+sky+brace+land+.42*tuck+lash)
    glow.color.setRGB(.24+1.74*charge,.94+1.47*charge+.07*breathe,1.22+1.71*charge)

    // The wrists lag the shoulders on each power stroke. The wings catch
    // the air before landing, then fold as the feet absorb the shock.
    const lift=slam?hold(u,-3.55,-2.98,-2.92,-2.51):0
    const drive=slam?hold(u,-2.93,-2.5,-2.45,-1.89):0
    const buffet=slam?hold(u,-2.48,-1.95,-1.04,-.54):0
    const flare=slam?hold(u,-.94,-.44,-.25,.25):0
    for(let i=0;i<2;i++){
      const s=i?1:-1
      const wing=.043*Math.sin(1.72*t-.42+s*.16)+.23*inhale-.23*jet-.16*execute+.27*sky
        +.32*lift-.64*drive+.24*buffet*Math.cos(7.4*u)+.38*flare-.33*land
        +.23*(coil+lash)+s*.15*(coil-lash)
      wings[i].rotation.set(-.035*sway-.16*drive+.12*flare,
        s*(.045+.12*brace+.24*drive-.14*sky+.13*land),s*wing)
      wrists[i].rotation.set(.046*Math.sin(t*1.72-1.2)+.17*drive,
        s*(.035*sway+.39*brace+.21*land-.12*sky),
        s*(.055*Math.sin(1.72*t-1.01)+.13*lift+.36*drive-.18*flare
          +.16*buffet*Math.cos(7.4*u-.83)+.17*aim-.09*sky))
      rig.webs[i]()
    }
    previous.copy(body.quaternion)
    origin.copy(tail[0].position).applyQuaternion(previous).add(body.position)
    let height=origin.y
    for(let i=0;i<tail.length;i++){
      const delay=i*.009
      const whip=sweep?hold(u-delay,-.57,-.04,.12,.96):0
      const curl=sweep?hold(u-delay,-2.67,-.87,-.61,-.04):0
      const wave=Math.sin(1.27*t-i*.52)
      const targetY=tailHeight[i]+air*(1-.043*i)+.027*wave+.13*curl+.21*whip
      const rise=clamp(targetY-height,-.4,.39)
      height+=rise
      const heading=tailYaw[i]*(1-.85*whip-.057*curl-.68*tuck)+.09*turn+.064*wave-.8*whip+.062*curl-.14*tuck
      pose.setFromAxisAngle(origin.set(0,1,0),heading)
      pose.multiply(pitchAxis.setFromAxisAngle(origin.set(1,0,0),
        Math.atan2(.1456,.47685)+Math.asin(rise/Math.hypot(.1456,.47685))))
      // Convert each target back to its parent's frame.
      const joint=tail[i]
      joint.quaternion.copy(previous).invert().multiply(pose)
      previous.copy(pose)
    }
  }
  function dispose(){
    root.traverse(part=>part.geometry?.dispose())
    glow.dispose()
  }
  return {root,update,mouth,rig,dispose}
}

