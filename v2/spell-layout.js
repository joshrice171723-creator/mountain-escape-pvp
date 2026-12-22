import {SPELLS,ITEMS} from './game.js'
import {spellArt} from './spell-art.js'
import {spellAccess,spellCost} from './spell-schools.js'
import {soloKey,soloMode} from './play-mode.js'
const catalog=Object.keys(SPELLS).sort((a,b)=>SPELLS[a].level-SPELLS[b].level)
let byType
const art=new Map()
export function runeCounts(g){
 const counts=new Map()
 for(const id of g.bag)counts.set(id,(counts.get(id)||0)+1)
 return counts
}
export function runeStatus(g,s,counts=runeCounts(g)){
 const cost=spellCost(s,g.hero,ITEMS)
 const free=Object.keys(s.cost).find(k=>!cost[k])
 const rows=Object.entries(cost).map(([id,need])=>{
   const have=(counts.get(id)||0)+(g.testRunes?.[id]||0)
   return {id,name:ITEMS[id]?.name||id,have,need}
 })
 const casts=rows.length?Math.min(...rows.map(r=>Math.floor(r.have/r.need))):Infinity
 const locked=!spellAccess(g,s)
 const hint=[s.name,s.category+' / '+s.school,'Magic '+s.level,s.members?'Members':'',s.desc,
   s.damage?'Base hit '+s.damage:'',s.castXP?'Cast XP '+s.castXP:'',free?'Staff supplies '+ITEMS[free].name:'',rows.length?'Have / Need':'No runes required',
   ...rows.map(r=>r.name+'  '+r.have+' / '+r.need+(r.have<r.need?'  (short '+(r.need-r.have)+')':''))]
 return {rows,casts,locked,spent:!locked&&!casts,hint:hint.filter(Boolean).join(' · ')}
}
export function spellLayout(g){
 const key='magic-sort-'+(soloMode?soloKey:'realm-'+(g.layoutOwner||g.hero.name))
 let type=false
 try{type=localStorage.getItem(key)==='type'}catch{}
 function action(op,id){
   if(op==='sort'){
     type=id==='type'
     try{localStorage.setItem(key,type?'type':'level')}catch{}
     return
   }
   if(!catalog.includes(id))return
   const s=SPELLS[id]
   const state=runeStatus(g,s)
   if(!state.locked&&state.casts)g.setSpell(id)
   else if(state.spent)g.log('Not enough runes.')
 }
 function render(){
   const counts=runeCounts(g)
   const order=type?(byType??=[...catalog].sort((a,b)=>SPELLS[a].category.localeCompare(SPELLS[b].category)||(SPELLS[a].school||'').localeCompare(SPELLS[b].school||''))):catalog
   const cells=order.map(id=>{
     const s=SPELLS[id],state=runeStatus(g,s,counts),title=state.hint.replaceAll('"','&quot;')
     if(!art.has(id))art.set(id,spellArt(s))
     return '<button data-action="book" data-op="spell" data-value="'+id+'" data-spell="'+id+'" data-hint="'+title+'" aria-label="'+title+'" aria-pressed="'+(g.spell===id&&g.hero.autocast)+'" class="'+(state.locked?'locked':state.spent?'spent':'')+'">'+art.get(id)+'</button>'
   }).join('')
   return '<div class="custom-book rune-sheet"><main>'+cells+'</main><footer class="sort-pair">'+['level','type'].map(k=>'<button data-action="book" data-op="sort" data-value="'+k+'" aria-pressed="'+(type===(k==='type'))+'">'+(k==='type'?'Type':'Level')+'</button>').join('')+'</footer></div>'
 }
 return {render,action}
}
