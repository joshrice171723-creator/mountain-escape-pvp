import {Realm} from './realm.js'
import {pilotTrees,shortcuts} from './pilot-ground.js'
import {elevation} from './passes.js'
import {region,walkable,WILD_DEPTH} from './navigation.js'
import {RIFTS,SITES,riverX} from './geography.js'
import {ICE_WALL_Z,ICE_GATES} from './ice-gates.js'
import {fishingSpots} from './fishing-spots.js'
import {miningNodes,miningForges} from './mining.js'
import {SHOP_SITES} from './shop-sites.js'
import {copyFile} from 'node:fs/promises'
import {readFile,writeFile} from 'node:fs/promises'
const out=process.env.RIFT_TEST_OUTPUT
const realm=new Realm(null,()=>false,{encounters:true})
const marks=[],heights=[],colors=[],access=[]
const add=(group,name,x,z)=>{if(Math.abs(x)<=425&&z>=-WILD_DEPTH&&z<=72)marks.push([group,name,x,z,elevation(x,z)])}
for(const a of realm.sim.rivals)if(a.species&&!a.dormant)add(a.boss||a.dragonType?'Bosses':a.eliteTier?'Elites':'Enemies',a.name+' · Lv '+a.level,a.home.x,a.home.z)
for(const [x,z,n] of RIFTS)add('Portals',n,x,z)
for(const [x,z,n] of SITES)add('Sites',n,x,z)
for(const a of shortcuts){const [x,z]=a.travel_XZY[0];add('Agility',a.name+' · Lv '+a.level,x,z)}
for(const a of fishingSpots)add('Fishing',a.name+' · Lv '+a.level,a.x,a.z)
for(const a of [...miningNodes,...miningForges])add('Mining',a.name+(a.level?' · Lv '+a.level:''),a.x,a.z)
for(const a of SHOP_SITES)add('Town',a.name+' · '+a.shopLabel,a.cx,a.cz)
for(const a of pilotTrees)add('Trees',a.biome+' tree',a.x,a.z)
for(const [n,x,z] of [['Iron sluice',9.86,0],['North gate',0,0],['Fountain',0,20],['Exchange',-50,15],['Duel approach',0,71],['East gatehouse',105,19]])add('Town',n,x,z)
for(const x of ICE_GATES)add('Sites','Ice gate',x,ICE_WALL_Z)
const palette={scrub:0x998358,clay:0xb56343,pine:0x3a6960,moor:0x77587e,frost:0xb4d6ef,fire:0x923c28}
for(let z=-WILD_DEPTH;z<=72;z+=4)for(let x=-425;x<=425;x+=5){
 const y=elevation(x,z)
 heights.push(Math.round(y*10)/10);access.push(+walkable(x,z))
 colors.push(z>0?0x9e937c:palette[region(x,z)]??0x786757)
}
const data={marks,heights,colors,access,depth:WILD_DEPTH,wall:ICE_WALL_Z,river:Array.from({length:WILD_DEPTH+15},(_,i)=>[riverX(i-WILD_DEPTH),i-WILD_DEPTH])}
if(!marks.every(m=>m.slice(2).every(Number.isFinite)))throw Error('Bad map coordinates')
const theme='<meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#0c1420;color:#e8edf3;font:16px/1.5 system-ui}a,h1,h2,b{color:#ffd892}a{margin-right:16px}main{max-width:940px;padding:24px;margin:auto}section{border-top:1px solid #485269;padding:12px 0}nav{padding:10px;background:#142335}button,select,input{background:#172b41;color:white;border:1px solid #827054;padding:7px;border-radius:5px;max-width:100%}summary,button{cursor:pointer}summary{color:#ffdc9d;padding:7px}canvas{display:block;width:100%;height:100%;touch-action:none}aside{position:fixed;left:10px;top:10px;background:#101b2af0;padding:12px;width:min(300px,94vw);max-height:58vh;overflow:auto;border:1px solid #75674e;border-radius:10px}output{position:fixed;bottom:0;left:0;background:#0d1625ed;padding:9px;width:100%}label{display:inline-block;margin:4px;font-size:14px}</style>'
const nav='<nav><a href="/welcome">Home</a><a href="/atlas">3D map</a><a href="/loot#item">Items</a><a href="/loot#monster">Drop rates</a><a href="/plan">Build plan</a></nav>'
await copyFile('../../../ex/outputs/Wilderness-Atlas.html',out+'/Atlas.html')
const milestones=JSON.parse(await readFile('../../../ex/outputs/Milestones.json','utf8'))
const counts=Object.entries(marks.reduce((t,[g])=>(t[g]=(t[g]||0)+1,t),{})).map(([g,n])=>g+' '+n).join(' · ')
const brief=`<section><h2>World and travel</h2><p>The Wilderness spans 850 × ${WILD_DEPTH} units. The ice wall runs at Z ${ICE_WALL_Z}. Fight the binders, defeat Vesper and cross the guarded corridor. Icefall lies in the east. Ashfall marks the volcanic frontier. Both dungeon interiors remain pending.</p><p>Use mountain terraces, gliders and Agility to escape pursuit. Every pursuer needs the route level. Frostgate snow shelf was removed. Keep shortcuts that grant access, provide a real escape or save at least two seconds against an unobstructed route.</p><p>${counts}</p></section><section><h2>Alderwatch and combat</h2><p>The east town boundary moved from X 136 to 108. The river enters through a barred sluice and passes below the plaza before the fountain. The castle houses the dueling courts. Review Dwarf and Human equipment together in the arena.</p><p>Enemies grow stronger with depth. Silver and Gold elites add warned attacks. Compare level ranges and combat statistics in the review arena. Standard gear rolls are 25%, loot camps 31.25% and prize camps about 55.56%. Bosses and special encounters have separate rules.</p></section><section><h2>Training and equipment</h2><p>Gather wood, ore and fish from shared resources. Combine Firemaking, Cooking, Smithing and Fletching to prepare for longer trips. Fishing can attract predators. The wiki lists skill unlocks and recipes. The detailed loot guide covers regular monster rolls and excludes separate event rewards.</p></section><section><h2>Remaining field work</h2><p>Review terrain and castle clipping, camera angles, shortcut value and crowded spawn areas. Test phone layouts, combat balance and frame times. Full performance trials remain deferred. Original milestone briefs below describe design targets, not completion status.</p></section>`
await writeFile(out+'/Plan.html',theme+'<title>Mountain Escape PvP · Build plan</title><main>'+nav+'<h1>Mountain Escape PvP</h1><b>Field guide and build plan</b>'+brief+milestones.filter(m=>!['M00','M13','M14'].includes(m.id)).map(m=>'<details><summary>'+m.id+' · '+m.title+'</summary><ul>'+m.build.filter(t=>!/private|owner|credential|cloud|server|checkpoint|localhost|account|password|token|\.json|\.py|\.html/i.test(t)).map(t=>'<li>'+t.replaceAll('<','&lt;')+'</li>').join('')+'</ul></details>').join('')+'</main>')
console.log(counts)
