const $=s=>document.getElementById(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),cash=n=>'$'+Number(n).toFixed(4)
let data,tab='Overview',key='history',filter='',busy=false
const tabs=['Overview','Findings','Approvals','Blackpine','Screenshots','Test logs','API costs']
const issues=[
['High','Desktop HUD','Action bar disappears at 854 × 530','All 14 slots disappeared twice. They returned at 854 × 610 and 854 × 519. The inventory also covered the minimap.','v92-pc-small.jpg'],
['Medium','Mobile HUD','Mining filters break words','At 844 × 390 the filter labels split across lines. Opening the skill book still worked.','v92-phone-book.jpg'],
['Investigate','Progression','Starter targets differ by mode','Four eligible low-level creatures were near the Solo gate. Realm had none in the same radius. The west route did find targets.','v92-pc-start.jpg'],
['Investigate','Survival','Returning for dropped gear is risky','Pip killed the returning player before the loot became visible. One scripted route does not establish a permanent block.'],
['Review','Combat','Slate hammer build won 1 of 96 duels','Different starting builds make weapon comparisons uncertain. Recheck after the overhaul.'],
['Test issue','Regression','Three checks need updated assumptions','Warden health, meal timing and a dead crafting character caused assertion failures. These are not confirmed gameplay defects.']]
const shots=['pc-start','pc-small','pc-skills','pc-bank','pc-book','phone-start','phone-skills','phone-book'].map(x=>'v92-'+x+'.jpg')
const table=(heads,rows)=>'<div class="box scroll"><table><tr>'+heads.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</table></div>'
const detail=(name,v)=>'<details><summary>'+esc(name)+'</summary><pre>'+esc(typeof v==='string'?v:JSON.stringify(v,null,2))+'</pre></details>'
const meter=(l,n,d)=>'<div class=line>'+esc(l)+'<b class=push>'+n+' / '+d+'</b></div><div class=bar><i style="width:'+100*n/d+'%"></i></div>'
const tile=(a,b,c)=>'<div class=box><small>'+esc(a)+'</small><strong>'+esc(b)+'</strong><div class=muted>'+esc(c)+'</div></div>'
const pic=f=>'<button onclick="show(this)" data-src="/history/'+esc(f)+'"><img src="/history/'+esc(f)+'" alt="'+esc(f)+'"></button>'
function show(b){$('photo').innerHTML='<img src="'+esc(b.dataset.src)+'" alt="Evidence enlarged">';$('zoom').showModal()}
function go(t){tab=t;filter='';paint()}
function cards(){return '<div class=cards>'+issues.filter(x=>!filter||x[1]===filter).map(([level,area,title,note,file])=>'<article>'+(file?pic(file):'')+'<div><small class="'+(level==='High'?'red':'tag')+'">'+level+' · '+area+'</small><h3>'+title+'</h3><p>'+note+'</p></div></article>').join('')+'</div>'}
async function decide(id,digest,action){
 if(busy||!confirm(action==='approve'?'Publish only the displayed fix to the private game and advance one version?':'Reject this proposal?'))return
 busy=true
 try{const r=await fetch('/decision',{method:'POST',headers:{'Content-Type':'application/json','X-Review':data.token},body:JSON.stringify({id,digest,action})});alert(await r.text())}finally{busy=false;await refresh()}
}
function images(r){return '<div class=cards>'+(r.images||[]).filter(i=>/^[a-z0-9+/=]+$/i.test(i.jpg)).map(i=>'<article><img style="aspect-ratio:auto" alt="Skill controls" src="data:image/jpeg;base64,'+i.jpg+'"><div>'+esc(i.label)+'</div></article>').join('')+'</div>'}
function queue(){
 const list=data.runs.filter(r=>r.proposal)
 return '<h2>Review fixes</h2><p class=muted>Only a verified proposal with matching source and private version can be approved.</p>'+(list.length?list.map(r=>{
 const p=r.proposal
 return '<section class=box><small>'+esc(r.id)+' · '+esc(r.status)+'</small><h3>'+esc(p.title)+'</h3><p>'+esc(p.version)+'</p><pre>'+esc(p.diff)+'</pre>'+images(r)+detail('Before and after',p.proof)+detail('Independent review',r.review)+(r.status==='Awaiting approval'&&!data.paused?'<div class=line><button class=primary onclick="decide(\''+r.id+'\',\''+p.digest+'\',\'approve\')">Approve & publish privately</button><button onclick="decide(\''+r.id+'\',\''+p.digest+'\',\'reject\')">Reject</button></div>':'')+detail('Publication record',r.release||r.error||'No deployment')+'</section>'}).join(''):'<section class=box><h3>No fixes awaiting approval</h3>Past findings are evidence only. Nothing has been staged for release.</section>')
}
function paint(){
 const r=data.runs.find(x=>x.id===key), hist=!r, count=data.runs.filter(x=>x.status==='Awaiting approval').length
 $('hero').innerHTML='<span class=tag>'+esc(data.paused?'QA paused':'Manual sessions')+' &nbsp; / &nbsp; '+(hist?'Archived · 22 Dec 2026':esc(r.status))+'</span><h1>'+(hist?'V.92 · Before the overhaul':esc(r.id))+'</h1><p>'+(hist?'Private candidate results. The playable game was V.91 at capture.':esc(r.summary||'Session details are saved as checks finish.'))+'</p>'
 $('nav').innerHTML=tabs.map(t=>'<button class="'+(tab===t?'on':'')+'" onclick="go(\''+t+'\')">'+t+(t==='Approvals'?' ('+count+')':'')+'</button>').join('')
 const records=hist?data.party:r.results||[],matches=hist?records:records.filter(v=>v.job.startsWith('keep-')).flatMap(v=>(v.rows||[]).map(([seed,clear,remaining,objective,food])=>({seed,clear,remaining,objective,food:[food],level:+v.job.split('-')[1],tactic:v.job.split('-')[2]})))
 const logs=hist?data.systems.modules:Object.fromEntries(records.map(v=>[v.job,v]))
 const money=hist?data.charges:data.ledger.filter(x=>x.id.startsWith(key+'-'))
 let html=''
 if(tab==='Approvals')html=queue()
 else if(tab==='API costs')html='<h2>API usage</h2><div class=stats>'+tile('Selected run',cash(money.reduce((a,c)=>a+(c.usd||0),0)),'Estimated from API usage')+tile('Total allocated','$5.00','No automatic renewal')+tile('Available',cash(data.remaining),'After charges and holds')+tile('Held',cash(data.held),'Unresolved reservations')+'</div>'+table(['Task','Input tokens','Output tokens','Estimate'],money.map(v=>[v.id,v.usage?.input_tokens,v.usage?.output_tokens,v.usd==null?'Held':cash(v.usd)]))+'<p>GPT-6.3 Astra · Low · Standard. Excludes Codex and cloud hosting. Check billing for settled charges.</p>'
 else if(tab==='Blackpine')html='<h2>Blackpine Keep</h2><p>Five entrants per trial. Direct attacks and coordinated play are separate tests. Food includes supplies picked up during the run.</p>'+table(['Level','Tactic','Seed','Outcome','Alive','Meals used','Last objective'],matches.map(x=>[x.level,x.tactic,x.seed,x.clear?'Clear':'Wipe',x.remaining,x.food.reduce((s,v)=>s+v,0),x.objective]))
 else if(tab==='Screenshots')html=hist?'<h2>Gameplay evidence</h2><div class=cards>'+shots.map(f=>'<article>'+pic(f)+'<div>'+f+'</div></article>').join('')+'</div>':'<h2>Skill book evidence</h2>'+images(r)
 else if(tab==='Test logs')html='<h2>Test records</h2>'+Object.entries(logs).map(([k,v])=>detail(k+' · '+v.state,v)).join('')+(hist?Object.entries(data.extra).map(([k,v])=>detail(k,v)).join(''):detail('Run record',{...r,images:undefined}))
 else if(!hist)html='<h2>'+esc(r.status)+'</h2><section class=box><pre>'+esc(r.report||r.error||r.summary||'Awaiting results')+'</pre></section>'+detail('Test plan',r.plan)+detail('Reviewer',r.review)+detail('Version record',r.release)
 else if(tab==='Findings')html='<div class=line><h2>Findings</h2><select aria-label="Category" class=push onchange="filter=this.value;paint()"><option value="">All categories</option>'+issues.map(i=>'<option '+(filter===i[1]?'selected':'')+'>'+i[1]+'</option>').join('')+'</select></div>'+cards()
 else html='<div class=stats>'+tile('Suites passed','26 / 29','3 test assumptions to review')+tile('Duel simulations','1,056','22 matchups · 0 stalls')+tile('Blackpine runs','18','5 players per party')+tile('API estimate','$0.26','5 Astra requests')+'</div><div class=cols><section class=box><h2>Blackpine clears</h2><p class=muted>Four direct and four coordinated runs at each level.</p>'+meter('Level 20 · minimum',1,8)+meter('Level 25',4,8)+'<button onclick="go(\'Blackpine\')">View all trials →</button></section><section class=box><h2>Release desk</h2><div class=row><span>Pending approvals</span><b class=push>'+count+'</b></div><div class=row><span>Private updates</span><b class="push tag">Owner approval</b></div><div class=row><span>API budget left</span><b class=push>'+cash(data.remaining)+'</b></div><button onclick="go(\'Approvals\')">Review queue →</button></section></div><h2>What players saw</h2>'+cards().split('</article>').slice(0,3).join('</article>')+'</article></div>'
 $('body').innerHTML=html
 $('foot').textContent='Private · Stored locally · '+(data.paused?'Testing and deployment disabled':'No scheduled runs')+' · Source '+data.commit
}
async function refresh(){const res=await fetch('/state',{cache:'no-store'});if(!res.ok)throw Error('Dashboard unavailable');const next=await res.json();if(JSON.stringify(data)===JSON.stringify(next))return;if(!data&&next.runs.length)key=next.runs[0].id;data=next;$('chooser').innerHTML='<option value="history">V.92 · Archive</option>'+data.runs.map(r=>'<option value="'+r.id+'">'+esc(r.id)+' · '+esc(r.status)+'</option>').join('');$('chooser').value=key;paint()}
$('chooser').onchange=e=>{key=e.target.value;go('Overview')}
$('trees').innerHTML=Array.from({length:34},(_,i)=>{let x=370+11*i,h=10+(i*17)%35,y=189-(x-370)*.14;return '<path d="M'+x+' '+y+'l9 -'+h+' 9 '+h+'Z"/>'}).join('')
refresh().catch(()=>{$('body').textContent='Unable to load the local report.'});setInterval(()=>refresh().catch(()=>{}),15000)
