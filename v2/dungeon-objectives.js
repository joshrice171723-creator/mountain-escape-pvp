import {tickVaultSites} from './ashen-hall/site-events.js'
import {awardObjective} from './underground-awards.js'
// Objectives belong to one private run. A rejected action never moves the
// player, consumes a pickup or starts another wave.
function deny(g,text){g.log(text);return false}
function cleared(r,id){
  const group=r.monsters.filter(a=>a.encounterId===id)
  return group.length>0&&group.every(a=>a.hp<=0)
}
export function canUseStair(g,r,p){
  if(p.kind==='lift')return r.monsters.some(a=>a.kind==='Boss'&&a.hp<=0)||deny(g,'Defeat the final boss first.')
  if(p.kind!=='stair')return false
  if(p.nextFloor<p.floor)return true
  const index=r.d.index,floor=index===6&&p.letter==='C'?2:p.floor
  if(index===4){
    const first=p.letter==='A',missing=[]
    if(!r.used.has(first?'Release captive':'Shield cart'))missing.push(first?'free the wheelwright':'secure the shield cart')
    if(r.monsters.some(a=>a.floor===floor&&a.kind==='Mini-boss'&&a.hp>0))
      missing.push(first?'defeat Gaoler Tarn':'defeat Captain Vey')
    return !missing.length||deny(g,'Stair '+p.letter+' locked · '+missing.join(' and ')+'.')
  }
  if(r.monsters.some(a=>a.kind==='Mini-boss'&&a.floor===floor&&a.hp>0))return deny(g,'Defeat the floor guardians first.')
  const required=({
    5:{C:['West anchor','East anchor'],D:['Choir seal']},
    6:{C:['Bell loft']},
    8:{A:['Cooling well'],B:['2 West valve','2 East valve']}
  })[index]?.[p.letter]
  const missing=required?.find(name=>!r.used.has(name))
  return !missing||deny(g,'Complete '+missing.replace(/^2 /,'')+' first.')
}

const clues={
  H1:'Follow the shield west for the Guard seal or the key east for the Thief seal.',
  H2:'West leads to the kennels. East leads to the lens. The cache is northwest.',
  H4:'The Magistrate erased nine witnesses. The archive still holds their accounts.',
  J1:'Break sight around the stone corner before the jackals spring.',
  J2:'West to the coffers. The rope descends to the northwest cache at Agility 60.',
  J3:'A burnt note reads “Debt before witness. Verdict last.”',
  J4:'Use the low rail to shoot. Watch the gap at each end.',
  F1:'A bent hinge betrays a false coffer. Draw it away from its neighbour.',
  F2:'Strike one lid at a time. Step outside the fan as it opens.',
  F3:'A light step across the plate. A heavier step answers.',
  F4:'The western stair leads to the Guard seal.',
  G2:'Wait for the second knock. Move behind the shield before the charge.',
  G3:'The torn standard points north to the seal.',
  G4:'Pull a single watch away from the bell. Leave the opposite flank open.',
  M3:'The Magistrate vents the center. Keep an escape lane clear.',
  M4:'The verdict bears a witness mark. Inspect the three folios in the archive.',
  T2:'The cut purse holds a key-shaped brass token.',
  T3:'Break sight behind the screen to interrupt a marked shot.',
  T4:'The corridor west leads through the archive to the cache.',
  Fa:'The hinge hides a wire running east to the dart receiver.',
  S3:'Light sweeps across the room, then along it. Follow the outer wall.',
  S4:'Follow the key north for the Thief seal. The gavel marks the Magistrate.'
}
export function useDungeonObjective(g,r,p){
  if(p.kind!=='objective')return false
  if(p.requiredAgility)return g.agilityLevel>=p.requiredAgility||deny(g,'Requires Agility '+p.requiredAgility+'.')
  const {name,site}=p,used=r.used
  const fail=text=>deny(g,text)
  const need=key=>'Complete '+key+' first.'
  const id=g.hero.id
  let text=clues[site]??name+' complete.'
  if(p.rope!=null){
    if(r.members.size!==1)return fail('Use the west and east bells with your team.')
    if(brokenRope(r,p))return fail('This pillar has fallen.')
    const phase=r.monsters.find(a=>a.kind==='Boss')?.phase
    if(!phase?.due)return fail('The rope wakes when the Juror calls for a bell.')
    return channel(g,r,p,6,phase.turn%2?'East bell':'West bell',phase.due)
  }
  if(name.endsWith(' anchor')){
    if(used.has(name))return fail('This anchor is broken.')
    if(!cleared(r,name==='West anchor'?'M12U-2-G3':'M12U-2-G4'))
      return fail('Lure the guardian into the anchor or defeat it to free the winch.')
    return channel(g,r,p,4)
  }
  if(site==='return')return true
  if(site==='Ab')return used.has('Hidden index switch')||fail('The panel is locked. Read the three folios and inspect the index switch.')
  if(site==='Aa'&&!used.has('Read verdict'))return fail('The index has three notches. Read debt, witness and verdict in order.')
  if(site==='A2'&&!used.has('Read debt'))return fail('Read debt first. The western page lights up.')
  if(site==='A3'&&!used.has('Read witness'))return fail('Read witness first. The northern page lights up.')
  if(site==='A3'||site==='A4'&&used.has('Read verdict'))text='Two alarm guards flank the cache. The north index switch is ready.'
  if(site==='Aa')text='The panel north of the archive slides open. Use it to enter the annex.'
  if(site==='S3')text='The next beam runs '+(r.vertical?'north to south.':'west to east.')
  if(site==='Hc'){
    if(!used.has('Shield rubbing')||!used.has('Key rubbing'))return fail('Inspect both shield and key rubbings first.')
    text='Three notches mark the north wall of the Burnt Archive.'
  }
  if(site==='H3'||site==='C4'||site==='C3')text=r.cache?
    'Cache opened with '+r.cache.count+' seal(s). '+r.cache.pending.size+' unclaimed shares.':
    'One seal pays one fragment per adventurer. Two pay double and trigger an alarm. Leaving forfeits carried seals.'
  if(site==='Ac'){
    const key='Witness leaf:'+id
    if(used.has(key))return fail('You have read this witness leaf.')
    if(!awardObjective(r,g,'witnessLeaf',1))return fail('The reliquary is closed.')
    used.add(key)
    text='Nine names, scraped from the ledger. One witness leaf remains.'
  }
  if(site==='Cc'){
    if(!r.challengeEnd||r.challengeEnd<=r.tick||used.has(name)||used.has('Challenge resolved'))return fail('The brake is unavailable.')
    if([...r.channels?.values()??[]].some(job=>job.p===p))return fail('The brake is in use.')
    return channel(g,r,p,2)
  }
  if(site==='Ga'||site==='Gb'){
    if(used.has('Broken barricade'))return fail('The way is open.')
    return channel(g,r,p,2)
  }
  if(site==='S1'||site==='S2'){
    if(r.tick<(r.dialReady??0))return fail('The shared dial is cooling.')
    r.dialReady=r.tick+18
    r.suppressPulse=true
    text='The next beam will be suppressed.'
  }
  if(site==='Tc'){
    if(r.cartGoal&&r.cartGoal!==r.vaultView?.cart)return fail('The cart is in motion. Clear its next position.')
    return channel(g,r,p,2)
  }
  if(site==='Fb'&&(used.has('Disarmed coffer')||used.has('Trapped coffer')))return fail('The coffer is empty.')
  if(site==='Fb'&&used.has('Broken hinge clue'))return channel(g,r,p,3,'Disarmed coffer')
  if(site==='Cb')text=r.challengeEnd?'Last Withdrawal · '+(r.challengeEnd-r.tick)+' ticks remain.':'The drum is idle.'
  if(site==='Ca'){
    if(r.cache)return fail('The challenge closed when the cache opened.')
    used.add('Vote:'+id)
    text='Last Withdrawal vote recorded. Each participant must opt in before a double opening.'
  }
  if(site==='Ja'||site==='Jb'){
    if(r.tick<(r.snuffReady??0))return fail('Both snuffers share a 24-tick cooldown.')
    r.snuffReady=r.tick+24
    return channel(g,r,p,2)
  }
  if(r.d.index===4&&name==='Release captive'){
    if(used.has(name))return fail('The wheelwright escaped through the maintenance hatch.')
    text='The wheelwright slips through the hatch. “Hear the cart click before you let go.”'
  }
  if(r.d.index===4&&name==='Cart brake'){
    if(used.has(name))return fail('The rear drive is locked.')
    if([...r.channels?.values()??[]].some(job=>job.target===name))return fail('The brake is already in use.')
    return channel(g,r,p,2)
  }
  if(name==='Resonator'){
    if(!cleared(r,'M12Q-1-G1'))return fail('Clear the first shardlings before ringing the resonator.')
    if(used.has(name))return fail('The resonator has already sounded.')
    text='The resonator sounds. Four shardlings answer.'
  }
  if(name==='West latch'&&!cleared(r,'M12O-1-G1')||name==='East latch'&&!cleared(r,'M12O-1-G2'))
    return fail('Clear the pen before lifting its latch.')
  if(name==='Resin press'&&!used.has('West latch')&&!used.has('East latch'))return fail('Clear a pen and lift its latch first.')
  if(name==='Drain wheel'&&!cleared(r,'M12P-1-G3'))return fail('Defeat the lock keepers first.')
  if(name==='Fish pool'){
    ;(r.catches??=new Set()).add(id)
    text='You caught a river fish. Take it to the west bait chest.'
  }
  if(name==='Bait chest'&&!r.catches?.has(id))return fail('Bring a catch from the east pool.')
  if(name==='Far wheel'&&!used.has('Near wheel'))return fail(need('Near wheel'))
  if(name==='Chute'&&!['M12S-1-G4','M12S-1-G5'].some(key=>r.monsters.some(a=>a.encounterId===key&&a.hp<=0)))
    return fail('Recover a cooled ember from a kiln adept or cinderling.')
  if(name==='Choir seal'&&r.monsters.some(a=>a.floor===3&&a.kind==='Mini-boss'&&a.hp>0))return fail('Defeat the Glass Herald first.')
  if(p.floor===2&&name.endsWith(' valve')){
    const group=name==='West valve'?'M12V-2-G3':'M12V-2-G4'
    if(!cleared(r,group))return fail('Defeat the guardian beside this valve first.')
  }
  // Progress and payout markers survive a reconnect with the run. The
  // second pen can earn its own hide even after the first press was used.
  if(name==='Prism'&&(!r.echo||!cleared(r,'M12Q-1-G1')))return fail('Ring the resonator and defeat all four echo shardlings first.')
  const rewards={
    'Resin press':['hide2',1,'both pens'],
    'Bait chest':['riverMeat',1,'river meat'],
    'Prism':['voidRune',24,'24 void runes'],
    'Chute':['fireRune',16,'16 fire runes']
  }
  const reward=rewards[name]
  if(reward){
    const [item,n,label]=reward,press=name==='Resin press'
    const key='reward:'+name
    if(used.has(key))return fail('This party already claimed the '+label+' reward.')
    if(press&&(!used.has('West latch')||!used.has('East latch')))
      text='The press is ready. Open both pens for the hide bonus.'
    else{
      if(!awardObjective(r,g,item,n))return fail('The reward could not be reserved. Try again.')
      used.add(key)
      if(name==='Bait chest')r.catches.delete(id)
      text=press?'Both pens are open. You recovered a Hollow hide.':'You recovered '+label+'.'
    }
  }
  used.add(name)
  used.add(p.floor+' '+name)
  r.activations.set(name,r.tick)
  if(site)r.activations.set(site,r.tick)
  return fail(text)
}

function channel(g,r,p,ticks,target=p.name,deadline){
  const {id,x,z}=g.hero
  const jobs=r.channels??=new Map()
  const job=jobs.get(id)
  if(job?.p===p&&job.target===target&&job.x===x&&job.z===z&&job.deadline===deadline)
    return deny(g,'Hold still for '+(job.due-r.tick)+' more ticks · '+target)
  const due=r.tick+ticks
  // A rope rings the bell called when it was pulled. A late ring would
  // count against the next call even if the player got that one right.
  if(deadline!=null&&due>deadline)return deny(g,'Too late for the '+target+'. Wait for the next call.')
  jobs.set(id,{p,target,x,z,due,deadline})
  return deny(g,'Hold still for '+ticks+' ticks · '+target)
}
export function tickDungeonObjectives(r,peers){
  if(r.channels)for(const [id,job] of r.channels){
    const {p,target,x,z,due,deadline}=job
    const g=peers.find(q=>q.hero.id===id)
    const expired=deadline!=null&&r.monsters.find(a=>a.kind==='Boss'&&a.hp>0)?.phase?.due!==deadline
    if(!g||g.hero.hp<=0||g.hero.x!==x||g.hero.z!==z||g.hero.stun>0||expired||brokenRope(r,p)){
      r.channels.delete(id)
      g?.log('Interaction interrupted.')
      continue
    }
    if(r.tick<due)continue
    r.channels.delete(id)
    r.used.add(target)
    r.activations.set(target,r.tick)
    if(p.site)r.activations.set(p.site,r.tick)
    if(p.site==='Cc'&&r.challengeEnd)r.challengeEnd+=4
    if(p.site==='Ga'||p.site==='Gb'){
      if(r.used.has('Cracked barricade'))r.used.add('Broken barricade')
      else r.used.add('Cracked barricade')
    }
    g.log(target+' complete.')
  }
  if(r.d.index===7)tickVaultSites(r,peers)
}
function brokenRope(r,p){
  return p.rope!=null&&r.monsters.find(a=>a.kind==='Boss')?.phase?.broken?.has(p.rope)
}
