import {boostPoints} from './magic.js'
export const colors={Earth:'#ecad6a',Frost:'#89edff',Fire:'#ff7042',Storm:'#ffe14a',Blood:'#ff5278',Void:'#bc8aff',Radiance:'#fff1af',Nature:'#9dde64'}
const paths={
 Earth:['Earthquake','Avalanche','Mountainfall','Titan’s Fist','Continental Rift'],
 Frost:['Permafrost','Glacial Prison','Absolute Zero','Eternal Winter','Frozen Eternity'],
 Fire:['Inferno','Dragonfire','Hellstorm','Solar Ruin','Cataclysm'],
 Storm:['Thunderhead','Skybreaker','Heaven’s Wrath','Worldstorm','Divine Judgment'],
 Blood:['Red Harvest','Scarlet Pact','Heartseeker','Crimson Crown','Last Heartbeat'],
 Void:['Night Rift','Starless Gate','Gravity Well','Silent Horizon','Oblivion'],
 Radiance:['Dawnwell','Beacon','Sun Crown','Second Sunrise','Immortal Light'],
 Nature:['Thornwall','Wild Hunt','Briar Crown','Ancient Grove','Worldroot']
}
export const schools=Object.keys(paths)
export const spellAccess=(g,s)=>!!(g.testUnlock||((!s.members||g.iceMember)&&g.levels.magic+(s.level<=99?boostPoints(g.hero,'magic'):0)>=s.level))
export const membersOnly=(g,s)=>s.members&&!g.iceMember&&!g.testUnlock
// Only a wielded, active focus can supply its element. Single-reagent
// spells keep their normal cost. A glyph surcharge is paid separately.
export function spellCost(s,actor,items){
  const supplied=!actor?.inactive?.includes('weapon')&&items[actor?.equipped?.weapon]?.supplies
  if(!supplied||!s.cost[supplied]||Object.keys(s.cost).length<2)return s.cost
  const rest={...s.cost}
  delete rest[supplied]
  return rest
}
export function buildBook(book){
 const legacy={
 Earth:'spark quake',Frost:'frost glacier permafrost',Fire:'flame eruption',Storm:'gust storm tempest',
 Blood:'drain leech',Void:'nova frail comet eclipse',Radiance:'balm mend restore townStep arenaStep mineStep recall',Nature:'snare venom weaken blight'
 }
 for(const [school,keys] of Object.entries(legacy))for(const id of keys.split(' ')){
   const s=book[id]
   s.school=school;s.glyph=id
   s.category=s.heal?'Restoration':s.destination||id==='recall'?'Travel':s.freeze||['frost','snare'].includes(id)?'Control':s.poison||s.weaken||id==='frail'?'Curses':'Offensive'
 }
 Object.assign(book.spark,{name:'Pebble',desc:'Throw a stone at one enemy.'})
 Object.assign(book.frost,{level:3,damage:2})
 Object.assign(book.flame,{level:5})
 Object.assign(book.gust,{name:'Spark',level:7,damage:6,desc:'Strike with a crack of lightning.'})
 Object.assign(book.quake,{name:'Fault Line',damage:5,category:'Control',slow:1.5,desc:'Slow one target for 1.5 seconds.'})
 Object.assign(book.tempest,{damage:56,desc:'Unleash a storm of ice, fire and lightning.'})
 Object.assign(book.eruption,{level:92})
 for(const [index,school] of schools.entries()){
   const offset=[0,1,2,3,0,1,2,3][index]
   for(let t=0;t<8;t++){
     const level=[20,40,60,80,100,125,150,175][t]+offset*[4,4,4,5,6,6,6,7][t]+(index===3&&t===7?2:0)
     const name=t<3?school+' '+['Lance','Burst','Tempest'][t]:paths[school][t-3]
     const id=name==='Thunderhead'?'storm':name==='Permafrost'?'permafrost':school.toLowerCase()+(t+1)
     const cost={rune:3+t,fireRune:1+Math.floor(t/2)+(index===2?2:0),voidRune:1+t}
     const s=book[id]??={}
     Object.assign(s,{school,name,level,cost:s.cost||cost,category:'Offensive',glyph:['lance','burst','tempest'][t]||'master',tier:t,damage:[9,18,28,39,54,66,80,96][t]+offset*(t<3?2:4)})
     if(school==='Frost'){s.category='Control';s.freeze=Math.min(5,2+Math.floor(t/2));s.desc='Freeze for '+s.freeze+' seconds unless immune.'}
     if(school==='Earth'){s.slow=1+t*.25;s.desc='Slow movement for '+s.slow+' seconds.'}
     if(school==='Fire')s.desc='Sear a target. Ignites a Nature mark for 20% extra damage.'
     if(school==='Storm')s.desc='Concentrate lightning on one target. Deals 20% more after Frost.'
     if(school==='Blood'){s.siphon=.3;s.desc='Recover 30% of damage dealt.'}
     if(school==='Void'){s.pierce=.2;s.desc='Ignore 20% of defence.'}
     if(school==='Nature'){s.category='Curses';s.weaken=4+t;s.desc='Reduce attack power by 25% for '+s.weaken+' seconds.'}
     if(school==='Radiance'){s.category='Restoration';s.instant='heal';s.damage=0;s.heal=[5,8,11,15,19,22,26,30][t];s.desc='Recover up to '+s.heal+' health.'}
   }
 }
 book.cleanse={name:'Purge',school:'Radiance',glyph:'cleanse',category:'Utility',level:32,instant:'cleanse',cost:{rune:5,voidRune:2},damage:0,desc:'Remove poison from yourself.'}
 // Spell damage belongs to the spell. A high Magic level improves aim
 // and unlocks the next tier. It cannot add a second damage multiplier.
 const hits={spark:2,frost:2,flame:8,gust:6,drain:3,nova:6,venom:4,snare:5,quake:7,frail:6,
   glacier:9,leech:10,weaken:10,comet:16,eclipse:22,blight:16,eruption:24,tempest:30,storm:24,
   fire1:12,fire2:16,fire3:20,fire4:24,frost1:6,frost2:16,frost3:22,permafrost:30}
 const gates={flame:13,fire1:35,fire2:59,fire3:75,fire4:95,frost2:58,frost3:70,permafrost:94}
 // Base Magic XP on release. Bespoke spells follow the level curve.
 const castXP={fire3:42.5,fire4:50.5,frost2:34,frost3:40,permafrost:52}
 const freezeTicks={frost1:4,glacier:5,frost2:8,frost3:16,permafrost:32}
 for(const [id,s] of Object.entries(book)){
   if(gates[id])s.level=gates[id]
   if(freezeTicks[id]){
     s.freeze=freezeTicks[id]*6/10
     s.desc=(s.castTicks?'Stand still for '+s.castTicks+' ticks. ':'')+'Freeze for '+s.freeze+' seconds. Cannot refresh an active freeze.'
   }
   if(!s.instant){
     if(s.level<=99)s.castXP=castXP[id]??Math.min(50.5,5+s.level*.5)
     const base=[8,13,18,24,29,33,38,43][s.tier]??1
     const factor={Fire:1.1,Storm:1.08,Frost:.8,Blood:.77,Nature:.83}[s.school]??1
     s.damage=hits[id]??Math.max(1,Math.round(base*factor))
   }
   s.members=s.level>=80
   s.tint=parseInt(colors[s.school].slice(1),16)
 }
 return book
}
