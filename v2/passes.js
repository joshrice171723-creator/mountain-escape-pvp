import {shaftX,shaftZ,settHeight} from './wheelshaft-layout.js'
import {undergroundHeight} from './dungeon-height.js'
import {pilotTravel} from './pilot-ground.js'
import {vaultHeight} from './ashen-hall/height.js'
// Main trails run up both sides of a saddle. The crags to either side are solid.
export const passes=[
  [-86,-157,5,'Briar Gap'],[126,-116,5,'Dawn Pass'],[-22,-245,5.4,'Fern Steps'],
  [2,-360,6,'Crown Pass'],[-155,-438,6,'Westwatch'],[180,-510,6.4,'Red Stair'],
  [2,-600,6.6,'Thorn Ridge'],[-260,-681,6,'Gale Pass'],[8,-725,7,'The Narrows'],
  [290,-850,6,'Cinder Gate'],[-24,-932,7,'Winter Stair'],[10,-1060,7.2,'High Ice']
].map(([x,z,h,name])=>({x,z,h,name}))
export function elevation(x,z,upper=false){
  if(x>1378&&x<1387&&z> -284&&z< -272)return settHeight(x-shaftX,z-shaftZ)
  if(Math.abs(x-8114)<12&&z< -137.5&&z> -164.5)return Math.min(7,Math.ceil((-137.5-z)*2)*7/26)
  if(x>=7800&&x<8200)return vaultHeight(x,z)
  if(x>=5000&&x<8600)return undergroundHeight(x,z)
  return pilotTravel(x,z,upper)??legacyElevation(x,z)
}
export function legacyElevation(x,z){
  if(z> -9)return 0
  return mountainHeight(x,z)||shortPassHeight(x,z)
}
function shortPassHeight(x,z){
  for(const p of passes){
    const v=Math.abs(z-p.z),u=Math.abs(x-p.x)
    if(v>=18||u>=12)continue
    const rise=Math.min(1,(18-v)/15)
    return p.h*rise*Math.min(1,(12-u)/8)
  }
  return 0
}

// Long watersheds occupy clear corridors between lakes, settlements and passes.
// The renderer and movement share this triangulation, including its diagonals.
export const highPasses=[
  [181,-55,16,15,'Tusk Crest',30],[-267,-53,17,13,'Briar Bluff',24],
  [87,-336,18,23,'Flint Spine',44],[-106,-525,20,30,'Dusk Rise',54],
  [104,-914,19,26,'Rime Stair',48],
  [-196,-190,34,54,'Skyreach'],[-292,-315,27,60,'Wolfspine'],
  [194,-290,26,58,'Copper Crown'],[284,-415,23,57,'Red Divide'],
  [316,-640,32,64,'Sunwall'],[-352,-565,20,56,'Stormback'],
  [-164,-770,20,62,'Nightfall'],[194,-885,30,68,'Cloudstep'],
  [-314,-965,22,72,'Glacier Spine']
].map(([x,z,w,h,name,d=110])=>{
  const edges=[0,2.6,5,7,w*.46,w*.62,w*.8,w]
  const columns=[...edges.slice(1).reverse().map(u=>-u),...edges]
  const rows=Array.from({length:d+1},(_,i)=>{
    const v=i*2-d,t=Math.abs(v)
    return columns.map(u=>{
      const a=Math.abs(u),side=Math.sign(u)
      if(t===d||a===w)return 0
      const climb=h*Math.min(1,(d-t)/(d-Math.min(5,d*.12)))
      if(a<=5)return climb
      const toe=Math.max(0,1-(u/w)**2-(v/d)**2)
      const tooth=.5+.5*Math.cos(v*.149+side*2+x*.07)
      const fold=.5+.5*Math.sin(v*.317+side+z)
      const spine=Math.max(0,1-Math.abs(a/w-.54)*2.55)
      return toe*(climb+spine*h*(.53+tooth*1.3+fold*.49))
    })
  })
  return {x,z,w,h,d,name,columns,rows}
})

import {SUMMIT} from './summit-site.js'
// The trail and plateau use the same cross-sections for drawing and movement.
export const skyTrail=Array.from({length:79},(_,i)=>{
  const t=i/78
  return {x:SUMMIT.x+15*Math.sin(3*Math.PI*t),z:-9-i,y:SUMMIT.h*t}
})
export const skyRows=Array.from({length:137},(_,i)=>{
  const z=-9-i,trail=skyTrail[Math.min(i,78)]
  const width=i<78?3.6:22, y=trail.y*Math.min(1,(145+z)/22)
  const side=k=>{
    const rim=trail.x+k*width,foot=SUMMIT.x+k*44
    return [0,.13,.39,.69,1].map((t,j)=>{
      const fold=Math.sin(i*.21+k*5+j)*.09+Math.cos(i*.52+j)*.035
      const lift=j===0?1:j===4?0:1-t+fold
      return [rim+(foot-rim)*t,y*lift,z]
    })
  }
  return [...side(-1).reverse(),...side(1)]
})
export function mountainHeight(x,z){
  if(Math.abs(x-SUMMIT.x)<44&&z< -9&&z> -145){
    const i=Math.floor(-9-z),t=-9-z-i
    const a=skyRows[i],b=skyRows[i+1]
    const cross=j=>a[j][0]*(1-t)+b[j][0]*t
    let j=0
    while(j<8&&cross(j+1)<x)j++
    const diagonal=a[j][0]*(1-t)+b[j+1][0]*t
    const y=a[j][1]*(1-t)+b[j+1][1]*t
    return x<diagonal?y+(x-diagonal)*(b[j+1][1]-b[j][1])/(b[j+1][0]-b[j][0]):
      y+(x-diagonal)*(a[j+1][1]-a[j][1])/(a[j+1][0]-a[j][0])
  }
  for(const m of highPasses){
    const u=x-m.x,v=z-m.z
    if(Math.abs(u)>=m.w||Math.abs(v)>=m.d)continue
    const j=Math.floor((v+m.d)/2),b=(v+m.d)/2-j
    let i=0
    while(m.columns[i+1]<u)i++
    const a=(u-m.columns[i])/(m.columns[i+1]-m.columns[i])
    const low=m.rows[j],high=m.rows[j+1]
    return a>b?(1-a)*low[i]+(a-b)*low[i+1]+b*high[i+1]:
      (1-b)*low[i]+(b-a)*high[i]+a*high[i+1]
  }
  return 0
}
