import * as T from 'three'

// A single opaque mesh per arrow. The tip is at the origin, aimed along +Z.
function makeShaft(bolt){
  const vertices=[],colors=[],color=new T.Color()
  function triangle(a,b,c,tint){
    vertices.push(...a,...b,...c)
    color.setHex(tint)
    for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b)
  }
  const point=(i,r,z)=>[Math.cos(i*Math.PI/3)*r,Math.sin(i*Math.PI/3)*r,z]
  function band(z,r,end,width,light,dark){
    for(let i=0;i<6;i++){
      const a=point(i,r,z),b=point(i+1,r,z),c=point(i+1,width,end),d=point(i,width,end)
      const tint=i<3?light:dark
      triangle(a,b,c,tint)
      if(width)triangle(a,c,d,tint)
    }
  }
  const length=bolt?.91:1.32,r=bolt?.055:.042
  band(-length,r,-.15,r,bolt?0x8a9dae:0xe0ab62,bolt?0x273348:0x653819)
  band(-.26,r*1.35,-.17,r*1.35,0xffdf83,0xa46724)
  band(-.21,bolt?.115:.135,0,0,0xf3fcff,0x65849c)
  // Swept barbs on arrows, compact square chisel on bolts.
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2
    const wing=(width,z)=>[width*Math.cos(angle),width*Math.sin(angle),z]
    const heel=wing(bolt?.14:.19,bolt?-.2:-.32)
    triangle([0,0,0],heel,wing(.083,-.16),i%2?0xa0cada:0xffffff)
    triangle(heel,wing(.083,-.16),wing(r,-.24),0x26415a)
  }
  band(-length,r*1.4,-length+.07,r*1.4,0xffda73,0x8b4a27)
  for(let i=0;i<6;i+=2){
    const a=point(i,r,-length+.06),b=point(i,.164,-length+.015)
    const c=point(i,.164,-length+.19),d=point(i,r,-length+.36)
    triangle(a,b,c,bolt?0x248edf:0xe13b20)
    triangle(a,c,d,bolt?0xb1efff:0xfff2c7)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geometry
}
const shafts=[makeShaft(false),makeShaft(true)]
const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const streak=new T.ConeGeometry(.044,1,5).rotateX(-Math.PI/2).translate(0,0,-.5)

export function missiles(flight,bolt,special){
  const wake=new T.MeshBasicMaterial({color:special?.color??(bolt?0x82dfff:0xffce78),
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:special?.74:.5})
  const shots=(special?.kind==='bow'?[-1,0,1]:[0]).map(lane=>{
    const shaft=new T.Mesh(shafts[Number(bolt)],material)
    shaft.name=bolt?'Crossbow bolt':'Fletched arrow'
    const tail=new T.Mesh(streak,wake)
    tail.position.z=bolt?-.83:-1.22
    shaft.add(tail)
    flight.add(shaft)
    return {shaft,tail,lane}
  })
  return {
    move(u,d,lift){
      const arc=bolt?Math.min(.48,.055+d*.018):Math.min(3.4,.14+d*.112)
      const height=.31*(1-u)+lift*u+4*arc*u*(1-u)
      const slope=lift-.31+4*arc*(1-2*u)
      for(const {shaft,tail,lane} of shots){
        const lateral=lane*.95*Math.sin(Math.PI*u),dx=lane*.95*Math.PI*Math.cos(Math.PI*u)
        shaft.position.set(lateral,height,d*u)
        shaft.rotation.set(-Math.atan2(slope,Math.hypot(d,dx)),Math.atan2(dx,d),0,'YXZ')
        const length=Math.min(1.65,d*u*.55)
        tail.scale.set(special?2:1,special?2:1,length)
        shaft.scale.setScalar(Math.min(1,.35+u*5))
      }
    },
    dispose(){wake.dispose()}
  }
}
