import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {craftCommand,craftState} from './craft.js'
import {miningForges,forgeRecipes,miningState,smithingAward} from './mining.js'
import {createForge,planForge,visitForge} from './forge-book.js'
import {stepSkill} from './skill-actions.js'
import {MAX_XP,xpForLevel} from './progression.js'

globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
let clock=100000000
Date.now=()=>clock
Object.defineProperty(globalThis,'performance',{value:{now:()=>clock}})
const realm=new Realm(null,()=>false)
for(const g of [new Game(),realm.join('p1','Reader')]){
  const hero=g.hero,site=miningForges[0]
  const refresh=()=>Object.assign(g,craftState(g,true))
  const commands=[]
  g.mine=(a,id)=>{
    commands.push([a,id])
    const ok=craftCommand(g,['mine',a,id])
    refresh()
    return ok
  }
  Object.assign(hero,{x:site.x+2.5,z:site.z+.5,bag:['toolBox','ironOre','ironOre']})
  g.mineXP=20
  refresh()
  const f=createForge(g,ITEMS)
  let opened=0
  const v={game:g,openForge:(s,page)=>{opened++;f.enter(s,page)}}
  visitForge(v)
  assert.equal(opened,1)
  assert(f.active())
  assert.match(f.render(),/Iron ore 2\/1/)
  assert.equal(commands.length,0)
  f.act('forge-make','ironPick')
  f.act('forge-make','steelBar')
  assert.equal(commands.length,0)
  f.act('forge-make','ironBar')
  f.act('forge-make','ironBar')
  assert.equal(commands.length,1)
  assert.equal(g.smithXP,17)
  assert.match(f.render(),/Iron bar made/)
  clock+=1200
  f.act('forge-make','ironBar')
  clock+=1200
  assert.deepEqual(g.bag,['toolBox','ironBar','ironBar'])
  f.act('forge-tab','smith')
  assert.match(f.render(),/Iron bar 2\/2/)
  assert.match(f.render(),/Smith · Iron pickaxe/)
  f.act('forge-make','ironPick')
  assert.deepEqual(g.bag,['toolBox'])
  assert.equal(g.mining.pick,'iron')
  assert.equal(g.smithXP,82)
  assert.match(f.render(),/Equipped/)
  assert.match(f.render(),/2.4s per swing/)
  clock+=2000
  f.act('forge-make','ironPick')
  f.act('forge-tab','pick')
  f.act('forge-make','steel')
  assert.equal(commands.length,3)
  hero.x+=6;assert(!f.active())
  f.act('forge-make','ironBar')
  assert.equal(commands.length,3)
  hero.x=site.x+2.5
  g.smithXP=g.mineXP=MAX_XP
  let rendered=0
  for(const r of forgeRecipes){
    hero.bag=Object.entries(r.inputs).flatMap(([id,n])=>Array(n).fill(id))
    g.pick='basic'
    g.mining=miningState(g)
    const plan=planForge(g,g.mining,r)
    assert(!plan.lock,r.id+' '+plan.lock)
    assert.equal(plan.xp,smithingAward(r))
    f.enter(site,r.action)
    assert(f.render().includes('data-value="'+r.id+'"'),r.id)
    rendered++
  }
  assert(rendered>125)
  hero.bag=['steelBar','steelBar']
  g.mining=miningState(g)
  f.enter(site,'smith')
  assert.match(f.render(),/Steel long sword<\/b><small>Smithing 5 · \+\d+ XP · Equip at Attack 5/)
  assert.match(f.render(),/Equip at Defence 5/)
  for(const level of [84,85]){
    g.mineXP=xpForLevel(level)
    g.pick='dragonsteel'
    g.mining=miningState(g)
    f.enter(site,'pick')
    const html=f.render()
    assert(html.includes('Dragonsteel pickaxe · '+(level===85?'0.6':'0.8')+'s per swing'))
    assert.equal(html.includes('0.6s at Mining 85'),level<85)
  }
  const walk={game:{hero:{hp:20,x:3.5,z:2.5},walk:()=>true,inDuel:()=>false,worldTick:100},openForge:()=>{throw Error('stale approach')}}
  visitForge(walk)
  assert(walk.pendingSkill.tick>145)
  walk.game.travelIntent=1
  stepSkill(walk)
  assert.equal(walk.pendingSkill,null)
  console.log(g===realm.players?.get('p1')?'Realm':g.server?'Server':'Solo',rendered,'recipes and first pickaxe passed')
}
