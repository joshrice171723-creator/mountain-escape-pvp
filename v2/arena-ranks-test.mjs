import assert from 'node:assert/strict'
import {Renown} from './renown.js'
import {endgameStock} from './endgame.js'
import {PACK_SIZE} from './pack-size.js'
import {MAX_XP,MAX_LEVEL,earnedPoints,validBuild} from './progression.js'
import {ITEMS} from './game.js'
import {Realm} from './realm.js'
const r=new Realm()
const board=r.renown=new Renown()
const a=r.join('p1','One'),b=r.join('p2','Two')
for(let i=1;i<=40;i++){
 const p=board.profile({hero:{id:'p'+i,name:'Duelist '+i}})
 p.duelWins=41-i
}
board.profile({hero:{id:'bot3',name:'Bot'}}).duelWins=900
assert.deepEqual(board.arenaStanding('p1'),{population:40,place:1,seats:2,eligible:true})
assert(b.skywatchAccess)
assert(!board.arenaStanding('p3').eligible)
a.gold=5000
const buy=id=>board.command(a,['renown','regalia',id])
assert(!buy('dawn'))
Object.assign(a.hero,{galleryY:37,x:0,z:247})
assert(buy('dawn'));assert.equal(a.gold,4500)
assert(buy('dawn'));assert.equal(a.gold,4500)
assert(!buy('crown'))
Object.assign(a.hero,{galleryY:45,x:0,z:117})
assert(buy('crown'));assert(!buy('zenith'))
for(let i=0;i<10;i++)board.duelResult(a,b)
assert.equal(a.arenaRank,3)
assert(buy('zenith'))
const restored=new Renown(board.serialize())
assert.equal(restored.profile(a).regalia.length,3)
assert.equal(restored.profile(a).title,'The Undying Sun')
console.log('Two Skywatch seats for 40 ranked players, shop eligibility, ownership and persistence passed')

const purchase=id=>board.command(a,['renown','royalGear',id])
assert(endgameStock.length)
for(const {id,price} of endgameStock){
 const {skill,level}=ITEMS[id].requirement
 a.bag.length=0
 a.gold=price+1
 a.xp=MAX_XP
 for(const key in a.levels){a.levels[key]=MAX_LEVEL;a.skillXP[key]=12*MAX_XP}
 const gates=ITEMS[id].requirement.gates??{[skill]:level}
 a.allocations=[]
 for(const [key,n] of Object.entries(gates)){
   a.levels[key]=n-Number(key===skill)
   a.allocations.push(...Array(a.levels[key]-MAX_LEVEL).fill(key))
 }
 a.points=earnedPoints(a.xp,a.pvpResetVersion)-a.allocations.length
 assert(validBuild(a))
 assert(!purchase(id))
 a.allocations.push(skill);a.levels[skill]=level;a.points--
 assert(validBuild(a))
 board.profile(a).duelWins=19
 assert(!purchase(id))
 board.profile(a).duelWins=20
 a.hero.galleryY=37
 assert(!purchase(id))
 a.hero.galleryY=45
 assert(!purchase('unknown'))
 assert.equal(a.gold,price+1)
 assert.deepEqual(a.bag,[])
 a.gold=price-1
 assert(!purchase(id))
 assert.equal(a.gold,price-1)
 a.bag.push(...Array(PACK_SIZE-1).fill(id))
 a.gold=price+1
 assert(!purchase(id))
 assert.equal(a.gold,price+1)
 a.gold=price
 assert(purchase(id))
 assert.equal(a.gold,0)
 assert.equal(a.bag.length,PACK_SIZE)
 assert.equal(a.bag.at(-1),id);a.levels[skill]=1
 assert(!purchase(id))
}
console.log('Champion gear checks passed')
