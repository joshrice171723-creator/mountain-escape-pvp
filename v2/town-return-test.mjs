import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {gridSweep,clearLine} from './navigation.js'
for(const [mode,g] of [['Solo',new Game({server:true})],['Realm',new Realm(null,()=>false,{encounters:true}).sim]]){
  const group=g.rivals.filter(a=>!a.species&&!a.encounterId&&!a.mineSlot&&!a.dormant).slice(0,12)
  assert.equal(group.length,12)
  const existing=g.actors.filter(a=>!group.includes(a)&&a.hp>0&&!a.dormant)
  const start={x:.5,z:2.5}
  const reserved=[start,g.townVault,...existing]
  const before=[g.hero.x,g.hero.z,g.hero.hp]
  for(const [i,a] of group.entries()){
    Object.assign(a,{hp:0,wait:.1})
    g.advanceBot(a,i,.6)
    assert.equal(a.hp,a.maxHp)
    assert.equal(a.townPause,3)
    assert.ok(a.returning&&a.z>=0&&a.z<10&&a.x===Math.floor(a.x)+.5&&a.z===Math.floor(a.z)+.5)
    assert.ok(clearLine(start.x,start.z,a.x,a.z))
    assert.ok(gridSweep(a,a.x,a.z,a.x,a.z,false))
    assert.ok(Math.hypot(a.x-start.x,a.z-start.z)>=2)
    assert.ok(Math.hypot(a.x-g.townVault.x,a.z-g.townVault.z)>2.3)
    assert.ok(reserved.every(b=>Math.hypot(a.x-b.x,a.z-b.z)>=.98),'Occupied return tile '+a.name)
    reserved.push(a)
  }
  assert.deepEqual([g.hero.x,g.hero.z,g.hero.hp],before)
  console.log(mode,group.length,'independent safe returns clear of the entrance and bank')
}
