export const PRISON_CENTER=Object.freeze({x:-13,z:-865})

// Rotate 3.5 degrees east of north to clear tree trunks on the west edge.
// The first vertex is the channeler. Positive Z points south.
const radius=24.25
export const PENTAGON=Object.freeze(Array.from({length:5},(_,i)=>{
  const a=(3.5+72*i)*Math.PI/180
  return Object.freeze({x:PRISON_CENTER.x+radius*Math.sin(a),z:PRISON_CENTER.z-radius*Math.cos(a)})
}))

const edges=PENTAGON.map((a,i)=>{
  const b=PENTAGON[(i+1)%5]
  return {x:a.x,z:a.z,dx:b.x-a.x,dz:b.z-a.z}
})

// Include the boundary. Test the five oriented half-planes, not a circle.
export function inPrison(x,z){
  if(!(Math.abs(x-PRISON_CENTER.x)<=radius&&Math.abs(z-PRISON_CENTER.z)<=radius))return false
  for(let i=0;i<5;i++){
    const e=edges[i]
    if(e.dx*(z-e.z)-e.dz*(x-e.x)<-1e-9)return false
  }
  return true
}

export const DOME_RADIUS=14
export const inDome=(x,z)=>(x-PRISON_CENTER.x)**2+(z-PRISON_CENTER.z)**2<DOME_RADIUS**2
// Route across the annulus between the dome and the pentagon. Short chords
// stay outside the shell. The normal ground checks still apply to every leg.
export function skirtDome(start,steps,clear){
  const c=PRISON_CENTER,route=[]
  let a=start
  for(const b of steps){
    const dx=b.x-a.x,dz=b.z-a.z
    const t=Math.min(1,Math.max(0,((c.x-a.x)*dx+(c.z-a.z)*dz)/(dx*dx+dz*dz||1)))
    if(inDome(a.x+dx*t,a.z+dz*t)&&!inDome(a.x,a.z)&&!inDome(b.x,b.z)){
      const alpha=Math.atan2(a.z-c.z,a.x-c.x),beta=Math.atan2(b.z-c.z,b.x-c.x)
      const arc=Math.atan2(Math.sin(beta-alpha),Math.cos(beta-alpha))
      for(const turn of [arc,arc-Math.sign(arc)*2*Math.PI]){
        const n=Math.ceil(Math.abs(turn)*4),path=[]
        for(let k=0;k<=n;k++){
          const theta=alpha+turn*k/n
          path.push({x:c.x+16*Math.cos(theta),z:c.z+16*Math.sin(theta)})
        }
        const chain=[a,...path,b]
        if(chain.slice(1).every((p,i)=>clear(chain[i].x,chain[i].z,p.x,p.z))){
          route.push(...path);break
        }
      }
    }
    route.push(b);a=b
  }
  return route
}
