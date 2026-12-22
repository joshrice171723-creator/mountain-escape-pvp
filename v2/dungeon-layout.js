import {packCover} from './room-cover.js'
import {floorFixtures,vaultSites} from './dungeon-placements.js'

// A physical opening in every overlapping rectangle keeps direct pursuit,
// click routing, grid motion and projectile clipping on the same boundaries.
function subtract(tiles,obstacle){
  const {x,z,w,d,floor}=obstacle
  for(let i=tiles.length-1;i>=0;i--){
    const t=tiles[i]
    if(t.floor!==floor)continue
    const l=t.x-t.w/2,r=t.x+t.w/2,n=t.z-t.d/2,s=t.z+t.d/2
    const a=Math.max(l,x-w/2),b=Math.min(r,x+w/2)
    const c=Math.max(n,z-d/2),e=Math.min(s,z+d/2)
    if(a>=b||c>=e)continue
    tiles.splice(i,1)
    if(c>n)tiles.push({...t,z:(n+c)/2,d:c-n})
    if(e<s)tiles.push({...t,z:(s+e)/2,d:s-e})
    if(a>l)tiles.push({...t,x:(l+a)/2,z:(c+e)/2,w:a-l,d:e-c})
    if(b<r)tiles.push({...t,x:(r+b)/2,z:(c+e)/2,w:r-b,d:e-c})
  }
}
const shortcuts=[
  [1,'Crystal jump',22,5061,-145,5105,-232],
  [1,'Flue traverse',36,5476,-256,5653,-258],
  [1,'Root crawl',12,5966,-197,5872,-258],
  [1,'Sluice vault',18,6348,-279,6258,-236],
  [2,'Chain swing',29,6705,-630,6755,-663],
  [2,'Ice traverse',76,7099,-715,7206,-715],
  null,null,
  [2,'Basalt leap',89,8287,-715,8414,-717]
]
export function furnishLayout(index,tiles,points,gates,gate){
  const cover=packCover(index),floors=floorFixtures.filter(f=>f.index===index)
  const objective=(id,name,x,z,floor,to={x,z})=>{
    gate('objective','rift-'+index+'-'+id,name,{x,z,floor},to)
    return gates.at(-1)
  }
  for(const {floor,objectives,rails,stations} of floors){
    for(const [i,[x,z,name]] of objectives.entries())objective('training-'+i,name,x,z,floor)
    for(const [x,z,w,d] of rails)cover.push({floor,x,z,w,d,kind:'Rail'})
    const old=points.filter(p=>p.kind==='Cover / station'&&p.floor===floor)
    for(const [i,[x,z,kind]] of stations.entries()){
      if(old[i])Object.assign(old[i],{x,z,label:kind})
      if(index===6&&floor===3&&kind==='Pillar'){
        const p=objective('rope-'+i,'Remote bell rope',x+(x<7550?3:-3),z,floor)
        p.rope=i
      }
      if(kind==='Valve'||kind==='Anchor'){
        const side=i?'East':'West'
        objective('station-'+floor+'-'+i,side+' '+kind.toLowerCase(),x,z,floor)
      }else{
        const w=kind==='Corner'?1:3
        cover.push({floor,x,z,w,d:w,kind})
      }
    }
  }
  if(shortcuts[index]){
    const [floor,name,requiredAgility,x,z,u,v]=shortcuts[index]
    objective('shortcut-a',name,x,z,floor,{x:u,z:v}).requiredAgility=requiredAgility
    objective('shortcut-b',name,u,v,floor,{x,z}).requiredAgility=requiredAgility
  }
  if(index===7){
    // One closed panel separates a run's secret annex from the public route.
    // Transit through the panel checks the current party's index switch.
    tiles.push({floor:1,vault:true,x:7990.5,z:-341,w:2,d:10},
      {floor:1,vault:true,x:7990.5,z:-352.5,w:3,d:11},
      {floor:1,vault:true,x:7990,z:-364,w:16,d:12})
    for(const [site,name,x,z] of vaultSites){
      const to=site==='Ab'?{x:7990.5,z:-348.5}:undefined
      objective('site-'+site,name,x,z,1,to).site=site
    }
    objective('site-return','Archive return',7990.5,-348.5,1,{x:7990.5,z:-345.5}).site='return'
  }
  // Some planned screens straddle the old curb. Extend the footing so
  // the complete obstacle and both flanks stay inside the new perimeter.
  for(const {floor,x,z,w,d,roomCover} of cover)if(!roomCover&&w===3&&d===3)
    tiles.push({floor,x,z,w:7,d:7})
  const deckTiles=tiles.slice()
  for(const fixture of cover)subtract(tiles,fixture)
  return {cover,deckTiles,floors}
}
