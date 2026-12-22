import * as T from 'three'
import {region} from './navigation.js'

let falloff
function softness(){
  if(falloff)return falloff
  const c=document.createElement('canvas')
  c.width=c.height=64
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32)
  for(const [p,a] of [[0,1],[.12,.77],[.27,.37],[.54,.12],[.82,.035],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  return falloff=new T.CanvasTexture(c)
}

// One depth-tested batch per district. The light faces the camera just
// outside the glazing, so solid rock and gate walls still hide the lamps.
export function lanternLight(scene,positions,color,underground=false){
  if(!positions.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions.flat(),3))
  const mat=new T.PointsMaterial({color,map:softness(),size:underground?6.2:4.4,
    opacity:underground?.74:.49,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n mvPosition.z+=0.36; gl_Position=projectionMatrix*mvPosition;')
  }
  const points=new T.Points(geo,mat)
  points.name='Lantern glass glow'
  points.renderOrder=-1
  scene.add(points)
}

// World-space snow, cinders and dust. The field wraps at its invisible
// edges. Walking moves the player through it instead of moving it with them.
export function driftingLight(scene){
  const count=172,geo=new T.BufferGeometry(),out=new Float32Array(count*3)
  const pos=new T.BufferAttribute(out,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  const mat=new T.PointsMaterial({color:0xffeda6,map:softness(),size:.21,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  const field=new T.Points(geo,mat)
  field.name='Airborne light';field.frustumCulled=false;field.visible=false;scene.add(field)
  const wrap=(n,span)=>n-span*Math.floor(n/span)
  let time=0
  return (h,area,y,dt,active,tint)=>{
    field.visible=active
    if(!active)return
    const type=area==='wild'?region(h.x,h.z):area
    const snow=type==='frost',fire=type==='fire',cave=area==='mine'||area==='rift'
    const n=snow?count:fire?98:cave?60:38
    mat.color.setHex(snow?0xe6f7ff:fire?0xff893e:cave?(tint??0xffd396):0xffefae)
    mat.opacity=snow?.85:fire?.94:cave?.62:.70
    mat.size=snow?.24:fire?.20:cave?.16:.17
    time+=Math.min(dt,.12)
    const rise=snow?-1.35:fire?1.06:.14,wind=snow?.68:fire?.24:.33
    for(let i=0;i<n;i++){
      const j=i*3,phase=i*17.08+time*(.52+i%5*.09)
      out[j]=h.x+wrap(i*13.278+time*wind+.4*Math.sin(phase)-h.x,28)-14
      out[j+1]=y+wrap(i*5.847+time*rise*(.85+(i%7)*.05)+.19*Math.cos(phase)-y,9)-1.25
      out[j+2]=h.z+wrap(i*7.113+.44*Math.cos(phase*.71)+time*.12-h.z,28)-14
    }
    geo.setDrawRange(0,n);pos.needsUpdate=true
  }
}
