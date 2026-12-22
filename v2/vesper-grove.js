import * as T from 'three'
import {PRISON_CENTER as center,PENTAGON} from './prison-site.js'
import {pilotWet,pilotLanes,pilotTrees} from './pilot-ground.js'
import {elevation} from './passes.js'
import {rock} from './vesper-grove-rock.js'
import {ice} from './vesper-grove-ice.js'
import {flowers} from './vesper-grove-flowers.js'
import {fir} from './vesper-grove-fir.js'
import {creek} from './vesper-grove-creek.js'

// Static perimeter only. All vertices use the same world space as the seals.
export function makeVesperGrove(group){
  const positions=[],colors=[],tone=new T.Color(),occupied=[]
  const count={fir:0,rock:0,ice:0,flowers:0,brush:0}
  function tri(hex,a,b,c,gain=1){
    tone.setHex(hex).multiplyScalar(gain)
    positions.push(...a,...b,...c)
    for(let i=0;i<3;i++)colors.push(tone.r,tone.g,tone.b)
  }
  const trees=pilotTrees.filter(t=>Math.hypot(t.x-center.x,t.z-center.z)<40)
  const lanes=[]
  for(const lane of pilotLanes){
    const pts=lane.points_XZY
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z
      const half=lane.width/2
      if(Math.abs(center.x-x)>40+half+Math.abs(dx)||Math.abs(center.z-z)>40+half+Math.abs(dz))continue
      lanes.push({x,z,dx,dz,half})
    }
  }
  function clear(x,z,r){
    const d=Math.hypot(x-center.x,z-center.z)
    if(z-r< -889||d-r<24.5||d+r>36||pilotWet(x,z,r+.35))return false
    if(Math.abs(x-center.x)<4+r||Math.abs(z+860)<2.5+r)return false
    if(PENTAGON.some(p=>Math.hypot(x-p.x,z-p.z)<5+r))return false
    if(trees.some(p=>Math.hypot(x-p.x,z-p.z)<p.walkRadius+r+.25))return false
    if(occupied.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+.12))return false
    for(const l of lanes){
      const a=x-l.x,b=z-l.z
      const t=Math.min(1,Math.max(0,(a*l.dx+b*l.dz)/(l.dx*l.dx+l.dz*l.dz||1)))
      if(Math.hypot(a-t*l.dx,b-t*l.dz)<l.half+r+.45)return false
    }
    return true
  }
  function plant(kind,emit,angle,distance,scale,radius,seed){
    const r=radius*scale
    for(const shift of [0,2,-2,4,-4,7,-7]){
      const a=(angle+shift)*Math.PI/180
      const x=center.x+Math.sin(a)*distance,z=center.z-Math.cos(a)*distance
      if(!clear(x,z,r))continue
      const y=elevation(x,z),c=Math.cos(seed*2.4),s=Math.sin(seed*2.4)
      // Follow the slope at the root while keeping crowns and crystals upright.
      function world([u,h,v]){
        const X=x+scale*(u*c-v*s),Z=z+scale*(u*s+v*c)
        const base=h<.4?(elevation(X,Z)-y)*Math.max(0,1-Math.max(h,0)/.4):0
        return [X,y+base+scale*h-.035,Z]
      }
      emit((color,A,B,C)=>tri(color,world(A),world(B),world(C),kind==="ice"?1.85:1),seed)
      occupied.push({x,z,r})
      count[kind]++
      return
    }
  }
  // Taller trees frame the sides. Leave the southern approach open above eye level.
  const pines=[53,61,82,94,112,128,226,237,251,282]
  pines.forEach((a,i)=>plant('fir',fir,a,33.4+.8*Math.sin(i*5),1.04+.2*Math.cos(i*3.4),1.5,i+1))
  const beds=[45,65,86,110,126,145,164,197,216,234,249,277,298,312]
  beds.forEach((a,i)=>{
    const scale=1.32+.26*Math.sin(i*3.7)
    plant('rock',rock,a,29.7+1.3*Math.cos(i*4),scale,1.45,31+i)
    plant('ice',ice,a+4,28.4,1.68+.26*Math.cos(i),1,71+i)
    plant('flowers',flowers,a-3,27.1,1.55,.8,111+i)
    plant('flowers',flowers,a+3,31.3,1.27,.8,141+i)
  })
  // Small satellite plantings cling to existing outcrops, clear of the routes.
  function brush(draw,seed){
    for(let i=0;i<12;i++){
      const a=seed+i*2.4,c=Math.cos(a),s=Math.sin(a)
      const r=.08+.07*(i%4),h=.32+.25*Math.sin(i*4+seed)**2
      const root=[r*c,0,r*s],tip=[(r+.33)*c,h,(r+.33)*s]
      const mid=[(r+.14)*c,.75*h,(r+.14)*s]
      const gold=seed%4===1
      for(const side of [-1,1]){
        const edge=[mid[0]+side*.084*s,.59*h,mid[2]-side*.084*c]
        draw(gold?0xb17a22:0x45631c,root,edge,mid)
        draw(gold?(side>0?0xffcf42:0xe89c2b):(side>0?0xb3cf43:0x789e27),mid,edge,tip)
      }
    }
  }
  for(const [i,a] of [40,55,69,86,106,123,135,158,203,222,243,261,275,310,320].entries()){
    plant('ice',ice,a,26.45,1.13+.33*Math.sin(i*4),1,170+i)
    plant('rock',rock,a+5,32,.82+.23*Math.sin(i*3),1.45,200+i)
  }
  const anchors=occupied.slice()
  anchors.forEach(({x,z,r},i)=>{
    const angle=Math.atan2(x-center.x,center.z-z)*180/Math.PI
    const d=Math.hypot(x-center.x,z-center.z)
    if(i%2===0)plant('flowers',flowers,angle,d-r-1.1,1.12,.8,240+i)
    plant('brush',brush,angle+(i%2?1:-1)*(r+.9)*57/d,d,1.08,.65,311+i)
  })
  creek(tri)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))
  mesh.name='Vesper alpine perimeter'
  mesh.userData.grove=count
  group.add(mesh)
}

