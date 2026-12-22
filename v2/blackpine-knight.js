import * as T from 'three'
import {gridSize,monsterScale} from './creature-size.js'
import {armorPart} from './blackpine-armor.js'

const down=new T.Vector3(0,-1,0),tau=2*Math.PI
const ease=T.MathUtils.smoothstep
const pulse=(t,a,b,c)=>ease(t,a,b)*(1-ease(t,b,c))

// Work in metres inside the wrapper. The field scales the outer root and owns yaw.
export function blackpineKnight(actor){
  const boss=actor.name==='Marshal Venn'
  const root=new T.Group(),rig=new T.Group()
  rig.name=actor.name
  root.add(rig)
  const s=gridSize(actor)/2/monsterScale(actor)
  rig.scale.set(s*(boss?1.08:1),s*(boss?1.16:1),s*(boss?1.05:1))
  const part=(parent,name)=>armorPart(parent,name,boss)
  const chest=part(rig,'cuirass')
  const helmet=part(chest,'helm'),plume=part(helmet,'plume')
  helmet.position.set(0,.774,.017)
  plume.position.set(0,.246,0)
  const cloth=part(chest,'tabard'),cape=part(chest,'cloak')
  cloth.position.y=.048
  cape.position.y=.528
  const limbs=[-1,1].map(sign=>{
    const hand=part(chest,'fist')
    const weapon=part(hand,sign<0?'sword':'shield')
    return {sign,hand,weapon,shoulder:part(chest,'shoulder'),upper:part(chest,'upperArm'),
      bracer:part(chest,'bracer'),boot:part(rig,'boot'),thigh:part(rig,'thigh'),shin:part(rig,'shin')}
  })
  const delta=new T.Vector3(),joint=new T.Vector3(),pole=new T.Vector3()
  function connect(mesh,a,b,length){
    mesh.position.copy(a)
    delta.subVectors(b,a)
    mesh.scale.y=delta.length()/length
    mesh.quaternion.setFromUnitVectors(down,delta.normalize())
  }
  // Two equal links. Project the desired bend onto the normal plane of the
  // wrist or ankle vector, keeping the elbow behind and knee in front.
  function bend(from,to,length,x,y,z){
    delta.subVectors(to,from)
    const r=Math.sqrt(Math.max(0,length*length-.25*delta.lengthSq()))
    delta.normalize()
    pole.set(x,y,z)
    pole.addScaledVector(delta,-pole.dot(delta)).normalize()
    return joint.lerpVectors(from,to,.5).addScaledVector(pole,r)
  }
  const hip=new T.Vector3(),ankle=new T.Vector3(),wrist=new T.Vector3()
  let pace=0,phase=0,guard=0,lockedYaw=0,salute=0
  function update({time=0,dt=.016,moving=false,reviewGait,attack=0,guarding,warning,hurt=0,dead=0}={}){
    rig.visible=!dead
    if(dead)return
    const t=1-T.MathUtils.clamp(attack,0,1)
    const wind=pulse(t,0,.29,.51),strike=pulse(t,.29,.51,.76),recover=pulse(t,.51,.74,1)
    const calling=boss&&warning?.kind==='double'&&attack<=0
    salute+=((calling?1:0)-salute)*(1-Math.exp(-dt*12))
    const command=salute*(1-wind-strike)
    const block=!boss&&(guarding||warning?.kind==='guard')
    const response=1-Math.exp(-dt*17)
    if(block)lockedYaw=guarding?.yaw??root.rotation.y
    guard+=((block?1:0)-guard)*response
    const facing=lockedYaw-root.rotation.y
    rig.rotation.y=guard*Math.atan2(Math.sin(facing),Math.cos(facing))
    pace+=((moving?1:0)-pace)*response
    phase=reviewGait==null?phase+dt*7*pace:reviewGait*1.34
    const sway=Math.sin(phase)*pace,breath=Math.sin(2.49*time)
    const dip=.064*guard+.043*strike+.027*pace*Math.cos(2*phase)+.02*hurt
    chest.position.set(-sway*.017,.979-dip+.006*breath,.03*strike-.024*guard)
    chest.rotation.y=-.05+.076*sway-.22*wind+.22*strike-.07*recover+.09*guard
    helmet.rotation.set(.045+.046*strike+.095*guard-.073*wind-.079*command,
      -.69*chest.rotation.y+.022*Math.sin(time*1.5),.008*breath)
    plume.rotation.x=.063*Math.sin(time*3.5)+.084*strike-.05*recover
    cape.rotation.x=.06+.059*pace+.037*Math.sin(phase*2-.61)*pace+.02*breath
    cloth.rotation.x=-.054-.204*pace-.042*Math.cos(2*phase)*pace-.056*strike
    for(const leg of limbs){
      const {sign,hand,shoulder,boot}=leg
      // With a distance-driven phase, the planted boot moves back one
      // metre in local space per metre of world travel.
      const cycle=(phase/tau+(sign===1?.5:0))%1
      const swing=T.MathUtils.clamp((cycle-.5)/.5,0,1)
      const stride=cycle<=.5?.5-2*cycle:-.5+ease(swing,0,1)
      const lift=Math.sin(swing*Math.PI)**2*pace
      boot.position.set(sign*(.197+.033*guard),.131*lift,sign*.045+stride*pace/1.34)
      boot.rotation.set(.18*lift*Math.cos(swing*Math.PI),sign*.098,0)
      hip.set(sign*.178+chest.position.x,chest.position.y,chest.position.z)
      ankle.set(boot.position.x,.163+boot.position.y,boot.position.z)
      const knee=bend(hip,ankle,.449,sign*.16,0,1)
      connect(leg.thigh,hip,knee,.45)
      connect(leg.shin,knee,ankle,.45)

      shoulder.position.set(sign*.347,.492,.003)
      shoulder.rotation.z=sign*(.13+.11*wind+.11*command+.032*sway)
      if(sign<0){
        // The blade exits the thumb side of the grasp. Raise the elbow,
        // draw behind the right ear, cut down and in, return to high guard.
        const ready=boss?.302:.371,brace=guard*(1-Math.min(1,strike+recover))
        const pitch=ready-(ready+.68)*wind+(1.437-ready)*strike+(1.96-ready)*recover
          -.143*brace-.035*sway-ready*command
        hand.position.set(-.548-.04*wind+.301*strike+.239*recover-.039*guard+.064*command,
          .134+.551*wind+.209*strike+.019*recover+.049*brace+.54*command+.022*pace,
          .234+wind*(.261-.31*wind)+.212*strike+(.067+.018*guard)*recover+.018*command-.031*sway)
        // Cancel chest yaw before tilting the cut plane. Quarter-turn the
        // entire fist and weapon. Local -X is the advancing edge and +Z
        // is the flat normal, perpendicular to the enemy direction.
        const lean=.117+.19*wind+.193*strike+.158*recover-.046*command
        hand.rotation.set(0,-chest.rotation.y,0)
        hand.rotateZ(lean).rotateX(pitch).rotateY(Math.PI/2)
      }else{
        hand.position.set(.416-.302*guard+.047*strike,.073+.218*guard+.037*wind+.027*sway,
          .287+.214*guard-.08*strike+.051*sway+.117*pace)
        hand.rotation.set(.012+.048*guard,.195-.215*guard+.27*strike,.047*(1-guard),'YXZ')
      }
      // Lead the cut with the elbow out. Align the cuff with the heel of
      // the palm so the pommel clears the forearm on the follow-through.
      const cut=sign<0?strike+recover:0
      if(sign<0)wrist.set(.083-.048*cut,-.01,-.034-.065*cut)
      else wrist.set(.023,-.01,-.063)
      wrist.applyQuaternion(hand.quaternion).add(hand.position)
      const elbow=bend(shoulder.position,wrist,.318,sign*(.41+1.5*cut),-.88+.68*cut,-.84+.64*cut)
      connect(leg.upper,shoulder.position,elbow,.354)
      connect(leg.bracer,elbow,wrist,.341)
    }
  }
  update()
  return {root,update,authored:true}
}
