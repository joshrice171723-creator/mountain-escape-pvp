import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {addPracticePlayers} from './practice.js'
import {sparringPosts,courtAt} from './duel-venue.js'
import {walkable} from './navigation.js'

const realm=new Realm(),tick=addPracticePlayers(realm),player=realm.join('p1','Ari')
Object.assign(player.hero,{x:0,z:80})
const command=(...args)=>realm.social.command(player,args)
for(const [id,post] of sparringPosts){
  const fighter=realm.players.get(id)
  const visible=realm.snapshot('p1').rivals.find(a=>a.id===id)
  assert(visible.player&&walkable(visible.x,visible.z))
  assert.equal(visible.style,post.style)
  assert(!command('invite',id))
  assert(!command('trade',id))
  assert(!command('duel',id,{stake:1}))
  assert(command('duel',id,{style:'any'}))
  assert(courtAt(fighter.hero))
  const match=realm.social.duels.active.get(id)
  assert(match.practice)
  match.startsAt=0
  match.rules={...match.rules,startsAt:0}
  let attacked=false
  for(let i=0;i<200&&fighter.inDuel();i++){
    tick(.05)
    realm.step(.05)
    if(player.events.some(e=>e.type==='attack'&&e.actorId===id)){attacked=true;break}
  }
  assert(attacked)
  if(fighter.inDuel())assert(command('forfeitDuel',id,match.id))
  tick(.5)
  assert.equal(fighter.hero.x,post.x)
  assert.equal(fighter.hero.z,post.z)
  assert(realm.social.snapshot('p1').duelCandidates.some(a=>a.id===id))
}
console.log('Both permanent fighters appeared, fought and returned to the lobby.')
