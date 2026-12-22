import {chromium} from 'playwright-core'
import {ITEMS} from './game.js'
import {itemArt} from './item-art.js'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
const samples=['toolBox','sickle','valePendant','titanNecklace','mountainNecklace','lifebinderNecklace','furyNecklace','Chipped uncut Ruby','Caldera strap','Air rune','Iron mail','Iron chain mail','Dragonsteel chest plate','Dragonsteel gloves','Dragonsteel long sword','Roast trout']
const original=JSON.stringify(ITEMS)
const art=Object.entries(ITEMS).map(([id,item])=>({id,name:item.name,svg:itemArt(item)}))
// Use real catalog instances so the name suffix and socket capacity follow game rules.
for(const id of ['shortBow5','bloodboundScythe']){
 const base=ITEMS[id]
 assert.equal(base.requirement.level>=99,id==='bloodboundScythe')
 for(const [grade,sockets] of [[1,''],[0,'~12~3'],[1,'~12~3']]){
  const item=ITEMS[id+'~'+grade+'~1~'+'a'.repeat(32)+sockets]
  assert.equal(item?.baseId,id)
  assert.notEqual(item.name,base.name)
  const originalName=item.name
  assert.equal(itemArt(item),itemArt(base),originalName)
  assert.equal(item.name,originalName)
 }
}
console.log('Six upgraded weapon icon checks passed')
assert.equal(JSON.stringify(ITEMS),original)
const sheet=samples.map(s=>art.find(a=>a.id===s||a.name===s))
console.log('Missing samples',samples.filter((s,i)=>!sheet[i]))
assert(sheet.every(Boolean))
let groups=new Map()
for(const a of art){const group=groups.get(a.svg)??[];group.push(a.name);groups.set(a.svg,group)}
console.log(art.length,groups.size,[...groups.values()].sort((a,b)=>b.length-a.length).slice(0,7).map(a=>a.length+' '+a.slice(0,3).join(',')).join(' | '))
if(process.argv.includes('--no-render')){
 assert.deepEqual(art.filter(({svg})=>!svg.includes('<path')||/undefined|NaN/.test(svg)).map(a=>a.id),[])
}else await checkSheet()

async function checkSheet(){
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true})
try{
 const p=await browser.newPage({viewport:{width:1100,height:680}})
 const invalid=await p.evaluate(arr=>arr.filter(({svg})=>{const xml=new DOMParser().parseFromString(svg,'image/svg+xml');return xml.querySelector('parsererror')||!xml.querySelector('path')||/undefined|NaN/.test(svg)}).map(a=>a.id),art)
 assert.deepEqual(invalid,[])
 await p.setContent('<style>body{background:#121b2a;color:#ebe5d7;font:16px system-ui;display:grid;grid-template-columns:repeat(4,1fr);gap:10px}article{padding:18px 10px;background:#1f3043;border-radius:8px}svg{margin-right:8px}h3{font-size:16px;font-weight:500}</style>'+sheet.map(a=>'<article>'+[16,24,32,48,64].map(n=>a.svg.replace('<svg ','<svg width="'+n+'" height="'+n+'" ')).join('')+'<h3>'+a.name+'</h3></article>').join(''))
 await p.screenshot({path:'../audit/items.jpg',quality:94})
}finally{await browser.close()}
}
