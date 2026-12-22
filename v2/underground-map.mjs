import {dungeonPoint,minePoint} from './underground-map-patrol.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import cards from './dungeon-cards.js'
import {mineZones} from './mine-cards.js'
import {packCover} from './room-cover.js'
import {stands} from './mine-stands.mjs'
const base='../plan/M12N/Builder'
const pages=JSON.parse(readFileSync(base+'-data.json'))
const current=new Map([...cards,...mineZones.flatMap(z=>z.groups)].map(c=>[c.encounterId??c.card,c]))
const patrols=JSON.parse(readFileSync('dungeon-patrol-results.json')).flatMap(r=>r.modes.realm.routes)
let actors=0,guarded=0
for(const page of pages){
  if(page.vault)page.key="M12M"
  for(const [i,g] of page.groups.entries()){
    const id=page.key+'-'+(page.name.split(' · F')[1]||1)+'-G'+(i+1)
    const c=current.get(id)
    assert(c&&g.name===c.name,id+' '+g.name+' '+c?.name)
    g.card=id
    if(!page.mine)g.patrols=patrols.filter(r=>r.id.startsWith(id+'-'))
    actors+=c.pts.length
    for(const key of ['pts','route','period','offset','rail','screen','pull','detect','range','style'])if(c[key]!=null)g[key]=c[key]
    if(page.mine&&c.route){g.slot=1;g.wanderer=!!c.wanderer}
    if(page.mine&&!c.route){delete g.route;delete g.period}
    if(!page.mine)page.pack=packCover(c.index).filter(p=>p.floor===c.floor)
  }
  for(const n of page.nodes||[]){
    const [,at,stand,exit]=stands.find(s=>s[0]===n.id)
    assert.deepEqual(n.at,at);assert.deepEqual(n.stand,stand);assert.equal(exit,n.exit)
    n.guards=page.groups.filter(g=>g.pts.some(([x,z])=>Math.max(Math.abs(at[0]-x),Math.abs(at[1]-z))<=3)).map(g=>g.id)
    if(n.guards.length)guarded++
  }
}
assert.equal(actors,1336);assert.equal(guarded,56)
const html=readFileSync(base+'.html','utf8'),old=JSON.stringify(JSON.parse(readFileSync(base+'-data.json')))
const start=html.indexOf('const pages=')+12
let pos=start,depth=0,quoted=false
for(;pos<html.length;pos++){
 const ch=html[pos]
 if(ch==='"')quoted=!quoted
 else if(quoted&&ch==='\\')pos++
 else if(!quoted&&ch==='[')depth++
 else if(!quoted&&ch===']'&&!--depth)break
}
assert.equal(JSON.stringify(JSON.parse(html.slice(start,pos+1))),old)
const body=html.slice(0,start)+JSON.stringify(pages)+html.slice(pos+1)
const maxTick=Math.max(...patrols.map(r=>r.repeat))
const playback=body.replace('id="tick" min="0" max="120"','id="tick" min="0" max="'+maxTick+'"')
  .replace(/if\(g.card&&g.route\).*/m,`${dungeonPoint}
${minePoint}
if(g.patrols)for(const r of g.patrols){
 s+=line(r.path,'#cb95ff')+dot(dungeonPoint(r,tick),1.3*k,'#efa3ff',r.id+' · '+r.period+' ticks')
}
if(!g.patrols&&g.route&&g.period)s+=dot(minePoint(g,tick),1.3*k,'#efa3ff','Patrol slot '+g.slot)`)
assert(playback.includes('dot(dungeonPoint(r,tick)'))
writeFileSync('../audit/Builder-current.html',playback.replace('if(zoom&&g.card)','if(zoom&&g.card&&g.type)').replace('if(g.route)s+=line','if(!g.patrols&&g.route)s+=line').replace("(g.card?","(g.card&&g.clock?").replace("+'<small>'+p.name","+(p.vault?'<b>'+g.card+' · Ashen Vault</b>':'')+'<small>'+p.name").replaceAll('href="../','href="../plan/').replace('href="index.html"','href="../plan/M12N/index.html"').replace('href="Builder-data.json"','href="Builder-current.json"').replace('href="Encounters.csv"','href="../plan/M12N/Encounters.csv"').replace('for(let v of p.stations','for(let t of p.pack||[])s+=box([t.x,t.z,t.w,t.d],t.kind==="Screen"?"#f5935a":"#ffedc0")\nfor(let v of p.stations').replace('Outside mapped detection at stand','No home within three tiles of deposit').replace('Guarded by ','Homes within three tiles · ').replace('<h1>','<h1>Private build · '))
writeFileSync('../audit/Builder-current.json',JSON.stringify(pages))
console.log({pages:pages.length,actors,guarded})
