'use strict'
const MathView=(()=>{
 const groups={weapons:'Weapons & armor',pvp:'PvP & food',skills:'Skills & crafting',monsters:'Monsters & loot',rules:'Rule checks'}
 const number=n=>n.toLocaleString()
 let generation=0,choice='weapon-matchups',search='',offset=0,column=-1,descending=false
 const size=30
 async function open(root,data){
   const id=++generation
   root.innerHTML='<div id="mathView">Reading local evidence…</div>'
   const box=root.firstChild
   const current=()=>generation===id&&box.isConnected
   async function read(url,options){
     const response=await fetch(url,options)
     if(!response.ok)throw Error(await response.text())
     return response.json()
   }
   function fail(e){if(current())box.textContent=e.message+' Reopen Math & rules to try again.'}
   let report
   try{report=await read('/math')}catch(e){return fail(e)}
   if(!current())return
   if(!report||!report.current){
     box.innerHTML=panel(head(report?'Source or calculations changed':'No calculations yet')+
       '<p>Use the pinned game host to calculate the current tables. This takes a few minutes and uses no API credits. Paid QA stays off.</p>'+
       '<div class="run-tools"><button id="mathRefresh" '+(data.active?'disabled':'')+'>Calculate on host</button></div>')
     $('mathRefresh').onclick=async e=>{
       e.target.disabled=true
       e.target.textContent='Calculating on the game host…'
       try{
         await read('/math',{method:'POST',headers:{'Content-Type':'application/json','X-Review':data.token},body:JSON.stringify({source:data.source})})
         if(current())open(root,data)
       }catch(e){fail(e)}
     }
     return
   }
   const {tables,hash,generatedAt,target,buildAtCollection}=report
   $('page').textContent='Math & rules · '+target.label
   document.title=$('page').textContent+' · Mountain Escape QA'
   const count=tables.reduce((s,t)=>s+t.count,0)
   const flagged=tables.filter(t=>t.problems.length||t.status==='Needs review')
   const countIssues=flagged.reduce((s,t)=>s+t.problems.length,0)
   const first=flagged[0]?.id||'rule-checks'
   box.innerHTML=panel(head('Calculations for '+target.label,badge('No API credits used','blue'))+
     '<p>'+esc(new Date(generatedAt).toLocaleString())+' · '+(target.version?'Verified game source ':'Game source ')+esc(hash.slice(0,8))+'</p>'+
     '<details><summary>Version details</summary><p>Calculated from <b>'+esc(target.label)+'</b>. '+
       (target.version&&target.revision!==report.revisionAtCollection?'The private server ran V.'+esc(buildAtCollection)+' at collection. These calculations use the source released as V.'+esc(target.version)+'.':
       target.version?'The calculations match the selected build. The live world can run a different version.':'No verified release matches this source. The server ran V.'+esc(buildAtCollection)+' at collection.')+
       '</p><p class="caption">Source '+esc(hash)+'</p></details>'+
     '<p class="caption">Automatic QA reads these tables when your brief calls for them. Calculations predict outcomes. Only playtests measure real fights, routes and training time.</p>'+
     '<div class="run-tools"><strong>'+number(count)+' rows across '+tables.length+' tables</strong><button id="mathReview" class="link">'+(countIssues?number(countIssues)+' flags to review':'See rule checks')+icon('arrow')+'</button></div>')+
     '<div class="math-groups" role="group" aria-label="Calculation categories">'+Object.entries(groups).map(([k,v])=>'<button data-group="'+k+'">'+esc(v)+'</button>').join('')+'</div>'+
     '<section class="panel"><div class="math-tools"><label>Table<select id="mathTable"></select></label><label>Find rows<input id="mathSearch" type="search" placeholder="Name, item or level"></label></div>'+
     '<div id="mathIntro"></div><div id="mathGrid"></div></section>'
   const picker=$('mathTable'),input=$('mathSearch'),intro=$('mathIntro'),grid=$('mathGrid')
   let ticket=0,all=[],view=[],t
   function filterRows(){
     const terms=search.trim().toLowerCase().split(/\s+/)
     view=all.filter(o=>terms.every(s=>o.text.includes(s)))
     if(column>=0)view.sort((a,b)=>{
       const x=a.row[column],y=b.row[column]
       const cmp=typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??''),undefined,{numeric:true})
       return descending?-cmp:cmp
     })
     if(offset>=view.length)offset=0
     draw()
   }
   function draw(){
     const left=grid.querySelector('.scroll')?.scrollLeft||0
     const last=Math.min(offset+size,view.length)
     grid.innerHTML='<div class="run-tools math-pages"><span role="status">'+(view.length?number(offset+1)+'–'+number(last)+' of '+number(view.length):'No matching rows')+'</span>'+
       '<button data-step="-1" '+(!offset?'disabled':'')+'>Previous</button><button data-step="1" '+(last>=view.length?'disabled':'')+'>Next</button></div>'+
       '<div class="scroll" tabindex="0" role="region" aria-label="Results"><table><thead><tr><th>Row</th>'+
       t.columns.map((c,i)=>'<th scope="col" aria-sort="'+(i!==column?'none':descending?'descending':'ascending')+'"><button data-sort="'+i+'">'+esc(c)+(i===column?descending?' ↓':' ↑':'')+'</button></th>').join('')+'</tr></thead><tbody>'+
       view.slice(offset,last).map(o=>'<tr><td>'+o.n+'</td>'+o.row.map(v=>'<td>'+esc(v??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
     grid.querySelector('.scroll').scrollLeft=left
   }
   async function choose(next){
     const local=++ticket
     if(next!==choice){choice=next;search='';offset=0;column=-1;descending=false}
     t=tables.find(v=>v.id===choice)||tables[0]
     for(const b of box.querySelectorAll('[data-group]'))b.setAttribute('aria-pressed',String(b.dataset.group===t.group))
     picker.replaceChildren(...tables.filter(v=>v.group===t.group).map(v=>new Option(v.title+' · '+number(v.count),v.id)))
     picker.value=t.id
     input.value=search
     input.disabled=true
     intro.innerHTML='<p>'+esc(t.description)+'</p><div class="run-tools">'+badge(t.status,t.status==='Needs review'?'gold':'blue')+
       '<small>'+esc(t.id)+'</small></div>'+
       (t.range?'<p class="caption">Full table · '+esc(t.range.metric)+' · '+esc(t.range.min)+' to '+esc(t.range.max)+' across '+number(t.range.n)+' values. Select a column to sort.</p>':'')+
       (t.notes.length?'<details><summary>Assumptions and limits</summary><ul>'+t.notes.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></details>':'')+
       (t.problems.length?'<details><summary>'+t.problems.length+' flags · review before calling these bugs</summary><ul>'+t.problems.slice(0,50).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></details>':'')
     grid.textContent='Reading rows…'
     try{
       const result=await read('/math/'+t.id)
       if(local!==ticket||!current())return
       if(result.generatedAt!==generatedAt)return open(root,data)
       all=result.rows.map((row,i)=>({row,n:i+1,text:row.join(' ').toLowerCase()}))
       input.disabled=false
       filterRows()
     }catch(e){if(local===ticket)fail(e)}
   }
   input.oninput=()=>{search=input.value;offset=0;filterRows()}
   picker.onchange=()=>choose(picker.value)
   box.onclick=e=>{
     const b=e.target.closest('button')
     if(!b||b.disabled)return
     const {group,step,sort}=b.dataset
     if(b.id==='mathReview')choose(first)
     else if(group)choose(tables.find(v=>v.group===group).id)
     else if(step){offset+=Number(step)*size;draw();grid.querySelector('[data-step="'+step+'"]').focus({preventScroll:true})}
     else if(sort!==undefined){descending=column===+sort&&!descending;column=+sort;offset=0;filterRows();grid.querySelector('[data-sort="'+sort+'"]').focus({preventScroll:true})}
   }
   choose(choice)
 }
 return {open}
})()
