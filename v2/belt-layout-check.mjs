import assert from 'node:assert/strict'
export async function checkBar(page,resize,out){
 await page.evaluate(async()=>{
   const {game}=window.fixture
   const {mountBelt}=await import('./action-belt.js')
   const {controlArt}=await import('./painted-items.js')
   const originals={}
   for(const [id,art,n] of [['melee','melee',''],['ranged','ranged',20],['magic','magic',16],['eat','food',3],['home','home','']]){
     const b=document.createElement('button')
     b.innerHTML=controlArt(art)+'<span class="action-caption"></span><b>'+n+'</b>'
     b.classList.toggle('selected',id==='melee')
     originals[id]=b
   }
   document.getElementById('combatStrip').innerHTML='<output id="weapon-ready" data-fill="100" style="--charged:100%">Ready</output><button id="special" hidden><span class="charge"></span><strong>100% · Queued ×2</strong></button><button class="rim" hidden>×2</button>'
   const belt=mountBelt(game,originals,()=>{},()=>{})
   belt.refresh()
 })
 await page.evaluate(()=>document.fonts.ready)
 const results=[]
 for(const [w,h] of [[1250,760],[1024,600],[1100,810],[1101,655],[1366,768],[1920,1080]]){
   await resize(w,h)
   for(const spec of [false,true]){
     const m=await page.evaluate(spec=>{
       const node=s=>document.querySelector(s)
       const rect=s=>node(s).getBoundingClientRect()
       const ready=node('#weapon-ready')
       for(const b of [node('#special'),node('#special+button')])b.hidden=!spec
       ready.dataset.fill=spec?'46':'100'
       ready.style.setProperty('--charged',ready.dataset.fill+'%')
       ready.textContent=spec?'1.4 s':'Ready'
       const slots=[...document.querySelectorAll('#belt [data-belt-slot],#belt .set-switch')]
       const box=rect('#actions'),dock=rect('#field-dock>section'),chat=rect('.realmChat')
       const bad=[]
       for(const b of [...slots,...document.querySelectorAll('#combatStrip>button:not([hidden])')]){
         const r=b.getBoundingClientRect()
         const c=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
         if(r.width<22||r.height<20||r.left<box.left-1||r.right>box.right+1||!b.contains(c))bad.push([b.title,b.dataset.beltSlot,Math.round(r.width),Math.round(r.height),c?.className])
       }
       const cell=slots[0].getBoundingClientRect()
       return {w:innerWidth,spec,n:slots.length,bad,room:[box.left-chat.right,dock.left-box.right,box.top-chat.top,chat.bottom-box.bottom],bar:[box.width,box.height],cell:[cell.width,cell.height],overflow:node('#combatStrip').scrollWidth-node('#combatStrip').clientWidth}
     },spec)
     console.log(JSON.stringify(m))
     results.push(m)
     if([1250,1024].includes(w)){
       await page.locator('#actions').screenshot({path:out+'/belt-'+w+'-'+spec+'.jpg',quality:97})
       if(w===1250&&!spec)await page.screenshot({path:out+'/full-belt.jpg',quality:95,clip:{x:553,y:591,width:371,height:169}})
     }
   }
 }
 const categories=await page.evaluate(()=>{
   const {game:g,dock}=window.fixture,rows=[]
   for(const a of g.townMerchants){
     Object.assign(g.hero,{x:a.x,z:a.z})
     dock.open('shop')
     const panel=document.querySelector('#field-panels')
     const tabs=[...panel.querySelectorAll('.fp-categories button')].map(b=>b.textContent)
     const entries=panel.querySelectorAll('.fp-stock .fp-transfer').length
     const row={shop:a.shopLabel,tabs,entries,expect:g.shopItems.length}
     if(a.shopLabel==='Supplies'){
       panel.querySelector('.fp-categories button[data-value="Traps"]')?.click()
       row.traps=[...panel.querySelectorAll('.fp-stock .fp-transfer')].map(b=>b.dataset.item)
       row.allowed=g.shopItems.filter(k=>window.fixture.ITEMS[k].trapMaterial)
     }
     rows.push(row);dock.close()
   }
   return rows
 })
 console.log(JSON.stringify(categories))
 for(const row of categories){
   assert(row.entries>0&&row.entries===row.expect)
   assert(!row.tabs.some(t=>!t||/undefined|null/i.test(t)))
   if(row.traps){assert.ok(row.allowed.length);assert.deepEqual(row.traps,row.allowed)}
 }
 for(const m of results){
   assert.equal(m.n,15)
   assert.deepEqual(m.bad,[])
   assert.ok(m.room.every(v=>v>=-1&&v<=5))
   assert(m.cell[0]>40&&m.cell[1]>=35)
   assert(m.overflow<=1)
 }
}
