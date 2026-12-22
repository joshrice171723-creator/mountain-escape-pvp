import {protectedWinner,startAttack} from './winner.js'
import {eliteEligible} from './district-elites.js'
import {WILD_HALF,WILD_DEPTH} from './navigation.js'
import {pvpLevel} from './pvp-zones.js'

const surface=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=WILD_HALF&&z<0&&z>=-WILD_DEPTH
const atOrb=h=>h.hp>0&&!h.dead&&!h.glider&&h.galleryY===114&&Math.hypot(h.x,h.z-141)<=2.5
export class SkyOrb{
  constructor(realm){
    this.realm=realm
    this.shots=[]
    this.cooldowns=new Map()
    this.serial=0
  }
  fire(g,x,z,support=false){
    const h=g.hero
    if(typeof support!=='boolean'||!g.skywatchAccess||!atOrb(h)||g.inDuel()||g.run||g.flightOfStairs||!surface(x,z))return false
    if(this.cooldowns.has(h.id))return false
    const duration=Math.max(2.4,Math.hypot(x,z-141)/180)
    const allies=new Set(this.realm.social.parties.get(h.id)??[])
    const shot={id:++this.serial,from:[0,114,141],x,z,radius:6,support,warning:2,left:duration,duration}
    if(!support)startAttack(h)
    this.shots.push({owner:h.id,allies,shot,level:h.level})
    this.cooldowns.set(h.id,4)
    return true
  }
  snapshot(g){
    return {skyShots:g.run?[]:this.shots.map(({shot,owner})=>({...shot,mine:g.hero.id===owner})),skyCooldown:this.cooldowns.get(g.hero.id)??0}
  }
  support(source,shot){
    // Leave the finishing blow, engagement and loot credit with the field fighters.
    for(const mob of this.realm.sim.rivals){
      if(!mob.species||mob.rosterId||mob.player||mob.merchant||mob.catchOwner||mob.dormant||mob.dead||mob.hp<=1)continue
      if(mob.immortal||mob.immune||mob.invulnerable||mob.shielded||!surface(mob.x,mob.z))continue
      if(Math.hypot(mob.x-shot.x,mob.z-shot.z)>shot.radius||!eliteEligible(source.hero,mob))continue
      if(this.realm.prison&&!this.realm.prison.allowed(source.hero,mob))continue
      const amount=Math.min(mob.hp-1,Math.ceil(mob.maxHp*(mob.boss||mob.dragonType||mob.eliteTier ? .08 : .35)))
      mob.hp-=amount
      mob.hurt=1
      source.emit('damage',mob,{amount,sourceId:source.hero.id})
    }
  }
  tick(dt){
    for(const [id,left] of this.cooldowns){
      if(left<=dt+1e-8)this.cooldowns.delete(id)
      else this.cooldowns.set(id,left-dt)
    }
    for(let i=this.shots.length-1;i>=0;i--){
      const {owner,allies,shot,level}=this.shots[i]
      shot.left-=dt
      if(shot.left>1e-8)continue
      this.shots.splice(i,1)
      const source=this.realm.players.get(owner)
      if(!source?.skywatchAccess||source.run||source.inDuel()||source.hero.hp<=0)continue
      if(shot.support){this.support(source,shot);continue}
      const a=source.hero
      for(const g of this.realm.players.values()){
        const h=g.hero
        if(protectedWinner(h)||h===a||g.run||h.immortal||h.hp<=0||h.dead||g.inDuel()||!surface(h.x,h.z))continue
        if(h.glider||h.galleryY||h.shortcutY!=null||h.towerY!=null||allies.has(h.id)||source.sameParty(owner,h.id))continue
        if(Math.hypot(h.x-shot.x,h.z-shot.z)>shot.radius)continue
        const bracket=Math.min(pvpLevel(shot.z),pvpLevel(h.z))
        if(Math.max(Math.abs(level-h.level),Math.abs(a.level-h.level))>bracket)continue
        if(!h.skull&&!h.aggro[owner]&&!a.aggro[h.id]){
          a.skull=Math.max(a.skull,120)
          source.log('Skulled for 120s. Death drops all items.')
        }
        a.aggro[h.id]=15
        for(const peer of [g,source])peer.combatTimer=Math.max(peer.combatTimer,8)
        const amount=Math.min(h.hp,Math.ceil(h.maxHp*.35))
        h.hp-=amount
        h.hurt=1
        g.emit('damage',h,{amount,sourceId:owner})
        if(!h.hp)g.die(h,a)
      }
    }
  }
}
