import {Game,ITEMS,meleeContact,SPELLS} from './game.js'
import {MAX_XP} from './progression.js'
import {signatureWeapons,combatSet} from './sets.js'
import fs from 'node:fs'
let seed=+process.argv[2]||13; Math.random=()=> (seed=seed*16807%2147483647)/2147483647
let x=320,z=-783,dt=1/24,f=0,events=[],frames=[],deaths=Array(10).fill(99),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),tiers=[8,10,9,11,12,10,9,8,11,12]
const games=tiers.map((n,i)=>{
let g=new Game({server:true,shared:true}),a=g.hero
for(let k in g.levels){g.levels[k]=99;g.skillXP[k]=MAX_XP*12}
g.xp=MAX_XP;g.running=true;g.energy=100
let eq={weapon:signatureWeapons[n-8]}
for(let k of ['helm','armor','legs','boots','gloves','cape'])eq[k]=(k==='armor'?'plate':k)+n
if(n===8)eq.shield='shield8'
Object.assign(a,{id:'p'+i,idx:i,player:true,team:i<5,style:ITEMS[eq.weapon].style,equipped:eq,x:x+(i<5?-1:1)*(i%5<3?8:12),z:z+[0,3,-4,-2,2][i%5],bag:[...Array(6).fill('grilledFish5'),...Array(100).fill('rune'),...Array(100).fill('arrow')],level:99})
a.autocast=true;g.stats();a.hp=a.maxHp;g.spell='spark'
if(combatSet(a,false)!==n)throw Error(JSON.stringify([n,a.armed,a.armored,a.style,a.inactive,a.equipped]))
g.sameParty=(a,b)=>(+a.slice(1)<5)===(+b.slice(1)<5)
g.die=(a)=>{if(deaths[a.idx]===99)deaths[a.idx]=f*dt;a.hp=0;a.dead=1}
g.emit=(type,a,e)=>{if(type==='attack')events.push({i:a.idx,j:+e.targetId.slice(1),t:f*dt,flight:e.flight,s:e.special?.name});if(type==='damage')events.push({d:true,j:a.idx,t:f*dt,n:e.amount})}
return g})
const all=games.map(g=>g.hero);for(let g of games)g.actors=all
for(;f<24*60;f++){
for(let g of games){let a=g.hero;if(a.hp<=0)continue;g.tickActor(a,dt);a.moving=false;a.running=false}
for(let [i,g] of games.entries()){
let a=g.hero;if(a.hp<=0)continue
let enemies=all.filter(b=>b.team!==a.team&&b.hp>0).sort((b,c)=>d(a,b)-d(a,c))
if(!enemies.length)continue
let close=enemies[0],melee=a.style==='melee'
let b=melee?close:enemies.sort((b,c)=>b.hp-c.hp+3*(d(a,b)-d(a,c)))[0]
if(a.hp<220&&a.bag.includes('grilledFish5')&&a.cd<.2)g.eat()
if(a.attack>0)continue
if(!melee&&d(a,close)<4&&a.cd>.45&&Math.hypot(a.x-x,a.z-z)<13){
let l=d(a,close)||1;g.step(a,{x:a.x+3*(a.x-close.x)/l,z:a.z+3*(a.z-close.z)/l},0,dt,true)
}else if(melee&&!meleeContact(a,b)&&d(a,b)>1.65)g.step(a,b,0,dt)
else {if(a.specialEnergy>=60&&a.cd<=0&&!a.specialQueued)g.toggleSpecial();g.fight(a,b,dt)}
}
for(let g of games)g.tickStrikes(dt)
frames.push(all.map(a=>[a.x-x,a.z-z,a.yaw,a.attack,a.hp,a.hurt,a.running]))
}
console.log(deaths,events.length,frames[0].map(a=>a[4]),frames.at(-1).map(a=>a[4]),all.map(a=>[Math.round(a.x-x),Math.round(a.z-z)]))
fs.writeFileSync('../../../ex/take.json',JSON.stringify({events,frames,deaths,x,z}))
