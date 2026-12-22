// Run with flock /tmp/mep-visual.lock node field-sounds-test.mjs
// OfflineAudioContext only. No game service, device playback or stored profiles.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {Game,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {miningCommand,tickMining} from './mining.js'

globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
const r=new Realm()
const fixtures=[]
const realmPlayer=r.join('p1','One')
for(const g of [new Game(),realmPlayer]){
  const snapshot=()=>g===realmPlayer?r.snapshot('p1'):{mineXP:g.mineXP,events:g.events.splice(0)}
  const initial=snapshot()
  Object.assign(g.hero,{x:-8.5,z:-1.5})
  assert(miningCommand(g,'mine','west'))
  tickMining(g,4,()=>.99)
  const miss=snapshot()
  assert.equal(miss.mineXP,initial.mineXP)
  tickMining(g,4,()=>0)
  const mined=snapshot()
  assert.equal(mined.mineXP,initial.mineXP+10)
  Object.assign(g.hero,{x:0,z:-1})
  const target=g.rivals.find(a=>!a.species&&!a.merchant&&!a.immortal&&a.hp>0)
  Object.assign(target,{x:1,z:-1,hp:1})
  const roll=Math.random
  try{Math.random=()=>.1;g.fight(g.hero,target,.6)}finally{Math.random=roll}
  const {events}=snapshot()
  assert(events.some(e=>e.type==='attack'&&e.actorId==='hero'))
  assert(events.some(e=>e.type==='damage'&&e.sourceId==='hero'&&e.amount>0))
  assert(events.some(e=>e.type==='kill'&&e.actorId===target.id))
  fixtures.push({start:initial.mineXP,miss:miss.mineXP,mined:mined.mineXP,events})
}
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
function section(file,start,end){
  const text=read(file),from=text.indexOf(start),to=text.indexOf(end,from)
  assert(from>=0&&to>from,file)
  return text.slice(from,to)
}
// Exercise the actual slider and button handlers in isolation. Use the real
// audio graph but advance a virtual scheduling clock ahead of offline rendering.
const setup=`
import {createEffects} from './field-sounds.js'
const $=s=>document.querySelector(s)
${section('underground-ui.js','let pane,last=','const markers=[]')}
window.sample=async({game={},items={},settings={},run})=>{
  document.body.innerHTML='<div id="graphics-panel"><header></header></div><button id="music"></button><button id="sound"></button>'
  const localStorage={getItem:key=>settings[key]??null,setItem:(k,v)=>settings[k]=v}
  const ITEMS=items
  last=0;stamp='';pane=null;alerts.clear()
  let clock=1000
  Object.defineProperty(performance,'now',{value:()=>clock,configurable:true})
  const offline=new OfflineAudioContext(1,28800,24000)
  const starts=[]
  const ctx={
    state:'running',currentTime:0,destination:offline.destination,
    createBuffer:(...a)=>offline.createBuffer(...a),createGain:()=>offline.createGain(),
    createBufferSource(){
      const s=offline.createBufferSource(),start=s.start.bind(s)
      s.start=at=>{starts.push([at,s.buffer.length]);start(at)}
      return s
    }
  }
  function AudioContext(){return ctx}
  const createMusic=()=>({volume(value){settings.music=value}})
  ${section('main.js','let audio,music,effects,',"$('#guide').onclick")}
  unlock()
  for(const op of run){
    ctx.currentTime=op.time??0
    if(op.game)Object.assign(game,op.game)
    if(op.events)effects?.frame(op.events)
    if(op.mute)$('#sound').click()
    if(op.grave!=null){
      clock+=500
      awardUI({online:true,hero:{hp:1},underground:{graves:[{id:op.id,opens:Date.now()+op.grave*1000,portal:[0,0],rows:[]}]}},()=>{},effects?.warn)
    }
    if(op.volume!=null){
      const slider=$('input[aria-label="Sound effects"]')
      slider.value=op.volume
      slider.dispatchEvent(new Event('input'))
    }
  }
  const output=(await offline.startRendering()).getChannelData(0)
  let peak=0,energy=0,tail=0
  for(let i=0;i<output.length;i++){
    peak=Math.max(peak,Math.abs(output[i]))
    if(i>3600)tail=Math.max(tail,Math.abs(output[i]))
    energy+=output[i]**2
  }
  const length=Math.max(0,...starts.map(([at,n])=>Math.round(at*24000)+n))
  return {starts,settings,peak,tail,rms:Math.sqrt(energy/Math.max(1,length)),
    pcm:Array.from(output.subarray(0,length),v=>Math.round(v*32767))}
}
`
const browser=await chromium.launch({args:['--mute-audio','--no-sandbox'],executablePath:'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<script type="module" src="setup.js"></script>'})
    if(path==='/setup.js'||path==='/field-sounds.js')return route.fulfill({contentType:'text/javascript',body:path==='/setup.js'?setup:read('field-sounds.js')})
    return route.abort()
  })
  page.on('pageerror',e=>console.error(e.message))
  await page.goto('http://audio.invalid/')
  const items=Object.fromEntries(['sword1','dagger1','slateHammer'].map(id=>[id,{type:ITEMS[id].type}]))
  const render=(run,game={},settings={})=>page.evaluate(data=>window.sample(data),{run,game,items,settings})
  const hero=(type,extra={})=>({type,actorId:'hero',...extra})
  const attack=(style,weapon)=>hero('attack',{style,weapon})
  const hit=style=>({type:'damage',actorId:'r0',sourceId:'hero',amount:5,style})
  const play=(...events)=>render([{events}])
  const record={},samples=[]
  function save(name,{pcm,peak,rms,starts}){
    assert(peak>.006&&peak<.19&&rms>.001&&rms<.05,name+' '+JSON.stringify({peak,rms}))
    assert(Math.abs(pcm[0])<3&&Math.abs(pcm.at(-1))<3,name+' endpoints')
    record[name]={at:samples.length/24000,peak,rms,voices:starts.length}
    samples.push(...pcm,...new Array(4320).fill(0))
  }
  for(const key of ['mine','wood','fish','fire','smith','herb']){
    const xp=key+'XP'
    save(key,await render([{events:[]},{game:{[xp]:12},events:[]},{events:[]}],{[xp]:2}))
  }
  for(const weapon of Object.keys(items))save(weapon,await play(attack('melee',weapon)))
  for(const style of ['melee','ranged','magic'])save(style,await play(attack(style),hit(style)))
  const hurt=hero('damage',{amount:2})
  save('hurt',await play(hurt))
  save('block',await play({...hurt,amount:0,outcome:'blocked'}))
  for(const type of ['heal','loot','kill','level','death','dragonPet'])save(type,await play(hero(type,{amount:2})))
  assert.equal(new Set(['heal','loot','kill','level'].map(k=>record[k].peak)).size,4)
  assert.equal((await play({...hurt,amount:0,outcome:'miss'},hero('heal',{actorId:'other',amount:2}),
    {...hit('magic'),sourceId:'other'},hero('attack',{actorId:'other',targetId:'r0'}))).starts.length,0)
  for(const f of fixtures){
    const ore=await render([{game:{mineXP:f.miss},events:[]},{game:{mineXP:f.mined},events:[],time:.1}],{mineXP:f.start})
    assert.equal(ore.starts.length,1)
    assert.equal(ore.starts[0][0],.1)
    const battle=await play(...f.events)
    assert.equal(battle.starts.length,3)
    assert(battle.peak<.19)
  }
  const grave=[{grave:65,id:'g1'},{grave:58,id:'g1'},{grave:56,id:'g1'}]
  const full=await render(grave)
  save('grave',full)
  assert.equal(full.starts.length,1)
  assert.equal(full.starts[0][1],10800)
  const low=await render(grave.map(op=>({...op,id:'g2'})),{}, {'mep-volume-effects':'25','mep-volume-music':'30'})
  assert.equal(low.settings.music,.3)
  assert(Math.abs(low.peak/full.peak-.25)<.001)
  for(const settings of [{'mep-volume-effects':'0'},{'rift-sound':'off'}]){
    const silent=await render([...grave.map(op=>({...op,id:JSON.stringify(settings)})),{events:[hurt]}],{},settings)
    assert.equal(silent.peak,0)
  }
  for(const op of [{volume:0},{mute:true}]){
    const muted=await render([{events:[hero('level')]},{time:.10,...op},{events:[hurt],time:.2}])
    assert.equal(muted.starts.length,1)
    assert.equal(muted.tail,0)
  }
  const storm=await render([{events:Array(80).fill(hurt).concat(attack('melee','sword1'),hit('melee'),hero('level')),game:{mineXP:10}},
    ...grave.map(op=>({...op,id:'g3'}))],{mineXP:0})
  assert.equal(storm.starts.length,6)
  save('stress',storm)
  console.log('Solo & Realm mining + combat, settings, mute, alerts and burst passed',JSON.stringify(record,(k,v)=>typeof v==='number'?+v.toFixed(4):v))
  if(process.env.AUDIO_EVIDENCE){
    const out=process.env.AUDIO_EVIDENCE
    mkdirSync(out,{recursive:true})
    writeFileSync(out+'/sampler.s16le',new Uint8Array(Int16Array.from(samples).buffer))
    writeFileSync(out+'/levels.json',JSON.stringify(record,null,2))
  }
}finally{await browser.close()}

