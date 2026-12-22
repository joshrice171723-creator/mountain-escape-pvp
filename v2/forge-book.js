// The workshop reads the same recipes and tool ladder that validate a strike.
// Only explicit clicks send a command. Rendering never buys, consumes or equips.
import {forgeRecipes,smithingAward,miningForges,canWorkForge,swingTime} from './mining.js'
import {xpForLevel,MAX_LEVEL} from './progression.js'
import {approach} from './skill-actions.js'
import {workSpot} from './forge-sites.js'
import {itemArt} from './item-art.js'
// The characteristic split head and copper handle remain visible down to 23 px.
function pickArt(name){
  const edge=({iron:'#c5dae7',steel:'#e4eff5',mithril:'#a7c8ff',adamant:'#8be79e',runite:'#7be8ed',obsidian:'#bf9fe9',dragonsteel:'#ff9975'})[name]||'#cab296'
  return '<svg aria-hidden="true" viewBox="0 0 32 32"><g stroke="#22181e" stroke-width="1.4" stroke-linejoin="round">'+
    '<path fill="#b76832" d="M4 26 23 6l3 3L7 29z"/><path stroke="#f4b759" d="M6 26 23 8"/>'+
    '<path fill="'+edge+'" d="M5 5Q17 2 23 9t4 18l-5-10-5-5z"/>'+
    '<path stroke="#fff4ce" fill="none" d="M9 6Q22 4 26 19"/><path fill="#d39541" d="m16 12 5-6 5 5-5 6z"/>'+
    '<path stroke="#fde8a9" d="m19 12 3-3"/></g></svg>'
}

const bars=forgeRecipes.filter(r=>r.action==='smelt')
const count=(list,key)=>list?.reduce((n,id)=>n+Number(id===key),0)||0
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const inBag=(g,id)=>count(g.bag,id)
const toTier=r=>bars.find(b=>r.inputs[b.id])?.id
const available=(g,r)=>Object.entries(r.inputs).every(([id,n])=>inBag(g,id)>=n)

export function visitForge(view,site=miningForges[0],page=''){
  const g=view.game
  if(!site||!g.hero.hp||g.inDuel()||g.hero.galleryY||view.scope)return
  view.pendingSkill=view.pendingCut=null
  const go=()=>view.openForge?.(site,page)
  const distance=Math.hypot(g.hero.x-site.x,g.hero.z-site.z)
  if(distance>=1.9&&canWorkForge(g,site)&&!g.hero.moving)return go()
  // The bank to Torren takes longer than a nearby resource approach at a walk.
  approach(view,workSpot(site),.6,go,Math.max(30,Math.ceil(distance)+34))
}

export function planForge(g,m,r){
  const equipped=m.picks.find(p=>p.id===m.pick)??m.picks[0]
  const owned=r.upgrade&&equipped.level>=r.level
  const skill=r.action!=='pick'&&m.smithing<r.level?'Smithing '+r.level:
    r.upgrade&&m.mining<r.level?'Mining '+r.level:''
  const needs=Object.entries(r.inputs).map(([key,n])=>{
    const held=inBag(g,key),stored=count(g.stash,key)
    return {key,held,n,stored}
  })
  const short=needs.some(i=>i.held<i.n)
  const lock=owned?(equipped.id===r.upgrade?'Equipped':'Outgrown'):skill||
    (r.action==='pick'&&g.gold<r.price?'Need gold':short?'Need items':'')
  return {needs,lock,xp:r.action==='pick'?0:smithingAward(r)}
}

export function createForge(g,items){
  let site,tab,metal,until=0,entryMessage
  const now=()=>performance.now()
  function enter(place,page){
    site=place
    const m=g.mining
    const usable=r=>m.smithing>=r.level&&available(g,r)
    const ready=bars.findLast(usable)
    const ingot=bars.findLast(r=>inBag(g,r.id)>0)
    metal=(ingot??ready??bars.findLast(r=>m.smithing>=r.level)??bars[0]).id
    tab=page||(ready?'smelt':ingot?'smith':'smelt')
    entryMessage=m.status
  }
  function rows(m){
    if(tab==='pick')return m.picks.slice(1).map(p=>({action:'pick',name:p.name,id:p.id,
      level:p.level,price:p.price,upgrade:p.id,inputs:{}}))
    if(tab==='smith')return forgeRecipes.filter(r=>r.action==='smith'&&toTier(r)===metal).sort((a,b)=>Number(!!b.upgrade)-Number(!!a.upgrade))
    return bars
  }
  function stamp(){
    const m=g.mining
    return JSON.stringify([m.status,m.pick,m.mining,m.smithing,g.smithXP,tab,metal,now()<until,g.stash])
  }
  const active=()=>site&&canWorkForge(g,site)
  const option=(type,id,name,on)=>'<button type="button" data-action="'+type+'" data-value="'+id+'" aria-pressed="'+on+'">'+name+'</button>'
  function act(action,value){
    if(!active())return
    const m=g.mining
    if(action==='forge-tab'){
      if(['smelt','smith','pick'].includes(value))tab=value
      return true
    }
    if(action==='forge-metal'){
      if(bars.some(r=>r.id===value))metal=value
      return true
    }
    const r=rows(m).find(r=>r.id===value)
    if(!r||now()<until||planForge(g,m,r).lock)return
    if(g.mine(r.action,r.id)!==false){
      if(r.action==='smelt')metal=r.id
      until=now()+(r.action==='pick'?400:1050)
      entryMessage=''
    }
  }
  function render(){
    const m=g.mining,activeTool=m.picks.find(p=>p.id===m.pick)||m.picks[0]
    const skill=m.smithing
    const remaining=skill>=MAX_LEVEL?'Max level':Math.max(0,xpForLevel(skill+1)-(g.smithXP??0))+' XP to '+(skill+1)
    const controls=option('forge-tab','smelt','Smelt',tab==='smelt')+option('forge-tab','smith','Smith gear',tab==='smith')+option('forge-tab','pick','Buy a pick',tab==='pick')
    const selector=tab!=='smith'?'':'<div class="forge-metals">'+bars.map(r=>
      option('forge-metal',r.id,r.name.replace(/ bar$/i,'')+' <b>'+inBag(g,r.id)+'</b>',metal===r.id)).join('')+'</div>'
    const list=rows(m)
    const row=r=>{
      const {needs,lock,xp}=planForge(g,m,r)
      const tool=r.upgrade&&m.picks.find(p=>p.id===r.upgrade)
      const visual=tool?pickArt(tool.id):itemArt(items[r.id])
      const art=tool?'<div class="forge-art">'+visual+'</div>':
        '<button type="button" class="forge-art" data-action="stats" data-value="'+r.id+'" aria-label="Inspect '+safe(r.name)+'">'+visual+'</button>'
      const requirement=!tool&&items[r.id]?.requirement
      const equip=requirement?requirement.skill[0].toUpperCase()+requirement.skill.slice(1)+' '+requirement.level:''
      const benefit=tool?swingTime(tool,m.mining)+'s per swing'+
        (tool.id==='dragonsteel'&&m.mining<85?' · '+swingTime(tool,85)+'s at Mining 85':''):''
      const material=needs.map(({key,held,n,stored})=>
        '<span class="'+(held>=n?'enough':'short')+'">'+safe(items[key]?.name||key)+' '+held+'/'+n+
        (held<n&&stored?' ('+stored+' banked)':'')+'</span>').join(' · ')
      const verb=r.action==='pick'?'Buy':r.action==='smelt'?'Smelt':'Smith'
      const key=r.action==='pick'?'Mining':'Smithing'
      const hint=benefit?' · '+benefit:equip?' · Equip at '+safe(equip):''
      return '<div class="forge-row '+(lock?'locked':'ready')+'">'+art+'<div><b>'+safe(r.name)+'</b>'+
        '<small>'+key+' '+r.level+(xp?' · +'+xp+' XP':'')+hint+'</small><small>'+(material||r.price+' gold')+'</small></div>'+
        '<button type="button" class="fp-act" data-action="forge-make" data-value="'+r.id+'" aria-label="'+safe((lock||verb)+' · '+r.name)+'"'+
        (lock||now()<until?' disabled':'')+'>'+(lock||verb)+'</button></div>'
    }
    const message=m.status&&entryMessage!==m.status?m.status:''
    const tip=tab==='smelt'?'Smelt carried ore. Use bars under Smith gear.':tab==='smith'?'Choose a metal. Counts show bars in your pack.':'Buying equips a new pickaxe. You can also smith one.'
    return '<div class="forge-book"><div class="forge-skill"><b>Smithing '+skill+'</b><span>'+remaining+'</span><span>Mining '+m.mining+'</span></div>'+
      '<div class="forge-kit">'+pickArt(activeTool.id)+' '+activeTool.name+' · '+swingTime(activeTool,m.mining)+'s per swing <b>'+g.gold+' gold</b></div>'+
      '<div class="forge-tabs">'+controls+'</div>'+selector+
      '<div class="forge-note" role="status">'+safe(message||tip)+'</div>'+
      '<div class="forge-list">'+list.map(row).join('')+'</div></div>'
  }
  return {enter,render,active,act,stamp}
}
