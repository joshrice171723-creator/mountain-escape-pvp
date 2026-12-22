import {PENTAGON,PRISON_CENTER} from './prison-site.js'

// Visual surface only. The authoritative combat grid and route costs stay flat.
function tier(d,inner,outer,height){
  const u=Math.max(0,Math.min(1,(outer-d)/(outer-inner)))
  return height*u*u*(3-2*u)
}
export function vesperLift(x,z){
  const dx=x-PRISON_CENTER.x,dz=z-PRISON_CENTER.z
  if(Math.abs(dx)>28||Math.abs(dz)>28)return 0
  const r2=dx*dx+dz*dz
  if(r2<=15.5**2)return tier(Math.sqrt(r2),13.5,15.5,.72)
  if(r2>=21**2&&r2<=28**2)for(const p of PENTAGON){
    const d2=(x-p.x)**2+(z-p.z)**2
    if(d2<=3.15**2)return tier(Math.sqrt(d2),2.1,3.15,1.15)
  }
  return 0
}

// The original terrain is still the navigation surface. A raised plinth can
// conceal a tile behind it. March toward the eye to find the frontmost hit.
export function pickVesperFloor(ray,point,elevation){
  if(Math.abs(point.x-PRISON_CENTER.x)>37||Math.abs(point.z-PRISON_CENTER.z)>37||ray.direction.y>=-.025)return
  const {x,y,z}=point,d=ray.direction
  const limit=Math.min(16,1.8/-d.y,(y-ray.origin.y)/d.y)
  let hi=limit
  const above=t=>y-t*d.y-elevation(x-t*d.x,z-t*d.z)-vesperLift(x-t*d.x,z-t*d.z)
  for(let t=limit;t>=0;t-=.12){
    if(above(t)>0){hi=t;continue}
    let lo=t
    for(let n=0;n<9;n++){
      const m=(lo+hi)*.5
      if(above(m)>0)hi=m
      else lo=m
    }
    if(vesperLift(x-hi*d.x,z-hi*d.z)>.001)point.set(x-hi*d.x,y-hi*d.y,z-hi*d.z)
    return
  }
}
