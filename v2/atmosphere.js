import {elevation} from './passes.js'
import * as T from 'three'
import {instanceAt} from './instances.js'
import {mineComponent} from './mines.js'
import {daylight} from './lighting.js'
import {driftingLight} from './field-light.js'

// Bake the entire horizon once. The cylinder rotates in perspective with the
// view, without adding distant trees or mountains to the shadow pass.
function skyline(){
  const c=document.createElement('canvas'),width=c.width=4096,height=c.height=384
  const ctx=c.getContext('2d'),horizon=214
  let seed=296
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const polygon=(color,...points)=>{
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x,y)
    ctx.closePath();ctx.fillStyle=color;ctx.fill()
  }
  const sky=ctx.createLinearGradient(0,0,0,horizon)
  sky.addColorStop(0,'#365d9b');sky.addColorStop(.58,'#95c3e9')
  sky.addColorStop(.84,'#d6e5ef');sky.addColorStop(1,'#ffe5bb')
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height)
  // Broad forward scatter above the ridges on the sun-facing side.
  const x=width*(1+Math.atan2(-16,-9)/(2*Math.PI))
  const haze=ctx.createRadialGradient(x,0,0,x,0,500)
  haze.addColorStop(0,'#ffe1acb0');haze.addColorStop(1,'#ffdfab00')
  ctx.fillStyle=haze;ctx.fillRect(0,0,width,horizon)
  // Broad sunlit cloud banks behind the distant ridgelines.
  for(let i=0;i<34;i++){
    const cx=random()*width,cy=92+random()*85
    for(let j=0;j<9;j++){
      const x=cx+random()*140-70,y=cy+random()*14-7,r=16+random()*36
      const bank=ctx.createRadialGradient(x,y,0,x,y,r)
      bank.addColorStop(0,'#fffaf0a0');bank.addColorStop(1,'#fffcfc00')
      ctx.fillStyle=bank;ctx.fillRect(x-r,y-r,r*2,r*2)
    }
  }
  for(let i=0;i<27;i++){
    const cx=(i+.5)*width/27,cy=i%3===0?110+random()*30:166+random()*15
    const s=.48+random()*.77
    ctx.save();ctx.translate(cx,cy);ctx.scale(i%2?s:-s,s*(.54+.23*(i%4)))
    if(i%3===1){
      polygon('#e9e4ff',[-77,0],[-62,-5],[-51,-3],[-38,-14],[-23,-13],[-11,-3],[5,0])
      polygon('#fff9f0',[-77,0],[-62,-5],[-51,-3],[-38,-14],[-23,-13],[-36,-10],[-42,-5],[-63,-3])
    }
    polygon('#dcdafa',[-51,0],[-39,-6],[-30,-4],[-19,-10],[-12,-9],[2,-21],[15,-22],[24,-15],[28,-9],[36,-8],[48,-1],[7,1])
    polygon('#fff9f0',[-51,0],[-39,-6],[-30,-4],[-19,-10],[-12,-9],[2,-21],[15,-22],[24,-15],[13,-16],[5,-11],[-2,-12],[-11,-3],[-20,-6],[-32,-1])
    polygon('#c5ccf6',[-19,0],[-1,-3],[8,-8],[24,-5],[36,0])
    ctx.restore()
  }
  // Repeat control points across the seam, including the shaded facets.
  for(const [count,base,relief,face,shade] of [
    [24,213,108,'#b6ccde','#98b2cf'],[29,222,79,'#93b1ca','#7593b3'],
    [44,230,54,'#7095ab','#597c96'],[72,235,19,'#62869a','#507185'],
    [31,249,17,'#638298','#567488'],[25,264,21,'#7494a2','#607f92']
  ]){
    const step=width/count
    const ridges=Array.from({length:count},(_,i)=>{
      const x=i*step,y=base-relief*(.39+.61*random())
      return [[x,base],[x+step*.17,y*.43+base*.57-4],[x+step*.24,y*.43+base*.57-2],
        [x+step*(.32+.38*random()),y],[x+step*.78,base-(base-y)*.43],[x+step,base]]
    })
    // Join peaks with uneven saddles so the ranges overlap across the seam.
    for(const [i,ridge] of ridges.entries()){
      const [a,b,d,p,q,e]=ridge
      const previous=ridges[(i+count-1)%count][3]
      const next=ridges[(i+1)%count][3]
      a[1]=base-.26*(base-Math.max(p[1],previous[1]))
      e[1]=base-.26*(base-Math.max(p[1],next[1]))
      polygon(face,a,b,d,p,q,e,[e[0]+1,height],[a[0]-1,height])
      const rightLit=Math.sin((x-p[0])*2*Math.PI/width)>0
      const spine=[p[0]+(rightLit?1:-1)*step*.07,p[1]+(base-p[1])*.35]
      const foot=[p[0]+(rightLit?-1:1)*step*.18,base+3]
      if(rightLit)polygon(shade,p,d,b,a,foot,spine)
      else polygon(shade,p,q,e,foot,spine)
      if(base<235){
        const shoulder=rightLit?q:d
        polygon('#ffe2ab40',p,shoulder,[spine[0],spine[1]+3])
        polygon('#374c702b',spine,foot,[p[0],base-1])
      }
      if(base-p[1]>60){
        const snow=(point,t)=>point.map((n,i)=>p[i]+(n-p[i])*t)
        polygon('#fff3dc',p,snow(d,.54),[p[0]-3,p[1]+14],[p[0]+2,p[1]+21],snow(q,.42))
        if(rightLit)polygon('#bbcee5',p,snow(d,.54),[p[0]-3,p[1]+14])
        else polygon('#bbcee5',p,[p[0]+2,p[1]+21],snow(q,.42))
      }
    }
  }
  for(let i=0;i<1340;i++){
    const x=random()*width,y=239+Math.sin(x*Math.PI/128)*6,s=5+random()*12
    polygon('#43697b',[x-3,y],[x-1,y-4],[x-2,y-4],[x,y-s],[x+3,y])
    if(i%4===0){
      const base=253+Math.cos(x*Math.PI/64)*6
      polygon('#415e72',[x-3,base],[x,base-s*.88],[x+3,base])
    }
  }
  const valley=ctx.createLinearGradient(0,horizon-9,0,horizon+68)
  valley.addColorStop(0,'#a9c5e800');valley.addColorStop(.63,'#a9c5e84d');valley.addColorStop(1,'#a9c5e8')
  ctx.fillStyle=valley;ctx.fillRect(0,0,width,height)
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping
  const radius=274,unit=2*Math.PI*radius/width
  const geometry=new T.CylinderGeometry(radius,radius,height*unit,96,1,true)
  geometry.translate(0,(horizon-height/2)*unit,0)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,side:T.BackSide,fog:false,depthWrite:false}))
  mesh.renderOrder=999
  return mesh
}

export function atmosphere(scene,sun,weatherEnabled=()=>true,ambient=scene.children.find(o=>o.isHemisphereLight)??new T.HemisphereLight()){
  const sky=skyline(),light=daylight(scene,sun)
  const riftFog=new T.FogExp2(0x695887,.008)
  // Keep the cave backdrop behind open edges without tinting distant surfaces.
  const mineBackdrop=[0x23241d,0x162e39,0x192533,0x251c37]
  // Keep metal readable against both warm sandstone and blue-black slate.
  // Use the same lights across zones to avoid changes in shader variants.
  const mineLight=[
    [0xffdd9c,0x98c5c2,0x857453,2.63,1.19,0xffdd78],
    [0xffd1a1,0x83d4ff,0x545c84,2.58,1.28,0x86ecff],
    [0xffc06e,0x75bfc8,0x434874,2.55,1.20,0xffcf79],
    [0xded4ff,0x9ebdff,0x844493,2.39,1.33,0xd6a8ff]
  ]
  scene.add(sky)
  const drift=driftingLight(scene)
  const flags=new Map(),rain=new T.BufferGeometry(),v=new Float32Array(240*6)
  for(let i=0;i<v.length;i+=6){
    v[i]=(Math.random()-.5)*31;v[i+1]=Math.random()*13;v[i+2]=(Math.random()-.5)*31
    v[i+3]=v[i]+.09;v[i+5]=v[i+2]
  }
  rain.setAttribute('position',new T.BufferAttribute(v,3))
  const lines=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xc8e4ff,transparent:true,opacity:.48,depthWrite:false}))
  lines.name='Weather precipitation'
  lines.visible=false;lines.frustumCulled=false;scene.add(lines)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  function make(t){
    const group=new T.Group(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
    const circle=new T.Mesh(new T.RingGeometry(t.radius-.1,t.radius,64),mat)
    circle.rotation.x=-Math.PI/2;circle.position.y=.076
    const pole=new T.Mesh(new T.CylinderGeometry(.055,.075,3,6),new T.MeshStandardMaterial({color:0x6b4625}))
    pole.position.y=1.5
    const flag=new T.Mesh(new T.BoxGeometry(1.3,.75,.045),mat)
    flag.position.set(.65,2.53,0)
    group.add(circle,pole,flag);group.position.set(t.x,elevation(t.x,t.z),t.z);scene.add(group)
    flags.set(t.id,mat)
    return mat
  }
  return (g,dt,camera,trial=false,detail=true)=>{
    for(const t of g.party?.territories||[]){
      const mat=flags.get(t.id)||make(t)
      mat.color.setHex(t.contested?0xff8639:t.ours?0x34e7c9:0xeeb746)
    }
    // The realm forecast still drives combat and the player's status display.
    const w=!weatherEnabled()||g.inTown?'Clear':g.weather||'Clear',storm=w==='Thunderstorm'
    sky.position.copy(camera.position)
    const place=instanceAt(g.hero.x)
    sky.visible=['wild','arena'].includes(place)
    sky.material.color.setHex(storm?0x9ca9be:w==='Rain'?0xced9e5:0xffffff)
    // Blend the bottom of the panorama into the same background in all weather.
    if(scene.background?.isColor)scene.background.setHex(0xa9c5e8).multiply(sky.material.color)
    light(sky.visible,w,trial,ambient,place==='mine')
    const shaft=place==='mine'?mineComponent(g.hero.x,g.hero.z):null
    const lighting=mineLight[shaft]
    if(lighting){
      const [key,fill,bounce,power,soft]=lighting
      sun.color.setHex(key);sun.intensity=power
      ambient.color.setHex(fill);ambient.groundColor.setHex(bounce);ambient.intensity=soft
    }
    if(!sky.visible){
      scene.fog=place==='rift'?riftFog:null
      if(scene.background?.isColor){
        const backdrop=place==='mine'?mineBackdrop[shaft]??0x362a40:scene.fog?.color.getHex()??0x181320
        scene.background.setHex(backdrop)
      }
    }
    lines.visible=sky.visible&&!reduce.matches&&(storm||w==='Rain')
    const h=g.hero
    drift(h,place,h.galleryY??h.shortcutY??h.towerY??sun.target.position.y,dt,detail&&weatherEnabled()&&!reduce.matches&&!lines.visible,lighting?.[5])
    if(!lines.visible)return
    lines.position.set(g.hero.x,g.hero.shortcutY??elevation(g.hero.x,g.hero.z,!!g.hero.upper),g.hero.z)
    rain.setDrawRange(0,storm?480:260)
    for(let i=1;i<v.length;i+=6){
      v[i]=(v[i]+13-dt*(storm?17:12))%13;v[i+3]=v[i]-.45
    }
    rain.attributes.position.needsUpdate=true
  }
}
