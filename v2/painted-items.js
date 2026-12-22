// One compact sheet, one <image>. The icon shares its cell with all its saved instances.
// Nothing about ownership, tier, requirements or stats comes from the illustration.
import {iconColors} from './gear-colors.js'
const names=[
  'Tool Box','Iron hatchet','Iron longbow','Iron staff','Roast trout',
  'Arrow','Air rune','Iron long sword','Iron mail','Iron kite shield',
  'Iron helm','Iron boots','Iron gloves','Iron leg armor','Iron cape',
  'Logs','Iron ore','Iron bar','Sickle','Small attack tonic',
  'Gold','Iron short sword','Iron dagger','Bones','Chipped gem'
]
const cells=new Map(names.map((name,i)=>[name,i]))
const metals={Steel:'t',Blacksteel:'x',Mithril:'b',Adamant:'v',Runic:'p',Obsidian:'o',Dragonsteel:'r',Abyssal:'d',Infernal:'f',Celestial:'c',Ancient:'g'}
const ink=new Map()
function rampFilter(tone){
  // Keep individual brush marks while reading the same material colours as the worn model.
  const colors=iconColors[tone]
  const table=[...'RGB'].map((c,i)=>{
    const values=['0',...colors.map(hex=>(parseInt(hex.slice(2*i,2*i+2),16)/255).toFixed(3))]
    return '<feFunc'+c+' type="table" tableValues="'+values.join(' ')+'"/>'
  })
  return '<filter id="pack-metal-'+tone+'" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><feColorMatrix type="saturate" values="0.2"/><feComponentTransfer>'+table.join('')+'</feComponentTransfer></filter>'
}
function makeCell(index,tone,sheet='pack-illustrations'){
  const x=-128*(index%5),y=-128*Math.floor(index/5)
  const filter=tone?' filter="url(#pack-metal-'+tone+')"':''
  return '<svg class="painted-item" aria-hidden="true" viewBox="0 0 128 128"><g clip-path="url(#pack-cut)"><g'+filter+'><use href="#'+sheet+'" x="'+x+'" y="'+y+'"/></g></g></svg>'
}
export function mountPackArt(url){
  if(document.getElementById('pack-art'))return
  const defs='<svg id="pack-art" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs>'+
    '<image id="pack-illustrations" href="'+url+'" width="640" height="640"/><clipPath id="pack-cut"><rect width="128" height="128"/></clipPath>'+
    Object.values(metals).map(rampFilter).join('')+'</defs></svg>'
  document.body.insertAdjacentHTML('afterbegin',defs)
  for(const [name,n] of cells){
    ink.set(name,makeCell(n))
    if(name.startsWith('Iron '))for(const [metal,tone] of Object.entries(metals)){
      ink.set(metal+name.slice(4),makeCell(n,tone))
    }
  }
}
export function paintedItem(name){return ink.get(name)}

// These controls use the same painted style as the contents of the pack.
const actions=[
  'skills','equipment','inventory','prayer','spells',
  'friends','realm','logout','masteries','guide',
  'heart','mana','run','map','herb',
  'melee','ranged','magic','special','home',
  'portrait','bank','settings','skull','wait'
]
const shortcuts={sword:'melee',bow:'ranged',staff:'magic',combat:'special',xp:'masteries',
  bag:'inventory',armor:'equipment',boots:'run',rune:'mana'}
const controls=new Map()
export function mountControlArt(url){
  const defs=document.querySelector('#pack-art defs')
  if(!defs||document.getElementById('command-illustrations'))return
  defs.insertAdjacentHTML('beforeend','<image id="command-illustrations" width="640" height="640" href="'+url+'"/>')
  actions.forEach((key,n)=>controls.set(key,makeCell(n,'','command-illustrations')))
  for(const [key,name] of Object.entries({food:'Roast trout',potion:'Small attack tonic',gold:'Gold',shield:'Iron kite shield',strength:'Iron gloves'})){
    controls.set(key,ink.get(name))
  }
  controls.set('combatPair',controls.get('masteries'))
}
export function controlArt(key){
  return controls.get(shortcuts[key]||key)
}

