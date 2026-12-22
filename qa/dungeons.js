'use strict'
window.DungeonReview=(()=>{
  const tactics={charge:'Charge',cover:'Safe spots',dodge:'Safe spots + dodges'}
  const styles={melee:'Melee',ranged:'Ranged',magic:'Magic',hybrid:'Hybrid'}
  const sizes={1:'Solo',2:'2 players',3:'3 players',4:'4 players',5:'5 players'}
  const colors=['#84d9ff','#ffcf7b','#c7a3ff','#ff9fd6','#a4e0cb']
  const el=id=>document.getElementById(id)
  let root,ui,ctx,run,rows=[],solo=false,dungeonId=4,size=5,column='',bossId='',choice=null,marker=0,cache='',generation=0
  let replay=null,loop=null,view
  const text=x=>ui.esc(x)
  const name=x=>String(x).replace(/^M\d+ /,'')
  const stamp=tick=>{const s=Math.floor(tick*.6);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
  const option=(id,label,on)=>'<option value="'+text(id)+'" '+(on?'selected':'')+'>'+text(label)+'</option>'
  function custom(){
    if(run?.custom)return run.custom
    const t=run?.retest&&!solo&&rows[0]
    return t?{dungeon:t.dungeon,levels:t.startingLevels||Array(t.size).fill(t.level),tactics:[t.tactic],attempts:1}:null
  }
  const catalog=()=>{
    const all=run?.catalog||ctx.catalog,p=custom()
    return p?all.filter(x=>x.dungeon===p.dungeon):all
  }
  const recordKey=()=>run?.id?run.id+'/'+(run.part||''):'plan-'+(solo?'solo':'dungeons')
  const attempts=()=>'/attempts/'+encodeURIComponent(run.id)+(run.part?'/'+run.part:'')
  const dungeon=()=>catalog().find(d=>d.dungeon===dungeonId)||catalog()[0]
  const columns=()=>solo?styles:custom()?Object.fromEntries(custom().tactics.map(k=>[k,tactics[k]])):tactics
  const groupKey=t=>solo?t.style:t.tactic
  const label=t=>({clear:'Cleared',wipe:'Wipe',invalid:'Invalid',stall:'Route stalled'}[t.status]||'Unknown')
  const boss=(t,id)=>t.bosses?.find(b=>b.id===id)
  const valid=t=>['clear','wipe','stall'].includes(t.status)
  const cleared=t=>t.status==='clear'&&(t.dungeon!==7||t.cache)
  const count=(list,field)=>list.reduce((n,t)=>n+(t[field]??0),0)
  const heading=(d,b,i)=>'Boss #'+(i+1)+' of '+d.bosses.length+' · '+name(b.name)+' · Lv '+b.level
  function planSection(){
    const n=catalog().length
    const p=custom()
    const title=run?.retest?'Single attempt replay':p?'Custom dungeon':solo?'First solo clears':run?'Dungeon comparison at entry level':'Plan a dungeon run'
    const progress=solo?rows.length+' attempts saved':rows.length+' / '+run?.total+' saved'
    const action=run?ui.badge(progress,'blue'):
      '<button id="planDungeon" class="link" data-choose="'+(solo?'solo':'custom')+'" '+(ctx.active?'disabled':'')+'>'+(solo?'Choose solo search':'Set up this dungeon')+' '+ui.icon('arrow')+'</button>'
    const guide=run?.retest?'This is a replay of one recorded attempt. It cannot establish a minimum level or clear rate.':p?
      'The selected party starts each attempt with level-appropriate gear and food. Only the selected tactics appear.':solo?
      'Start at each dungeon’s minimum level. Increase the starting level by one until the first full clear or level 99. Each style uses safe spots and dodges.':
      'Every entrant starts at the dungeon’s minimum combat level. Solo uses the single-player game. Teams share a private Realm instance.'
    const rule=run?.retest?'Compare the outcome with the original issue.':solo?
      'Each cell shows the lowest successful start observed and the actual level at the kill or finish. Later kills on the same route do not replace the first. A single success says nothing about consistency.':
      'Each boss result counts kills out of valid starts, including route stalls. The second line shows how often the party reached that boss. Invalid attempts stay separate.'
    return ui.panel(ui.head(title,action)+'<p>'+text(p?DungeonPlan.describe(p,catalog()):run?.retest?'One recorded attempt.':solo?n+' dungeons · Melee, ranged, magic and hybrid · One level at a time':run?n+' dungeons · Solo, 3 and 5 players · 3 tactics · 16 attempts each':'Choose a dungeon and party size here. Set levels, tactics and attempts on the next screen.')+'</p>'+
      '<details><summary>How to read this report</summary><p class="caption">'+guide+'</p><p class="caption">'+rule+'</p>'+
      '<p class="caption">A tactic describes the plan. Check the map for actual actions. In Ashen Vault, opening the Ledger cache completes the run. The guardian is optional.</p></details>'+
      (rows.length&&!p&&!run?.retest?overview():''))
  }
  function overview(){
    const summary=[]
    for(const d of catalog())for(const n of solo?[1]:[1,3,5]){
      const list=rows.filter(t=>t.dungeon===d.dungeon&&t.size===n)
      const values=groupsFor(list).map(g=>{
        const outcome=result(g,'',d)
        return solo&&outcome.main.startsWith('Start')?outcome.main+' · '+outcome.note:outcome.main
      })
      summary.push([d.name,d.level,d.recommended,...(solo?[]:[sizes[n]]),...values,list.length,list.filter(t=>!valid(t)).length])
    }
    return '<details class="all-dungeons"><summary>All dungeons · '+(solo?'First solo clears':'Clears / valid starts')+'</summary>'+
      ui.table(['Dungeon','Entry','Recommended',...(solo?[]:['Party']),...Object.values(columns()),'Saved','Invalid'],summary)+'</details>'
  }
  function controls(){
    if(custom())return ''
    const picker='<label>Dungeon<select id="dungeon">'+catalog().map(d=>{
      const n=rows.filter(t=>t.dungeon===d.dungeon).length
      return option(d.dungeon,d.name+' · Lv '+d.level+(run?' · '+n+' saved':''),d.dungeon===dungeonId)
    }).join('')+'</select></label>'
    const party='<div><span>Party size</span><div class="segments" role="group" aria-label="Party size">'+Object.entries(sizes).filter(([id])=>!run||[1,3,5].includes(+id)).map(([id,n])=>
      '<button data-size="'+id+'" aria-pressed="'+(+id===size)+'">'+n+'</button>').join('')+'</div></div>'
    return '<div class="dungeon-controls">'+picker+(solo?'':party)+'</div>'
  }
  function earlier(d){
    const past=ctx.prior
    return '<div class="historical">'+ui.head('Earlier Blackpine comparison',ui.badge('Previous combat rules','gold'))+
      '<p class="muted">Five level-20 players · 16 attempts per tactic · No maps recorded</p>'+
      ui.table(['Encounter',...past.map(g=>tactics[g.tactic])],d.bosses.map((b,i)=>[heading(d,b,i),...past.map(g=>i===2&&!g.reachedLast?'Never reached':g.kills[i]+' / '+g.count)]).concat(
        [['Party wipes',...past.map(g=>g.wipes)],['Route stalls',...past.map(g=>g.stalls)],['Meals eaten',...past.map(g=>g.food)]]))+
      '<p class="caption">Only the parties using safe spots and dodges reached Marshal Venn. They cleared 15 of 16 attempts. These results predate the latest combat changes.</p></div>'
  }
  function groupsFor(list){
    return Object.keys(columns()).map(key=>{
      const all=list.filter(t=>groupKey(t)===key)
      all.sort(solo?(a,b)=>a.level-b.level||a.seq-b.seq:(a,b)=>a.seed-b.seed)
      const starts=all.filter(valid)
      return {key,all,starts}
    })
  }
  function result(group,id,d=dungeon()){
    const {all,starts}=group
    const reached=id?starts.filter(t=>boss(t,id)?.reached):starts
    const wins=id?reached.filter(t=>boss(t,id).killed):starts.filter(cleared)
    const first=solo&&id?wins.find(t=>boss(t,id).firstKill)??wins[0]:wins[0]
    const target=first||reached.at(-1)||starts.at(-1)||all[0]
    if(!all.length)return {main:run?'Pending':'Not run'}
    if(solo&&!id&&all.at(-1).searchEnd==='blocked')return {main:'Incomplete',note:'Invalid at Lv '+all.at(-1).level,target:all.at(-1)}
    if(!starts.length)return {main:'No valid starts',note:'Check invalid attempts',target}
    if(run?.retest&&solo)return {main:id?(wins.length?'Killed':reached.length?'No kill':'Never reached'):label(starts[0]),note:'Replay · Lv '+starts[0].level,target}
    if(!solo){
      const main=id&&!reached.length?'Never reached':wins.length+' / '+starts.length
      const note=id?reached.length+' reached':(d.dungeon===7?'Cache opened':'Full clears')
      return {main,note,target}
    }
    if(first){
      const actual=id?boss(first,id).killLevels?.[0]:first.levels?.[0]
      return {main:'Start Lv '+first.level,note:(id?'Kill':'Finish')+' Lv '+(actual??'—'),target}
    }
    const last=starts.at(-1).level
    if(id&&d.dungeon===7&&!reached.length)return {main:'Optional',note:'Stop at cache',target}
    if(id)return {main:reached.length?'No kill':'Never reached',note:'Through Lv '+last,target}
    // A partial, invalid or interrupted level series cannot establish a negative result.
    const complete=last===99&&starts.length===all.length&&starts.every((t,i)=>t.level===d.level+i)
    return {main:complete?'No successful solo clear.':'Incomplete',note:'Last start Lv '+last,target:all.at(-1)}
  }
  function cell(group,id,title){
    const {main,note,target}=result(group,id)
    const active=id===bossId&&group.key===column&&target
    const aria=[title,columns()[group.key],main,note].filter(Boolean).join(' · ')
    return '<td><button class="cell" data-boss="'+text(id)+'" data-column="'+group.key+'" aria-label="'+text(aria)+'" aria-pressed="'+!!active+'" '+(!target?'disabled':'')+'><b>'+text(main)+'</b>'+(note?'<small>'+text(note)+'</small>':'')+'</button></td>'
  }
  function matrix(d,groups){
    const list=groups.flatMap(g=>g.all)
    const limit=custom()?.attempts??16
    const observed=list.filter(valid).flatMap(t=>[...(t.roster||[]),...(t.mobs||[])])
    const mobs=[...new Set([...(d.mobs||[]),...observed].sort((a,b)=>a.level-b.level).map(m=>m.name+' Lv '+m.level))]
    const objective=d.dungeon===7?'Ledger cache':'Full clear'
    const summary=ui.head(d.name,ui.badge('Entry level '+d.level,'gold'))+
      '<div class="tags">'+ui.badge('Recommended '+d.recommended,'blue')+text(solo?'Solo · Safe spots + dodges':sizes[size])+
      (custom()?' · '+text(DungeonPlan.levels(custom())):'')+' · '+list.length+(solo?'':' / '+limit*groups.length)+' saved</div>'+
      '<p class="roster"><strong>Dungeon enemies</strong> '+text(mobs.join(' · '))+'</p>'+
      (d.dungeon===7?'<p class="objective">Open the Ledger cache to clear Ashen Vault. The guardian is optional.</p>':'')
    function outcome(title,fn){
      return '<tr class="totals"><th scope="row">'+title+'</th>'+groups.map(g=>'<td>'+text(g.all.length?fn(g):'—')+'</td>').join('')+'</tr>'
    }
    const stat=(title,fn)=>outcome(title,g=>g.starts.length?fn(g.starts):'—')
    const totals=outcome('Attempts saved',g=>solo?g.all.length:g.all.length+' / '+limit)+
      outcome('Valid starts',g=>g.starts.length)+stat('Wipes',a=>a.filter(t=>t.status==='wipe').length)+
      stat('Route stalls',a=>a.filter(t=>t.status==='stall').length)+outcome('Invalid attempts',g=>g.all.length-g.starts.length)+
      stat('Player deaths',a=>count(a,'downs'))+stat('Meals eaten',a=>count(a,'food'))
    const guardian=d.dungeon===7&&!solo?stat('Wipes after cache',a=>a.filter(t=>t.guardianOutcome==='wipe').length)+
      stat('Stalls after cache',a=>a.filter(t=>t.guardianOutcome==='stall').length):''
    const objectives='<tr class="clear-row"><th scope="row">'+objective+'<small>'+(solo?'First success':'Clears / valid starts')+'</small></th>'+
      groups.map(g=>cell(g,'',objective)).join('')+'</tr>'
    const bosses=d.bosses.map((b,i)=>'<tr><th scope="row"><small>Boss #'+(i+1)+' of '+d.bosses.length+' · Floor '+text(b.floor)+(d.dungeon===7||b.optional?' · Optional':'')+'</small><b>'+text(name(b.name))+' · Lv '+text(b.level)+'</b></th>'+
      groups.map(g=>cell(g,b.id,heading(d,b,i))).join('')+'</tr>').join('')
    return '<div class="matrix-wrap">'+summary+
      '<div class="scroll" tabindex="0" role="region" aria-label="Dungeon results"><table class="matrix"><thead><tr><th scope="col">'+(solo?'Lowest observed start':'Kills / valid starts')+'</th>'+
      Object.values(columns()).map(k=>'<th scope="col">'+k+'</th>').join('')+'</tr></thead><tbody>'+objectives+bosses+(list.length?totals+guardian:'')+'</tbody></table></div>'+
      '<p class="caption">'+(list.length?'Choose a result to open a fight. '+(run?.retest?'One replay only.':solo?'Each style stops after its first clear.':'Stalls count as starts. Invalid attempts do not.'):'The report will show boss results and fight maps after the first saved attempt.')+'</p></div>'+
      (!run&&!solo&&d.dungeon===4&&size===5&&ctx.prior?.length?earlier(d):'')
  }
  function stopPlayback(){
    clearInterval(loop);loop=null
    if(el('playMap'))el('playMap').textContent='Play'
  }
  function change(){
    stopPlayback();generation++;replay=null
    const d=dungeon()
    if(!solo&&el('planDungeon')){
      el('planDungeon').dataset.dungeon=d.dungeon
      el('planDungeon').dataset.party=size
    }
    if(!d.bosses.some(b=>b.id===bossId))bossId=''
    const groups=groupsFor(rows.filter(t=>t.dungeon===dungeonId&&(solo||t.size===size)))
    const group=groups.find(g=>g.key===column&&g.all.length)||groups.find(g=>g.all.length)
    column=group?.key||''
    el('matrix').innerHTML=matrix(d,groups)
    el('evidence').innerHTML=''
    if(!group)return
    if(!group.all.some(t=>t.seq===choice))choice=result(group,bossId).target.seq
    const b=d.bosses.find(b=>b.id===bossId)
    const focus=b?name(b.name):d.dungeon===7?'Ledger cache':'Full route'
    el('evidence').innerHTML=ui.panel(ui.head('Review a fight',ui.badge(columns()[column],'blue'))+
      '<p>'+text(d.name)+' · '+text(focus)+' · '+(solo?'Solo':sizes[size])+'</p><div class="dungeon-controls"><label>Attempt<select id="attempt">'+group.all.map(t=>{
        const x=boss(t,bossId)
        const outcome=!b||!valid(t)?'':x?.killed?' · Boss defeated':x?.reached?' · Boss reached':' · Boss not reached'
        return option(t.seq,(solo?'Start Lv '+t.level:'#'+t.seed)+' · '+label(t)+outcome,t.seq===choice)
      }).join('')+'</select></label></div><div id="mapArea"></div>')
    el('attempt').onchange=e=>{choice=+e.target.value;openAttempt()}
    openAttempt()
  }
  async function render(container,state,report,helpers,archive,suite){
    stopPlayback();replay=null
    root=container;ctx=state;ui=helpers
    run=['solo','dungeons'].includes(report?.suite)?report:null
    solo=(run?.suite||suite)==='solo'
    const gen=++generation
    const key=recordKey()+'-'+(run?.completed||0)
    if(cache!==key){
      const newReport=!run||!cache.startsWith(recordKey()+'-')
      if(newReport){choice=null;column='';bossId=''}
      let loaded=[]
      if(run?.completed){
        root.innerHTML=ui.panel('<p role="status">Opening saved attempts…</p>')
        const waiting=root.firstElementChild
        try{
          const response=await fetch(attempts())
          if(!response.ok)throw Error()
          loaded=await response.json()
          if(!Array.isArray(loaded))throw Error()
          if(gen!==generation||!waiting.isConnected)return
        }catch{
          if(gen===generation&&waiting.isConnected)root.innerHTML=ui.empty('pin','Could not load saved attempts','Reopen this report to try again.')
          return
        }
      }
      rows=loaded;cache=key
      if(newReport&&rows.length){dungeonId=rows[0].dungeon;if(!solo)size=rows[0].size}
    }
    if(custom()){dungeonId=custom().dungeon;size=custom().levels.length}
    else if(run&&!solo&&![1,3,5].includes(size))size=5
    dungeonId=dungeon().dungeon
    root.innerHTML=planSection()+ui.panel(controls()+'<div id="matrix"></div>')+'<div id="evidence" class="spaced"></div>'+
      (!solo&&archive?ui.head(report?'Earlier results from this checkup':'Pre-overhaul archive · Different combat build')+archive:'')
    if(el('dungeon'))el('dungeon').onchange=e=>{dungeonId=+e.target.value;choice=null;change()}
    el('matrix').onclick=e=>{
      const b=e.target.closest('[data-boss]')
      if(!b||b.disabled)return
      bossId=b.dataset.boss;column=b.dataset.column;choice=null;change()
      el('attempt')?.focus({preventScroll:true})
      el('evidence').scrollIntoView({block:'start'})
    }
    root.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{
      size=+b.dataset.size;choice=null
      root.querySelectorAll('[data-size]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.size===size)))
      change()
    })
    change()
  }
  function inventory(gear,supplies,spell){
    const equipped=Object.entries(gear||{}).filter(([,v])=>v).map(([k,v])=>k+' · '+v)
    const bag=Object.entries(supplies||{}).map(([k,v])=>k+' × '+v)
    const line=(title,values)=>'<p><strong>'+title+'</strong> '+text(values.join(' / ')||'—')+'</p>'
    return line('Gear',equipped)+(spell?line('Spell',[spell]):'')+line('Supplies',bag)
  }
  function progress(t){
    if(!valid(t))return ''
    const playerRows=(t.loadouts||[]).map((kit,i)=>[
      'P'+(i+1),kit.level+' → '+(t.levels?.[i]??'—'),t.gainedXP?.[i]??'—',t.dealt?.[i]??'—',t.damage?.[i]??'—',
      t.meals??'—',t.earnedFood?.[i]??'—',t.foodUsed?.[i]??'—',t.foodLeft?.[i]??'—',t.ammoLeft?.[i]??'—'
    ])
    const kills=(t.bosses||[]).filter(b=>b.killed)
    const kitDetails=(t.loadouts||[]).map((kit,i)=>{
      const details=kills.map(b=>{
        const level=b.killLevels?.[i],food=b.killFood?.[i]
        const snapshot=b.killGear?.[i]===null?'<p>Player down</p>':b.killGear?.[i]?inventory(b.killGear[i],b.killSupplies?.[i]):''
        return '<h4>'+text(name(b.name))+' · '+stamp(b.tick)+' · Lv '+text(level??'—')+' · '+text(food??'—')+' food left</h4>'+snapshot
      }).join('')
      return '<div class="kit"><h4>P'+(i+1)+' · Start Lv '+text(kit.level)+'</h4>'+inventory(kit.gear,kit.supplies,kit.spell)+details+'</div>'
    }).join('')
    const roster=(t.mobs||[]).map(m=>m.name+' Lv '+m.level+' · '+m.kills+' killed of '+m.engaged+' engaged')
    return (playerRows.length?'<h3>Player progression</h3>'+ui.table(['Player','Start → end','XP gained','Dealt','Taken','Food in','Found','Eaten','Left','Ammo left'],playerRows)+
      '<details><summary>Gear and supplies at entry and each boss kill</summary>'+kitDetails+'</details>':'')+
      (roster.length?'<p class="caption">Enemies fought · '+text(roster.join(' · '))+'</p>':'')
  }
  async function openAttempt(){
    stopPlayback();replay=null
    const gen=++generation
    const item=rows.find(t=>t.seq===choice)
    if(!item)return
    const box=el('mapArea')
    const facts=valid(item)?[label(item),item.mode,'Start Lv '+item.level,tactics[item.tactic],stamp(item.ticks),
      item.survivors+' survived',item.downs+' deaths',item.food+' meals eaten',item.safeShots+' safe shots',item.dodges+' dodge actions'].filter(Boolean).join(' · '):'Invalid attempt'
    const guardian=item.guardianOutcome?' · Optional guardian · '+(item.guardianOutcome==='killed'?'Defeated':label({status:item.guardianOutcome})):''
    box.innerHTML='<p class="facts">'+text(facts)+'</p><p class="muted">'+text(item.reason)+text(guardian)+'</p>'+
      '<div id="drawing">'+(item.hasMap?'Opening fight map…':'No movement recorded for this attempt.')+'</div><div id="progress">'+progress(item)+'</div>'
    if(!item.hasMap)return
    try{
      const res=await fetch(attempts()+'/'+choice)
      if(!res.ok)throw Error()
      const t=await res.json()
      if(gen!==generation||!box.isConnected)return
      if(!t.frames?.length||!t.map?.tiles?.length||(t.seq!=null&&t.seq!==choice)||t.dungeon!==item.dungeon||t.size!==item.size||t.seed!==item.seed||
        t.tactic!==item.tactic||t.level!==item.level||t.style!==item.style||JSON.stringify(t.startingLevels)!==JSON.stringify(item.startingLevels))throw Error()
      replay=t
      const b=boss(t,bossId)
      const tick=b?.reached?(solo&&b.killed?b.tick:b.start):
        !bossId&&t.cache?t.stages.find(s=>s.name==='Ledger cache')?.end:!bossId&&t.status==='clear'?1:t.ticks
      const n=t.frames.findIndex(f=>f.tick>=tick)
      marker=n<0?t.frames.length-1:n
      view={floor:'auto',zoom:1,dx:0,dy:0,previousFloor:null}
      el('progress').innerHTML=progress(t)
      buildReplay(b)
    }catch{
      if(gen===generation&&box.isConnected){
        replay=null
        el('drawing').textContent='Could not open this map. The attempt totals are still available.'
      }
    }
  }
  function buildReplay(boss){
    const f=replay.frames
    const floors=[...new Set(replay.map.tiles.map(x=>x.floor))].sort((a,b)=>a-b)
    const milestones=f.flatMap((frame,i)=>frame.events.filter(e=>/^(Engaged|Defeated|Completed)| down · /.test(e)).map(summary=>[i,summary]))
    const title=!bossId?'Full route':boss?.reached?name(boss.name)+(boss.killed?' defeated':' reached'):'Selected boss never reached'
    const jumps=[[0,'Entry'],...milestones,[f.length-1,'End · '+label(replay)]]
    el('drawing').innerHTML='<div class="tags">'+ui.badge(title,boss?.killed?'blue':'gold')+text((custom()?DungeonPlan.levels(custom()):'Start Lv '+replay.level)+' · '+tactics[replay.tactic])+'</div>'+
      '<div class="map-controls"><select aria-label="Map floor" id="floor">'+option('auto','Follow party',true)+floors.map(n=>option(n,'Floor '+n,false)).join('')+'</select>'+
      '<button id="minus" aria-label="Zoom out">−</button><button id="plus" aria-label="Zoom in">+</button><button id="reset">Fit</button>'+
      '<button id="jumpDown">First death</button></div>'+
      '<div class="replay"><div><canvas id="battle" role="img" aria-label="Fight map showing player routes, enemies, cover, warnings and deaths"></canvas>'+
      '<div class="key"><span>● Party trails</span><span>◆ Boss</span><span>● Enemy</span><span>◯ Danger</span><span>✕ Death</span><span>■ Cover</span><span>━ Hit dealt</span><span>━ Hit taken</span></div>'+
      '<div class="map-controls"><button id="playMap">Play</button><input type="range" id="seek" min="0" max="'+(f.length-1)+'" value="'+marker+'" aria-label="Fight timeline">'+
      '<select id="speed" aria-label="Playback speed">'+[1,5,20,50].map(v=>option(v,v+'×',v===20)).join('')+'</select></div>'+
      '<div id="where"></div></div><div><div id="party"></div><div id="events"></div></div></div>'+
      '<div class="map-controls jumps">'+jumps.map(([i,s])=>'<button data-tick="'+i+'">'+stamp(f[i].tick)+' · '+text(s)+'</button>').join('')+'</div>'+
      '<p class="caption">Drag to pan. The diamond marks each boss’s starting point. Trails show movement before the selected time. Only nearby enemies appear. An asterisk marks an estimated death location.</p>'+
      '<details><summary>Route stages</summary>'+ui.table(['Stage','Start','Finish','Outcome'],replay.stages.map(s=>[
        s.name,s.start==null?'—':stamp(s.start),s.done?stamp(s.end):'—',s.done?'Complete':s.start==null?'Never reached':'Unfinished'
      ]))+'</details>'
    const jump=i=>{stopPlayback();marker=i;draw()}
    el('where').setAttribute('aria-live','off')
    el('seek').oninput=e=>jump(+e.target.value)
    const dead=f.findIndex(x=>x.players.some(p=>p.hp===0))
    el('jumpDown').disabled=dead<0
    el('jumpDown').onclick=()=>jump(dead)
    el('floor').onchange=e=>{view.floor=e.target.value;draw()}
    el('minus').onclick=()=>{view.zoom=Math.max(.7,view.zoom/1.4);draw()}
    el('plus').onclick=()=>{view.zoom=Math.min(12,view.zoom*1.4);draw()}
    el('reset').onclick=()=>{Object.assign(view,{zoom:1,dx:0,dy:0});draw()}
    el('playMap').onclick=()=>{
      if(loop){stopPlayback();return}
      if(marker===f.length-1)marker=0
      el('playMap').textContent='Pause'
      let start=performance.now(),at=marker
      loop=setInterval(()=>{
        if(!el('battle')||!el('speed')){stopPlayback();return}
        const pos=Math.min(f.length-1,at+Math.floor((performance.now()-start)*Number(el('speed').value)/600))
        if(marker!==pos){marker=pos;draw()}
        if(marker>=f.length-1)stopPlayback()
      },40)
    }
    el('speed').onchange=()=>{if(loop){stopPlayback();el('playMap').click()}}
    el('drawing').querySelectorAll('[data-tick]').forEach(button=>button.onclick=()=>jump(+button.dataset.tick))
    const map=el('battle')
    let drag
    map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);drag=[e.clientX-view.dx,e.clientY-view.dy]}
    map.onpointermove=e=>{if(drag){view.dx=e.clientX-drag[0];view.dy=e.clientY-drag[1];draw()}}
    map.onlostpointercapture=()=>drag=null
    draw()
  }
  function draw(){
    const frame=replay.frames[marker]
    const floor=view.floor==='auto'?(frame.players.find(p=>p.hp>0)||frame.players[0]).floor:+view.floor
    if(view.previousFloor!==floor)Object.assign(view,{previousFloor:floor,dx:0,dy:0,zoom:1})
    const canvas=el('battle'),g=canvas.getContext('2d'),width=canvas.clientWidth,height=canvas.clientHeight,ratio=Math.min(2,window.devicePixelRatio||1)
    if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
    }
    g.setTransform(ratio,0,0,ratio,0,0)
    g.fillStyle='#0c1520';g.fillRect(0,0,width,height)
    const onFloor=t=>t.floor===floor
    const tiles=replay.map.tiles.filter(onFloor)
    if(!tiles.length){g.fillStyle='#cbd9e9';g.fillText('No floor plan for this position',16,32);return}
    const xmin=Math.min(...tiles.map(t=>t.x-t.w/2)),xmax=Math.max(...tiles.map(t=>t.x+t.w/2))
    const zmin=Math.min(...tiles.map(t=>t.z-t.d/2)),zmax=Math.max(...tiles.map(t=>t.z+t.d/2))
    const scale=Math.min((width-32)/(xmax-xmin),(height-32)/(zmax-zmin))*view.zoom
    const x=p=>(p.x-(xmin+xmax)/2)*scale+width/2+view.dx
    const z=p=>(p.z-(zmin+zmax)/2)*scale+height/2+view.dy
    const rect=p=>g.fillRect(x(p)-p.w*scale/2,z(p)-p.d*scale/2,Math.max(1,p.w*scale),Math.max(1,p.d*scale))
    const dot=(p,r,color,stroke='#111c2b')=>{g.fillStyle=color;g.strokeStyle=stroke;g.lineWidth=1.25;g.beginPath();g.arc(x(p),z(p),r,0,Math.PI*2);g.fill();g.stroke()}
    const title=(p,s,c,dy=-11)=>{g.fillStyle=c;g.textAlign='center';g.font='bold 12px Segoe UI, sans-serif';g.lineWidth=3;g.strokeStyle='#0b1725';g.strokeText(s,x(p),z(p)+dy);g.fillText(s,x(p),z(p)+dy)}
    g.fillStyle='#2b4052';tiles.forEach(rect)
    for(const c of replay.map.cover.filter(onFloor)){g.fillStyle=c.kind==='Rail'?'#dda871':'#8292a1';rect(c)}
    for(const a of replay.map.gates.filter(onFloor)){dot(a,3,'#ac9ddc');if(view.zoom>1.25)title(a,a.name,'#d1c8fc')}
    for(const a of replay.map.bosses.filter(onFloor)){
      title(a,'◆','#f6c16e',4)
      title(a,name(a.name),'#ffda92',18)
    }
    for(const [i] of frame.players.entries()){
      g.lineWidth=1.8;g.strokeStyle=colors[i];g.beginPath()
      let connected=false
      for(let n=0;n<=marker;n++){
        const a=replay.frames[n].players[i]
        if(!a||!onFloor(a)){connected=false;continue}
        if(!connected)g.moveTo(x(a),z(a));else g.lineTo(x(a),z(a))
        connected=true
        if(!a.hp)break
      }
      g.stroke()
    }
    for(const a of frame.danger.filter(onFloor))dot(a,Math.max(3,a.r*scale),'#f46f6338','#ed805d')
    const actors=new Map([...frame.enemies,...frame.players].filter(onFloor).map(a=>[a.id,a]))
    for(const hit of frame.damage||[]){
      const from=actors.get(hit.from),to=actors.get(hit.to)
      if(!from||!to||!hit.amount)continue
      g.beginPath();g.moveTo(x(from),z(from));g.lineTo(x(to),z(to))
      g.strokeStyle=frame.players.includes(to)?'#ffa49b':'#92d4ff';g.lineWidth=1.5;g.stroke()
    }
    for(const a of frame.enemies.filter(onFloor)){
      const boss=replay.map.bosses.some(b=>b.actorId===a.id)||['Mini-boss','Boss','Guardian'].includes(a.kind)
      dot(a,boss?6:3.4,boss?'#ffbe63':'#f58781')
      if(boss||view.zoom>2)title(a,name(a.name)+' · Lv '+a.level+' · '+a.hp+' HP','#ffd2a0')
    }
    frame.players.forEach((p,i)=>{
      if(!onFloor(p))return
      if(p.hp)dot(p,5,colors[i])
      title(p,p.hp?String(i+1):'✕ '+(i+1),'#fff',p.hp?-8:3)
    })
    el('seek').value=marker
    el('where').textContent=stamp(frame.tick)+' / '+stamp(replay.ticks)+' · Floor '+floor+' · '+(replay.stages[frame.stage]?.name||'')
    el('party').innerHTML=frame.players.map((p,i)=>'<div class="member"><strong>P'+(i+1)+(p.level?' · Lv '+text(p.level):'')+'</strong><span>'+
      (p.hp?text(p.hp+' / '+p.maxHp+' HP'):'Down'+(p.estimated?' *':''))+'</span><span>'+text(p.food)+' food</span>'+
      '<progress value="'+text(p.hp)+'" max="'+text(p.maxHp)+'" aria-label="Player '+(i+1)+' health"></progress>'+
      '<small>'+text([p.style,p.weapon,'Floor '+p.floor].filter(Boolean).join(' · '))+'</small></div>').join('')
    const notes=[]
    for(let i=marker;i>=0&&notes.length<6;i--){
      const f=replay.frames[i]
      for(const e of f.events)notes.push('<div>'+stamp(f.tick)+' · '+text(e)+'</div>')
    }
    el('events').innerHTML=notes.slice(0,6).join('')
  }
  window.addEventListener('resize',()=>{if(el('battle')&&replay)draw()})
  return {render,stopPlayback}
})()
