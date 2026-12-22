import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {gridSweep,nearestGrid,pathTo,clearLine} from './navigation.js'
import {miningForges,workSpot} from './forge-sites.js'
import {canWorkForge} from './mining.js'
import {visitForge} from './forge-book.js'
import {stepSkill} from './skill-actions.js'
import {itemOrigin,saleValue,compareCard} from './item-information.js'
import {SHOP_SITES} from './shop-sites.js'
import {Market} from './market.js'
import {craftCommand} from './craft.js'
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
const realm=new Realm()
let traveled=0
for(const g of [new Game(),realm.join('p1','Smith')]){
 const h=g.hero
 for(const site of miningForges){
  const {x,z}=site,spot=workSpot(site)
  for(const a of [-.5,.5])for(const b of [-.5,.5]){
    const u=x+a,v=z+b
    assert(!gridSweep(null,u,v,u,v))
    assert(!gridSweep(null,u+2*Math.sign(a),v,u-2*Math.sign(a),v))
    assert(!gridSweep(null,u+Math.sign(a),v,u,v+Math.sign(b)))
    assert(gridSweep(null,u,v,u+Math.sign(a),v),'old save exit')
    const spot=nearestGrid(null,u,v);assert(spot&&gridSweep(null,spot.x,spot.z,spot.x,spot.z))
  }
  for(const a of [{x:3.5,z:2.5},...SHOP_SITES.filter(s=>s.id.endsWith('Trader'))]){
    const from=nearestGrid(null,a.x,a.z)
    let path
    for(let i=0;i<80;i++){
      path=pathTo(from.x,from.z,spot.x,spot.z,false,false,Infinity)
      if(path.reason!=='waiting')break
    }
    assert(path.length,'no path '+site.name+' from '+a.x)
    let prev=from
    for(const p of path){
      assert(gridSweep(null,prev.x,prev.z,p.x,p.z),'failed step')
      prev=p
    }
    assert.equal(prev.x,spot.x);assert.equal(prev.z,spot.z)
    assert(clearLine(prev.x,prev.z,x,z))
    traveled++
  }
  let open,goal
  const game={hero:{x:3.5,z:2.5,hp:20},inDuel:()=>false,walk:(x,z)=>{goal={x,z}},worldTick:1}
  const v={game,openForge:s=>{open=s}}
  visitForge(v,site)
  assert.deepEqual(goal,spot);assert(!open)
  Object.assign(game.hero,goal)
  stepSkill(v)
  assert.equal(open,site)
  Object.assign(h,spot,{bag:['ironOre']})
  assert(canWorkForge(g,site))
  g.forgeReadyAt=0
  assert(craftCommand(g,['mine','smelt','ironBar']))
  assert.deepEqual(g.bag,['ironBar'])
  assert.equal(g.craftGesture.action,'smith')
  assert.equal(g.craftGesture.x,site.x)
  assert.equal(g.craftGesture.z,site.z)
 }
 assert.match(itemOrigin('ironOre'),/^Mining 1/)
 assert.match(itemOrigin('logs5'),/^Woodcutting 5/)
 assert.match(itemOrigin('ironBar'),/^Smithing 1/)
 assert.match(itemOrigin('rawFish1'),/^Fishing/)
 assert.match(saleValue('ironOre'),/1 gold each/)
 assert.match(saleValue('sword1'),/8 gold each/)
 const vendor=g.townMerchants.find(t=>t.id==='weaponsTrader')||g.townMerchants[0]
 Object.assign(h,{x:vendor.x,z:vendor.z,bag:Array(4).fill('ironOre')})
 assert(g.atShop)
 const market=new Market(),gold=g.gold
 assert(!market.sell(g,'ironOre',5));assert.equal(gold,g.gold)
 assert(market.sell(g,'ironOre',4));assert.equal(gold+4,g.gold)
 h.equipped={weapon:'sword1',shield:'shield1'};g.stats()
 const card=compareCard(g,'greatSword1')
 assert.match(card,/Replaces/)
 assert.match(card,/Weight/)
 assert(!/undefined|NaN/.test(card))
 assert.equal(compareCard(g,'ironBar'),'')
 for(const id of Object.keys(ITEMS)){
  assert(!/undefined|NaN|Monster drop/.test(itemOrigin(id)+saleValue(id)),id)
 }
}
console.log('Solo + Realm, both hearths,',traveled,'paths, 8 recovery starts, diagonal blocking, smelting, item readings and actual sales passed')
