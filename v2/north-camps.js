import {OLD_NORTH,ICE_END} from './north-land.js'

// Append in row, side, pocket and slot order. These indices are saved actor IDs.
// The two staggered lines leave the three northbound lanes and crossroads clear.
const columns=[38,106,173,252,321,390]
const ice=['wolf','giant','skeleton','iceDragon','golem','spider']
const fire=['wolf','giant','skeleton','fireDragon','golem','spider']
export function northernSites(occupied){
  const sites=[]
  for(let row=0;row<4;row++)for(let side=0;side<2;side++){
    const zone=String(21+row*2+side)
    const sign=side?1:-1
    for(let index=0;index<12;index++){
      const column=index%6,line=Math.floor(index/6)
      const gate=row===3&&side===1&&index===6
      const cx=gate?23:sign*(columns[column]+(line?7:-7)+Math.sin(index*43+row*7+side)*6)
      // Move these two pockets south of a needle and a dragon carcass.
      const offset=zone==='24'&&index===2||zone==='26'&&index===1?10:0
      const cz=gate?-1490:OLD_NORTH+offset-row*100-25-line*50+Math.cos(column*17+row*5+side)*8
      const family=cz<ICE_END?fire:ice
      const form=gate?'fireDragon':family[(column+line*3+row+side)%family.length]
      const loot=gate||form.endsWith('Dragon')||(index+row+side)%3===1
      const camp='density-'+zone+'-'+index
      for(let slot=0;slot<5;slot++){
        const angle=slot*Math.PI*2/5+index*1.77+row+side
        const radius=gate?0:6+.65*Math.sin(index+slot*3)
        const x=gate?cx+slot*7.5:Math.round((cx+Math.cos(angle)*radius)*10)/10
        const z=gate?cz+[0,-4,3,-2,5][slot]:Math.round((cz+Math.sin(angle)*radius)*10)/10
        const key=x+','+z
        if(occupied.has(key))throw Error('Occupied northern camp '+camp+' '+key)
        occupied.add(key)
        sites.push({x,z,zone,camp,form,kind:loot?(slot?'loot':'prize'):'training'})
      }
    }
  }
  return spreadFields(sites,occupied)
}
import {northFootprints} from './north-sites.js'
import {pilotBlocked,pilotWet} from './pilot-ground.js'
import {clearLine,region} from './navigation.js'
import {bandCap} from './depth-levels.js'

function open(x,z){
  if(Math.abs(x)>421||z< -1516||z> -900||x>=-26&&x<=0&&z>=-979)return false
  if(z<OLD_NORTH){
    if(Math.abs(x)<=6||Math.abs(Math.abs(x)-210)<=6||
      [-1120,-1220,-1320,-1420].some(mid=>Math.abs(z-mid)<=5))return false
    if(Math.hypot(x-355,z+1270)<20||Math.hypot(x,z+1490)<20)return false
    if(northFootprints.some(([u,v,r])=>(u-x)**2+(v-z)**2<=(r+3)**2))return false
  }
  return !pilotBlocked(x,z)&&!pilotWet(x,z)
}

// Stable actor order and deterministic offsets keep saves and scenery aligned.
// Give each site a wider choice of ground without changing its depth or species.
export function spreadFields(sites,occupied){
  const cells=new Map(),cell=(x,z)=>Math.floor(x/26)*100+Math.floor(z/26)
  function reserve(x,z){
    const k=cell(x,z)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push({x,z})
  }
  for(const s of sites)occupied.delete(s.x+','+s.z)
  for(const key of occupied){
    const [x,z]=key.split(',').map(Number)
    if(z<=-870)reserve(x,z)
  }
  for(const [i,s] of sites.entries()){
    const {x:cx,z:cz}=s,biome=region(cx,cz)
    let best=-Infinity,bx=cx,bz=cz
    const fixed=s.camp==='density-28-6'&&s.kind==='prize'
    for(let j=0;j<(fixed?1:60);j++){
      const angle=i*1.71+j*2.39996323,r=4.2*Math.sqrt(j)
      const x=Math.round((cx+r*Math.cos(angle))*10)/10,z=Math.round((cz+r*Math.sin(angle))*10)/10
      if(occupied.has(x+','+z)||x*cx<0||bandCap(z)!==bandCap(cz)||region(x,z)!==biome||!open(x,z))continue
      const k=cell(x,z)
      let d=26**2
      for(let u=-100;u<=100;u+=100)for(let v=-1;v<=1;v++){
        const nearby=cells.get(k+u+v)
        if(nearby)for(const other of nearby)d=Math.min(d,(other.x-x)**2+(other.z-z)**2)
      }
      const score=Math.sqrt(d)-.12*r
      if(score>best){best=score;bx=x;bz=z}
      if(best>=24)break
    }
    const key=bx+','+bz
    if(occupied.has(key))throw Error('Occupied northern field '+key)
    occupied.add(key);reserve(bx,bz)
    s.x=bx;s.z=bz
  }
  return sites
}

const neighbours=new WeakMap()
export const fieldMob=a=>a.density&&a.home.z<=-896&&(a.biome==='fire'||a.biome==='frost')
export function fieldWander(a,actors){
  const home=a.home
  let close=neighbours.get(home)
  if(!close){
    close=actors.filter(b=>b!==a&&b.home&&b.species&&Math.hypot(home.x-b.home.x,home.z-b.home.z)<32)
    neighbours.set(home,close)
  }
  const angle=Math.random()*Math.PI*2
  for(let i=0;i<10;i++){
    const theta=angle+i*2.39996323,r=(6+Math.random()*6)*(i<6?1:.52)
    const x=home.x+Math.cos(theta)*r,z=home.z+Math.sin(theta)*r
    if(region(x,z)!==region(home.x,home.z)||!open(x,z))continue
    // Keep a gap on both sides of every shared patrol boundary.
    if(close.some(b=>{
      const dx=b.home.x-home.x,dz=b.home.z-home.z,d=Math.hypot(dx,dz)
      return (x-home.x)*dx+(z-home.z)*dz>d*Math.max(0,(d-5)/2)
    }))continue
    if(clearLine(a.x,a.z,x,z)&&clearLine(x,z,home.x,home.z)&&
      region((a.x+x)/2,(a.z+z)/2)===region(home.x,home.z))return {x,z}
  }
  return home
}
