import * as THREE from 'three'
import {ICE_GATES,ICE_GATE_HALF,ICE_WALL_Z as Z,ICE_CORRIDOR,ICE_SENTRIES} from './ice-gates.js'
import {iceAxis as center} from './ice-volley.js'

// One opaque draw call for the sealed doors. A successful entry hides
// only the two leaves, keeping the fixed crystalline arch in place.
export function addIceDoor(scene){
  const positions=[],colors=[],color=new THREE.Color()
  function face(tint,...points){
    color.set(tint)
    for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]]){
      positions.push(...p)
      colors.push(color.r,color.g,color.b)
    }
  }
  const width=ICE_GATE_HALF+.38
  const top=x=>8.5+10*Math.pow(Math.max(0,1-Math.abs(x)/width),.61)
  const gold=0xf3bf64,dark=0x142a48
  for(const s of [-1,1]){
    const p=(x,y,d)=>[x,y,s*d]
    for(let i=-8;i<8;i++){
      const a=i*width/8,b=(i+1)*width/8
      face(i%2?0x254978:0x305683,p(a,-1,.22),p(b,-1,.22),p(b,top(b),.22),p(a,top(a),.22))
      face(dark,p(a,-1,.26),p(a+.08,-1,.26),p(a+.08,top(a+.08),.26),p(a,top(a),.26))
      face(gold,p(a,top(a)-.27,.29),p(b,top(b)-.27,.29),p(b,top(b),.29),p(a,top(a),.29))
    }
    for(const x of [-6.15,-.18,.18,6.15]){
      face(gold,p(x-.1,0,.32),p(x+.1,0,.32),p(x+.1,top(x+.1),.32),p(x-.1,top(x-.1),.32))
    }
    for(const y of [.5,3.1,8.04]){
      face(dark,p(-width,y-.27,.33),p(width,y-.27,.33),p(width,y+.27,.33),p(-width,y+.27,.33))
      face(gold,p(-width,y-.055,.34),p(width,y-.055,.34),p(width,y+.055,.34),p(-width,y+.055,.34))
    }
    const sun=(i,r,d)=>p(Math.sin(i*Math.PI/8)*r,5.57+Math.cos(i*Math.PI/8)*r,d)
    for(let i=0;i<16;i++){
      face(gold,sun(i,i%2?2.03:3.27,.4),sun(i+1,i%2?3.27:2.03,.4),sun(0,0,.4))
      face(dark,sun(i,1.84,.43),sun(i+1,1.84,.43),sun(0,0,.43))
    }
    face(0x8fedff,sun(0,1.61,.51),sun(4,.95,.51),sun(8,1.61,.51),sun(12,.95,.51))
    face(0xffffff,sun(0,1.61,.53),sun(4,.95,.53),sun(8,1.61,.53))
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const door=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,flatShading:true}))
  door.name='Ice wall • Sealed portal'
  door.position.set(ICE_GATES[0],4.8,Z)
  door.castShadow=door.receiveShadow=true
  scene.add(door)
  return open=>{door.visible=!open}
}

// The approach and the reverse face share a continuous, terrain-following
// crest. Each short run is one culled mesh in the world's static batches.
export function buildIceWall({tri,quad,box,post,section,ground,beam}){
  const sides=[-1,1],navy=0x183256,steel=0x416488,azure=0x288ec4,
    cyan=0x69daf2,frost=0xb4ecff,snow=0xf0fcff,gold=0xe4af61
  const deep=[0x234e7d,0x3274a3,0x275984,0x1d4779]
  const blue=[0x418dc4,0x4eaecf,0x337eb6,0x358fc7]
  const pale=[0x80d0e9,0x6fb7df,0x58badf,0x8bdef5]
  const white=[0xccf4ff,0xafe2f7,0xdaf7ff,0x97daed]
  let seed=153648,count=0
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const pick=palette=>palette[Math.floor(rand()*palette.length)]
  const start=part=>section('Ice wall • '+part+' '+(++count))

  // Crystal faces meet at a displaced tip instead of a symmetric cone.
  function shard(x,y,z,r,h,lean){
    const tip=[x+lean,y+h,z+.24*r]
    function p(i,t,size){
      const a=i*Math.PI/3
      return [x+Math.sin(a)*r*size+t*lean,y+h*t,z+Math.cos(a)*r*size]
    }
    for(let i=0;i<6;i++){
      const a=p(i,0,1),b=p(i+1,0,1),c=p(i+1,.63,.71),d=p(i,.63,.71)
      tri(pick(blue),a,b,d)
      tri(pick(pale),b,c,d)
      tri(i%2?pick(white):pick(pale),d,c,tip)
    }
  }
  function cliffPoint(x,edge){
    const y=ground(x,Z),high=29+5*Math.sin(x*.067)+3*Math.cos(x*.163)+rand()*7
    const dx=edge?0:rand()*2-1
    const a=.21,b=1.15+rand()*1.8,c=1.4+rand()*2.6,d=1.5+rand()*1.7
    const row=(shift,h,depth)=>s=>[x+shift,y+h,Z+s*depth]
    return [row(0,-12,a),row(0,3.5,a),row(dx,high*.44,b),
      row(-dx,high*.8,c),row(dx,high-1.6,d),row(dx,high,d*.8)]
  }
  function glacier(left,right){
    const n=Math.ceil((right-left)/3.8),w=(right-left)/n
    let a=cliffPoint(left,true)
    const layers=[deep,blue,pale,white,[snow,frost,snow]]
    for(let i=0;i<n;i++){
      if(i%7===0)start('Glacier')
      const x=left+w*i,b=cliffPoint(x+w,i===n-1)
      for(const s of sides){
        for(let j=0;j<5;j++){
          const p=a[j](s),q=b[j](s),r=b[j+1](s),t=a[j+1](s)
          const palette=layers[j]
          if((i+j)%2){tri(pick(palette),p,q,r);tri(pick(palette),p,r,t)}
          else {tri(pick(palette),p,q,t);tri(pick(palette),q,r,t)}
          if(s===1&&!i)quad(pick(palette),p,t,a[j+1](-s),a[j](-s))
          if(s===1&&i===n-1)quad(pick(palette),q,r,b[j+1](-s),b[j](-s))
        }
        // Hanging ice catches a narrow white highlight along the edge.
        if(rand()<.55){
          const p=a[4](s),q=b[4](s)
          const tip=[(p[0]+q[0])/2,p[1]-4-rand()*6,Z+s*4.6]
          const mid=[tip[0],(p[1]+q[1])/2,Z+s*4.36]
          tri(frost,p,mid,tip);tri(cyan,mid,q,tip)
        }
      }
      quad(snow,a[5](-1),a[5](1),b[5](1),b[5](-1))
      if(i>0&&i<n-1&&rand()<.6){
        const y=Math.min(a[5](1)[1],b[5](1)[1])
        shard(x+w*.5,y-3,Z,1.5+rand()*1.8,6+rand()*11,rand()*4-2)
      }
      a=b
    }
  }
  // The deep-blue arch frames open sky and the path on both sides.
  // Its lowest horizontal span remains well above the camera and riders.
  function gate(x){
    const y=ground(x,Z),r=ICE_GATE_HALF+.38
    for(const s of sides){
      start('Crystal bastion')
      const u=x+s*(r+4.65)
      box(navy,u,y+6,Z,9.22,21,.8)
      box(steel,u,y+18,Z,9.18,24,4.6)
      for(const f of sides){
        const p=(a,b,d)=>[u+s*a,y+b,Z+f*d]
        quad(azure,p(-4.6,2.9,.4),p(4.6,2.9,.4),p(4.6,7,3.3),p(-4.6,7,3.3))
        for(const k of sides){
          tri(k>0?azure:steel,p(0,4,3.48),p(k*4.6,7,3.31),p(k*3,28,3.31))
          tri(k>0?blue[0]:navy,p(0,4,3.48),p(k*3,28,3.31),p(0,35,4.3))
        }
        // Towering diamond inlay with a gold border and an ice-blue core.
        for(const [a,h,d,c] of [[2.25,9,4.4,gold],[1.93,8,4.45,navy],[1.37,6.8,4.5,cyan]]){
          quad(c,p(0,16-h,d),p(-a,16,d),p(0,16+h,d),p(a,16,d))
        }
        tri(snow,p(0,9.2,4.54),p(-1.37,16,4.54),p(0,22.8,4.54))
      }
      for(const h of [6.8,27.7,29.7]){
        box(navy,u,y+h,Z,9.38,.86,7.3)
        box(h===29.7?snow:gold,u,y+h+.51,Z,9.46,.19,7.42)
      }
      shard(u,y+28,Z,4.3,24,s*1.21)
      shard(u+s*4.9,y+23,Z,3.1,20,s*5.07)
      shard(u-s*3.4,y+27.4,Z,2.56,13,s*.4)
      // These narrow edge lights mark the full usable opening.
      for(const f of sides){
        box(gold,x+s*(r+.35),y+5,Z+f*.57,.44,10.2,.28)
        box(frost,x+s*(r+.35),y+5,Z+f*.75,.15,10.2,.13)
      }
    }
    start('Crown arch')
    const arc=(u,offset,d)=>[x+u*(r+offset),y+8.5+10*(1-Math.abs(u))**.61+offset,Z+d]
    for(let j=0;j<16;j++){
      const u=j/8-1,v=u+.125
      quad(steel,arc(u,0,-3.1),arc(u,0,3.1),arc(v,0,3.1),arc(v,0,-3.1))
      for(const f of sides){
        for(const [a,b,c] of [[0,.34,cyan],[.34,1.44,j%2?navy:steel],[1.44,1.66,gold],[1.66,2.44,j%2?frost:azure]]){
          quad(c,arc(u,a,3.1*f),arc(v,a,3.1*f),arc(v,b,3.1*f),arc(u,b,3.1*f))
        }
        const a=arc(u,2.44,3.1*f),b=arc(v,2.44,3.1*f)
        quad(j%2?navy:steel,a,b,[b[0],y+27.51,b[2]],[a[0],y+27.51,a[2]])
      }
    }
    box(navy,x,y+27.9,Z,15,.83,7.1)
    box(gold,x,y+28.37,Z,15,.17,7.25)
    box(snow,x,y+28.86,Z,15.41,.84,7.5)
    for(const f of sides){
      const p=(i,w,d)=>[x+Math.sin(i*Math.PI/8)*w,y+23.25+Math.cos(i*Math.PI/8)*w,Z+f*d]
      for(let j=0;j<16;j++){
        tri(gold,p(j,j%2?2.1:4.05,3.36),p(j+1,j%2?4.05:2.1,3.36),p(0,0,3.36))
        tri(navy,p(j,1.92,3.41),p(j+1,1.92,3.41),p(0,0,3.41))
      }
      quad(frost,p(0,1.8,3.47),p(4,1,3.47),p(8,1.8,3.47),p(12,1,3.47))
    }
    for(let i=-2;i<=2;i++)shard(x+i*2.53,y+29,Z,1.84,12-Math.abs(i)*3.2,i*1.1)
  }
  const axis=ICE_GATES[0],shoulder=ICE_GATE_HALF+9.46
  glacier(-425,axis-shoulder)
  gate(axis)
  glacier(axis+shoulder,425)

  // The river cuts diagonally across the threshold. Sample both corners
  // of each flag from the same raised profile as the travel surface.
  start('River causeway')
  const deck=(u,z,dy=.045)=>[axis+u,ground(axis+u,z)+dy,z]
  for(let z=-886;z> -914;z--){
    for(let i=-6;i<6;i++){
      const a=deck(i,z),b=deck(i+1,z),c=deck(i+1,z-1),d=deck(i,z-1)
      const tint=Math.abs(i+.5)>5?steel:(i+z)%2?0x92b4d3:0x9cbdd7
      tri(tint,a,b,d);tri(tint,b,c,d)
    }
    for(const side of sides){
      const a=side*6,b=side*5.17,c=side*5.29
      quad(navy,deck(a,z),deck(a,z-1),deck(a,z-1,-5),deck(a,z,-5))
      quad(gold,deck(b,z,.095),deck(c,z,.095),deck(c,z-1,.095),deck(b,z-1,.095))
    }
  }

  // The gallery runs between the central gate and the north exit.
  // Each row shares its edge with the next, including at changes in grade.
  const last=ICE_CORRIDOR.at(-1)[1]
  for(const side of sides){
    function edge(z){
      const x=center(z),y=ground(x+side*7.2,z)
      const p=(r,h)=>[x+side*r,y+h,z]
      const h=15+rand()*6
      return [p(6.47,-4),p(6.47,2),p(6.82,6.06),p(6.31,6.82),
        p(6.31,7.42),p(8.8,7.42),p(9.03,h-2),p(9.26,h),p(11.2,h-.5),
        p(9.8,7.22),p(7.55,3.24),p(7.55,-4)]
    }
    let a=edge(Z)
    const tint=[deep,blue,deep,[gold,steel],white,pale,white,[snow],pale,blue,deep]
    for(let z=Z;z>last;z-=2){
      if((Z-z)%10===0)start('Central gallery')
      const b=edge(z-2)
      for(let j=0;j<tint.length;j++){
        tri(pick(tint[j]),a[j],a[j+1],b[j])
        tri(pick(tint[j]),b[j],a[j+1],b[j+1])
        if(z-2===last&&j>0)tri(pick(blue),b[0],b[j],b[j+1])
      }
      const x=center(z-1),y=ground(x+side*7.2,z-1)
      if((Z-z)%6===0){
        shard(x+side*10,y+12,z-1,1.5,10+7*rand(),side*(1+rand()))
        box(navy,x+side*6.65,y+3.34,z-1,.7,6.72,.72)
        box(cyan,x+side*6.25,y+3.47,z-1,.12,4.85,.22)
      }
      if(!ICE_SENTRIES.some(([u,,v])=>Math.abs(z-1-v)<1.9&&Math.sign(u-center(v))===side)){
        box(steel,x+side*6.91,y+7.83,z-1,.91,1.07,1.24)
        box(frost,x+side*6.91,y+8.42,z-1,.98,.18,1.34)
      }
      a=b
    }
  }
  // Bow tips use the same coordinates as the moving projectiles. The
  // sentries' feet stay behind the opening between the two merlons.
  for(const [x,y,z] of ICE_SENTRIES){
    start('Frost archer')
    const s=Math.sign(x-center(z)),p=(u,h,v)=>[x+s*u,y+h,z+v]
    const block=(c,u,h,v,w,t,d)=>box(c,...p(u,h,v),w,t,d)
    const rod=(c,a,b,w)=>beam(c,p(...a),p(...b),w)
    block(navy,1.52,-2.24,0,2.22,.48,3.06)
    block(gold,1.52,-1.96,0,2.32,.14,3.13)
    block(frost,1.52,-1.84,0,2.32,.15,3.13)
    for(const k of sides){
      block(navy,1.32,-1.56,k*.37,.68,.38,.45)
      rod(steel,[1.38,-1.48,k*.37],[1.46,-.6,k*.19],.4)
      block(azure,1.39,.32,k*.55,.65,.53,.46)
      block(gold,1.39,.53,k*.55,.65,.14,.53)
      // Bow limbs and drawn string form a readable silhouette from below.
      rod(gold,[0,0,0],[.26,.34*k,.78*k],.13)
      rod(gold,[.26,.34*k,.78*k],[.69,.48*k,1.21*k],.094)
      rod(snow,[.69,.48*k,1.21*k],[1.28,.28,0],.036)
    }
    post(navy,...p(1.45,-.77,0),.74,.72,.68,6)
    post(steel,...p(1.42,-.08,0),.49,1.11,1.31,6)
    block(gold,1.4,-.42,0,1.07,.17,1.11)
    block(cyan,.85,.06,0,.14,.59,.38)
    post(navy,...p(1.31,.91,0),.55,.83,.92,6)
    post(azure,...p(1.31,1.52,0),.63,.56,.23,6)
    shard(x+s*1.31,y+1.7,z,.22,.91,s*.21)
    block(cyan,.79,.94,0,.09,.15,.63)
    block(gold,.77,1.12,0,.11,.12,.82)
    rod(steel,[1.36,.32,-.56],[.08,0,0],.26)
    rod(steel,[1.36,.32,.56],[1.84,.12,.85],.29)
    rod(azure,[1.84,.12,.85],[1.28,.28,0],.26)
    rod(cyan,[1.28,.28,0],[0,0,0],.092)
  }
}
