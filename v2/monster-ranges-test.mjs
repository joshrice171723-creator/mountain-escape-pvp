import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {alarmSpawns} from './dungeon-encounters.js'
import {monsterProfile,hasMonsterProfile} from './monster-ranges.js'
import {standardReach} from './equipment.js'
import {combatDistance,extent} from './combat-grid.js'
const r=new Realm(null,()=>false,{encounters:true})
const rows=new Set()
function report(area,a){
  const p=monsterProfile(a),boss=a.boss||a.dragonType
  const row=[area,a.name,boss?'Boss warning':a.style,boss?p.attack:standardReach(a),p.detect]
  rows.add(row.map(v=>JSON.stringify(v)).join(','))
}
for(const a of r.sim.rivals)if(a.species&&!a.dormant){
  if(a.mineSlot){
    assert(['magic','ranged','melee'].includes(a.card?.style),a.name)
    assert(a.card.attack>0&&a.card.detect>0&&standardReach(a)===a.card.attack,a.name)
  }else assert(hasMonsterProfile(a.name),a.name)
  report('Surface and mines',a)
}

assert.equal(DUNGEONS.length,9)
const names=new Set()
let total=0
for(const d of DUNGEONS){
  const rows=d.index===7?[...d.spawns,...alarmSpawns]:d.spawns
  for(const [i,p] of rows.entries()){
    const a=r.dungeons.createMonster(d,p,'test',i)
    assert(hasMonsterProfile(a.name),a.name)
    const profile=monsterProfile(a)
    assert.equal(a.style,profile.style,a.name)
    assert.equal(standardReach(a),profile.attack,a.name)
    assert(profile.attack<=profile.detect&&profile.attack<=10,a.name)
    for(const radius of [profile.attack,profile.detect]){
      for(const extra of [0,1]){
        const diff=radius+extra+extent(a)
        const target={x:a.x+diff,z:a.z+diff,gridFootprint:1}
        assert.equal(combatDistance(a,target)<=radius,!extra,a.name)
      }
    }
    report(d.name,a);names.add(a.name);total++
  }
}
console.log({dungeons:DUNGEONS.length,monsters:total,types:names.size})
if(process.argv.includes('--csv'))writeFileSync('Monster-ranges.csv','Area,Enemy,Style,Attack tiles,Detection tiles (design target)\n'+[...rows].sort().join('\n')+'\n')
