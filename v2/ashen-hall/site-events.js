import {awardObjective} from '../underground-awards.js'
import {shotClear,extent} from '../combat-grid.js'

const near=(h,x,z,r)=>Math.max(Math.abs(h.x-x),Math.abs(h.z-z))<=r
const notify=(peers,text)=>peers.forEach(g=>g.log(text))
const strip=(x,z,n,dx=1,dz=0,r=.49)=>Array.from({length:n},(_,i)=>({x:x+i*dx,z:z+i*dz,r}))
const cartCells=x=>strip(x,-334.5,3,0,1)
const key=(x,z)=>Math.floor(x)*4096+Math.floor(z)
function cart(r,occupied){
  let x=r.activations.get('cartX')??8118.5
  const winch=r.activations.get('Tc')
  if(winch!=null&&winch===r.tick)r.cartGoal=x===8118.5?8124.5:8118.5
  if(r.cartGoal&&r.cartGoal!==x&&winch<r.tick){
    const next=x+Math.sign(r.cartGoal-x)
    if(!cartCells(next).some(occupied))x=next
    r.activations.set('cartX',x)
  }
  return x
}
function installCover(r,actors,view){
  const hash=[view.cart,view.broken,...view.rubble].join('/')
  if(r.coverKey!==hash){
    r.coverKey=hash
    const cells=new Set(cartCells(view.cart).map(p=>key(p.x,p.z)))
    if(!view.broken)for(const p of strip(7895.5,-240.5,5,0,1))cells.add(key(p.x,p.z))
    for(const z of view.rubble)cells.add(key(8139.5,z))
    const blocked=(x,z)=>cells.has(key(x,z))
    r.coverOverlay={instance:r.key,revision:hash,blocked,blocksSight:blocked,vault:true}
  }
  for(const a of actors)if(a.gridOverlay!==r.coverOverlay)
    Object.defineProperty(a,'gridOverlay',{value:r.coverOverlay,configurable:true,writable:true})
}
function challenge(r,peers){
  if(r.cache?.count!==2||r.used.has('Challenge resolved'))return
  if(!r.challengeEnd&&[...r.members].every(id=>r.used.has('Vote:'+id))){
    const guards=r.monsters.filter(a=>a.alarmGuard)
    if(guards.length!==2)return
    r.challengeEnd=r.activations.get('challengeEnd')??r.tick+24
    notify(peers,'Last Withdrawal · 24 ticks to defeat both guards.')
  }
  if(!r.challengeEnd)return
  r.activations.set('challengeEnd',r.challengeEnd)
  const won=r.monsters.filter(a=>a.alarmGuard&&a.hp<=0).length===2
  if(!won&&r.tick<r.challengeEnd)return
  const success=won&&r.tick<=r.challengeEnd
  if(success)for(const g of peers){
    const marker='Counterweight:'+g.hero.id
    if(!r.used.has(marker)&&awardObjective(r,g,'brassCounterweight',1))r.used.add(marker)
  }
  r.used.add('Challenge resolved')
  notify(peers,success?'Last Withdrawal complete.':'Time expired. Your normal cache shares are safe.')
  r.challengeEnd=0
}
function hazard(r,peers,name,cells,ticks,damage){
  r.hazards.set(name,{name,cells,ticks,due:r.tick+ticks,damage})
  notify(peers,name+' · move clear in '+ticks+' ticks.')
}
export function tickVaultSites(r,peers){
  const living=peers.filter(g=>g.hero.hp>0)
  const heroes=living.map(g=>g.hero),actors=[...heroes,...r.monsters.filter(a=>a.hp>0)]
  const occupied=p=>actors.some(a=>near(a,p.x,p.z,extent(a)+.49))
  const at=(x,z,d)=>heroes.some(h=>near(h,x,z,d))
  const tick=r.tick,events=r.hazards??=new Map()
  challenge(r,peers)
  const view=r.vaultView={cart:cart(r,occupied),broken:r.used.has('Broken barricade'),rubble:[],warnings:[]}
  if(r.cartGoal&&view.cart!==r.cartGoal)view.next=view.cart+Math.sign(r.cartGoal-view.cart)
  if(at(8122.5,-218.5,15)){
    r.beamDue??=tick
    if(tick>=r.beamDue){
      const cells=r.vertical?strip(8122.5,-225.5,13,0,1,1):strip(8116.5,-217.5,13,1,0,1)
      if(!r.suppressPulse)hazard(r,living,'Eclipse beam',cells,4,9)
      r.suppressPulse=false
      r.vertical=!r.vertical
      r.beamDue=tick+9
    }
  }else{events.delete('Eclipse beam');delete r.beamDue}
  if(at(7979,-327,17)&&r.used.has('Read debt')&&!r.used.has('Read verdict')){
    r.inkDue??=tick
    if(tick>=r.inkDue){
      hazard(r,living,'Ink spill',[{x:r.eastInk?7984.5:7974.5,z:-326.5,r:2}],4,6)
      r.eastInk=!r.eastInk
      r.inkDue=tick+8
    }
  }else{events.delete('Ink spill');delete r.inkDue}
  if(!r.used.has('Collapse')&&heroes.some(h=>Math.abs(h.x-8139.5)<=1&&Math.abs(h.z+218)<=2.5)){
    r.used.add('Collapse')
    hazard(r,living,'Falling masonry',[8138.5,8139.5,8140.5].flatMap(x=>strip(x,-220.5,6,0,1)),6,10)
  }
  if(r.used.has('Trapped coffer')&&!r.used.has('Darts fired')&&!r.used.has('Disarmed coffer')){
    r.used.add('Darts fired')
    hazard(r,living,'Coffer darts',strip(7874.5,-84.5,6),4,8)
    const chest={x:7874.5,z:-84.5}
    const distance=a=>Math.hypot(a.x-chest.x,a.z-chest.z)
    const mimic=r.monsters.filter(a=>a.hp>0&&!a.foe&&a.form==='coinMimic'&&distance(a)<=8&&shotClear(a,chest))
      .sort((a,b)=>distance(a)-distance(b))[0]
    const target=living.find(g=>distance(g.hero)<=2)
    if(mimic&&target)mimic.foe=target.hero.id
  }
  for(const [name,e] of events){
    if(tick<e.due){view.warnings.push({circles:e.cells,remaining:e.due-tick,duration:e.ticks});continue}
    events.delete(name)
    for(const g of living){
      const h=g.hero
      if(h.immortal||h.hp<=0||!e.cells.some(c=>near(h,c.x,c.z,c.r)))continue
      const amount=Math.min(h.hp,Math.floor(h.maxHp*e.damage/100))
      h.hp-=amount;h.hurt=.25
      g.emit('damage',h,{amount,sourceId:'vault',style:'magic',outcome:'hit'})
      if(!h.hp)g.die(h,null)
    }
    if(name==='Falling masonry'){
      r.rubble=e.cells.filter(c=>c.x===8139.5&&!occupied(c)).map(c=>c.z)
      r.clearRubble=tick+12
    }
  }
  if(r.clearRubble>tick)view.rubble=r.rubble
  installCover(r,actors,view)
}
