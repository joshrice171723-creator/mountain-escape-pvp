// Compare each mine spawn with its identical non-mine control. The bonus
// belongs to a physical damage type on a specific mine enemy, never a model.
import assert from 'node:assert/strict'
import {Game,ITEMS,SKILLS} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel} from './progression.js'
const targets=new Map([
  ['Ore cricket',['stab',3,20]],['Oil grub',['stab',3,20]],
  ['Chalk crawler',['stab',4,20]],['Crank hound',['slash',4,15]]
])
for(const [mode,g] of [['Solo',new Game()],['Realm',new Realm(null,()=>false,{encounters:true}).join('check','Oak')]]){
  const h=g.hero,actors=g.rivals.filter(a=>a.mineSlot)
  assert.equal(actors.length,556)
  assert.equal(actors.filter(a=>targets.has(a.name)).length,57)
  for(const [skill,tier] of [[10,4],[20,5],[30,6],[40,3],[50,7],[99,12]]){
    for(const k in SKILLS){g.levels[k]=skill;g.skillXP[k]=xpForLevel(skill)*12}
    for(const key of ['dagger','sword','warhammer','shortBow','staff']){
      const weapon=key!=='warhammer'?key+tier:skill<15?'crossbow'+tier:skill<30?'slateHammer':skill<80?'giltPick':'warhammer10'
      assert(ITEMS[weapon],weapon)
      Object.assign(h,{equipped:{weapon},stance:'accurate',autocast:true,boosts:{},inactive:[]})
      g.spell='spark';g.stats()
      assert(h.armed&&!h.inactive?.length,weapon)
      assert.equal(h.style,ITEMS[weapon].style,weapon)
      for(const m of actors){
        const s=g.combatStats(m),control=g.combatStats({...m,mineSlot:null})
        const [type,floor,percent]=targets.get(m.name)??[]
        if(type&&s.type===type){
          const base=g.combatStats({...m,player:true,species:null})
          assert.equal(s.attackRoll,control.attackRoll+Math.floor(control.attackRoll*percent/100))
          assert.equal(s.maxHit,Math.max(control.maxHit,base.maxHit+Math.min(floor,base.maxHit)))
          assert.equal(s.maxHit,base.maxHit+s.openingGain)
          assert.equal(s.previewMax,s.maxHit)
          assert.equal(base.openingGain,0)
          assert.equal(g.combatStats({...m,training:{levels:g.levels}}).openingGain,0)
        }else{
          assert.equal(s.openingGain,0)
          for(const key of ['accuracy','maxHit','attackRoll','speed','dps'])assert.equal(s[key],control[key],m.name+' '+key)
        }
      }
    }
  }
  console.log(mode,'556 placements x 6 levels x 5 weapons passed')
}
