import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import {crc32,deflateSync} from 'node:zlib'
import * as T from 'three'
import {Game,ITEMS,SPELLS} from './game.js'
import {undergroundGuide} from './underground-guide.js'
import {monsterDrops,gearPoolSizes} from './drops.js'
import * as habitats from './habitats.js'
const {huntingArea,HABITATS,spiderType}=habitats
import {depthStep,zoneLevel} from './pvp-zones.js'
import {region,LANDMARKS} from './navigation.js'
import {instanceAt,GATES} from './instances.js'
import {tradePrice} from './market.js'
import {itemArt} from './item-art.js'
import {icon} from './icons.js'
import {makeMonster} from './monsters.js'
import {makeMoonclaw} from './moonclaw-art.js'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const modules=existsSync('node_modules/@fontsource')?'node_modules':'../node_modules'
const output=process.env.RIFT_TEST_OUTPUT||(modules==='node_modules'?'../outputs':'../../outputs')
const game=new Game({server:true}),items={},monsters={},icons={},art={}
const shop=(x,z)=>{
  Object.assign(game.hero,{x,z})
  return new Set(game.shopItems)
}
const town=new Map()
for(const a of game.townMerchants){
  for(const id of shop(a.x,a.z))town.set(id,a.name+' · '+a.shopLabel)
}
assert(game.claimKit())
const kit=[...game.bag,...Object.values(game.equipped)]
const mine=shop(game.mineMerchant.x,game.mineMerchant.z)
const traveler=[]
for(let depth=1;depth<=9;depth++){
  const z=9-depth*10
  Object.assign(game.travelers[0],{x:0,z})
  traveler.push(shop(0,z))
}
for(const [id,it] of Object.entries(ITEMS)){
  const stock=traveler.findIndex(list=>list.has(id))
  const iconKey='item/'+id
  icons[iconKey]=itemArt(it)
  assert(icons[iconKey],id)
  items[id]={...it,id,icon:iconKey,kit:kit.filter(k=>k===id).length,shop:town.get(id),mine:mine.has(id),
    trader:stock<0?null:zoneLevel('wild',-Math.max(1,stock*10)),sell:tradePrice('sell',id,1),resale:tradePrice('buyResale',id,1)}
}
for(const key of new Set(['bag','skull','spells','loot','gold','map','sword','shield','heart','xp','scroll','attack','shop','staff'])){
  icons[key]=icon(key)
  assert(icons[key],key)
}

// Split each probability interval at the actual game thresholds. There are
// equal slices for every item in all material pools.
// Combining equal outcomes also handles the two bands that overlap at rank 1.
const code=monsterDrops.toString()
const thresholds=[0,...Array.from(code.matchAll(/roll\s*<\s*([.\d]+)/g),m=>Number(m[1])),1].sort((a,b)=>a-b)
const split=Number(code.match(/random\(\)\s*<\s*([.\d]+)/)?.[1])
const gcd=(a,b)=>b?gcd(b,a%b):a
const bins=gearPoolSizes.reduce((a,b)=>a*b/gcd(a,b)),den=10000*bins*72
assert.deepEqual(thresholds,[0,.0025,.005,.03,.1,.25,1])
assert.equal(split,.65)
function loot(a){
  function run(s,r,c){
    const seq=[s,r,c],meta={}
    const ids=monsterDrops(a,()=>seq.shift(),meta)
    assert.equal(ids[0],'bones')
    return {ids,meta}
  }
  const rows={}
  const add=(id,qty,rarity,weight)=>{
    assert(items[id],id)
    const row=rows[id]??={id,qty,weight:0,bands:{}}
    assert.equal(row.qty,qty)
    row.weight+=weight
    row.bands[rarity]=(row.bands[rarity]||0)+weight
  }
  const stacks=[0,.999].map(s=>Object.groupBy(run(s,.99,0).ids,id=>id))
  for(const id of new Set(stacks.flatMap(Object.keys))){
    const [left,right]=stacks.map(stack=>stack[id]?.length||0)
    if(left&&right){
      const qty=left===right?left:left+' ('+Math.round(split*100)+'%) or '+right+' ('+Math.round((1-split)*100)+'%)'
      add(id,qty,'Guaranteed',den)
    }else add(id,left||right,'Supply',Math.round(den*(left?split:1-split)))
  }
  if(a.boss||a.density?.iceSpider)return Object.values(rows)
  const scale=a.density?.kind==='prize'?.45:a.density?.kind==='loot'?.8:1
  const baseWeight=Object.values(rows).reduce((n,r)=>n+r.weight,0)
  for(let i=1;i<thresholds.length;i++){
    const start=thresholds[i-1],end=thresholds[i],roll=(start+end)/2/scale
    const outcomes=new Set()
    const count=run(0,roll,0).meta.poolSize||1
    for(let k=0;k<count;k++){
      const {meta:{rarity,gear}}=run(0,roll,(k+.5)/count)
      if(gear){add(gear,1,rarity,Math.round((end-start)*10000)*(bins/count)*72/scale);outcomes.add(gear)}
    }
    assert([0,1,...gearPoolSizes].includes(outcomes.size))
  }
  const result=Object.values(rows).sort((a,b)=>b.weight-a.weight||items[a.id].name.localeCompare(items[b.id].name))
  assert.equal(result.reduce((n,r)=>n+r.weight,0),baseWeight+den*.25/scale)
  return result
}
const {Realm}=await import('./realm.js')
const beasts=new Realm(null,()=>false,{encounters:true}).sim.rivals.filter(a=>a.species&&!a.dormant&&!a.mineSlot)
for(const a of beasts){
  const {x,z}=a.home,area=instanceAt(x),portraitKey=[a.species,a.dragonType,a.form,a.biome,a.boss].join(':')
  const id=[area,a.density?.kind,a.density?.iceSpider,a.species,a.rank,a.level,a.maxHp,a.boss||a.dragonType||a.form||'base',a.biome||'plain',a.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')].join('-')
  if(!monsters[id]){
    const before=game.gold
    const m=monsters[id]={id,name:a.name+(['prize','loot'].includes(a.density?.kind)?' · '+a.density.kind:''),species:a.species,portraitKey,form:a.form||a.species,
      spider:a.form==='spider'?spiderType(a.biome):undefined,biome:a.biome,encounter:a.boss||a.dragonType,area,rank:a.rank,hp:a.maxHp,
      armour:a.defence,power:a.gearPower,style:a.style,spots:[],drops:loot(a)}
    // Award a kill in this isolated fixture to read the actual bounty and timer.
    const fallen=structuredClone(a)
    game.die(fallen,game.hero)
    m.gold=game.gold-before
    m.seconds=fallen.wait
  }
  const m=monsters[id]
  assert.equal(m.hp,a.maxHp)
  const nearest=area==='wild'?[...LANDMARKS].sort((u,v)=>Math.hypot(u[0]-x,u[1]-z)-Math.hypot(v[0]-x,v[1]-z))[0]:null
  const landmark=nearest&&Math.hypot(nearest[0]-x,nearest[1]-z)<14?nearest[2]:null
  const sector=area==='wild'&&z<0?huntingArea(x,z):null
  m.spots.push({x,z,sector:sector?.name,side:sector?.side,element:sector&&HABITATS[region(x,z)].element,level:a.level,region:area==='wild'?region(x,z):area,landmark,
    depth:zoneLevel(area,z)})
}
for(const m of Object.values(monsters))m.spots.sort((a,b)=>a.level-b.level||b.z-a.z)
// Craft-only and PvP equipment need not have a monster or merchant source.
for(const m of Object.values(monsters))for(const d of m.drops)assert(items[d.id],d.id)
for(const [id,spell] of Object.entries(SPELLS)){
  spell.id=id
  assert(Object.keys(spell.cost).every(k=>items[k]))
}

// Render the game's low-poly models once, in Node, with an orthographic
// camera and a depth buffer. The finished HTML needs no graphics runtime.
function portrait({species,dragonType,form,biome,boss}){
  const model=['nyra','kaia','selene'].includes(boss)?makeMoonclaw(boss):makeMonster(species,dragonType,form,biome)
  model.update({time:.42,attack:species==='wyrm'?.2:0})
  const root=model.root
  root.rotation.set(.2,species==='golem'?-.43:-.73,0)
  root.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(root,true),center=bounds.getCenter(new T.Vector3())
  const n=384,scale=(n-12)/Math.max(bounds.max.x-bounds.min.x,bounds.max.y-bounds.min.y)
  const pixels=Buffer.alloc(n*(n*4+1)),depth=new Float32Array(n*n).fill(-Infinity)
  const key=new T.Vector3(-.6,.86,.45).normalize()
  root.traverse(node=>{
    if(!node.isMesh)return
    const {position,color}=node.geometry.attributes
    const vertex=i=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(node.matrixWorld).sub(center).multiplyScalar(scale)
    for(let i=0;i<position.count;i+=3){
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
      const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      if(normal.z<=0)continue
      const light=.58+Math.max(0,normal.dot(key))*1.12+.26*(1-normal.z)**3
      const rgb=new T.Color().fromBufferAttribute(color,i).multiplyScalar(light).getHex()
      for(const p of [a,b,c]){p.x+=n/2;p.y=n/2-p.y}
      const area=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y)
      for(let y=Math.ceil(Math.min(a.y,b.y,c.y));y<=Math.max(a.y,b.y,c.y);y++){
        for(let x=Math.ceil(Math.min(a.x,b.x,c.x));x<=Math.max(a.x,b.x,c.x);x++){
          const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/area
          const v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/area
          if(u<0||v<0||u+v>1)continue
          const z=u*a.z+v*b.z+(1-u-v)*c.z
          if(z<=depth[y*n+x])continue
          depth[y*n+x]=z
          pixels.writeUInt32BE((rgb*256+255)>>>0,y*(4*n+1)+1+x*4)
        }
      }
    }
  })
  const int=v=>{const b=Buffer.alloc(4);b.writeUInt32BE(v);return b}
  const chunk=(s,b)=>{const v=Buffer.concat([Buffer.from(s),b]);return Buffer.concat([int(b.length),v,int(crc32(v))])}
  const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([int(n),int(n),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))])
  return 'data:image/png;base64,'+png.toString('base64')
}
for(const a of beasts)art[[a.species,a.dragonType,a.form,a.biome,a.boss].join(':')]??=portrait(a)
const sectors=Array.from({length:10},(_,i)=>[-1,1].map(x=>huntingArea(x,-(5*i+2.5)*depthStep)))
const elements=Object.values(HABITATS).map(h=>h.element)
// Group actual home spawns, keeping terrain distinct from encounter abilities.
const overview=elements.map(element=>{
  const groups=new Map()
  for(const m of Object.values(monsters)){
    for(const s of m.spots){
      if(s.element!==element)continue
      const row=groups.get(m.name)??{id:m.id,min:s.level,max:s.level}
      if(s.level<row.min){row.id=m.id;row.min=s.level}
      row.max=Math.max(row.max,s.level)
      groups.set(m.name,row)
    }
  }
  return {element,rows:[...groups.values()].sort((a,b)=>a.min-b.min)}
})
const data={underground:undergroundGuide(),overview,sectors,elements,items,monsters,spells:SPELLS,icons,art,den,gates:GATES,spawnCount:beasts.length,
  merchants:[game.townMerchant.name,game.mineMerchant.name]}
let html=await readFile('guide-template.html','utf8')
const fonts=['cinzel','barlow-condensed']
for(const family of fonts){
  const base=modules+'/@fontsource/'+family
  const bytes=await readFile(base+'/files/'+family+'-latin-700-normal.woff2')
  html=html.replace('FONT_'+family,bytes.toString('base64'))
  html+='\n<!-- '+(await readFile(base+'/LICENSE','utf8')).replaceAll('--','- -')+' -->'
}
html=html.replace('/*GUIDE_DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
await mkdir(output,{recursive:true})
await writeFile(output+'/Riftmarch-Loot.html',html)
console.log('Guide built',Object.keys(items).length,'items,',Object.keys(monsters).length,'monster profiles,',beasts.length,'spawns,',Object.keys(SPELLS).length,'spells,',html.length,'characters')
