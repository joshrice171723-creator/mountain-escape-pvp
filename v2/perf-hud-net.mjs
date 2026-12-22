import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const original=JSON.parse(execFileSync('python',['-c',"import json,zipfile;z=zipfile.ZipFile('performance-baseline.zip');print(json.dumps([z.read(n).decode() for n in ['main.js','online.js']]))"]))
function hud(source){
  const nodes={}
  let queries=0
  function $(id){
    queries++
    return nodes[id]??={dataset:{},style:{},classList:{toggle(k,v){this[k]=v;return v}},firstElementChild:{style:{}},lastElementChild:{},lastChild:{},querySelector:k=>$(id+k),getAttribute(k){return this[k]},setAttribute(k,v){this[k]=String(v)}}
  }
  const game={hero:{hp:90,maxHp:100,style:'melee',level:20},area:'arena',energy:90,xp:55,gold:12345,bag:Array(28).fill('arrow'),equipped:{},spell:'fire',kills:1,food:4}
  const buttons=Object.fromEntries(['eat','skills','home','ranged','magic','melee'].map(k=>[k,$(k)]))
  const context={game,$,buttons,picker:{hidden:true},saveStatus:$('save'),panels:{},progress:x=>({into:x,needed:100}),labels:{melee:1,ranged:1,magic:1},dockActions:['skills'],SPELLS:{fire:{cost:{a:2,b:1}}},icon:String}
  const run=Function(...Object.keys(context),'let lastTown;'+source.slice(source.indexOf('function text(el,'),source.indexOf('let last=performance.now()'))+';return hud')(...Object.values(context))
  return {step(i){game.hero.hp=i%100;game.energy=i%60;game.gold=500+Math.floor(i/30);game.xp=Math.floor(i/10);game.opponent=i%2?{hp:4,maxHp:6,name:'x',level:3}:null;run()},state:()=>JSON.stringify(nodes),count:()=>queries}
}
function network(source){
  const actors=Array.from({length:100},(_,id)=>({id,x:id,z:0,yaw:0,glider:id===5?'a':null}))
  const game={actors:actors.slice(0,80),adventurers:actors.slice(80),hero:actors[0]}
  let time=0
  const frames=[]
  const start='game.update=()=>'
  Function('game','frames','performance','let delay=110,clockOffset=0,lastRender=0,playhead=0;'+source.slice(source.indexOf(start),source.indexOf('async function join')))(game,frames,{now:()=>time})
  function add(at){frames.push({at,poses:new Map(actors.slice(0,99).map(({id})=>[id,[id+at/(id===2?1:1000),1,Math.sin(at)*3,1,0,id===3?at:0,at/100,'a',0]]))})}
  add(0);add(100)
  return {step(i){time=100+i*16;if(i%6===0){add(200+i*16);game.actors=game.actors.slice()}game.update()},state:()=>JSON.stringify(actors)}
}
for(const [index,make] of [hud,network].entries()){
  const cases=[original[index],readFileSync(index?'online.js':'main.js','utf8')].map(make)
  for(let i=0;i<120;i++){for(const test of cases)test.step(i);assert.equal(cases[0].state(),cases[1].state())}
  const times=[[],[]]
  for(let pass=0;pass<8;pass++)for(const k of [pass%2,1-pass%2]){
    const start=performance.now()
    for(let i=0;i<2000;i++)cases[k].step(120+pass*2000+i)
    if(pass)times[k].push(performance.now()-start)
  }
  console.log(make.name,'median ms/2000',times.map(t=>t.sort((a,b)=>a-b)[3]),'queries',cases.map(c=>c.count?.()))
}
