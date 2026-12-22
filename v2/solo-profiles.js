import {releaseLabel,clientStamp} from './client-version.js'
import {summitDawn} from './summit-dawn.js'
import {attachSoloVesper} from './vesper-solo.js'
import {nearestGrid} from './navigation.js'
import {roomLinks} from './entry-layout.js'
import {DUNGEONS} from './dungeons.js'
import {attachSoloDungeons} from './solo-dungeons.js'
import {teleportOnMap} from './map-teleport.js'
import {bindIceAccess} from './ice-access.js'
import {attachSoloProfessions,tickSoloProfessions} from './solo-professions.js'
import {Game,ITEMS,SPELLS} from './game.js'
import {grantTestBox} from './sets.js'
import {PACK_SIZE} from './pack-size.js'
import {agilityThreshold} from './district-agility.js'

import {normalKey,devSlot} from './play-mode.js'
export {devSlot,soloMode} from './play-mode.js'
function summary(key){
  try{
    const raw=localStorage.getItem(key)||localStorage.getItem(key+'-character')
    if(!raw)return 'New character'
    const s=JSON.parse(raw)
    return 'Level '+s.hero.level+'  ·  '+s.gold.toLocaleString()+' gold  ·  '+s.kills+' kills'+
      '\nSaved '+new Date(s.savedAt).toLocaleString()
  }catch{return 'Cannot read browser save'}
}
export function chooseProfile(){
 const panel=document.createElement('dialog')
 panel.id='solo-choice'
 panel.setAttribute('aria-labelledby','camp-heading')
 const camp=document.createElement('div')
 camp.className='camp'
 camp.innerHTML='<h1>Mountain<br> Escape <em>PvP</em></h1><h2 id="camp-heading">Solo · Choose a character</h2>'
 panel.append(summitDawn(),camp)
 for(const [slot,title,desc,key] of [['normal','Normal player','Standard combat, equipment and progression.',normalKey],['dev','Dev','Immortality, unlimited stamina, 2× speed and test shop.',normalKey+'-dev']]){
   const link=document.createElement('a')
   link.className='slot';link.href='?profile='+slot
   link.innerHTML='<b>'+title+'</b><small>'+desc+'</small><span></span>'
   link.querySelector('span').textContent=summary(key)
   camp.append(link)
 }
 camp.insertAdjacentHTML('beforeend','<footer>'+releaseLabel+' · '+clientStamp+' · Characters save separately in this browser. Back up your progress in Controls &amp; saves before clearing browser data.'+(location.protocol==='file:'?'':'<br><a href="/">Back to home</a>')+'</footer>')
 document.body.append(panel)
 panel.oncancel=e=>e.preventDefault()
 panel.showModal()
}
export function soloGame(){
 const game=new Game()
 attachSoloProfessions(game)
 attachSoloDungeons(game)
 attachSoloVesper(game)
 game.tickSoloProfessions=dt=>tickSoloProfessions(game,dt)
 if(!devSlot)return game
 const enable=()=>{
   game.hero.immortal=true
   game.energy=100
   game.agilityXP=agilityThreshold(99);game.agilityLevel=99
   game.stats()
   if(!game.hero.dead)game.hero.hp=game.hero.maxHp
 }
 game.testShop=game.testUnlock=game.testImmortal=game.ownerMobility=true
 enable()
 game.testLevels=value=>{game.testUnlock=value;game.stats()}
 const keys=new Set([game.hero.id])
 game.grantFireKey=()=>keys.add(game.hero.id)
 bindIceAccess(game,true,keys)
 game.socialAction=(action,value,z,deck)=>{
   if(action==='ownerMobility'){game.ownerMobility=!!value;return true}
   if(action==='ownerMap')return teleportOnMap(game,value,z,deck)
   return false
 }
 game.testItem=(id,n)=>{
   if(id==='setBox')return grantTestBox(game,n,ITEMS,SPELLS)
   if(id==='equipHatchet'){
     if(!/^hatchet[0-9]+$/.test(n)||!ITEMS[n]||game.equipped.weapon===n)return
     if(!game.bag.includes(n))game.testItem(n,1)
     if(game.bag.includes(n))game.use(game.bag.indexOf(n))
     return
   }
   if(!Object.hasOwn(ITEMS,id)||![1,5,25,100].includes(n))return
   const extra=ITEMS[id].stackable?Number(!game.bag.includes(id)):n
   if(game.usedSlots(game.bag)+extra>PACK_SIZE||game.bag.length+n>10000)return game.log('Not enough pack space.')
   game.bag.push(...Array(n).fill(id));game.save()
 }
 const reset=game.reset.bind(game)
 game.reset=()=>{reset();enable();game.save()}
 const room=roomLinks.indexOf(globalThis.location?.hash?.slice(1))
 if(room>=0){
   if(document.body){
     const menu=document.createElement('select')
     menu.setAttribute('aria-label','Tour dungeon entrances')
     menu.style.cssText='position:fixed;z-index:1000;left:50%;transform:translateX(-50%);top:50px;background:#121827;color:#ffe2a2;border:1px solid #b78b4b;border-radius:6px;padding:6px 9px;font:600 16px "Barlow Condensed",sans-serif;max-width:32vw'
     for(const d of DUNGEONS)menu.add(new Option((d.index+1)+' / 9 · '+d.name,roomLinks[d.index]))
     menu.value=roomLinks[room]
     menu.onchange=()=>{
       const next=new URL(location.href)
       next.searchParams.set('room',menu.value)
       next.hash=menu.value
       location.assign(next.href)
     }
     document.body.append(menu)
   }
   const gate=DUNGEONS[room].gates[0]
   if(game.dungeonGate(gate)){
     Object.assign(game.hero,nearestGrid(game.hero,gate.toX,room===7?-102:gate.toZ),{upper:false,returnGate:gate.id,route:null})
     game.goal=game.targetId=null
   }
 }
 return game
}


