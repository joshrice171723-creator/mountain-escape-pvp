import * as T from 'three'

function makeTool(action){
  const group=new T.Group()
  group.name='Skill '+action
  const wood=0xab602b,steel=0xd3e2e8,iron=0x454b5b,gold=0xffbc4d
  function part(geometry,color,x,y,z){
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,flatShading:true}))
    if(color===steel||color===iron||color===gold){
      mesh.material.roughness=color===iron?.5:.32
      mesh.material.metalness=color===gold?.45:.29
    }
    mesh.position.set(x,y,z)
    group.add(mesh)
    return mesh
  }
  const box=(c,x,y,z,w,h,d)=>part(new T.BoxGeometry(w,h,d),c,x,y,z)
  const rod=(c,y,h,r)=>part(new T.CylinderGeometry(r*.82,r,h,8),c,0,y,0)
  if(action==='fish'){
    rod(wood,.93,2.24,.027)
    rod(gold,.23,.075,.043)
    box(steel,0,.08,-.07,.095,.125,.11)
    box(gold,0,2.04,0,.05,.05,.05)
    group.line=rod(0xe5efed,2.04,1,.008)
    group.float=box(0xff4926,0,0,0,.09,.14,.09)
  }else if(action==='cook'){
    rod(wood,.12,.52,.038)
    part(new T.CylinderGeometry(.31,.255,.095,12),iron,0,.62,0).rotation.x=Math.PI/2
    group.food=box(0xf59d54,0,.62,-.067,.29,.17,.062)
  }else if(action==='light'||action==='fletch'){
    rod(wood,0,.24,.038)
    if(action==='light'){
      part(new T.DodecahedronGeometry(.11),0x526581,0,.15,0)
      box(steel,0,.21,0,.14,.04,.09)
    }else box(steel,0,.23,0,.05,.26,.105)
  }else if(action==='shaft'){
    rod(0xe7ac58,.06,1.04,.028)
    for(const side of [-1,1])box(0x49dcef,0,-.33,side*.055,.04,.23,.092).rotation.x=-side*.25
    part(new T.ConeGeometry(.065,.17,5),steel,0,.64,0)
  }else if(action==='tinder'){
    for(const side of [-1,0,1])box(0xcc7936,0,0,0,.07,.08,.43).rotation.y=side*.55
    box(iron,0,.075,0,.18,.085,.16)
    group.sparks=Array.from({length:9},(_,i)=>{
      const spark=box(i%2?0xff8c12:0xffeb61,0,0,0,.034,.084,.034)
      spark.material.emissive.setHex(spark.material.color.getHex())
      return spark
    })
  }else{
    rod(wood,.3,.97,.043)
    rod(gold,.62,.075,.056)
    box(iron,0,.735,0,.13,.16,.19)
    // Cut a steel head from a side profile. The bevel catches light on
    // both sides of the stroke without separate highlight meshes.
    function forged(profile){
      const shape=new T.Shape(profile.map(([z,y])=>new T.Vector2(-z,y)))
      const geo=new T.ExtrudeGeometry(shape,{depth:.079,bevelThickness:.016,
        bevelSize:.012,bevelSegments:1,steps:1})
      geo.translate(0,0,-.0395).rotateY(Math.PI/2)
      const a=geo.attributes.position,colors=[]
      for(let j=0;j<a.count;j++){
        const z=Math.abs(a.getZ(j)),y=a.getY(j)
        const edge=action==='cut'?z>.25:action==='smith'?z>.19:z>.31
        const c=new T.Color(edge?0xf5fcff:y>.775?0xadcbe2:0x657f9b)
        colors.push(c.r,c.g,c.b)
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      const head=part(geo,steel,0,0,0)
      head.material.vertexColors=true
      head.material.color.setHex(0xffffff)
      head.name='Forged '+action
    }
    if(action==='smith')forged([[-.23,.675],[-.17,.645],[.18,.645],[.235,.67],
      [.235,.81],[.18,.833],[-.10,.813],[-.23,.753]])
    if(action==='cut')forged([[-.124,.69],[.075,.662],[.15,.595],[.257,.518],
      [.308,.621],[.322,.746],[.296,.902],[.144,.826],[-.124,.797]])
    if(action==='mine')forged([[-.452,.573],[-.31,.71],[-.12,.801],[.09,.807],
      [.292,.724],[.458,.558],[.275,.636],[.088,.688],[-.102,.688],[-.29,.642]])

  }
  return group
}

export function skillRig(root,chest,arms,scale=1){
  let tool,work,current,start
  const reach=new T.Vector3(),pole=new T.Vector3(),joint=new T.Vector3(),axis=new T.Vector3()
  const target=new T.Vector3(),other=new T.Vector3()
  // Solve each elbow in chest space, keeping the palms parallel to the chest.
  function grasp({arm,fore,grip,i},point){
    const a=fore.position.length(),b=grip.position.length()
    reach.copy(point).multiplyScalar(scale).sub(arm.position)
    const distance=T.MathUtils.clamp(reach.length(),Math.abs(a-b)+.001,a+b-.001)
    reach.normalize()
    const along=(a*a-b*b+distance*distance)/(2*distance)
    pole.set(i,-1,-.38)
    pole.addScaledVector(reach,-pole.dot(reach)).normalize()
    joint.copy(reach).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
    arm.quaternion.setFromUnitVectors(axis.copy(fore.position).normalize(),joint.normalize())
    reach.multiplyScalar(distance).addScaledVector(joint,-a).normalize()
    fore.quaternion.setFromUnitVectors(axis.copy(grip.position).normalize(),reach)
    grip.quaternion.copy(fore.quaternion).invert()
    fore.quaternion.premultiply(arm.quaternion.clone().invert())
  }
  const up=new T.Vector3(0,1,0),end=new T.Vector3(),delta=new T.Vector3()
  const ease=T.MathUtils.smoothstep
  function clear(){
    work?.removeFromParent()
    work?.children.forEach(m=>{m.geometry.dispose();m.material.dispose()})
    work=null
    tool?.removeFromParent()
    tool?.children.forEach(m=>{m.geometry.dispose();m.material.dispose()})
    tool=current=null
  }
  const shaft=new T.Vector3(),across=new T.Vector3(0,0,1),turn=new T.Quaternion()
  const socket=new T.Vector3(),wrist=new T.Vector3()
  let lastCast
  function update(pose,time){
    const action=pose?.action
    if(action!==current){
      clear()
      if(!action)return
      current=action
      start=time
      tool=makeTool(action)
      arms[0].grip.add(tool)
      tool.scale.setScalar(scale)
      if(action==='fletch'||action==='light'){
        work=makeTool(action==='light'?'tinder':'shaft')
        arms[1].grip.add(work)
        work.scale.setScalar(scale)
      }
    }
    if(!tool)return
    const actor=scale!==1&&root.parent?root.parent:root
    const dx=pose.x-actor.position.x,dz=pose.z-actor.position.z
    if(Math.hypot(dx,dz)>.01)actor.rotation.y=Math.atan2(dx,dz)
    if(action==='fish'&&lastCast!==pose.cast){
      start=time
      lastCast=pose.cast
    }
    const elapsed=time-start
    const period={fish:pose.period||3,cook:.88,light:.36,fletch:.54,smith:.52,mine:1.18,cut:.93}[action]??1
    const t=(elapsed/period)%1,wave=Math.sin(t*Math.PI*2)
    let impact=0,carve=0
    let lift=.55,bend=.72,pitch=1.4,lean=.16,twist=0,roll=0
    let support=.38,elbow=.68,inward=.21,flight=0
    if(action==='fish'){
      const pull=ease(t,0,.13)-ease(t,.13,.23)
      const reel=ease(t,.72,.95)-ease(t,.95,1)
      flight=ease(t,.16,.34)-ease(t,.72,.97)
      lift=.68+1.12*pull+.36*reel
      pitch=.85-1.39*pull+.36*flight-.37*reel
      lean=.07-.21*pull+.12*flight
      twist=.26*pull-.12*flight
      support=.61+.15*reel*Math.sin(12*Math.PI*t)
      elbow=.79+.29*reel*Math.cos(12*Math.PI*t)
      inward=.39
    }else if(action==='cook'){
      const flip=ease(t,.25,.42)-ease(t,.42,.72)
      lift=.66+.24*flip
      pitch=1.57-.32*flip+.09*wave
      twist=.23*wave
      tool.food.position.z=-.067-.29*Math.sin(Math.PI*ease(t,.34,.79))
      tool.food.rotation.x=Math.PI*ease(t,.34,.79)
    }else if(action==='light'||action==='fletch'){
      const spark=action==='light',stroke=ease(t,.16,spark?.37:.68)-ease(t,.72,1)
      carve=stroke
      lean=spark?.48+.08*stroke:.22
      twist=.12-.19*stroke
      lift=(spark?.29:.63)+.18*stroke
      bend=1.16-.58*stroke
      pitch=(spark?1.9:1.13)+.34*stroke
      roll=spark?-.22:-.65
      support=spark?.34:.61
      elbow=.91
      inward=.41
    }else{
      // Hold the impact briefly before lifting the head clear.
      const chop=action==='cut',hammer=action==='smith'
      const hit=hammer?.39:chop?.51:.59
      const strike=ease(t,hit-(hammer?.19:.27),hit)-ease(t,hit+.09,.99)
      const recoil=ease(t,hit,hit+.055)-ease(t,hit+.055,hit+.15)
      impact=strike
      lift=(hammer?1.41:chop?1.58:2.29)-(hammer?.8:chop?.51:1.68)*strike+.14*recoil
      bend=.87-.51*strike
      pitch=(chop?.58:.04)+(chop?.89:hammer?1.39:1.58)*strike-.15*recoil
      lean=(hammer?.18:.04)+(chop?.14:hammer?.11:.36)*strike
      twist=(chop?.59:.21)*(1-1.62*strike)
      roll=chop?.87-.99*strike:.08
      support=hammer?.64:.52+.43*(1-strike)
      elbow=hammer?.48:.81
    }
    chest.rotation.x=lean
    chest.rotation.y=twist
    for(const {i,arm,fore,grip} of arms){
      arm.rotation.set(i<0?-lift:-support,0,-i*inward)
      fore.rotation.set(i<0?-bend:-elbow,0,0)
      grip.rotation.set(0,0,0)
    }
    tool.rotation.set(pitch+lift+bend-lean,0,roll)
    if(work){
      const light=action==='light',height=arms[0].arm.position.y/scale
      other.set(.085,height-(light?.27:.17),.39)
      target.copy(other)
      target.x-=light?.18:.21
      target.y+=light?.23-.15*carve:.13-.12*carve
      target.z+=light?-.11+.14*carve:-.13+.25*carve
      grasp(arms[0],target)
      grasp(arms[1],other)
      tool.rotation.set(0,0,-1.71-.38*carve)
      work.rotation.x=light?0:1.18
      if(light){
        const burst=T.MathUtils.clamp((t-.31)/.53,0,1)
        work.sparks.forEach((m,i)=>{
          m.visible=burst>0&&burst<1
          m.position.set(Math.sin(i*4)*burst*.32,.11+burst*(.49+.12*(i%3)-.36*burst),(.23+Math.cos(i*4)*.24)*burst)
          m.rotation.z=Math.sin(i*4)*-.8
          m.scale.setScalar(1.25-burst)
        })
      }
    }else if(['mine','smith','cut'].includes(action)){
      const chop=action==='cut',hammer=action==='smith',height=arms[0].arm.position.y/scale
      const angle=chop?-1.65+2.02*impact:0
      const high=hammer?.02:.22
      target.set(-.045,height+(chop?-.14:high-(high+.19)*impact),.29+.04*impact)
      if(scale===1)target.set(.012,target.y,.239+.04*impact)
      if(hammer)pitch+=.54*(1-impact)
      tool.rotation.set(pitch-lean,angle,0,'YXZ')
      if(chop){
        tool.rotation.set(Math.PI/2-lean,angle,0,'YXZ')
        tool.rotateY(Math.PI/2)
      }
      other.set(0,.16,0).applyQuaternion(tool.quaternion).add(target)
      if(scale!==1){
        // Place the palm at the same working point as the Dwarf grip.
        // Counter-rotate the tool so its cutting edge retains the strike angle.
        shaft.set(0,1,0).applyQuaternion(tool.quaternion)
        turn.setFromUnitVectors(across,shaft)
        socket.set(0,-32,0).applyQuaternion(turn)
        wrist.copy(target).addScaledVector(socket,-1/scale)
        grasp(arms[0],wrist)
        arms[0].grip.quaternion.multiply(turn)
        tool.quaternion.premultiply(turn.invert())
        tool.position.set(0,-32,0)
      }else grasp(arms[0],target)
      grasp(arms[1],other)
      if(scale!==1)chest.parent.rotation.x=.04+.25*impact
    }
    if(action==='fish'){
      // Keep the float on the water while the wrist moves.
      end.set(pose.x,(pose.y??actor.position.y)+.04+.62*Math.sin(Math.PI*flight)+.035*Math.sin(8*Math.PI*t),pose.z)
      tool.worldToLocal(end)
      end.lerp(delta.set(0,1.62,.36),1-flight)

      tool.float.position.copy(end)
      delta.set(0,2.04,0)
      tool.line.position.lerpVectors(delta,end,.5)
      delta.subVectors(end,delta)
      tool.line.scale.y=delta.length()
      tool.line.quaternion.setFromUnitVectors(up,delta.normalize())
    }
  }
  return {update,clear}
}
