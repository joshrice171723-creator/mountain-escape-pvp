import {baseItemId} from './gear-instances.js'
import {ticks} from './gameplay-clock.js'
import {privatePageCost,commitPage} from './specialist-effects.js'
export {specialistSpeed,specialistAim,specialistResistance,specialistImpact,tickSpecialistActor,tickSpecialists} from './specialist-effects.js'
import {pvpBuildLevel} from './progression.js'

// Combat/Books.csv supplies cooldowns and effects, but no item casting costs.
const sources=new Map([
  ["Aegis",{requirements:'D145 H140',actions:[
    ["Brace","Brace",24.0,"reduce next hit 40% within 3s"],
    ["Challenge","Expose",20.0,"Force one eligible monster for 4s at 8u"],
    ["Intercept","Intercept",25.0,"redirect 30% damage to caster for 4s"],
    ["Shield wall","Shelter",40.0,"reduce incoming damage 15% for 5s"],
    ["Fortify","Endure",35.0,"gain temporary 12% max HP barrier for 6s"],
    ["Hold","Guard",25.0,"reduce direct hits 22% for 3s"],
  ]}],
  ["Astral Codex",{requirements:'M145',actions:[
    ["Shift","Sprint",22.0,"run speed +12% for 3s without bypassing roots"],
    ["Mirage","Guard",25.0,"reduce direct hits 22% for 3s"],
    ["Stars","Storm",18.0,"130% spell hit in radius 4 after 1.3s warning"],
    ["Astral veil","Ward",22.0,"absorb 8% target max HP for 5s"],
  ]}],
  ["Blood Grimoire",{requirements:'M130 H125',actions:[
    ["Siphon","Drain",20.0,"remove 8% current prayer and heal self 3% max HP"],
    ["Sacrifice","Endure",35.0,"gain temporary 12% max HP barrier for 6s"],
    ["Wound","Bleed",14.0,"25% physical hit every 2s three times"],
    ["Renew","Mend",25.0,"restore 9% max HP over 6s"],
  ]}],
  ["Bloodbound scythe",{requirements:'S140 H135',actions:[
    ["Reap","Smash",14.0,"145% physical hit after 0.9s warning"],
    ["Wound","Bleed",14.0,"25% physical hit every 2s three times"],
    ["Harvest","Drain",20.0,"remove 8% current prayer and heal self 3% max HP"],
    ["Survive","Mend",25.0,"restore 9% max HP over 6s"],
    ["Blood price","Endure",35.0,"gain temporary 12% max HP barrier for 6s"],
  ]}],
  ["Book of Cataclysm",{requirements:'M180',actions:[
    ["Meteor","Storm",18.0,"130% spell hit in radius 4 after 1.3s warning"],
    ["Combust","Burn",15.0,"30% spell hit every 2s three times"],
    ["Ash","Expose",18.0,"lower guard mitigation by 8% for 4s"],
    ["Crack","Fracture",18.0,"reduce equipment resistance 15% for 5s"],
  ]}],
  ["Cataclysm staff",{requirements:'M185',actions:[
    ["Cinder","Burn",15.0,"30% spell hit every 2s three times"],
    ["Blast","Storm",18.0,"130% spell hit in radius 4 after 1.3s warning"],
    ["Glass wave","Fracture",18.0,"reduce equipment resistance 15% for 5s"],
    ["Flash","Expose",18.0,"lower guard mitigation by 8% for 4s"],
    ["Inferno","Storm",45.0,"Two 80% waves 1s apart"],
  ]}],
  ["Divine Conduit",{requirements:'P185',actions:[
    ["Bless","Ward",22.0,"absorb 8% target max HP for 5s"],
    ["Cover","Shelter",40.0,"reduce incoming damage 15% for 5s"],
    ["Grace","Restore",14.0,"restore 12% target max HP after 1s cast"],
    ["Transfer","Intercept",25.0,"redirect 30% damage to caster for 4s"],
    ["Sustain","Mend",25.0,"restore 9% max HP over 6s"],
    ["Resolve","Brace",24.0,"reduce next hit 40% within 3s"],
    ["Spirit","Endure",35.0,"gain temporary 12% max HP barrier for 6s"],
    ["Resist","Guard",25.0,"reduce direct hits 22% for 3s"],
  ]}],
  ["Divine Revelation",{requirements:'P145 M140',actions:[
    ["Revive","Restore",180.0,"Only eligible PvE revive at 25% HP"],
    ["Grace","Restore",14.0,"restore 12% target max HP after 1s cast"],
    ["Salvation","Ward",22.0,"absorb 8% target max HP for 5s"],
    ["Fellowship","Shelter",40.0,"reduce incoming damage 15% for 5s"],
  ]}],
  ["Eternal Light",{requirements:'M140 P145',actions:[
    ["Light pulse","Restore",1.5,"Heal 3% HP"],
    ["Greater heal","Restore",6.0,"Heal 12% HP"],
    ["Renewing light","Restore",12.0,"Heal 2% HP each second for 6s"],
    ["Chain light","Restore",15.0,"Heal four allies 6% each"],
    ["Purification","Ward",18.0,"Remove poison and bleed"],
    ["Sanctuary","Shelter",30.0,"Heal party 2% per second for 5s"],
    ["Return","Restore",180.0,"Revive one consenting ally at 25% HP in eligible PvE instance only"],
    ["Intervention","Shelter",300.0,"Heal party 25% once"],
  ]}],
  ["Eternity",{requirements:'P185',actions:[
    ["Aura","Shelter",40.0,"reduce incoming damage 15% for 5s"],
    ["Devotion","Ward",22.0,"absorb 8% target max HP for 5s"],
    ["Renew","Restore",14.0,"restore 12% target max HP after 1s cast"],
    ["Resolve","Endure",35.0,"gain temporary 12% max HP barrier for 6s"],
  ]}],
  ["Frostweaver",{requirements:'D135 M140',actions:[
    ["Freeze","Chill",22.0,"root 2s subject to immunity"],
    ["Shard","Storm",18.0,"130% spell hit in radius 4 after 1.3s warning"],
    ["Frozen guard","Guard",25.0,"reduce direct hits 22% for 3s"],
    ["Ice wall","Brace",24.0,"reduce next hit 40% within 3s"],
    ["Shiver","Expose",18.0,"lower guard mitigation by 8% for 4s"],
    ["Hail","Storm",40.0,"80% spell plus 20% slow for 3s"],
    ["Thaw","Mend",25.0,"restore 9% max HP over 6s"],
  ]}],
  ["Glacial Codex",{requirements:'M115',actions:[
    ["Frost","Chill",22.0,"root 2s subject to immunity"],
    ["Rime","Guard",25.0,"reduce direct hits 22% for 3s"],
    ["Shards","Storm",18.0,"130% spell hit in radius 4 after 1.3s warning"],
    ["Ice cover","Brace",24.0,"reduce next hit 40% within 3s"],
  ]}],
  ["Horizon greatbow",{requirements:'R185',actions:[
    ["Sight","Mark",16.0,"gain 8 accuracy points against target for 6s"],
    ["Split","Volley",12.0,"two 60% shots with independent rolls"],
    ["Pierce","Fracture",18.0,"reduce equipment resistance 15% for 5s"],
    ["Withdraw","Sprint",22.0,"run speed +12% for 3s without bypassing roots"],
    ["Bodkin","Expose",18.0,"lower guard mitigation by 8% for 4s"],
    ["High arc","Volley",40.0,"Three arrows at 45% each"],
  ]}],
  ["Judgment hammer",{requirements:'D140 P140',actions:[
    ["Block","Guard",25.0,"reduce direct hits 22% for 3s"],
    ["Consecrate","Mend",25.0,"restore 9% max HP over 6s"],
    ["Judge","Strike",8.0,"115% weapon hit"],
    ["Shield","Ward",22.0,"absorb 8% target max HP for 5s"],
    ["Protect","Intercept",25.0,"redirect 30% damage to caster for 4s"],
    ["Repel","Brace",24.0,"reduce next hit 40% within 3s"],
  ]}],
  ["Judgment scripture",{requirements:'P125 S120',actions:[
    ["Smite","Strike",8.0,"115% weapon hit"],
    ["Judgment","Fracture",18.0,"reduce equipment resistance 15% for 5s"],
    ["Bless","Restore",14.0,"restore 12% target max HP after 1s cast"],
    ["Guard","Brace",24.0,"reduce next hit 40% within 3s"],
  ]}],
  ["Martyr testament",{requirements:'P135 H125',actions:[
    ["Sacrifice","Intercept",25.0,"redirect 30% damage to caster for 4s"],
    ["Share","Restore",14.0,"restore 12% target max HP after 1s cast"],
    ["Fortitude","Endure",35.0,"gain temporary 12% max HP barrier for 6s"],
    ["Chant","Shelter",40.0,"reduce incoming damage 15% for 5s"],
  ]}],
  ["Purity",{requirements:'P115',actions:[
    ["Cleanse","Ward",18.0,"Remove poison or bleed"],
    ["Resist","Guard",25.0,"reduce direct hits 22% for 3s"],
    ["Balm","Restore",14.0,"restore 12% target max HP after 1s cast"],
    ["Steady","Brace",24.0,"reduce next hit 40% within 3s"],
  ]}],
  ["Restoration",{requirements:'P105 M105',actions:[
    ["Heal","Restore",14.0,"restore 12% target max HP after 1s cast"],
    ["Renew","Mend",25.0,"restore 9% max HP over 6s"],
    ["Protect","Ward",22.0,"absorb 8% target max HP for 5s"],
    ["Gather","Shelter",40.0,"reduce incoming damage 15% for 5s"],
  ]}],
  ["Sanctuary",{requirements:'P125 D115',actions:[
    ["Cover","Shelter",40.0,"reduce incoming damage 15% for 5s"],
    ["Shield","Ward",22.0,"absorb 8% target max HP for 5s"],
    ["Block","Guard",25.0,"reduce direct hits 22% for 3s"],
    ["Transfer","Intercept",25.0,"redirect 30% damage to caster for 4s"],
  ]}],
  ["Scripture of Life",{requirements:'P130 M125',actions:[
    ["Heal","Restore",14.0,"restore 12% target max HP after 1s cast"],
    ["Mend","Mend",25.0,"restore 9% max HP over 6s"],
    ["Life shield","Ward",22.0,"absorb 8% target max HP for 5s"],
    ["Group grace","Shelter",40.0,"reduce incoming damage 15% for 5s"],
  ]}],
  ["Shadow Tome",{requirements:'M120 A115',actions:[
    ["Slip","Sprint",22.0,"run speed +12% for 3s without bypassing roots"],
    ["Shade","Guard",25.0,"reduce direct hits 22% for 3s"],
    ["Ambush","Strike",8.0,"115% weapon hit"],
    ["Dark mark","Mark",16.0,"gain 8 accuracy points against target for 6s"],
  ]}],
  ["Stormcaller",{requirements:'M125',actions:[
    ["Bolt","Storm",18.0,"130% spell hit in radius 4 after 1.3s warning"],
    ["Spark","Burn",15.0,"30% spell hit every 2s three times"],
    ["Gale","Sprint",22.0,"run speed +12% for 3s without bypassing roots"],
    ["Surge","Expose",18.0,"lower guard mitigation by 8% for 4s"],
  ]}],
  ["Tome of Binding",{requirements:'M130 D120',actions:[
    ["Tether","Chill",22.0,"root 2s subject to immunity"],
    ["Seal","Expose",18.0,"lower guard mitigation by 8% for 4s"],
    ["Bind","Mark",16.0,"gain 8 accuracy points against target for 6s"],
    ["Ward","Guard",25.0,"reduce direct hits 22% for 3s"],
  ]}],
  ["Tome of Embers",{requirements:'M105',actions:[
    ["Ember","Burn",15.0,"30% spell hit every 2s three times"],
    ["Detonate","Storm",18.0,"130% spell hit in radius 4 after 1.3s warning"],
    ["Scorch","Expose",18.0,"lower guard mitigation by 8% for 4s"],
    ["Flame veil","Guard",25.0,"reduce direct hits 22% for 3s"],
  ]}],
  ["Twin Fangs",{requirements:'A145 S140',actions:[
    ["Rear cut","Strike",8.0,"115% weapon hit"],
    ["Open wound","Bleed",14.0,"25% physical hit every 2s three times"],
    ["Fade","Sprint",22.0,"run speed +12% for 3s without bypassing roots"],
    ["Venom","Drain",20.0,"remove 8% current prayer and heal self 3% max HP"],
    ["Parry","Guard",25.0,"reduce direct hits 22% for 3s"],
    ["Finish","Strike",35.0,"150% against targets under 20% HP"],
  ]}],
  ["Worldbreaker",{requirements:'S185',actions:[
    ["Breach","Fracture",18.0,"reduce equipment resistance 15% for 5s"],
    ["Cleave","Smash",14.0,"145% physical hit after 0.9s warning"],
    ["Rupture","Bleed",14.0,"25% physical hit every 2s three times"],
    ["Pulverize","Smash",30.0,"175% after 1.4s warning"],
    ["Plant feet","Brace",24.0,"reduce next hit 40% within 3s"],
  ]}],
])
const skillNames={A:'attack',S:'strength',D:'defence',R:'ranged',H:'hitpoints',P:'prayer',M:'magic'}

const bookNames=['Astral Codex','Blood Grimoire','Book of Cataclysm','Divine Revelation',
  'Eternity','Glacial Codex','Judgment scripture','Martyr testament','Purity','Restoration',
  'Sanctuary','Scripture of Life','Shadow Tome','Stormcaller','Tome of Binding','Tome of Embers']
export const specialistBooks=bookNames.map(name=>{
  const id='book'+name.replaceAll(' ','')
  const {requirements}=sources.get(name)
  const gates=Object.fromEntries(requirements.split(' ').map(code=>[skillNames[code[0]],Number(code.slice(1))]))
  return {id,name,gates,price:14000,role:'Book'}
})
const ranges={
  Expose:['enemy',18],Strike:['enemy',2],Fracture:['enemy',3],Smash:['cone',4],
  Guard:['self',0],Brace:['self',0],Mend:['self',0],Endure:['self',0],
  Mark:['enemy',30],Volley:['enemy',26],Burn:['enemy',24],Storm:['ground',24],
  Ward:['ally',14],Shelter:['party',8],Bleed:['enemy',2],Drain:['enemy',14],
  Restore:['ally',16],Intercept:['ally',8],Chill:['enemy',18],Sprint:['self',0]
}
// Exact book effects distinguish actions that share a family and cooldown.
// The same effect on different sources shares one draft cooldown key.
const profiles=new Map([
  ["115% weapon hit",['strike',8]],
  ["130% spell hit in radius 4 after 1.3s warning",['blast',8]],
  ["145% physical hit after 0.9s warning",['cleave',8]],
  ["150% against targets under 20% HP",['finish',8]],
  ["175% after 1.4s warning",['pulverize',8]],
  ["25% physical hit every 2s three times",['bleed',8]],
  ["30% spell hit every 2s three times",['burn',8]],
  ["80% spell plus 20% slow for 3s",['hail',8]],
  ["absorb 8% target max HP for 5s",['ward',10]],
  ["Force one eligible monster for 4s at 8u",['challenge',10]],
  ["gain 8 accuracy points against target for 6s",['mark',10]],
  ["gain temporary 12% max HP barrier for 6s",['endure',10]],
  ["Heal 12% HP",['greaterHeal',10]],
  ["Heal 2% HP each second for 6s",['renewingLight',10]],
  ["Heal 3% HP",['pulse',10]],
  ["Heal four allies 6% each",['chainLight',10]],
  ["Heal party 2% per second for 5s",['sanctuary',10]],
  ["Heal party 25% once",['intervention',25]],
  ["lower guard mitigation by 8% for 4s",['expose',10]],
  ["Only eligible PvE revive at 25% HP",['revive',25]],
  ["redirect 30% damage to caster for 4s",['intercept',10]],
  ["reduce direct hits 22% for 3s",['guard',10]],
  ["reduce equipment resistance 15% for 5s",['fracture',10]],
  ["reduce incoming damage 15% for 5s",['shelter',10]],
  ["reduce next hit 40% within 3s",['brace',10]],
  ["remove 8% current prayer and heal self 3% max HP",['drain',10]],
  ["Remove poison and bleed",['purification',14]],
  ["Remove poison or bleed",['cleanse',14]],
  ["restore 12% target max HP after 1s cast",['restore',10]],
  ["restore 9% max HP over 6s",['mend',10]],
  ["Revive one consenting ally at 25% HP in eligible PvE instance only",['revive',25]],
  ["root 2s subject to immunity",['chill',10]],
  ["run speed +12% for 3s without bypassing roots",['sprint',14]],
  ["Three arrows at 45% each",['highArc',8]],
  ["two 60% shots with independent rolls",['volley',8]],
  ["Two 80% waves 1s apart",['inferno',8]],
])

export const effectTiming=text=>text.replace(/(\d+(?:\.\d+)?)s\b/g,(_,seconds)=>ticks(Number(seconds))*6/10+'s')
function describeAction(sourceId,eligible,[name,family,cooldown,effect]){
  const [key,cost]=profiles.get(effect)
  const [target,range]=key==='challenge'?['monster',8]:key==='revive'?['fallenAlly',16]:ranges[family]
  const id=sourceId+'/'+name,price=privatePageCost('page_'+key)
  return {id,sourceId,name,family,cooldown:ticks(cooldown)*6/10,effect,eligible,
    canonicalId:'page_'+key,target,range,resource:'mana',cost:price??cost,costStatus:price?'private':'provisional',castable:eligible&&price>0}
}

// This preview is intentionally side-effect free, including when funds are sufficient.
export function specialistReadiness(game,items,id){
  const command=specialistCommand(game,items,id)
  if(!command)return {command:null,castable:false,reasons:['Source is not equipped.']}
  const reasons=[]
  const remaining=Math.max(game.masteryCooldowns?.shared??0,game.masteryCooldowns?.[command.canonicalId]??0)
  if(!command.eligible)reasons.push('Source requirements are not met.')
  if(!(game.hero.hp>0)||game.hero.dead)reasons.push('Character is not alive.')
  if(remaining>0)reasons.push('Cooldown is active.')
  if(!(game.mana>=command.cost))reasons.push('Insufficient mana.')
  if(command.costStatus!=='private')reasons.push('Item action and cost await approval.')
  return {command,remaining,reasons,castable:!reasons.length}
}
export function specialistPages(game,items){
  const hero=game.hero,pages=[]
  for(const slot of ['weapon','shield']){
    const sourceId=hero.equipped?.[slot],item=items[sourceId]
    const source=sources.get(items[baseItemId(sourceId)]?.name)
    if(!source||item?.slot!==slot)continue
    const requirements=source.requirements.split(' ').map(code=>{
      const skill=skillNames[code[0]],level=Number(code.slice(1))
      return {skill,level,current:pvpBuildLevel(game,skill)}
    })
    const eligible=!hero.inactive?.includes(slot)&&!game.duelRules?.()?.unarmored&&
      !(slot==='shield'&&items[hero.equipped.weapon]?.twoHanded)&&
      requirements.every(r=>r.current>=r.level)&&game.meetsRequirement(sourceId)
    const commands=source.actions.map(action=>describeAction(sourceId,eligible,action))
    pages.push({sourceId,name:item.name,slot,requirements,eligible,commands})
  }
  return pages
}

// Recheck the current equipment on every lookup. No resource, XP or effect mutations.
export function specialistCommand(game,items,id){
  for(const page of specialistPages(game,items)){
    const command=page.commands.find(entry=>entry.id===id)
    if(command)return command
  }
  return null
}

export function useSpecialist(game,items,id,targetId,requestId){
  const check=specialistReadiness(game,items,id)
  return check.castable&&commitPage(game,check.command,targetId,requestId)
}

export function specialistPagePreview(game,items,cast){
  const fragment=document.createDocumentFragment()
  for(const page of specialistPages(game,items)){
    const details=document.createElement('details')
    details.dataset.skills=page.requirements.map(r=>r.skill).join(' ')
    details.dataset.eligible=String(page.eligible)
    details.style.padding='10px 14px'
    const summary=document.createElement('summary')
    summary.style.cursor='pointer'
    summary.textContent=page.name+' · '+page.commands.length+' abilities · '+(page.eligible?'Equipped':'Locked')
    const note=document.createElement('p')
    note.textContent='Training + PvP · '+page.requirements.map(r=>r.skill+' '+r.current+'/'+r.level).join(' · ')+
      (page.commands.some(c=>c.target==='fallenAlly')?'. Revive requires consent from a fallen party member within 16 units in an eligible dungeon.':'')
    details.append(summary,note)
    for(const command of page.commands){
      const row=document.createElement('p')
      row.dataset.ability=command.name
      const title=document.createElement('strong')
      title.textContent=command.name
      const effect=effectTiming(command.effect)
      row.append(title,' · '+command.family+' · '+command.target+' · '+command.range+'u · '+command.cost+(' mana'+(command.costStatus==='private'?'':' (draft)'))+' · '+command.cooldown+'s cooldown',document.createElement('br'),effect)
      if(command.castable&&cast){
        const button=document.createElement('button')
        button.textContent='Cast'
        button.setAttribute('aria-label','Cast '+command.name+' with '+page.name)
        button.onclick=()=>cast(command.id,command.target)
        row.append(button)
      }
      details.append(row)
    }
    fragment.append(details)
  }
  return fragment
}
