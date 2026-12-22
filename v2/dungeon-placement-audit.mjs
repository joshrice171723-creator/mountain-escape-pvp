// Run from v2 against the proposal used to author dungeon-cards.js.
// This command uses isolated in-memory runs. It never loads a saved world.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {Realm} from './realm.js'
import cards from './dungeon-cards.js'
import {DUNGEONS,dungeonWalkable,dungeonFloor,dungeonLine} from './dungeons.js'
import {gridSweep,gridSize} from './navigation.js'
import {vaultRooms} from './ashen-hall/layout.js'
import {combatDistance,shotClear} from './combat-grid.js'

const realm=new Realm()
const proposal=JSON.parse(readFileSync(process.argv[2]??'../plan/M12N/Builder-data.json','utf8'))
const index=new Map(cards.map(c=>[c.encounterId,c]))
const mapped=proposal.slice(0,19).flatMap(d=>d.groups.map(g=>[d.name,g]))
const faults=[],floors=[]
const row=(a,b,c)=>a.x+c.x===2*b.x&&a.z+c.z===2*b.z&&Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))<=4
function triples(points){
  const rows=[]
  for(let i=0;i<points.length;i++)for(let j=0;j<points.length;j++)for(let k=i+1;k<points.length;k++)
    if(i!==j&&j!==k&&row(points[i],points[j],points[k]))rows.push([points[i].slot,points[j].slot,points[k].slot])
  return rows
}
const area=(t,x,z)=>Math.abs(x-t.x)<=t.w/2&&Math.abs(z-t.z)<=t.d/2
function samples(a){
  const radius=Math.max(2,(gridSize(a)+1)/2),out=[]
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++)
    if(!dungeonWalkable(a.x+i,a.z+j))out.push([i,j])
  return out
}
const directions=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]
function testSlot(d,a,active,planned,reset){
  const {slot,x,z,encounterId}=a,width=gridSize(a)
  const moves=directions.filter(([i,j])=>gridSweep(a,x,z,x+i,z+j)&&gridSweep(a,x+i,z+j,x,z))
  const edge=samples(a)
  const legal=dungeonFloor(x,z)===a.floor&&gridSweep(a,x,z,x,z)
  const crowded=active.some(b=>b!==a&&combatDistance(a,b)<1)
  const gate=d.gates.find(p=>p.floor===a.floor&&Math.max(Math.abs(p.x-x),Math.abs(p.z-z))<(width+1)/2)
  const p=index.get(encounterId).pts[slot-1],source=planned?.pts[slot-1]
  const revised=!!source&&(source[0]!==p[0]||source[1]!==p[1])
  const note=gate?.site==='M3'?'The Magistrate stands at the center of its vent trigger.':
    encounterId==='M12S-1-G1'&&slot===9?'The lead coal mite faces the rail. Seven directions and the patrol exit stay clear.':null
  const ok=legal&&!edge.length&&!crowded&&reset&&(!gate||gate.site==='M3')&&(moves.length===8||moves.length===7&&note)
  if(!ok)faults.push({encounterId,slot,x,z,edge,legal,crowded,reset,moves:moves.length,gate:gate?.name})
  return {slot,x,z,width,source,authored:p,revised,motion:!!a.card.motion,legal,edge,crowded,reset,turns:moves.length,note}
}
for(const d of DUNGEONS){
  const make=key=>{
    const r=realm.dungeons.createRun(d,null,new Set(),key+d.index)
    if(d.index===7){r.spawnAlarm();r.spawnAlarm()}
    return r
  }
  const r=make('audit'),copy=make('repeat'),actors=r.monsters
  for(const a of actors){a.x+=1;a.z-=1;a.hp=1}
  r.resetEncounters()
  const reset=new Map(actors.map((a,i)=>{
    const b=copy.monsters[i]
    return [a,a.hp===a.maxHp&&a.x===a.home.x&&a.z===a.home.z&&a.x===b.x&&a.z===b.z]
  }))
  for(const floor of [...new Set(d.tiles.map(t=>t.floor))].sort()){
    const active=actors.filter(a=>a.floor===floor)
    const groups=Array.from(new Set(active.map(a=>a.encounterId)),id=>{
      const group=active.filter(a=>a.encounterId===id),code=id.split('-').at(-1)
      const planned=mapped.find(([name,g])=>name===d.name+' · F'+floor&&g.id===code)?.[1]
      const positions=group.map(a=>testSlot(d,a,active,planned,reset.get(a)))
      const rows=triples(positions)
      if(rows.length||!planned)faults.push({id,rows,source:!!planned})
      return {id,name:group[0].name,positions,rows}
    })
    const rooms=d.index===7?vaultRooms:d.deckTiles.filter(t=>t.floor===floor&&t.w>=24&&t.d>=24)
    const center=rooms.map(t=>{
      const pts=active.filter(a=>area(t,a.x,a.z))
      const middle=pts.filter(a=>area({...t,w:t.w/2,d:t.d/2},a.x,a.z))
      const result={x:t.x,z:t.z,w:t.w,d:t.d,name:t.key,groups:[...new Set(pts.map(a=>a.encounterId))],actors:pts.length,middle:middle.length}
      if(t.key==='seal'){
        result.purpose='Seal Observatory. Keep the alternating beam lane and dial approach free of permanent homes.'
        result.beams=[[8116.5,-217.5,8128.5,-217.5],[8122.5,-225.5,8122.5,-213.5]].map(([x,z,u,v])=>
          ({x,z,u,v,open:dungeonLine(x,z,u,v)&&shotClear({x,z},{x:u,z:v})}))
        if(middle.length||result.beams.some(p=>!p.open))faults.push(result)
      }else if(pts.length&&!middle.length)faults.push(result)
      return result
    })
    const positions=groups.flatMap(g=>g.positions)
    const summary={groups:groups.length,actors:positions.length,revised:positions.filter(p=>p.revised).length,
      rows:groups.flatMap(g=>g.rows).length,edge:positions.filter(p=>p.edge.length).length,
      reset:positions.filter(p=>p.reset).length,turns8:positions.filter(p=>p.turns===8).length,
      center:d.index===7?'Protected S center and both beam axes checked':'Occupied chamber centers sampled'}
    floors.push({index:d.index,dungeon:d.name,floor,summary,groups,center})
  }
}
const totals={floors:floors.length}
for(const key of ['groups','actors','revised','rows','edge','reset','turns8'])totals[key]=floors.reduce((n,f)=>n+f.summary[key],0)
if(totals.actors!==780||totals.floors!==19)faults.push(totals)
mkdirSync('../audit',{recursive:true})
writeFileSync(process.argv[3]??'../audit/dungeon-placement.json',JSON.stringify({
  scope:'Runtime placement checks 1–3. Independent room views, attack animations, patrol cycles and pull evidence are separate.',
  totals,faults,floors},null,2))
console.log(totals,'faults',faults.length,faults.slice(0,3))
if(faults.length)process.exitCode=1
