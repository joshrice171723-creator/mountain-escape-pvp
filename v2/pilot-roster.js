import data from './pilot-data.json' with {type:'json'}

const district=data.districts[5]
const [west,north,east,south]=district.bounds_XZ
const homes=district.survey.spawns
const byHome=new Map(homes.map(h=>[h.x+','+h.z,h]))
export function pilotResident({x,z}){
  if(x<west||x>east||z<north||z>=south)return
  return byHome.get(x+','+z)
}

// Reuse the existing camp indices. Do not append camps, shift boss IDs or edit saved actors.
// Preserve the three original fighters and promote two beast slots to the additional roles.
export function applyPilotRoster(camps,starterStart){
  const available=[]
  for(let i=starterStart;i<camps.length;i++){
    const [,x,z,,,,species]=camps[i]
    if(x>=west&&x<=east&&z>=north&&z<south&&species!=='wyrm')available.push(i)
  }
  if(available.length!==homes.length||byHome.size!==homes.length)
    throw Error('Widow Glen roster does not match the surveyed homes')
  if(available.every(i=>camps[i][7]))return
  const fighters=homes.filter(h=>h.type==='rival')
  const beasts=homes.filter(h=>h.type==='regular')
  const original=available.map(i=>[i,camps[i]])
  const assignments=[]
  function assign(i,h){
    const [, , ,rank,style,skull,species]=camps[i]
    const rival=h.type==='rival'
    const stance=rival?(species?i%3:style):0
    assignments.push([i,[h.name,h.x,h.z,rank,stance,rival?(species?1:skull):0,rival?undefined:'wolf',h.id]])
    available.splice(available.indexOf(i),1)
  }
  const distance=(i,h)=>Math.hypot(camps[i][1]-h.x,camps[i][2]-h.z)
  for(const i of available.filter(i=>!camps[i][6])){
    fighters.sort((a,b)=>distance(i,a)-distance(i,b))
    assign(i,fighters.shift())
  }
  for(const h of [...fighters,...beasts]){
    available.sort((i,j)=>distance(i,h)-distance(j,h))
    assign(available[0],h)
  }
  for(const [i,row] of assignments)camps[i]=row
  return original
}
