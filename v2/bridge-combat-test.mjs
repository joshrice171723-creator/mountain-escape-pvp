import assert from 'node:assert/strict'
import {Game} from './game.js'
import {riverX,BRIDGES} from './geography.js'
const game=new Game({server:true})
const bridges=BRIDGES.filter(z=>z>=-98&&z<0)
for(const [weapon,style,supply] of [['bow1','ranged','arrow'],['crossbow1','ranged','bolt'],['staff1','magic','rune']]){
 for(let i=1;i<bridges.length;i++)for(const reverse of [false,true]){
  const [from,to]=bridges.slice(i-1,i+1).sort((a,b)=>reverse?b-a:a-b)
  const a=game.hero,b=game.rivals[0]
  Object.assign(a,{x:riverX(from),z:from,armed:true,equipped:{weapon},style,cd:0,bag:[supply],hp:100})
  Object.assign(b,{x:riverX(to),z:to,hp:500,level:a.level,player:true})
  game.spell='spark'
  game.fight(a,b,.05)
  assert.deepEqual([a.x,a.z,a.bag.length],[riverX(from),from,0],weapon+' '+from+' to '+to)
 }
}
console.log('Both directions passed across six bridge pairs with all three weapon types')
