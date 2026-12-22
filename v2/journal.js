import {setDescriptions} from './sets.js'
import {trainingText} from './progression.js'
import {period} from './gameplay-clock.js'
import './journal.css'
import {paintNotice} from './combat-conditions.js'
import './combat-conditions.css'
import {icon} from './icons.js'
import {emblem} from './field-emblems.js'
import {createLogs} from './logs.js'
import {renderParty,siegeStatus} from './party-ui.js'
import {renderExchange} from './exchange-ui.js'
import {renderRenown,renderBounties} from './renown-ui.js'
import {forecastNotes} from './weather.js'
import {renderArena,renderTravel} from './arena-ui.js'
import {nearWaypoint} from './waypoints.js'
import {inVenue} from './duel-venue.js'
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const hints={
  melee:{accurate:'+3 Attack',aggressive:'+3 Strength',defensive:'+3 Defence',balanced:'+1 Attack, Strength and Defence'},
  ranged:{accurate:'+3 Ranged for aim and damage',aggressive:'1 tick faster, minimum 2 ticks',defensive:'+2 tiles, maximum 10',balanced:'+1 aim and defence'},
  magic:{accurate:'Higher spell accuracy',aggressive:'Spell sets the hit',defensive:'Also trains Defence',balanced:'+1 aim and defence'}
}
export function stanceButtons(current,style='melee'){
  const tips=hints[style]||hints.melee
  const buttons=Object.keys(tips).map(k=>{
    const label=style==='ranged'&&k==='defensive'?'Longrange':style==='ranged'&&k==='aggressive'?'Rapid':k
    const xp=trainingText(style,k)
    return '<button data-action="stance" data-value="'+k+'" aria-pressed="'+(k===current)+'" title="'+tips[k]+' · XP per damage · '+xp+'" aria-label="'+label+' · '+xp+'">'+label+'</button>'
  })
  return '<div class="stance-row">'+buttons.join('')+'</div><small class="stance-tip">'+tips[current]+' · XP per damage · '+trainingText(style,current)+'</small>'
}
export function combatSummary(s,target){
  const rows={'Max hit':s.previewMax??s.maxHit,Accuracy:Math.round(100*s.accuracy)+'%',DPS:s.dps.toFixed(1),Interval:s.speed.toFixed(2)+'s',Weight:(s.weight||0).toFixed(1)+' kg',Type:s.type}
  if(s.windup)rows['Wind-up']=s.windup+' ticks'
  if(s.strengthBonus!=null)rows[s.type==='ranged'?'Ranged bonus':'Strength bonus']='+'+s.strengthBonus
  if(s.ammoBonus)rows['Ammo']=s.ammoName+' +'+s.ammoBonus
  if(s.ammoRecovery)rows['Ammo saved']=s.ammoRecovery+'%'
  if(s.armorPierce)rows['Armour bypass']=s.armorPierce+'%'
  if(s.weakness)rows['Openings']=s.weakness
  if(s.openingGain){
    rows['Max hit bonus']='+'+s.openingGain
    rows['Attack roll']='+'+s.matchedBonus+'%'
  }
  else if(s.matchedBonus)rows['Matched damage']='+'+s.matchedBonus+'%'
  if(s.extraChance&&s.previewMax!==s.previewLow)rows['Mastery roll']=Math.round(s.extraChance*100)+'% for cap '+s.previewMax+', otherwise '+s.previewLow
  if(s.spellPercent!=null)rows['Spell damage']='+'+s.spellPercent+'%'
  if(s.targetArmor){
    const values=Object.values(s.targetArmor),low=Math.min(...values)
    if(low<Math.max(...values))rows['Lowest defence']=Object.keys(s.targetArmor).filter(k=>s.targetArmor[k]===low).join(' / ')
  }
  if(s.set)rows['Set bonus']=setDescriptions[s.set-8]
  if((s.set===8||s.set===11)&&Number.isFinite(s.rawSpeed)){
    const before=period(s.baseSpeed??(s.rawSpeed+.6)),now=period(s.rawSpeed)
    rows['Set timing']=before===now?now+' ticks · unchanged':before+' → '+now+' ticks per hit'
  }
  return '<div class="battle-stats">'+(target?'Against '+escape(target):'')+'<div>'+Object.entries(rows).map(([k,v])=>'<span>'+k+' <b>'+escape(v)+'</b></span>').join('')+'</div>Resistances · '+Object.entries(s.resistances||{}).map(([k,v])=>k+' '+v).join(' · ')+'</div>'
}
export function createJournal(game,panels){
  const dlg=document.createElement('dialog'),notice=document.createElement('div')
  const respond=document.createElement('button')
  respond.type='button'
  respond.onclick=()=>open('arena')
  notice.id='realm-notice';dlg.id='journal';dlg.setAttribute('aria-label','Realm')
  dlg.innerHTML='<header><button class="realm-back" aria-label="Realm menu">‹</button><span>Realm</span><button aria-label="Close realm">×</button></header><small></small><nav></nav><div class="journal-body"></div>'
  document.body.append(dlg,notice)
  const updateNotice=paintNotice(notice,respond)
  const body=dlg.lastChild,nav=dlg.querySelector('nav'),info=dlg.querySelector('small')
  let tab='menu',stamp='',feedId,preferred,lastDuel
  const logs=createLogs(game)
  let localSiege,resetUntil=0,resetName=''
  const tabs={exchange:renderExchange,party:renderParty,territories:(body,game)=>renderParty(body,game,true),bounties:renderBounties,renown:renderRenown,arena:renderArena,travel:renderTravel,logs:logs.render}
  const labels={menu:'Realm',exchange:'Grand Exchange',party:'Party',territories:'Territories',bounties:'Bounties',renown:'Renown',arena:'Duel Arena',travel:'Travel',logs:'Journal'}
  const back=dlg.querySelector('.realm-back')
  function select(k){
    tab=k;stamp='';body.replaceChildren();body.removeAttribute('style');body.scrollTop=0
    dlg.dataset.page=k
    dlg.setAttribute('aria-label',labels[k])
    dlg.querySelector('header span').textContent=labels[k]
    nav.hidden=k!=='menu'
    back.hidden=body.hidden=k==='menu'
    update()
  }
  const glyphs={exchange:'gold',party:'party',territories:'shield',bounties:'skull',renown:'crown',arena:'attack',travel:'map',logs:'scroll'}
  for(const k of Object.keys(tabs)){
    const b=document.createElement('button');b.dataset.tab=k;b.innerHTML=emblem(k==='arena'?'combat':k==='travel'?'realm':glyphs[k],icon)+'<span>'+labels[k]+'</span>'
    b.onclick=()=>select(k);nav.append(b)
  }
  back.onclick=()=>select('menu')
  dlg.querySelector('header button:last-child').onclick=()=>dlg.close()
  dlg.onclose=()=>{preferred=null}
  function open(k,id){
    if(!game.hero.hp||game.social?.trade?.status==='open')return
    panels.close();preferred=id
    dlg.showModal();select(k||'menu')
  }
  function update(){
    const h=game.hero,feed=game.renown?.feed?.[0]
    if(feed&&feed.id!==feedId){
      if(feedId!==undefined||Date.now()-feed.at<5000)game.log(feed.killer+' defeated '+feed.victim,'kill')
      feedId=feed.id
    }
    const t=game.party?.territories?.find(t=>Math.hypot(h.x-t.x,h.z-t.z)<=t.radius)
    const effects=[]
    // Keep a brief local reset notice when the last player steps off the banner.
    if(localSiege){
      const now=game.party?.territories?.find(p=>p.id===localSiege.id&&p.duration>0)
      if(now&&!now.contested&&!now.challenger&&now.seconds===0&&now.captureId===localSiege.captureId){
        resetUntil=Date.now()+3000
        resetName=now.name
        localSiege=null
      }else if(!now||now.captureId!==localSiege.captureId||Date.now()>localSiege.until)localSiege=null
    }
    if(t?.duration>0&&t.seconds>0){
      if(localSiege?.id!==t.id)localSiege={id:t.id,captureId:t.captureId}
      localSiege.until=Date.now()+1000
      resetUntil=0
    }
    if(t?.duration>0){
      const guards=t.guards?' · Guards '+t.guardsAlive+'/'+t.guards:''
      const status=t.name===resetName&&Date.now()<resetUntil&&!t.challenger&&!t.contested?'Capture reset':siegeStatus(t)
      effects.unshift(t.name+' · '+status+guards)
    }else if(!t&&Date.now()<resetUntil)effects.unshift(resetName+' · Capture reset')
    else if(t)effects.unshift(t.name+' · '+(t.contested?'Contested':t.challenger?t.challenger+' '+t.progress+'%':t.owner||'Unclaimed'))
    const duel=game.social?.duel
    const near=nearWaypoint(h)
    const pending=duel&&duel.status!=='active'
    const hunted=Math.ceil(((game.huntLock||0)-Date.now())/1000)
    if(hunted>0)effects.unshift('Located · Your character stays in the realm for '+Math.floor(hunted/60)+':'+String(hunted%60).padStart(2,'0'))
    if(game.rested>0)effects.unshift('Rested +50% skill XP')
    if(duel){
      if(!pending)effects.unshift(duel.startsAt>Date.now()?'Get ready · '+Math.ceil((duel.startsAt-Date.now())/1000):'Duel · '+duel.peer.name+' · '+Math.max(0,Math.ceil((duel.until-Date.now())/1000))+'s')
    }
    else if(near)effects.unshift('Set home · J → Travel')
    else if(inVenue(h))effects.unshift('Challenge · J → Arena')
    if(duel?.status==='active'&&lastDuel!=='active'&&dlg.open)dlg.close()
    lastDuel=duel?.status
    const msg=effects.join(' · ')
    const invitation=pending?(duel.status==='incoming'?'Review challenge from ':'View challenge to ')+duel.peer.name:''
    if(duel?.status!==notice.dataset.duel){
      if(duel)notice.dataset.duel=duel.status
      else delete notice.dataset.duel
    }
    updateNotice(game,msg,invitation)
    if(!dlg.open)return
    if(!h.hp||(h.hurt>0&&tab!=='logs'&&!(duel&&tab==='arena'))||game.social?.trade?.status==='open')return dlg.close()
    const w=game.weather||'Clear'
    const header=h.name+(h.title?' · '+h.title:'')+' · '+game.gold+'g · '+w
    if(info.textContent!==header){
      info.textContent=header
      info.title=forecastNotes[w]||''
    }
    if(tab==='menu')return
    const state=tab==='bounties'?[game.renown,game.gold]:tab==='arena'?[duel,game.social?.duelCandidates,game.area,game.gold,game.bag,game.equipped,h.quiver]:
      tab==='travel'?[h.boundHome,near,game.rested,game.area,game.testUnlock,game.bag,game.levels.magic,game.combatTimer>0,h.root>0,h.cd>0,game.inDuel()]:
      tab==='exchange'?[game.atExchange,game.exchange,game.bag,game.gold]:
      (tab==='party'||tab==='territories')?[game.party,game.social?.packs,game.bag]:game[tab]??null
    // Avoid rebuilding an open panel on every fractional timer update.
    const next=tab==='logs'?logs.version:tab==='party'||tab==='territories'?
      JSON.stringify(state,(key,value)=>key==='seconds'?Math.floor(value):
        key==='remaining'||key==='cooldown'?Math.ceil(value):value):JSON.stringify(state)
    if(next===stamp)return
    stamp=next
    if(tab==='arena')return renderArena(body,game,preferred)
    return tabs[tab](body,game)
  }
  return {open,update,record:logs.record,get visible(){return dlg.open}}
}
