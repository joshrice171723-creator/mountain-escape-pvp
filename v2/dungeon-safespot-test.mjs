import assert from 'node:assert/strict'
import {xpForLevel} from './progression.js'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
import {vaultRails} from './ashen-hall/layout.js'
import {gridSweep,pathTo} from './navigation.js'
import {gridSize} from './creature-size.js'
import {shotClear,meleeContact} from './combat-grid.js'
import {greedyStep} from './monster-pursuit.js'
import {initAwards} from './underground-awards.js'
import {tickEncounters} from './dungeon-ai.js'
import {beginRound,endRound} from './gameplay-clock.js'
globalThis.localStorage={getItem(){return null},setItem(){}}
const realm=new Realm(null,()=>false,{encounters:true})
const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))
let serial=0,seed=519
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function pair(actors,t){
  const x=Math.floor(t.x)+.5,z=Math.floor(t.z)+.5
  const point=(n,s)=>t.w>t.d?{x:x+s,z:z+n}:{x:x+n,z:z+s}
  if([7990,7875].includes(t.x)){
    const a=actors[0], sign=Math.sign(a.x-t.x)
    const p=point(-2,sign*2)
    for(const depth of [3,4,5,6])for(const side of [6,7,8,9]){
      const start=point(depth,sign*side)
      if(!gridSweep(start,start.x,start.z,start.x,start.z)||!shotClear(start,a,10))continue
      const route=pathTo(start.x,start.z,p.x,p.z)
      if(!route.length||dist(route.at(-1),p))continue
      return {a,p,origin:a.home,start,route,sample:false}
    }
  }
  for(const sample of [false,true])for(const a of actors){
    if(sample&&a.kind!=='Pack')continue
    if(!sample&&dist(t,a)>11)continue
    for(const sign of [1,-1])for(const offset of [0,1,-1,2,-2]){
      const origin=sample?point(-sign*3,offset):a.home
      if(sample&&gridSize(a)===2){origin.x=Math.floor(origin.x);origin.z=Math.floor(origin.z)}
      if(!gridSweep(a,origin.x,origin.z,origin.x,origin.z))continue
      for(const depth of [2,1,3]){
        const p=point(sign*depth,offset)
        if((t.w>t.d?origin.z-z:origin.x-x)*sign>=0||!gridSweep(p,p.x,p.z,p.x,p.z))continue
        const b={...a,...origin}
        if(!shotClear(p,b,10))continue
        let step
        for(let i=0;i<12&&(step=greedyStep(b,p));i++)Object.assign(b,step)
        if(step||meleeContact(b,p)||!shotClear(p,b,10)||dist(b,t)>3)continue
        if((t.w>t.d?b.z-z:b.x-x)*sign>=0)continue
        return {a,p,origin,sample}
      }
    }
  }
}
for(const g of [realm.join('archer','Archer'),soloGame()]){
  const runs=g.dungeonRuns??realm.dungeons,h=g.hero
  g.save=()=>{}
  g.levels.ranged=20
  h.equipped={weapon:'bow1'}
  h.quiver={id:'arrow',n:50000}
  g.stats()
  let total=0,samples=0
  for(const d of DUNGEONS){
    const rails=d.index===7?vaultRails:d.cover.filter(c=>c.kind==='Rail')
    const create=()=>runs.createRun(d,null,new Set([h.id]),'rail'+(++serial)+'-')
    for(const t of rails){
      // This is a cover test. Use a trained archer, with matching XP, so
      // the last few arrows against armour do not rely on a lucky roll.
      g.levels.ranged=Math.max(25,d.minCombat+5)
      g.skillXP.ranged=12*xpForLevel(g.levels.ranged)
      h.equipped.weapon=g.levels.ranged>=70?'bow9':g.levels.ranged>=50?'bow7':g.levels.ranged>=40?'bow3':'bow5'
      g.stats()
      assert(h.armed&&g.meetsRequirement(h.equipped.weapon))
      const run=create(),floor=t.floor??1
      initAwards(run,g,runs.realm)
      const candidates=run.monsters.filter(a=>a.floor===floor&&a.style==='melee'&&['Pack','Patrol'].includes(a.kind)).sort((a,b)=>dist(t,a)-dist(t,b))
      const {a,p,origin,sample,start,route}=pair(candidates,t)??{}
      assert.ok(a,d.name+' '+t.x)
      if(sample){samples++;Object.assign(a,origin,{home:origin})}
      const index=run.monsters.indexOf(a),spawn=d.spawns[index]
      // Isolate the duel from unrelated enemies. Keep the actual attack, movement and award code.
      run.monsters=[a]
      g.run=run;g.loot=run.loot;g.actors=[h,a];g.pendingStrikes=[]
      Object.assign(h,start??p,{cd:0,hp:h.maxHp,aggro:{},style:'ranged',upper:false})
      const warden=d.index===4&&a.kind==='Pack'&&a.name==='Iron wardens'
      let stuck,shots=0,stationary=0
      for(let tick=1;tick<1000&&a.hp;tick++){
        const before=a.hp,previous={x:a.x,z:a.z}
        beginRound([g],serial*1000+tick)
        run.tick=tick
        g.tickActor(h,.6);g.tickActor(a,.6)
        if(tick>1&&route?.length){
          for(const q of route.splice(0,2)){
            assert.ok(dist(h,q)===1&&gridSweep(h,h.x,h.z,q.x,q.z))
            Object.assign(h,{x:q.x,z:q.z})
          }
        }
        g.tickStrikes(.6)
        g.fight(h,a,.6,true)
        if(tick>1){
          tickEncounters(run,new Map([[floor,[g]]]),.6)
          g.bot(a,1,.6)
        }
        endRound([g])
        if(g.pendingStrikes.some(s=>s.a===h&&s.launchTick===g.worldTick))shots++
        assert.equal(h.hp,h.maxHp,a.name)
        // Wardens can defend in place. Only the live guard card may warn.
        if(a.warning){
          assert.ok(warden&&a.warning.kind==='guard'&&a.ability?.type==='guard',a.name+' unexpected warning')
          assert.ok(a.guarding?.until>run.tick,a.name+' expired guard')
        }
        assert.ok(a.hp<=before&&!a.returnHome&&!meleeContact(a,h),a.name+' reset or contact')
        if(a.hp){
          assert.equal(a.foe,h.id,a.name+' lost at '+tick+' '+h.style+' '+g.logs?.at(-1))
          if(stuck)assert.equal(dist(a,stuck),0)
          stationary=dist(previous,a)===0?stationary+1:0
          // A held warden may stay put for several ticks before it pursues.
          const pinned=warden?!a.encounterHold&&!greedyStep(a,h)&&dist(t,a)<=3:
            !greedyStep(a,h)||stationary>=4&&dist(t,a)<=3
          if(!route?.length&&pinned)stuck={x:a.x,z:a.z}
        }
      }
      assert.ok(!a.hp&&stuck&&shots>0,a.name+' '+a.hp+' shots '+shots)
      for(let i=0;i<50;i++)g.bot(a,1,.6)
      assert.equal(a.hp,0)
      const next=create(),fresh=next.monsters[index]
      assert.ok(fresh!==a&&fresh.hp===fresh.maxHp&&fresh.encounterId===spawn.encounterId&&!fresh.foe)
      runs.runs.delete(run);runs.runs.delete(next)
      total++
      console.log(d.name,t.x,a.name,sample?'isolated':'native',shots)
    }
  }
  assert.equal(total,34)
  console.log({total,samples})
}


