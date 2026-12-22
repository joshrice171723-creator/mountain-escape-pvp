// The desk serializes this function. Only the selected action issues commands.
export function skillActions(ctx){
  const {g,h,realm,ITEMS,tick,until,walk,dist,shop,use,count,craftState,craftCommand,fishingSpots,market}=ctx
  const actions=[]
  if(h.hp<=0||g.inDuel()||g.shortcut)return actions
  const add=(id,label,run)=>actions.push({id,label,run})
  const act=(op,...args)=>realm?craftCommand(g,[op,...args]):g[op](...args)
  const nearer=(a,b)=>dist(h,a)-dist(h,b)
  const {mining:m,fishing:f,woodland:w}=craftState(g,true)
  const key=id=>id.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,42)
  const name=id=>ITEMS[id].name
  const after=fn=>{const ok=fn();tick(2);return !!ok}
  const option=ITEMS[h.equipped.weapon]?.special
  if(h.armed&&option&&h.specialEnergy>=option.cost){
    const queued=!!h.specialQueued,energy=h.specialEnergy
    add('special-toggle',(queued?'Cancel ':'Queue ')+option.name+' · '+option.cost+'%',()=>{
      g.toggleSpecial();tick()
      return !!h.specialQueued!==queued||h.specialEnergy<energy
    })
  }
  for(const [style,level] of [['magic',37],['ranged',40],['melee',43]]){
    if(g.levels.prayer<level||!(h.wardCharge??100))continue
    const on=h.ward===style
    add('protect-'+style,(on?'Disable ':'Protect against ')+style,()=>{
      g.setWard(style);tick()
      return (h.ward===style)!==on
    })
  }
  const held=[...new Set(g.bag)]
  for(const id of held.filter(i=>ITEMS[i]?.slot==='potion'&&!(h.potionCd>0)).slice(0,3)){
    add('drink-'+key(id),'Drink '+name(id),()=>{const n=count(id);use(id);return count(id)<n})
  }
  if(g.combatTimer||g.catchMob?.hp>0||g.run)return actions

  // Approach the open edge. A tree or rock can block its own tile.
  const approach=(p,start)=>{
    if(dist(h,p)<=3&&!h.moving&&start())return true
    const edges=[[2,0],[-2,0],[0,2],[0,-2]].map(([dx,dz])=>({x:Math.floor(p.x)+.5+dx,z:Math.floor(p.z)+.5+dz}))
    for(const edge of edges.sort(nearer).slice(0,2)){
      walk(edge.x,edge.z,65)
      if(h.hp<=0||g.combatTimer)return false
      if(start())return true
    }
    return false
  }
  const rock=m.nodes.filter(p=>!p.seconds&&p.level<=m.mining&&p.yield<=f.free).sort(nearer)[0]
  if(rock)add('mine-'+key(rock.id),'Mine '+rock.name+' at '+rock.x+', '+rock.z,()=>{
    const before=count(rock.ore)
    if(!approach(rock,()=>act('mine','mine',rock.id)))return false
    until(()=>!g.miningJob||g.combatTimer,36)
    if(g.miningJob)act('mine','stop')
    return count(rock.ore)>before
  })
  const tree=w.trees.find(p=>p.level<=w.wood)
  if(tree&&f.free&&(!g.starterAxe||w.axe||held.some(id=>/^hatchet\d+$/.test(id)&&g.meetsRequirement(id)))){
    add('cut-wood','Equip a hatchet and cut '+tree.name,()=>{
      if(!w.axe){act('woodcraft','axe');tick(2)}
      const old=g.woodXP
      if(!approach(tree,()=>act('woodcraft','cut',tree.id)))return false
      until(()=>g.woodXP>old||g.combatTimer,32)
      act('woodcraft','stop')
      return g.woodXP>old
    })
  }
  const bank=fishingSpots.filter(p=>!f.empty[p.id]&&p.level<=f.level&&dist(h,p)<=80).sort(nearer)[0]
  if(bank&&f.free)add('fish-'+key(bank.id),'Fish '+bank.name+' with a reed pole and worms',()=>{
    const old=g.fishXP
    if(dist(h,bank)>3||h.moving)walk(bank.x,bank.z,100)
    if(!act('fish','start',bank.id,'reed','worm'))return false
    until(()=>!g.fishJob||g.fishXP>old,36)
    if(g.fishJob)act('fish','stop')
    return g.fishXP>old
  })
  const fuel=w.fuels.find(log=>log.level<=w.fire)
  if(fuel&&count('toolBox')){
    add('light-fire','Light a campfire using '+name(fuel.id),()=>after(()=>act('woodcraft','light',fuel.id)))
    if(w.recipes.some(r=>r.id==='arrow'&&r.available&&w.fletch>=r.level))
      add('make-arrows','Fletch arrows',()=>after(()=>act('woodcraft','fletch','arrow')))
  }
  const raw=held.find(id=>ITEMS[id]?.cookLevel<=f.cooking)
  const fire=w.fires.sort(nearer)[0]
  if(raw&&fire)add('cook-'+key(raw),'Cook '+name(raw)+' at the nearest fire',()=>{
    if(dist(h,fire)>3)walk(fire.x,fire.z,65)
    const xp=g.cookXP
    if(!act('fish','cook',raw,fire.x,fire.z))return false
    until(()=>!g.fishJob,6)
    return g.cookXP>xp
  })
  if(g.area!=='wild'||h.z < -105||Math.abs(h.x)>160)return actions
  // Open work tile at Torren's forge, from forge-sites.js.
  for(const [action,id,input] of [['smelt','ironBar','ironOre'],['smith','dagger1','ironBar']]){
    if(count(input))add(action+'-iron',action==='smelt'?'Smelt one iron bar':'Smith one iron dagger',()=>{
      if(dist(h,m.forges[0])>3)walk(-9.5,37.5,125)
      return after(()=>act('mine',action,id))
    })
  }
  const atShop=id=>g.townShop?.id===id||shop(id)
  for(const [id,shopId,limit] of [['food','merchant',3],['arrow','rangedTrader',20],['rune','magicTrader',20],['strengthPotion','merchant',1]]){
    const n=Math.min(limit,Math.floor(g.gold/ITEMS[id].price))
    if(n>0&&f.free)add('buy-'+key(id),'Buy '+n+' × '+name(id)+' for '+n*ITEMS[id].price+' gold',
      ()=>atShop(shopId)&&after(()=>g.buy(id,n)))
  }
  const sell=market??g.marketService
  for(const id of held.filter(id=>['ironOre','ironBar','logs','rawFish1','dagger1'].includes(id)).slice(0,3)){
    const n=count(id),value=Math.floor((ITEMS[id].shopPrice??ITEMS[id].price)*n/4)
    if(sell&&value)add('sell-'+key(id),'Sell '+n+' × '+name(id)+' for '+value+' gold',
      ()=>(g.atShop||shop('merchant'))&&after(()=>sell.sell(g,id,n)))
  }
  const atBank=()=>{
    if(!g.atBank){g.bank();tick();until(()=>g.atBank,125)}
    return g.atBank
  }
  for(const [verb,list] of [['deposit',held],['withdraw',[...new Set(g.stash)]]]){
    const choices=list.filter(id=>!ITEMS[id]?.vaultKey&&id!=='toolBox'&&ITEMS[id]&&!ITEMS[id].instanceId)
    choices.sort((a,b)=>Number(ITEMS[b].slot==='raw')-Number(ITEMS[a].slot==='raw'))
    for(const id of choices.slice(0,3)){
      add(verb+'-'+key(id),verb+' one '+name(id)+' at the bank',()=>atBank()&&after(()=>g[verb](id,1)))
    }
  }
  return actions
}
