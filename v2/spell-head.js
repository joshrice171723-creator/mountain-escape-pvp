import * as T from 'three'
import {SPELLS} from './game.js'

const schools=new Map(Object.values(SPELLS).map(s=>[s.name,s.school]))
// Radial blades around the existing bright core. Each station specifies
// distance along the shot, radius, half-width and optional angular sweep.
const profiles={
  Earth:[4,[.18,.11,.04],[.02,.39,.19],[-.35,.34,.14],[-.56,.16,0]],
  Frost:[6,[.42,.04,0],[-.06,.31,.075],[-.63,.46,0]],
  Fire:[3,[.27,.04,0],[-.08,.38,.18],[-.46,.33,.09,.6],[-.91,.48,0,1.3]],
  Storm:[3,[.31,.06,0],[-.14,.51,.075],[-.09,.27,.065,.38],[-.74,.55,0,.58]],
  Blood:[2,[.34,.27,0],[.02,.46,.12],[-.32,.39,.11],[-.72,.06,0]],
  Void:[8,[.03,.3,.12],[-.07,.46,.15,.19],[-.26,.39,0,.42]],
  Radiance:[4,[.43,.03,0],[0,.32,.095],[-.12,.61,0]],
  Nature:[3,[.25,.04,0],[-.04,.32,.14],[-.37,.49,.095,.32],[-.52,.32,0,.53]]
}
const cache=new Map()
function blades(school){
  if(cache.has(school))return cache.get(school)
  const [count,...stations]=profiles[school]??profiles.Radiance
  const positions=[],colors=[],indices=[]
  for(let i=0;i<count;i++){
    stations.forEach(([z,r,w,twist=0],j)=>{
      const a=i*2*Math.PI/count+twist,c=Math.cos(a),s=Math.sin(a)
      const k=positions.length/3
      for(const side of [-1,0,1]){
        const h=r+(side?0:w*.55)
        positions.push(c*h-s*w*side,s*h+c*w*side,z)
        const light=side<0?.55:side>0?.86:1.65
        colors.push(light,light,light)
      }
      if(j)for(let x=k;x<k+2;x++)indices.push(x-3,x-2,x,x,x-2,x+1)
    })
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  cache.set(school,g)
  return g
}

export function spellHead(parent,tint,power,name){
  const school=schools.get(name)
  const material=new T.MeshBasicMaterial({color:tint,vertexColors:true,side:T.DoubleSide,
    transparent:true,opacity:.92,depthWrite:false,forceSinglePass:true})
  const tip=new T.Mesh(blades(school),material)
  tip.name='Spell blades'
  tip.visible=false
  parent.add(tip)
  const sway=name==='Gale lash'?.55:name==='Thunderhead'?.24:0
  const frequency=Math.PI*(name==='Thunderhead'?8:2)
  const size=.76+.48*power
  return {
    step(u,d,arc,lift,time,p){
      tip.visible=u>0&&u<1&&p===0
      if(!tip.visible)return
      tip.position.set(sway*Math.sin(u*frequency),(1-u)*.34+4*arc*u*(1-u)+lift*u,d*u)
      tip.rotation.set(Math.atan2(.34-4*arc*(1-2*u)-lift,d),0,u*(school==='Blood'?-6:school==='Void'?9:3))
      tip.scale.set(size,size,size*Math.min(1,.32+u*3))
    },
    dispose(){tip.removeFromParent();material.dispose()}
  }
}
