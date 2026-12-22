import {readFileSync as read,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
const json=f=>JSON.parse(read(f+'.json')),audit=f=>json('../audit/'+f)
const pages=audit('Builder-current'),poses=audit('dungeon-poses'),parity=audit('dungeon-parity'),geometry=audit('dungeon-placement'),patrols=json('dungeon-patrol-results'),cover=audit('cover/evidence')
const mp=json('mine-placement'),mv=json('../mine-inspection/mine-views'),mr=audit('mine-parity'),mc=audit('mine-cover')
const ore=audit('mine-geometry')
const row=(name,value)=>'<p><b>'+name+'</b> '+value+'</p>'
const details=(name,obj)=>'<details><summary>'+name+'</summary><pre>'+JSON.stringify(obj,null,1)+'</pre></details>'
const areas=[]
for(const [i,p] of pages.entries()){
 const mine=p.mine,id=p.key,mode=i%2
 const group=p.groups[0],label=group.card+' · '+group.pts[0].join(', ')
 let cells=[],files=[],evidence={}
 if(mine){
   const m=mp.find(x=>x.id===id),r=mr.mines.find(x=>x.id===id),c=mc.filter(x=>x.id.startsWith(id))
   assert.equal(r.footClearance,m.groups.flatMap(g=>g[1]).length)
   assert(c.length&&c.every(e=>Object.values(e.checks).every(Boolean)))
   files=mv.images.filter(x=>x.rows?.some?.(j=>j.zone===id)||x.file.includes(id)).map(x=>'../mine-inspection/'+x.file)
   cells=[r.footClearance+' homes checked before and after respawn in both modes',m.chambers.length+' chamber centers checked',r.footClearance+' footprints checked, '+m.guarded.length+' defended veins',m.wanderer+' · '+m.route.join(' to ')+' · reset in '+m.modes.solo.resetTicks+'/'+m.modes.realm.resetTicks+' ticks',c.length+' rail, sight and flank tests passed']
   evidence={oreContacts:ore.active?.contacts?.filter(x=>x.id?.includes(id)),chambers:m.chambers,patrol:m.modes,guarded:m.guarded,cover:c,groups:m.groups}
 }else{
   const match=r=>r.dungeon===p.name.split(' · ')[0]&&r.floor===groupFloor()
   function groupFloor(){return Number(group.card.split('-')[1])}
   const geo=geometry.floors.find(match),d=parity.floors.find(match),paths=patrols.find(match),barriers=cover.find(match)
   const pose=poses.floors.find(x=>x.index===geo.index&&x.floor===geo.floor)
   const s=geo.summary,u=paths.modes.realm
   files=[d.visual]
   cells=[s.rows+' even rows · '+s.reset+' resets',s.center,s.edge+' edge flags · '+pose.modes.Solo.contacts+' actor contacts in Solo',u.routes.length+' patrols · pull '+u.pull.id+' · '+u.pull.resetTicks+' ticks to reset · sampled wall contacts '+poses.totals.wallHits+' across 19 floors',barriers.existing+' prior fixtures · '+barriers.rooms.length+' rooms reviewed · ranged contact '+d.shot.id]
   evidence={homes:geo.groups,centers:geo.center,turns:s,shot:d.shot,combat:d.combat,patrols:paths.modes,cover:barriers}
 }
 areas.push('<section><h2>'+p.name+'</h2><small>'+label+'</small>'+cells.map((c,j)=>row(['1 · Formations','2 · Centers','3 · Footprints','4 · Patrols','5 · Cover'][j],c)).join('')+
 files.map(f=>'<a href="'+f+'">'+f.split('/').pop()+'</a>').join(' ') +details('IDs, coordinates and test results',evidence)+'</section>')
}
write('../audit/Review.html','<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Mountain Escape · Private review</title><style>body{background:#101625;color:#e2e9ed;max-width:1000px;margin:auto;padding:24px;font:16px/1.5 system-ui}h1,h2,b{color:#efc985}a,summary{color:#9addff;cursor:pointer}section{border-top:1px solid #506381;padding:14px 0}pre{max-height:50vh;overflow:auto}a{display:inline-block;padding:4px}</style><h1>Mountain Escape PvP · V.60</h1><a href="Builder-current.html">Open encounter map</a> <a href="final/index.html">Appearance catalog</a> <a href="dungeon-verdict.json">Dungeon checks</a> <a href="mine-geometry.json">Mine clearance</a> <a href="../outputs/Riftmarch-Loot.html">Loot guide</a> <a href="../outputs/Solo.html">Solo</a><p>Private construction checks. Each floor remains open until the five checks, visual grading and both-mode review pass. The captures use isolated Solo and Realm fixtures. Each mine contact sheet lists the four zones from W to Z. The two Vault alarm slots are conditional.</p>'+areas.join(''))
console.log(areas.length,'review sections')
