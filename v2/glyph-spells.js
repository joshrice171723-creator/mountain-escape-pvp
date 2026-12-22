import {applyRoot} from './combat-grid.js'
import {hasGlyph} from './glyphs.js'
import {combatOpen,multiAt} from './combat-areas.js'
import {eliteEligible} from './district-elites.js'

const ongoing=new WeakMap()
function eligible(g,a,b){
  return a===g.hero&&a!==b&&a.hp>0&&b.hp>0&&!b.immortal&&!b.dead&&!g.inDuel()&&
    g.actors.includes(b)&&g.canFight(b)&&combatOpen(a,b)&&eliteEligible(a,b)&&
    (!g.prison||g.prison.allowed(a,b))
}
export function glyphSpellHit(g,a,b,spellId,amount,rearCutAtLaunch=false){
  if(!(amount>0)||a!==g.hero||g.inDuel()||!eligible(g,a,b))return amount
  if(spellId==='glacier'&&hasGlyph(a,0)&&multiAt(a)&&multiAt(b)){
    for(const t of g.actors){
      if(t===a||t===b||Math.hypot(t.x-b.x,t.z-b.z)>2||!multiAt(t)||
         !eligible(g,a,t)||!g.canPageTarget(a,t))continue
      if(!t.species&&!t.skull&&!t.aggro?.[a.id]&&!a.aggro?.[t.id])a.skull=120
      if(a.aggro)a.aggro[t.id]=15
      applyRoot(t,2)
    }
  }
  const fire=spellId==='flame'&&hasGlyph(a,2)
  const bleed=spellId==='rearCut'&&(rearCutAtLaunch||hasGlyph(a,6))
  if(!fire&&!bleed)return amount
  const total=Math.round(amount*.1)
  if(!total)return amount
  if(!ongoing.has(g))ongoing.set(g,[])
  ongoing.get(g).push({a,b,total,duration:fire?4:3,age:0,paid:0})
  return fire?amount-total:amount
}
export function tickGlyphs(g,dt){
  const list=ongoing.get(g)
  if(!list||!(dt>0&&Number.isFinite(dt)))return
  const left=[]
  for(const effect of list){
    const {a,b,duration,total}=effect
    if(!eligible(g,a,b))continue
    effect.age=Math.min(duration,effect.age+dt)
    const due=Math.round(total*Math.floor(effect.age)/duration)
    const amount=Math.min(b.hp,due-effect.paid)
    if(amount>0){
      effect.paid=due
      b.hp-=amount
      g.emit('damage',b,{amount,sourceId:a.id,style:duration===4?'magic':'melee',outcome:'hit'})
      if(!b.hp)g.die(b,a)
    }
    if(effect.age<duration&&b.hp>0)left.push(effect)
  }
  if(left.length)ongoing.set(g,left)
  else ongoing.delete(g)
}
