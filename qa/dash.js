'use strict'
const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const cash=(n,dec=2)=>'$'+Number(n).toFixed(dec)
const priced=n=>cash(n,n>0&&n<1?7:2).replace(/(\.\d\d\d*?)0+$/,'$1')
const thinking={none:'None',low:'Low',medium:'Medium',high:'High',xhigh:'Extra high',max:'Max'}
const modelText=(model,effort)=>(data.models[model]?.name||model||'Unknown model')+' · '+(thinking[effort]||'Select level')
function fillThinking(config,chosen){
  const field=$('effort')
  const options=config.efforts.map(v=>new Option(thinking[v],v))
  if(!config.efforts.includes(chosen)){
    const placeholder=new Option('Choose level','')
    placeholder.disabled=true
    options.unshift(placeholder)
  }
  field.replaceChildren(...options)
  field.value=config.efforts.includes(chosen)?chosen:''
}
const paths={
  overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  issues:'M12 3 2 21h20z M12 10v4m0 3v.5',
  fixes:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5Z M8 12l3 3 5-6',
  dungeons:'M2 21V7h3V3h3v4h3V3h3v4h3V3h3v4h2v14h-7v-5a3 3 0 0 0-6 0v5Z',
  screenshots:'M3 4h18v16H3z M3 17l5-5 4 4 3-4 6 6 M16 8a1.4 1.4 0 1 0 0 .1Z',
  tests:'M9 5H5v16h14V5h-4 M9 3h6v4H9z M8 14l3 3 5-6',
  spending:'M3 6h16v14H3z M3 6l13-4v4 M14 11h7v5h-7a2.5 2.5 0 0 1 0-5Z M15 13.5h.1',
  play:'M6 4 20 12 6 20Z',stop:'M5 5h14v14H5Z',pause:'M6 4h4v16H6Zm8 0h4v16h-4z',
  close:'M5 5l14 14M19 5 5 19',right:'m9 5 7 7-7 7',arrow:'M3 12h18m-7-7 7 7-7 7',
  check:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9 M8 12l3 3 5-6',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
}
const icon=k=>'<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path '+(['play','stop','pause'].includes(k)?'fill="currentColor" stroke="none" ':'')+'d="'+paths[k]+'"/></svg>'
paths.newrun='M12 5v14M5 12h14'
paths.math='M4 3h16v18H4z M8 7h8 M8 12h1 M12 12h1 M16 12h1 M8 16h1 M12 16h1 M16 16h1'
const pages={overview:'Overview',newrun:'New run',math:'Math & rules',issues:'Bug tracker',activity:'Agent activity',tests:'All checks',combat:'Combat lab',progress:'Progression',economy:'Economy',dungeons:'Dungeons',solo:'Solo first clears',multiplayer:'Multiplayer',screenshots:'Graphics & HUD',performance:'Performance',spending:'Budget',versions:'Version history'}
Object.assign(paths,{activity:paths.play,combat:paths.fixes,progress:paths.arrow,economy:paths.spending,solo:paths.pin,multiplayer:paths.overview,performance:paths.check,versions:paths.tests})
const plans={
  brief:['Automatic QA','The model chooses calculations, playtests and player profiles. It reads matching results before writing its report. Large dungeon comparisons can take hours. The report lists unsupported requests.'],
  playboth:['Combat playtest · Solo and Realm','Check combat math. Then play with a fresh character in each mode. Aim for 10 hits or misses per style per mode. Stop when progress stalls or a time, decision or cost limit applies. A $1 cap allows up to seven decisions per mode.'],
  checkup:['Play the game','The selected model chooses actions, checks the result, then adapts. One disposable character, up to three decisions.'],
  changed:['Recent changes','Focus on changed systems since a saved run. With no baseline, play one fresh character. Dungeon matrices stay off.'],
  combat:['Combat & leveling','Solo and Realm. Start with levels 1–50, then check through 99. Short training samples show pace, not time to max.'],
  visual:['Graphics, HUD & speed','Four device layouts, a desktop resize, three camera views, skill book filters, shadow poses and frame timing.'],
  economy:['Economy & crafting','Check supplies, crafting, monster drops, market settlement and bounties.'],
  multiplayer:['Multiplayer','Host an isolated Realm. Join, trade, reconnect and restart. Steam and real players stay disconnected.'],
  custom:['Custom dungeon','Choose one dungeon, set the party and select one or more tactics.'],
  dungeons:['All dungeons','9 dungeons × 3 party sizes × 3 tactics × 16 attempts. 1,296 total. This can take hours.'],
  solo:['Solo first clears','36 searches. Start at entry level and stop each style at the first clear. Level 99 is the ceiling.'],
  full:['Full source QA','Play, combat, training, economy, multiplayer, visuals, 1,296 dungeon attempts and 36 solo searches. Allow several hours.'],
  retest:['Retest a fix','Replay the saved steps and ask an independent reviewer to check the original expectation.']
}
const scope={combat:/^combat-|^mastery-|^prayer|^pvp-/,progress:/^play-|^hunt-|-pace-|^mastery-/,economy:/^play-|^economy-|^forge-|^market|^solo-woodland/,multiplayer:/^multiplayer-/,performance:/^visual-/,screenshots:/^visual-/}
const profiles={new:'Find gear and survive a first fight.',casual:'Explore, eat and equip drops.',efficient:'Train with minimal downtime.',wealth:'Gather, sell and bank valuables.',hunter:'Prepare for PvP and compare builds.',skiller:'Gather and process resources.',completionist:'Look for upgrades and missing requirements.',team:'Prepare on a Realm and check party interactions.'}
const issues=[
  ['High','Desktop','Action bar disappears in a small window','All 14 slots disappeared twice at 854 × 530. The inventory also covered the minimap. Resizing to 854 × 610 or 854 × 519 brought the slots back.','pc-small','Resize the desktop game to 854 × 530. Check the action bar and minimap with the inventory open.'],
  ['Medium','Phone','Mining filters split words across lines','The Mining book opened, but the filters were hard to read on a phone in landscape.','phone-book','Open Skills, then Mining at 844 × 390. Check All, Unlocked and Locked.'],
  ['Investigate','Leveling','Starter enemies are harder to find in Realm','Solo had four suitable targets near the gate. Realm had none within the same distance. The west route had targets.','pc-start','Compare both starting routes with a fresh character.'],
  ['Investigate','Survival','A player died again before seeing their dropped gear','Pip killed one returning player. One route is too little evidence to call this a permanent block.',null,'Try several routes and measure when the loot becomes visible.'],
  ['Balance review','Combat','The slate hammer build won 1 of 96 duels','The builds started with different stats. That makes a direct weapon comparison unreliable.',null,'Repeat with matched builds after the combat overhaul.'],
  ['Test issue','Test setup','Three checks need another look','The tests assumed an old Warden health value, different meal timing and a living crafter. These results do not establish gameplay bugs.',null,'Review Progression, PvP tempo and Crafting under Test results.']
]
const shots={'pc-start':'Desktop · Starting area','pc-small':'Desktop · Missing action bar','pc-narrow':'Desktop · Narrow window','pc-skills':'Desktop · Skills','pc-bank':'Desktop · Bank','pc-book':'Desktop · Skill book','phone-start':'Phone · Starting area','phone-skills':'Phone · Skills','phone-book':'Phone · Mining filters'}
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const detail=(name,v)=>v==null?'':'<details><summary>'+esc(name)+'</summary><pre>'+esc(typeof v==='string'?v:JSON.stringify(v,null,2))+'</pre></details>'
const badge=(word,tone='')=>'<span class="chip '+tone+'">'+esc(word)+'</span>'
const link=(label,page)=>'<button class="link" data-go="'+page+'">'+esc(label)+icon('arrow')+'</button>'
const head=(label,right='')=>'<div class="section-head"><h2>'+esc(label)+'</h2>'+right+'</div>'
const panel=content=>'<section class="panel">'+content+'</section>'
const empty=(symbol,title,note,action='')=>panel('<div class="empty">'+icon(symbol)+'<h2>'+esc(title)+'</h2><p>'+esc(note)+'</p>'+action+'</div>')
const metric=(page,symbol,title,value,tone,sub='')=>'<button class="metric '+tone+'" data-go="'+page+'"><span class="metric-title">'+icon(symbol)+esc(title)+'</span><strong>'+esc(value)+(sub?' <span>'+esc(sub)+'</span>':'')+'</strong></button>'
const meter=(label,n,d,tone='')=>'<div class="statline"><span>'+esc(label)+'</span><strong>'+esc(n)+' / '+esc(d)+'</strong></div><progress aria-label="'+esc(label)+'" class="'+tone+'" value="'+n+'" max="'+d+'"></progress>'
const nameOf=s=>({plan:'Test plan',combat:'Combat review',desktop:'Desktop review',phone:'Phone review','systems-review':'Overall review',report:'Final report',follow:'Follow-up checks',review:'Independent review',analysis:'Team analysis',dungeon:'Dungeon review','pvp-tempo':'PvP timing','craft':'Crafting'}[s]||s.replaceAll('-',' ').replace(/^./,x=>x.toUpperCase()).replace(/\bpvp\b/gi,'PvP'))
const when=r=>new Date(+r.id.slice(3)).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const historyPhoto=k=>'/history/v92-'+k+'.jpg'
const funds=rows=>rows.filter(v=>!v.state||v.state==='accounted').reduce((a,c)=>a+Number(c.usd||0),0)
const selected=()=>data.runs.find(x=>x.id===key)
const expenses=id=>id==='history'?data.charges:data.ledger.filter(x=>x.id.startsWith(id+'-'))
const openIssues=()=>data.issues.filter(x=>x.status!=='Closed')
let data,tab='overview',key='ready',filter='',busy=false,online=false,timer,noticeTimer,photoList=[],lastSession=null
const ui={table,detail,badge,link,head,panel,empty,meter,esc,icon}
function announce(message){
  clearTimeout(noticeTimer)
  $('notice').textContent=message
  $('notice').hidden=false
  noticeTimer=setTimeout(()=>$('notice').hidden=true,5500)
}
function modal(title,html,accept,fn,danger=false,photo=false){
  const el=$('modal')
  el.className=photo?'photo':''
  $('modal-title').textContent=title
  $('detail').innerHTML=html
  $('actions').innerHTML=accept?'<button id="cancel">Cancel</button><button id="confirm" class="'+(danger?'danger':'primary')+'">'+esc(accept)+'</button>':''
  if(accept){
    $('cancel').onclick=()=>el.close()
    $('confirm').onclick=()=>{el.close();fn()}
  }
  el.showModal()
  $(accept?'cancel':'close').focus()
}
$('close').onclick=()=>$('modal').close()
$('modal').addEventListener('click',e=>{
  const r=e.currentTarget.getBoundingClientRect()
  if(e.target===$('modal')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))$('modal').close()
})
function photos(r){
  const items=r?(r.images||[]).map(i=>['/shots/'+encodeURIComponent(i.file),nameOf(i.label)]):Object.entries(shots).map(([k,n])=>[historyPhoto(k),n])
  if(!items.length)return empty('screenshots','No screenshots in this report',r?.suite==='dungeons'?'Open Dungeons to review the party’s route and fight maps.':'Choose Graphics, HUD & speed to record screens.')
  return '<div class="gallery">'+items.map(([src,title])=>{
    const id=photoList.push({src,title})-1
    return '<button class="shot" data-photo="'+id+'"><img alt="'+esc(title)+'" src="'+esc(src)+'" loading="lazy"><div>'+esc(title)+'<span>Open full image</span></div></button>'
  }).join('')+'</div>'
}
const issueTags=i=>'<div class="tags">'+badge(issues[i][0],i===0?'rose':i===1?'gold':'blue')+esc(issues[i][1])+'</div>'
function issuePreview(){
  return panel(head('Earlier player issues',link('View all','issues'))+issues.slice(0,2).map(([,,title,,file],i)=>
    '<button class="row" data-issue="'+i+'"><img src="'+historyPhoto(file)+'" alt=""><div>'+issueTags(i)+'<h3>'+esc(title)+'</h3></div>'+icon('right')+'</button>').join(''))
}
function showIssue(i){
  const [,,title,note,file,how]=issues[i]
  modal(title,issueTags(i)+'<p>'+esc(note)+'</p><h3>How to check</h3><p>'+esc(how)+'</p>'+(file?'<img src="'+historyPhoto(file)+'" alt="'+esc(shots[file])+'">':''),null,null,false,!!file)
}
function findings(){
  return head('2 interface problems · 4 items to review','<select id="filter" aria-label="Filter issues">'+[['','All items'],['problem','Interface problems'],['review','Needs review']].map(([k,n])=>'<option value="'+k+'" '+(k===filter?'selected':'')+'>'+n+'</option>').join('')+'</select>')+
    '<div class="gallery">'+issues.map(([,,title,note,file],i)=>filter&&(i<2?'problem':'review')!==filter?'':'<button class="issue" data-issue="'+i+'">'+(file?'<img src="'+historyPhoto(file)+'" alt="">':'')+'<div class="content">'+issueTags(i)+'<h3>'+esc(title)+'</h3><p>'+esc(note)+'</p><span class="link">How to check →</span></div></button>').join('')+'</div>'
}
function dungeonRows(r){
  return !r?data.party:(r.results||[]).filter(v=>v.job.startsWith('keep-')).flatMap(v=>(v.rows||[]).map(([seed,clear,remaining,objective,food])=>({seed,clear,remaining,objective,food:[food],level:+v.job.split('-')[1],tactic:v.job.split('-')[2]})))
}
function keepStats(rows,compact=true){
  const levels=[...new Set(rows.map(x=>x.level))].sort((a,b)=>a-b)
  return panel(head('Blackpine Keep',compact?link('All runs','dungeons'):badge('Five players','blue'))+
    '<p class="muted">Clears by starting level · '+rows.length+' attempts</p>'+levels.map(l=>{
      const entries=rows.filter(x=>x.level===l)
      return meter('Level '+l+(l===20?' · Minimum':''),entries.filter(x=>x.clear).length,entries.length,l===20?'gold':'blue')
    }).join('')+(compact?'':'<p class="caption">Food includes meals picked up during the run. Earlier checks did not record movement maps.</p>'+
      table(['Level','Approach','Trial seed','Outcome','Survivors','Meals','Last objective'],rows.map(x=>[x.level,x.tactic==='team'?'Coordinated':'Direct',x.seed,x.clear?'Cleared':'Wipe',x.remaining,x.food.reduce((a,b)=>a+b,0),x.objective]))))
}
function spending(){
  const list=expenses(key),left=data.availableCents/100
  const money=(a,n,c)=>'<div class="metric"><span class="metric-title">'+a+'</span><strong>'+priced(n)+'</strong><p class="caption">'+c+'</p></div>'
  return '<div class="metrics">'+money('Selected report',funds(list),list.length+' requests')+money('Spent so far',funds(data.charges)+funds(data.ledger),'All runs combined')+money('On hold',data.held,'Pending confirmation')+money('Available',left,'Of $5.00 total')+'</div>'+
    '<div class="spaced">'+panel(head('Where the money went',badge('Estimated cost','blue'))+
    '<p>QA reserves enough for the next request before sending it. Unused money stays available. The $5 allowance never renews automatically.</p>'+
    (list.length?table(['Task','Model and thinking','State','Input tokens','Output tokens','Cost'],list.map(x=>[nameOf(x.id.replace(/^qa-\d+-/,'')),modelText(x.requestedModel||x.model,x.effort),({accounted:'Counted',reserved:'Reserved',hold:'On hold',rejected:'Rejected'})[x.state]||'Counted',x.usage?.input_tokens??'—',x.usage?.output_tokens??'—',priced(x.state==='hold'||x.state==='reserved'?x.cost/1e7:x.usd||0)])):'<p class="spaced">No paid requests recorded for this run.</p>')+
    '<p class="caption">Estimates use each request’s model, token counts and Standard rates. They exclude Codex and hosting costs. The billing statement gives the final charge.</p>'+detail('Usage details',list))+'</div>'
}

const badges=s=>badge(({observed:'Measured',pass:'Passed',fail:'Mismatch',invalid:'Invalid setup',incomplete:'Incomplete'})[s]||s,s==='fail'?'rose':['incomplete','invalid'].includes(s)?'gold':'blue')
const titleOf=k=>plans[k]?.[0]||nameOf(k)
const runTitle=r=>r.dungeonPlan?DungeonPlan.title(r.dungeonPlan,r.catalog||data.catalog):titleOf(r.suite)
const jump=(id,label='Open report')=>'<button class="link" data-run="'+esc(id)+'">'+esc(label)+icon('arrow')+'</button>'
const choose=(s,t)=>'<button class="link" data-choose="'+esc(s)+'" '+(data.active?'disabled':'')+'>'+esc(t||titleOf(s))+icon('arrow')+'</button>'
const pick=(k,items,current,label)=>'<select aria-label="'+esc(label)+'" data-filter="'+k+'">'+[['',label],...items.map(x=>[x,x])].map(([v,t])=>'<option value="'+esc(v)+'" '+(current===v?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'
const statusOrder=['Discovered','Reproduced','Confirmed','Assigned','Fixed','Independently verified','Closed']
const filters={version:'',severity:'',system:'',location:''}
function bugList(){
  if(!data.issues.length)return empty('issues','No issues logged yet','Only findings linked to measured evidence appear here. Older reports are in Version history.',link('Version history','versions'))
  const labels={version:'All versions',severity:'All severities',system:'All systems',location:'All locations'}
  const filterBar='<div class="filters">'+Object.keys(filters).map(k=>pick(k,[...new Set(data.issues.map(x=>String(x[k])))],filters[k],labels[k])).join('')+'</div>'
  const list=data.issues.filter(x=>Object.entries(filters).every(([k,v])=>!v||v===String(x[k]))).sort((a,b)=>Number(a.status==='Closed')-Number(b.status==='Closed')||b.updatedAt.localeCompare(a.updatedAt))
  return filterBar+(list.map(x=>{
    const next=statusOrder[statusOrder.indexOf(x.status)+1]
    const allowed=[x.status,...(next&&next!=='Independently verified'?[next]:[])]
    if(statusOrder.indexOf(x.status)<4&&!allowed.includes('Fixed'))allowed.push('Fixed')
    return panel(head(x.id+' · '+x.title,badge(x.severity,x.severity==='Critical'?'rose':'gold'))+
      '<div class="tags">'+badge(x.status,'blue')+esc(x.version+' · '+x.system+' · '+x.location+' · '+x.occurrences+' observed')+'</div>'+
      '<p class="spaced"><b>Expected</b> '+esc(x.expected)+'</p><p><b>Observed</b> '+esc(x.actual)+'</p><p><b>Reproduce</b> '+esc(x.reproduce)+'</p><p><b>Evidence</b> '+esc(x.evidence)+'</p>'+
      (x.image?'<div class="gallery">'+photos({images:[{label:x.imageLabel,file:x.image}]})+'</div>':'')+
      '<div class="run-tools">'+jump(x.runId,'Open evidence')+'<select aria-label="Issue status" id="stage-'+x.id+'">'+allowed.map(y=>'<option>'+esc(y)+'</option>').join('')+
      '</select><input class="note" id="note-'+x.id+'" aria-label="Update note" placeholder="Add a note" maxlength="1500"><button data-update="'+x.id+'">Save</button>'+
      (x.status==='Fixed'?'<button class="primary" data-retest="'+x.id+'">Plan retest</button>':'')+'</div>'+detail('Issue history',x.history))
  }).join('')||empty('issues','No matches','Change a filter to see more issues.'))
}
function gameplay(r){
  return (r?.results||[]).filter(x=>x.job.startsWith('play-')).map(gameplayPanel).join('')
}
function gameplayPanel(entry){
  const e=entry.evidence
  const rows=e.rows.map((x,i)=>[i?'After '+i:'Start',x.state.sec+'s',x.state.combat,x.state.health.join('/'),x.state.kills,x.state.food,x.state.gold,x.state.deaths])
  const trace=e.rows.at(-1)?.state.contact
  const reason={goal:'Goal reached',stalled:'No progress for three decisions',time:'Time limit',decisions:'Decision limit',budget:'Spending limit',api:'API stopped'}
  const progress=e.objective
  const counts=trace?['melee','ranged','magic'].map(s=>{
    const c=trace.byStyle[s]||{},n=(c.hit||0)+(c.miss||0)
    return [s,progress?n+' / '+progress.goal[s]:n,c.release||0,c.hit||0,c.miss||0,c.blocked||0,c.fizzle||0]
  }):[]
  return panel(head((e.mode==='realm'?'Realm':'Solo')+' gameplay',badges(entry.status))+
    (trace?'<p>'+esc(reason[progress?.reason]||'Resolved attacks count hits and misses.')+'</p>'+
      table(['Style','Resolved','Released','Hit','Miss','Blocked','Interrupted'],counts)+
      detail('Recent targets and outcomes',trace.recent):'')+
    table(['Point','Game time','Level','HP','Kills','Food','Gold','Deaths'],rows)+
    e.decisions.map((d,i)=>'<details><summary>'+esc((i+1)+'. '+d.goal)+'</summary><p>'+esc(d.actions.join(' → '))+'</p><pre>'+
      esc(JSON.stringify(e.rows[i+1]?{actions:e.rows[i+1].last,contact:e.rows[i+1].state.contact,bag:e.rows[i+1].state.items,quiver:e.rows[i+1].state.quiver}:'Waiting for the outcome',null,2))+'</pre></details>').join(''))
}
function results(r,area='tests'){
  const part=(r?.results||[]).filter(x=>area==='tests'||scope[area]?.test(x.job))
  const device=part.find(x=>x.job==='visual-hud')?.evidence
  let top=''
  if(area==='performance'&&device)top=panel(head('Cloud renderer')+'<p>One short sample per emulated layout. These figures describe the cloud host.</p>'+
    table(['Screen','Load (ms)','Median frame (ms)','Approx. FPS','95th (ms)','Max (ms)','Over 100 ms','Heap (MiB)'],device.screens.map(s=>{
      const m=s.render||{}
      return [s.id,m.loadMs,m.medianFrameMs,m.medianFrameMs?Math.round(1000/m.medianFrameMs):'—',m.p95FrameMs,m.maxFrameMs,m.over100Ms,m.heapMiB??'—']
    })))
  if(area==='screenshots')top=photos(r)+'<div class="spaced"></div>'
  if(area==='progress'||area==='economy')top=gameplay(r)
  if(!part.length)return empty('tests','No measurements for this report','Select a saved run or choose a plan. No run starts until you confirm.',choose(({progress:'combat',performance:'visual',screenshots:'visual',tests:'checkup'})[area]||area))
  return top+panel(head(area==='tests'?'Recorded checks':pages[area],badge(part.length+' records','blue'))+
    part.map(x=>'<details><summary>'+esc(x.summary||nameOf(x.job))+badges(x.status)+'</summary><pre>'+esc(JSON.stringify(x.evidence||x,null,2))+'</pre></details>').join('')+
    detail('Run plan and source',{testedSource:r.target.label,game:r.base?.hash,privateBuildAtCollection:r.base?.version,deskCommit:r.head,jobs:r.plan,dungeonPlan:r.dungeonPlan,model:r.model,effort:r.effort,roles:r.roles}))
}
function briefCopy(text){
  return text?'<details><summary>Run instructions · '+text.length.toLocaleString()+' characters</summary><pre class="brief-copy">'+esc(text)+'</pre></details>':''
}
function reports(r){
  let result=panel(head('Report · '+modelText(r.model,r.effort),link('View evidence','tests'))+'<p class="agent-text">'+esc(r.report||r.error||r.summary||r.current||'Waiting for results.')+'</p>'+
    briefCopy(r.instructions)+(r.proposal?'<h3>Selected tests</h3><p>'+esc(r.proposal.areas.join(' · '))+'</p><h3>Coverage limits</h3><p class="agent-text">'+esc(r.proposal.gaps.join('\n')||'No gaps identified during planning.')+'</p>':'')+(r.investigation?'<p class="spaced">'+esc(r.investigation.reason)+'</p>':'')+
    (r.issueIds?.length?link('View '+r.issueIds.join(', '),'issues'):'')+(r.reused?jump(r.reused):''))
  if(r.review)result+=panel(head('Independent review')+'<p class="agent-text">'+esc(r.review.report)+'</p>'+detail('Decision',r.review.reason))
  if(r.findings?.length||r.review?.findings?.length)result+=panel(head('Findings for this run')+detail('Supporting details',[...r.findings||[],...r.review?.findings||[]]))
  return result
}
function activity(r){
  if(!r)return empty('activity','No activity recorded','A run records each role, the job it received and the player’s decisions.')
  return gameplay(r)+panel(head('Agent activity')+
    '<p>'+esc(modelText(r.model,r.effort)+' · Standard speed')+'</p>'+
    table(['Time','Role or stage','Task','Outcome'],(r.activities||[]).map(x=>[new Date(x.at).toLocaleTimeString(),x.roles?.map(nameOf).join(', ')||x.status,x.detail,x.outcome||'—']))+
    detail('Agent request receipts',expenses(r.id)))
}
function versions(){
  return panel(head('Version history')+'<p>Reports stay on this PC. A new source revision does not replace earlier results.</p>'+
    data.runs.map(r=>'<div class="run-tools">'+jump(r.id,r.target.label+' · '+when(r)+' · '+runTitle(r))+badge(r.status,'blue')+esc(modelText(r.model,r.effort)+' · Source '+(r.base?.hash?.slice(0,8)||'unknown')+' · '+(r.issueIds?.length||0)+' issues · '+priced(funds(expenses(r.id))))+'</div>').join('')+
    '<div class="run-tools">'+jump('history','Before the V.92 combat changes')+badge('Archive')+'</div>')
}
function dashboard(r){
  if(key==='history')return archive(null)
  if(!r)return '<div class="duo">'+panel(head('How QA works',badge('Manual start','blue'))+
    '<p id="setupHelp"></p><p class="spaced">The agent saves what worked, where it got stuck and what to reproduce. It cannot change or publish the game.</p>')+
    panel(head('Evidence to review')+'<p>Each report includes the actions, measured outcomes and API cost. Suspected bugs get a permanent ID.</p><div class="run-tools">'+link('Bug tracker','issues')+link('Prior results','versions')+'</div>')+'</div>'
  return head(runTitle(r)+' · '+r.target.label,badge(r.status,'blue'))+
    (r.base?'<p class="source-line">Game source '+esc(r.base.hash?.slice(0,8))+' · '+(r.target.version?'Matches the '+esc(r.target.label)+' release.':'No verified release matches this report.')+'</p>':'')+
    '<div class="metrics">'+metric('tests','tests','Checks saved',r.results?.length||0,'blue')+metric('issues','issues','Linked issues',r.issueIds?.length||0,'rose')+
    metric('activity','activity','API calls',expenses(r.id).length,'purple')+metric('spending','spending','Run cost',priced(funds(expenses(r.id))),'gold')+'</div><div class="spaced">'+
    (r.dungeonPlan?'<p>'+esc(DungeonPlan.describe(r.dungeonPlan,r.catalog||data.catalog))+'</p>':'')+
    (r.error||r.summary?'<p class="caption">'+esc(r.error||r.summary)+'</p>':'')+
    Object.entries(r.groups||{}).map(([k,g])=>panel(head(titleOf(k),link('Fight maps',k))+meter('Attempts saved',g.completed,g.total)+
      '<p>'+esc(g.invalid+' invalid'+(g.searches!=null?' · '+g.searches+' of 36 searches finished':''))+'</p>')).join('')+
    reports(r)+gameplay(r)+'</div>'
}
function historicalChecks(r){
  const group=r?(r.results||[]).map(v=>[v.job,v]):Object.entries(data.systems.modules)
  const review=([,v])=>v.valid===false||String(v.state).toLowerCase()==='check'
  const failed=group.filter(review)
  const passed=group.filter(([,v])=>/^(passed?|pass|verified)$/i.test(v.state))
  const list=group.sort((a,b)=>Number(review(b))-Number(review(a))).map(([k,v])=>{
    const checked=review([k,v]),status=checked?'Review':/^pass/i.test(v.state)?'Passed':nameOf(v.state||'Recorded')
    return '<details><summary>'+esc(nameOf(k))+badge(status,checked?'gold':'blue')+'</summary><pre>'+esc(JSON.stringify(v,null,2))+'</pre></details>'
  }).join('')
  const historical=!r?panel(head('Combat trials')+'<p>1,056 duels across 22 matchups. None stalled.</p>'+detail('Duel results',data.systems.duels)+detail('Food and skill measurements',{skills:data.systems.skills,meals:data.systems.eatSequences})+
    Object.entries(data.extra).map(([file,v])=>detail(nameOf(file.split('.')[0]),v)).join('')):''
  return (r?.suite==='dungeons'?panel(head('Dungeon trials',link('See maps and attempts','dungeons'))+'<p>'+Number(r.completed||0)+' of '+Number(r.total||0)+' attempts recorded.</p>'):
    panel(head('Checks',badge(passed.length+' passed · '+failed.length+' to review','blue'))+
    (failed.length?'<p>A check can fail because its setup is wrong. Review these results before calling them game bugs.</p>':'')+
    (list||'<p>No checks have finished yet.</p>')))+historical+
    (r?panel(head('Run details')+detail('Test plan',r.plan)+detail('Independent review',r.review)+detail('Technical record',{...r,images:undefined,attempts:undefined})):'')
}

function archive(){
  const results=Object.values(data.systems.modules)
  return head('Before the combat overhaul',badge('Archive','gold'))+
    '<div class="metrics">'+metric('issues','issues','Earlier issues',2,'rose')+metric('tests','check','Checks passed',results.filter(x=>x.state==='PASS').length,'blue','/ '+results.length)+
    metric('screenshots','screenshots','Saved screens',Object.keys(shots).length,'purple')+metric('spending','spending','Earlier cost',cash(funds(data.charges),4),'gold')+'</div>'+
    '<div class="cols">'+issuePreview()+keepStats(data.party)+'</div>'
}
function nav(){
  $('nav').innerHTML=Object.entries(pages).map(([k,title])=>{
    const count=k==='issues'&&key!=='history'?openIssues().length:0
    return (k==='tests'?'<div class="nav-title">Reports</div>':'')+'<button data-go="'+k+'" '+(tab===k?'aria-current="page"':'')+'>'+
      icon(k)+title+(count?'<span class="count">'+count+'</span>':'')+'</button>'
  }).join('')
  const pageVersion=tab==='versions'||tab==='math'?'':tab==='newrun'?data.target.label:
    key==='history'?'Pre-overhaul archive':tab==='issues'?'All versions':selected()?.target.label
  $('page').textContent=pages[tab]+(pageVersion?' · '+pageVersion:'')
  document.title=$('page').textContent+' · Mountain Escape QA'
  $('controls').hidden=tab!=='newrun'
  $('live').hidden=tab!=='overview'
  $('back').hidden=tab==='newrun'
  $('choice').hidden=['versions','newrun','math'].includes(tab)
  $('back').textContent='New run'
  $('foot').textContent='QA desk · '+data.commit
}
function paint(){
  DungeonReview.stopPlayback()
  const r=selected(),old=key==='history'
  photoList=[]
  nav()
  if(tab==='math')MathView.open($('body'),data)
  else if(tab==='dungeons'||tab==='solo'){
    const group=r?.groups?.[tab]
    const mode=group?{...group,catalog:r.catalog,id:r.id}:null
    $('body').innerHTML='<div class="run-tools">'+(data.active&&group?'<button data-reload="maps">Load latest attempts</button>':'')+'</div><div id="fight"></div>'
    DungeonReview.render($('fight'),old?data:{...data,prior:[]},mode,ui,old?keepStats(data.party,false):'',tab)
  }else{
    $('body').innerHTML=tab==='newrun'?'':tab==='overview'?dashboard(r):tab==='issues'?old?findings():bugList():
      tab==='versions'?versions():tab==='activity'?activity(r):tab==='spending'?spending():
      old?tab==='screenshots'?photos(null):historicalChecks(null):results(r,tab)
  }
  updateControls()
}
function go(page){
  if(!Object.hasOwn(pages,page)||!data)return
  history.replaceState(null,'',page==='newrun'?'#new-run':page==='math'?'#math':location.pathname)
  if(page==='overview'&&data.active&&data.runs.some(x=>x.id===data.active.id))key=data.active.id
  $('chooser').value=key
  tab=page;filter='';paint()
  window.scrollTo(0,0)
  $('page').focus({preventScroll:true})
}
function cents(){
  const raw=$('limit').value.trim().replace(',','.')
  return /^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(raw)?Math.round(Number(raw)*100):0
}

const pickedIssue=()=>data.issues.find(x=>x.id===$('target').value&&x.status==='Fixed')
let lastSync=0
function tickClock(){
  const active=data?.active
  if(!active||tab!=='overview')return
  const start=Date.parse(active.startedAt)
  const now=Date.now(),fresh=online&&now-lastSync<15000
  const seconds=Math.max(0,Math.floor(((fresh?now:lastSync)-start)/1000))
  $('elapsedLabel').textContent=fresh?'Elapsed':'Last confirmed'
  $('elapsed').textContent=Number.isFinite(seconds)?[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':'):'—'
}
setInterval(tickClock,1000)
function showQueue(r){
  const jobs=r?.plan||[],results=r?.results||[]
  $('runQueue').hidden=tab!=='overview'||!jobs.length
  if($('runQueue').hidden)return
  const groups=new Map()
  const active=data.active?.id===r.id
  const current=active?r.activities?.at(-1)?.job:null
  const labels={math:'Calculations and game rules',dungeons:'Dungeon comparisons',solo:'Solo first clears','visual-hud':'Graphics, HUD and performance',
    'combat-early-hits':'Damage and armor','combat-late-arsenal':'Weapons, spells and supplies',
    'combat-late-specials':'Special attacks and sets','combat-late-health':'Health and saves',
    'combat-styles':'Combat styles','pvp-death':'PvP death and loss','mastery-progression':'PvP mastery',
    'solo-woodland':'Woodland gathering','forge-book':'Crafting and skill book','gear-storage':'Equipment storage',
    'play-solo':'Solo gameplay','play-realm':'Realm gameplay','economy-market':'Market and bounties','economy-supply':'Drops and crafting',
    'multiplayer-host':'Hosting, joining and reconnecting','multiplayer-trade':'Trading and party privacy'}
  for(const job of jobs){
    const label=job.includes('-pace-')?'Mine training samples':job.includes('-rules-')?'Armor, mine enemies and prayers':labels[job]||nameOf(job)
    if(!groups.has(label))groups.set(label,[])
    groups.get(label).push(job)
  }
  let saved=0
  const rows=[...groups].map(([label,keys])=>{
    const done=results.filter(v=>keys.includes(v.job))
    saved+=done.length
    const gaps=done.filter(v=>['invalid','incomplete','fail'].includes(v.status)).length
    const now=keys.includes(current)&&done.length<keys.length
    const group=r.groups?.[keys[0]]
    const outcome=gaps?(done.length===1?nameOf(done[0].status):'Partly checked'):done.every(x=>['pass','passed'].includes(x.status))?'Passed':'Measured'
    let state=now?'Running':done.length===keys.length?outcome:active?'Queued':'Not finished'
    if(done.some(x=>x.reusedFrom))state+=' · reused evidence'
    if(done[0]?.job==='math'&&done[0].evidence?.problems?.length)state+=' · '+done[0].evidence.problems.length+' flagged'
    if(done.length===1&&done[0].evidence?.checks)state+=' · '+done[0].evidence.checks+' checks'
    if(group)state+=' · '+(keys[0]==='solo'?(group.searches||0)+' of 36 searches':group.completed+' of '+group.total+' attempts')
    else if(keys.length>1)state+=' · '+done.length+' of '+keys.length
    if(gaps&&done.length>1)state+=' · '+gaps+' need review'
    return '<div class="'+(now?'now':'')+'">'+esc(label)+'<small>'+esc(state)+'</small></div>'
  }).join('')
  $('queueTitle').textContent='Run progress · '+saved+' of '+jobs.length+' checks saved'+(current==='dungeons'?' · Dungeon attempts count toward one check':'')
  if($('queueRows').innerHTML!==rows)$('queueRows').innerHTML=rows
}
function updateControls(){
  if(!data)return
  const a=data.active,run=a&&data.runs.find(r=>r.id===a.id),s=$('suite').value,amount=cents(),available=data.availableCents
  const retest=s==='retest',player=['playboth','checkup','changed','full'].includes(s),issue=retest?pickedIssue():null
  const custom=CustomDungeon.show(s==='custom',busy||!online)
  const model=$('model').value,effort=$('effort').value,config=data.models[model]
  const relativeBudget=amount*data.models[data.model].input/config?.input
  const outdated=data.deskVersion!=='v92.5'
  const note=$('instructions').value
  const briefError=s==='brief'&&!note.trim()?'Enter instructions or select a manual test.':outdated?'Reopen the desktop shortcut after this run to enable the updated controls.':new TextEncoder().encode(note).length>60000?'Shorten your instructions to 60 KB.':''
  $('briefCount').textContent=note.trim()?note.length.toLocaleString()+' / 40,000 characters':'No instructions added'
  for(const name of ['instructions','clearBrief'])$(name).disabled=busy||!online||outdated
  const modelError=config?.efforts.includes(effort)?'':'Choose a thinking level supported by this model.'
  const moneyError=amount<1?'Enter an amount in dollars and cents.':amount>available?'Choose '+cash(available/100)+' or less.':''
  const error=retest&&!issue?'Select a fixed issue with saved evidence.':briefError||custom.error||modelError||moneyError
  $('limit').setAttribute('aria-invalid',String(!!moneyError&&!a))
  $('status').textContent=!online?'Desk disconnected':!a?'No QA running':a.stopping?'Stopping QA':'Running · '+titleOf(a.suite)
  $('signal').innerHTML=icon(a&&!a.stopping?'play':'pause')
  $('description').textContent=a?[run?.target.label||data.target.label,modelText(a.model,a.effort),run?.current||run?.status||'Preparing', (run?.results?.length||0)+' checks saved',run?.completed?run.completed+' dungeon attempts':''].filter(Boolean).join(' · '):'Choose New run to start a test. Use Report to read previous results.'
  $('runActions').hidden=!a
  tickClock()
  showQueue(run||selected())
  $('liveSpend').textContent=a?priced(funds(expenses(a.id)))+' spent of '+cash(a.limitCents/100)+' · Dashboard refreshed '+new Date().toLocaleTimeString():''
  $('typeGuide').textContent=plans[s][1]
  $('modelRates').textContent=config?'Per 1 million tokens · '+cash(config.input/1000)+' input · '+cash(config.output/1000)+' output · Cached rates vary.':''
  $('remaining').innerHTML='<b>'+cash(available/100)+' available</b> from the $5 QA allowance. '+(data.held?'A reservation is pending.':'No automatic refills.')
  $('warning').textContent=a?'A run is active. Prepare your next run here. Confirm it after the current run finishes.':data.blocked||error||(relativeBudget<50?'A small cap may stop the report early.':s==='full'&&relativeBudget<200?'This plan can stop before the final review. Saved measurements will remain available.':'')
  $('playerPick').hidden=!player
  const help=$('setupHelp')
  if(help)help.textContent=s==='custom'
    ?'The game plays out each fight. The selected model reviews the results. Four attempts per tactic with two tactics means eight attempts total.'
    :player?'Choose a player and a spending limit. The selected model chooses actions and adapts to the results. The game runs the combat ticks.'
    :'Choose a plan and a spending limit. Review the details before you start.'
  $('targetPick').hidden=!retest
  for(const name of ['limit','suite','persona','model','effort','target'])$(name).disabled=busy||!online
  $('start').disabled=!!(a||busy||!online||data.blocked||error)
  $('stop').disabled=!a||a.stopping||busy||!online
  $('stop').innerHTML=icon('stop')+(a?.stopping?'Stopping':'Stop')
  $('plan').innerHTML=!$('controls').hidden?'<div class="plan"><div><strong>'+esc(titleOf(s))+'</strong><p>'+esc((custom.description||custom.error||plans[s][1])+(player?' '+profiles[$('persona').value]:'')+(issue?' '+issue.title:''))+'</p></div>'+
    (s==='solo'||s==='dungeons'?link('View plan & maps',s):a?link('See activity','activity'):link('View budget','spending'))+'</div>':''
  const label=s==='custom'?'Review dungeon run':'Review run'
  if($('start').textContent!==label)$('start').innerHTML=icon('play')+label
  document.querySelectorAll('[data-update],[data-retest],[data-choose]').forEach(x=>x.disabled=!!(busy||!online||a))
}
let refreshing=0,lastView=''
async function refresh(prefer){
  const serial=++refreshing
  try{
    const res=await fetch('/state',{cache:'no-store'})
    if(!res.ok)throw Error('Dashboard unavailable')
    const next=await res.json()
    if(serial!==refreshing)return
    if(!next.target)throw Error('Reopen the QA dashboard.')
    const first=!data,back=!online
    online=true
    lastSync=Date.now()
    $('connection').textContent='Connected locally'
    $('connection').classList.remove('bad')
    $('offline').hidden=true
    $('chooser').disabled=false
    if(first){
      $('limit').value=(Math.min(next.availableCents,next.defaultCents)/100).toFixed(2)
      CustomDungeon.init(next.catalog,updateControls)
      $('suite').value=location.hash==='#custom'?'custom':'brief'
      $('persona').value=next.defaultPersona
      $('model').replaceChildren(...Object.entries(next.models).map(([id,v])=>new Option(v.name,id)))
      $('model').value='gpt-6-luna'
      fillThinking(next.models[$('model').value],next.effort)
      key=next.active?.id||next.runs[0]?.id||'ready'
      if(location.hash==='#math')tab='math'
      if(['#custom','#new-run'].includes(location.hash))tab='newrun'
    }
    const fixes=next.issues.filter(x=>x.status==='Fixed'&&(!['dungeons','solo'].includes(x.job)||x.caseId))
    const oldTarget=$('target').value
    const targetOptions=fixes.length?fixes.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.id+' · '+x.title)+'</option>').join(''):'<option value="">No fixed issues</option>'
    if($('target').innerHTML!==targetOptions){
      $('target').innerHTML=targetOptions
      if(fixes.some(x=>x.id===oldTarget))$('target').value=oldTarget
    }
    if(prefer){tab='overview';history.replaceState(null,'',location.pathname)}
    const wanted=prefer||next.active?.id||lastSession
    if((prefer||first||!lastSession||!data.runs.some(r=>r.id===wanted))&&next.runs.some(r=>r.id===wanted))key=wanted
    if(!['ready','history'].includes(key)&&!next.runs.some(r=>r.id===key))key='ready'
    lastSession=next.active?.id||null
    data=next
    const options=(next.runs.length?'':'<option value="ready">No runs yet</option>')+next.runs.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.target.label+' · '+when(r)+' · '+runTitle(r))+'</option>').join('')+'<option value="history">Pre-overhaul archive</option>'
    if($('chooser').innerHTML!==options)$('chooser').innerHTML=options
    $('chooser').value=key
    const map=['dungeons','solo'].includes(tab)
    const view=JSON.stringify([data.active?.id,data.blocked,data.runs.map(r=>[r.id,r.status,r.results?.length,map?Object.keys(r.groups||{}):r.completed,r.images?.length,map?'':r.current]),key,data.commit,data.issues.map(i=>i.updatedAt),map?'':data.remaining])
    if(first||back||view!==lastView||prefer){lastView=view;paint()}else updateControls()
  }catch(err){
    if(serial!==refreshing)return
    online=false
    $('connection').textContent='Disconnected'
    $('connection').classList.add('bad')
    $('offline').hidden=false
    if(!data)$('body').textContent='Waiting for the local dashboard…'
    updateControls()
  }finally{
    if(serial===refreshing){
      clearTimeout(timer)
      timer=setTimeout(()=>refresh(),data?.active?3000:30000)
    }
  }
}
async function send(route,body){
  if(busy||!online)return
  busy=true;updateControls()
  let prefer
  try{
    const res=await fetch('/'+route,{method:'POST',headers:{'Content-Type':'application/json','X-Review':data.token},body:JSON.stringify(body)})
    const message=await res.text()
    if(res.ok&&route==='start'){prefer=message;announce('One QA run requested.')}
    else announce(message)
  }catch{announce('Connection lost. Check the run status before trying again.')}
  finally{busy=false;await refresh(prefer)}
}
$('start').innerHTML=icon('play')+'Start QA'
$('close').innerHTML=icon('close')
$('start').onclick=()=>{
  const limitCents=cents(),suite=$('suite').value,model=$('model').value,effort=$('effort').value,startKey=data.startKey
  if(!data.models[model]?.efforts.includes(effort)){updateControls();return}
  const target=suite==='retest'?pickedIssue():null
  const persona=target?.persona||(suite==='custom'?'team':$('persona').value)
  let dungeonPlan=null
  if(suite==='custom'){
    try{dungeonPlan=CustomDungeon.value()}catch{updateControls();return}
  }
  const instructions=$('instructions').value
  const body={instructions,limitCents,suite,model,effort,startKey,source:data.source,persona,dungeonPlan,retestId:target?.id||'',confirmed:true}
  const person=['playboth','checkup','full','changed'].includes(suite)?' · '+$('persona').selectedOptions[0].textContent:''
  modal('Start one private run?','<h3>'+esc(data.target.label+' · '+titleOf(suite)+person)+'</h3><p>'+esc(dungeonPlan?DungeonPlan.describe(dungeonPlan,data.catalog):plans[suite][1])+'</p>'+
    (instructions.trim()?briefCopy(instructions)+'<p>Only the selected checks run. The model will flag missing evidence.</p>':'<p>No additional instructions.</p>')+
    (target?'<p>'+esc(target.id+' · '+target.title)+'</p>':'')+
    '<p><strong>'+esc(modelText(model,effort))+'</strong> · Standard speed. Game source '+esc(data.target.hash?.slice(0,8))+'.</p>'+
    '<p>The most this run can spend is <strong>'+cash(limitCents/100)+'</strong> of the '+cash(data.availableCents/100)+' available.</p>'+
    '<p>Keep this PC awake and online. Stop prevents new work. A request already sent can finish. The game and real saves stay unchanged.</p>',
    (dungeonPlan?'Start '+DungeonPlan.total(dungeonPlan)+(DungeonPlan.total(dungeonPlan)===1?' attempt':' attempts')+' for up to ':'Start for up to ')+cash(limitCents/100),()=>send('start',body))
}
$('stop').onclick=()=>{if(data.active)send('stop',{id:data.active.id})}
$('instructions').oninput=updateControls
$('briefFile').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  if(file.size>60000)return announce('Choose a text file under 60 KB.')
  const text=(await file.text()).replace(/\r+\n/g,'\n')
  if(text.length>40000)return announce('Instructions exceed 40,000 characters.')
  $('instructions').value=text
  updateControls()
}
$('clearBrief').onclick=()=>{$('instructions').value='';updateControls();$('instructions').focus()}
$('limit').oninput=updateControls
$('limit').onblur=()=>{if(cents()>0)$('limit').value=(cents()/100).toFixed(2)}
$('model').onchange=()=>{
  fillThinking(data.models[$('model').value],$('effort').value)
  updateControls()
}
for(const id of ['suite','persona','target','effort'])$(id).onchange=updateControls
$('back').onclick=()=>go('newrun')
$('chooser').onchange=e=>{key=e.target.value;go(key==='ready'?'overview':tab)}
$('body').addEventListener('change',e=>{
  if(e.target.id==='filter'){filter=e.target.value;paint();$('filter').focus()}
  if(e.target.dataset.filter){filters[e.target.dataset.filter]=e.target.value;paint()}
})
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  const d=button.dataset
  if(d.go)go(d.go)
  if(d.issue!=null)showIssue(+d.issue)
  if(d.photo!=null){
    const shot=photoList[+d.photo]
    modal(shot.title,'<img alt="'+esc(shot.title)+'" src="'+esc(shot.src)+'">',null,null,false,true)
  }
  if(d.reload)paint()
  if(d.run){key=d.run;go('overview')}
  if(d.update)send('issue',{id:d.update,status:$('stage-'+d.update).value,note:$('note-'+d.update).value})
  if((d.choose||d.retest)&&!data.active){
    $('suite').value=d.retest?'retest':d.choose
    if(d.retest)$('target').value=d.retest
    if(d.choose==='custom'&&d.dungeon!=null)CustomDungeon.choose(d.dungeon,d.party)
    go('newrun');$(d.choose==='custom'?'customDungeon':'limit').focus()
  }
})
window.addEventListener('hashchange',()=>{
  if(location.hash==='#math'&&data)go('math')
  if(location.hash==='#custom'&&data){
    $('suite').value='custom';go('newrun')
  }
})
refresh()
