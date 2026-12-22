// Presentation only. Combat and equipment still use the catalog's original icon stems.
import {paintedItem} from './painted-items.js'
import {itemDetail} from './item-detail.js'
import {signatureArt} from './signature-art.js'
import {icon} from './icons.js'
import {iconColors} from './gear-colors.js'
const cache=new Map()
const swatches=[[/^titan|attack|dragonbane|fire opal|ashfall/,'f'],[/mountain|ranged|thicket|adamant|antler|meadow/,'v'],[/lifebinder|vitality|restoration|ruby/,'r'],[/^vale |light|sacred|brass|perfect|highland/,'g'],[/^fury|magic|wizard|hollow|amethyst|dusk/,'p'],[/icefall|runite|rime|salvage|air|precision/,'t'],[/^iron|silver|frost|crystal|veil/,'s'],[/^steel|slate|shadow|dark|coal|stone/,'x'],[/fen |sapping|jade|reed|aquamarine/,'d'],[/ridge|bark|hide|amber/,'w'],[/arcane|rift|astral|dawn/,'c'],[/blood|ruby|garnet|dragonsteel|fury|fire|red|strength|ember/,'r'],[/emerald|briar|antidote|venom|leaf/,'v'],[/amethyst|void|arcane|ancient|night|dusk/,'p'],[/sapphire|defence|blue|mithril/,'b'],[/gold|topaz|brass|sun|honey/,'g'],[/diamond|aqua|ice|glacial|air|frost|crystal/,'t'],[/onyx|coal|obsidian|black/,'x'],[/fire opal|caldera|infernal|cinder/,'f'],[/oak|yew|hide|wood|strap|leather/,'w']]
export function itemArt(item){
 if(!item?.name)return icon(item?.icon||'bag')
 // Exact-name recipes need the original title. Keep upgrade labels on the catalog item.
 if(item.baseId&&item.instanceId){
   const title=item.name.replace(/(?: \+[1-6])?(?: \[[\d,]*\/\d+\])?$/,'')
   if(title!==item.name)item={...item,name:title}
 }
 const name=item.name.toLowerCase(),key=item.icon+'|'+name
 const painting=paintedItem(item.name)
 if(painting&&item.tier===1)return painting
 if(cache.has(key))return cache.get(key)
 const signature=signatureArt(item)
 if(signature)return signature
 if(painting)return painting
 const detail=itemDetail(item)
 if(detail)return detail
 const [k,tint]=item.icon.split(':'),tone=({
  valley:'a',thicket:'v',highland:'g',ridge:'w',glacial:'t',crystal:'c',caldera:'f',
  blacksteel:'o',obsidian:'x',steel:'s',runic:'b',ancient:'p',briar:'o',wyrm:'r',
  basalt:'x',emberguard:'f',pinewatch:'d',duskweave:'o',dawnsteel:'g'
 })[name.split(' ')[0]]||swatches.find(([re])=>re.test(name))?.[1]||tint||'s'
 const [shade,dark,mid,hi,light]=(iconColors[tone]||iconColors.s).map(x=>'#'+x)
 const gold='#efae45',pale='#fff1ba',ink='#151322',rust='#734022'
 let svg=''
 const path=(d,c,stroke=ink,w=1.25)=>{svg+='<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'}
 const plane=(d,c)=>path(d,c,'none',0)
 const line=(d,c,w=1.4)=>path(d,'none',c,w)
 function jewel(x,y,s){
  svg+='<g transform="translate('+x+' '+y+') scale('+s+')">'
  path('M-11 -3L-6 -10 4 -11 11 -4 9 5 0 12 -9 6Z',dark)
  plane('M-11 -3L-6 -10 4 -11 11 -4 4 -2 -3 -4Z',hi)
  plane('M-11 -3L-3 -4 0 12 -9 6Z',mid)
  plane('M-3 -4L4 -2 0 12Z',hi)
  plane('M4 -2L11 -4 9 5 0 12Z',shade)
  plane('M-9 -4L-5 -9 3 -10 -3 -5Z',light)
  line('M-6 -8L-5 -4M-7 -6L-3 -7',pale,1)
  svg+='</g>'
 }
 if(name==='buckler'){
  path('M16 3A13 13 0 1 1 15.99 3Z',dark)
  line('M6 16A10 10 0 0 1 23 9',light,2)
  jewel(16,16,.6)
 }else if(name==='tower shield'){
  path('M6 3H26L28 25 16 30 4 25Z',dark)
  plane('M7 4H15V27L6 24Z',mid)
  line('M7 7H25M6 22H26M16 4V28',gold,2)
 }else if(name==='bloodbound scythe'){
  line('M4 29L17 4',ink,5);line('M4 29L17 4',rust,3)
  path('M12 3Q31 2 29 27Q24 10 11 11Z','#bd1a35')
  line('M14 10Q24 9 28 22',pale,2)
 }else if(name==='gilt war pick'){
  line('M6 28L21 6',ink,6);line('M6 28L21 6',rust,4)
  path('M7 3Q28 2 30 23L19 12 13 12 14 8Z',gold)
  line('M11 4Q23 5 27 15',pale,2)
 }else if(/strap$/.test(name)){
  // Fold the tail back through an open brass buckle.
  path('M3 22L18 3 28 10 14 29 6 30Z',name==='strap'?rust:dark)
  plane('M4 22L18 4 22 7 6 27Z',name==='strap'?'#ca7541':hi)
  line('M7 22L10 18M12 15L17 9',pale,1)
  line('M10 24l.3-.4M13 20l.3-.4',ink,2.4)
  line('M13 10L19 2 30 10 24 18Z',ink,5)
  line('M13 10L19 2 30 10 24 18ZM18 14L22 9',gold,2.6)
  line('M15 8L19 3 24 6',pale)
 }else if(/fiber$|^thread$/.test(name)){
  for(const x of [0,5,10]){
   svg+='<g transform="translate('+x+' 0)">'
   path('M3 28Q12 16 6 3L14 8Q18 17 9 29Z',mid)
   line('M7 25Q13 17 10 8',light,1.6);svg+='</g>'
  }
  path('M6 13L25 15 24 21 6 19Z',rust);line('M7 15L24 17',gold,2)
 }else if(/glyph$/.test(name)){
  const emblem={
   glacier:'M16 7V25M9 12L23 20M9 20L23 12',bash:'M10 9H22V14H10ZM16 14V24',
   sanctuary:'M9 12L16 7 23 12V23H9ZM16 14V20M13 17H19',
   meteor:'M22 8L12 13Q5 19 13 23Q18 25 20 18L24 12M14 18L23 9',
   rear:'M9 22L23 8 20 17ZM9 15L16 22',eagle:'M7 16Q16 4 25 16Q16 28 7 16ZM16 14V18',
   ward:'M9 10L16 8 23 10 22 18 16 24 10 18Z',bolt:'M18 7L10 17H17L14 25 23 14H16Z',
   chain:'M14 10L10 14Q6 20 13 21L19 15M18 22L22 18Q26 12 19 11L13 17'
  }[name.split(' ')[0]]
  path('M3 10L16 2 29 10 27 24 16 30 5 24Z',shade)
  line('M5 11L16 4 27 11M7 23L16 28 25 23',gold,2)
  line(emblem||'M9 16H23M16 9V23',light,2.5)
 }else if(/pulp$/.test(name)){
  path('M2 24L6 14 10 15 16 6 20 12 24 11 30 24 17 28Z',mid)
  plane('M4 23L7 15 10 18 16 7 20 15 24 13 27 19 18 17 13 24Z',light)
  line('M9 22L15 18M18 23L22 21',dark,2)
 }else if(/robe$|leather body$/.test(name)){
  const robe=name.endsWith('robe')
  path(robe?'M2 17L5 6 12 3 16 9 20 3 27 6 30 17 25 19 22 12 26 29 16 27 6 29 10 12 7 19Z':'M5 5L12 3 16 10 20 3 27 5Q21 12 25 16L24 27 16 30 8 27 7 16Q11 12 5 5Z',dark)
  plane(robe?'M6 7L11 5 15 11 10 23 11 9 4 16Z':'M7 6L12 5 16 12 10 18Z',hi)
  line('M12 5L19 15M20 5L13 18 11 26',light,2)
  line('M9 18H23',ink,5);line('M9 18H23',gold,2)
  path('M14 16H19V20H14Z',pale)
 }else if(/bow$/.test(name)&&!name.includes('crossbow')){
  const small=name.endsWith('shortbow')
  line(small?'M5 9L23 27':'M3 3L29 29',pale,1.4)
  const limb=small?'M5 9Q21 5 23 27':'M3 3Q7 9 15 6L26 17Q23 25 29 29'
  line(limb,ink,6);line(limb,mid,4);line(limb,light,1.3)
  line('M14 18L28 4M9 23L14 18',ink,4);line('M9 23L28 4',gold,2)
  path('M22 5L30 2 27 10Z',light)
 }else if(/heavy crossbow$/.test(name)){
  line('M4 10L11 21 22 28',pale,1.5)
  path('M2 12L5 5 17 4 28 15 27 27 20 30 23 19 13 9Z',mid)
  line('M5 8L16 6 26 16 25 24',light,2)
  line('M6 26L22 10',ink,8);line('M6 26L22 10',rust,5)
  line('M12 20L27 5',gold,2);path('M21 5L30 2 27 11Z',light)
 }else if(k==='cape'){
  path('M10 5L21 3Q22 17 30 25L20 29 11 26 2 29Q10 16 10 5Z',dark)
  plane('M11 6L16 5 10 24 5 26Z',hi);plane('M19 6L26 25 18 27Z',mid)
  line('M5 26L11 24 20 27 27 24M10 6L21 4',gold,2)
 }else if(/sickle/.test(name)){
  path('M3 26L13 16 17 20 7 30Z',rust);line('M6 24L10 27M9 21L13 24',gold)
  path('M10 17Q21 19 24 11Q25 5 15 3Q32 1 29 15Q26 24 14 23Z',mid)
  line('M16 21Q28 19 28 10',light,2);line('M10 15L18 23',gold,3)
 }else if(k==='toolBox'){
  path('M10 10V4H22V10H19V7H13V10Z',gold)
  path('M2 11L24 8 30 12 29 25 8 29 2 24Z',rust)
  plane('M8 16L29 12 29 24 8 28Z','#b15a32');line('M3 16L8 20 29 16',ink,2)
  line('M3 11L8 15 29 12M6 14V24M25 14V24',gold,2);path('M14 17L20 16V22L14 23Z',pale)
 }else if(/leaf|tuft|plume|feather/.test(name)){
  path('M4 24Q1 8 26 3L23 10 29 9Q28 16 22 18L25 19Q15 28 4 24Z',dark)
  plane('M5 23Q4 10 25 4L13 17Z',hi)
  line('M3 29L11 19 22 9M11 19L10 13M16 14L21 14',light,1.8)
 }else if(/hide|cloth|silk|pelt/.test(name)){
  path('M2 7L8 2Q15 8 23 2L30 8Q21 15 30 24L23 29Q15 21 8 30L2 24Q11 14 2 7Z',mid)
  line('M7 7Q15 12 24 6M7 24Q15 18 24 25',hi,2)
  line('M13 11L15 21M18 11L19 20',dark,2)
 }else if(/(key|lockpick|crank|haft|handle|spindle)/.test(name)){
  path('M3 24L16 11 17 5 24 2 30 8 27 15 20 16 13 23 15 26 12 29 9 26 6 29Z',gold)
  path('M21 7L25 6 26 10 23 12 20 10Z',shade);line('M6 24L19 11',pale,2)
 }else if(/(ring|signet|seal|bearing|setting)$/.test(name)){
  path('M16 7a11 11 0 1 1-1 0ZM16 12a6 6 0 1 0 1 0Z',gold)
  line('M8 22Q13 31 23 24',pale,2)
  if(/seal|signet/.test(name))path('M7 4H25V15L16 20 7 15Z',dark)
  jewel(16,10,.63)
 }else if(/uncut|gem$|shard|core$/.test(name)){
  const cut=['chipped','cut','polished','flawless','pristine','radiant','perfect'].findIndex(t=>name.startsWith(t+' '))
  jewel(15,16,1.15);if(/uncut|shard/.test(name))jewel(24,22,.5)
  if(cut>0)line('M6 18L15 24 22 15',light,1.3)
  if(cut>1)line('M10 10L15 7 21 12 15 18Z',shade,1)
  if(cut>2)line('M22 3V11M18 7H26',pale,2)
  if(cut>3)line('M4 22V28M1 25H7',pale,2)
  if(cut>4)line('M3 12L8 4 14 2',gold,2)
  if(cut>5)line('M13 30L24 29 30 22',gold,2)
 }else if(/banding|wire|filament|strand/.test(name)){
  path('M3 12Q4 3 14 5L23 7Q31 9 28 18L23 26 13 29 4 24Z',dark)
  path('M3 13Q7 4 15 7L24 10 19 21 6 21Z',mid)
  line('M5 14Q10 7 16 10M6 17L18 21',hi,2)
  path('M15 6L22 8 16 24 9 22Z',gold);path('M16 10L19 11 16 18 12 17Z',rust)
  line('M21 13Q29 11 26 18L19 27',light,2)
 }else if(/ink|oil|concentrate|gland|^venom$/.test(name)||k==='potion'){
  const height=/large/.test(name)?12:/small/.test(name)?20:16
  path('M12 5H20V11Q31 16 26 26Q16 32 6 26Q1 16 12 11Z','#9eb7ca')
  path('M11 3H21V8H11Z',rust);line('M11 8H21',gold,2)
  plane('M8 '+height+'H24L25 22Q23 30 10 26L7 22Z',mid)
  line('M9 '+height+'H23',hi,2);line('M12 13Q7 16 9 21',pale,1.7)
 }else if(/scroll|page|pulp|script|glyph/.test(name)){
  path('M4 7Q3 2 11 3H27L23 25Q21 31 5 28L8 8Z','#d8a45a')
  path('M7 4H26L23 22H6L9 9Z',pale);line('M11 8H22M10 11H18M9 18H17','#825334')
  path('M6 22H23L21 27H4Z','#b67739');jewel(21,19,.49)
  const rank=['cut','polished','flawless','pristine','radiant','perfect'].indexOf(name.split(' ')[0])
  if(rank>=0){
    const dye=['#a38871','#92b4cf','#4bc6ae','#5696ff','#c982ff','#f59926'][rank]
    path('M6 4H12L10 16 7 13 4 16Z',dye)
    if(name.includes('enchantment'))line('M16 7L20 12 15 16 12 12Z','#62319e',2)
  }
 }else if(k==='scroll'||/codex|grimoire|spellbook/.test(name)){
  path('M4 7L22 2 28 6V26L10 30 4 26Z',shade);path('M9 10L27 6V25L9 29Z',mid)
  line('M5 7L10 10 26 6M12 13L24 10V22L12 25Z',gold);jewel(18,17,.42)
 }else if(k==='necklace'||/clasp|pendant/.test(name)){
  line('M3 5Q6 1 10 4M3 5Q3 15 16 21Q29 15 29 5Q26 1 22 4',ink,4)
  line('M3 5Q6 1 10 4M3 5Q3 15 16 21Q29 15 29 5Q26 1 22 4',gold,2)
  line('M4 7L6 11M24 13L27 9',pale,2);path('M7 18L16 11 25 18 16 31Z',gold);jewel(16,20,.64)
  if(/titan/.test(name))path('M5 12L11 16 9 22 4 19ZM27 12L21 16 23 22 28 19Z',hi)
  if(/mountain/.test(name))path('M5 24L16 8 27 24 16 20Z',mid)
  if(/lifebinder/.test(name))line('M16 15V25M11 20H21',pale,3)
  if(/fury/.test(name))path('M5 10L13 14 16 5 20 14 27 10 22 20 16 14 10 20Z',mid)
 }else if(k==='bar'||/reinforcement/.test(name)){
  for(let [x,y] of [[2,16],[11,20],[7,9]]){
   svg+='<g transform="translate('+x+' '+y+')">'
   path('M0 4L2 0 14 -4 19 1 18 5 6 9 0 7Z',dark)
   plane('M2 0L14 -4 18 0 6 4Z',hi);plane('M0 4L2 0 6 4 6 8 0 6Z',mid)
   line('M2 0L6 4 17 0',light,1);svg+='</g>'
  }
 }else if(k==='ore'){
  path('M2 20L6 10 15 4 26 8 30 21 20 28 6 26Z',shade)
  plane('M3 19L7 10 15 5 18 13 12 21Z',mid)
  plane('M15 5L25 9 29 20 18 13Z',hi);plane('M12 21L18 13 28 20 20 27Z',dark)
  line('M6 22L11 16 13 17 18 10 22 12 25 9',light,2)
  if(/dust|ash|powder/.test(name))line('M3 27H6M9 29H10M24 26H28',hi,2)
 }else if(k==='rune'||k==='fireRune'||k==='voidRune'){
  path('M4 11L14 3 24 5 30 17 24 27 10 29 2 21Z',dark)
  path('M6 11L14 4 23 6 27 15 21 24 9 25 3 19Z',mid)
  plane('M4 17L7 11 14 5 22 7 14 8Z',hi)
  line('M10 27L21 26 27 19',hi,1.5)
  const mark=/air/.test(name)?'M7 13H19Q22 10 18 9M8 17H20Q24 17 21 21M10 21H14':/fire/.test(name)?'M15 8L21 18 16 22 10 18 11 14 15 16Z':'M20 10Q9 5 9 16Q10 25 20 20Q26 14 17 12L14 16'
  line(mark,shade,4);line(mark,light,2)
 }else if(k==='armor'||k==='plate'||k==='chain'){
  const mesh=k==='chain'||/chain/.test(name)
  path('M2 13L4 6 11 3Q16 11 21 3L28 6 30 13 25 15 24 27 16 30 8 27 7 15Z',dark)
  plane('M5 7L10 5 15 11 15 26 9 24 8 13 3 12Z',mid)
  plane('M21 5L27 7 29 12 23 14 17 20 17 11Z',hi)
  line('M4 7L10 4Q16 13 22 4L28 7M8 25L16 28 24 25',gold,1.7)
  if(k==='armor'&&name.endsWith(' mail')){
   for(const y of [10,15,20]){
    path('M8 '+y+'l8 3 8 -3 -1 5 -7 3 -7 -3Z',mid)
    line('M9 '+y+'l7 3 7 -3',light,1.6)
   }
  }else if(mesh){for(let y=11;y<24;y+=4)for(let x=8;x<22;x+=5)line('M'+(x+y%3)+' '+y+'q1 5 4 0',light,1.2)}
  else{line('M8 10L16 16 24 10M10 17L16 21 22 17',shade,3);line('M8 9L16 15 24 9M10 16L16 20 22 16',light);jewel(16,14,.36)}
 }else if(k==='gloves'){
  path('M5 13L6 7 9 6 10 3 14 4 17 2 21 4 24 4 27 14 24 20 27 27 12 30 8 22 3 17 2 12Z',dark)
  for(let i=0;i<4;i++){let x=5+i*5,y=[8,5,4,6][i];path('M'+x+' '+y+'l4 -1 2 9 -4 1Z',mid);line('M'+(x+1)+' '+(y+2)+'l2 -1',light)}
  path('M5 12L12 18 17 14 23 16 21 21 11 23 4 17Z',hi);path('M9 21L24 18 27 27 12 30Z',mid);line('M10 22L24 19M12 28L25 25',gold,2)
 }else if(k==='food'&&/trout|fish/.test(name)||k==='rawFish'||k==='steak'||k==='meat'){
  const cooked=k==='steak'||k==='food'
  path('M8 21Q7 5 28 4Q29 23 12 24L10 30 3 23Z',cooked?'#ae4d24':mid)
  plane('M9 19Q11 7 27 5L15 18Z',cooked?'#ffbd61':hi);line('M13 23Q24 20 27 10',pale,2)
  for(let i=0;i<3;i++)line('M'+(12+i*3)+' '+(15-i*3)+'l4 4',cooked?rust:light,1.7)
  line('M23 8h1',ink,2)
 }else{
  // Keep familiar equipment silhouettes. Recut the edge highlights in the source pixel paths.
  const original=icon(item.icon)
  if(original)svg=original.slice(original.indexOf('>')+1,-6)
  else jewel(16,16,1.12)
  if(/sword|dagger|knife|bow|hammer|staff|hatchet/i.test(k)){
   const x=/sword|dagger|knife/i.test(k)?23:16
   line('M'+x+' 4v6m-3 -3h6',light,1.35)
  }
 }
 // Forge marks sit on the upper left, clear of the lower rank badge.
 const maker={
  steel:'M3 9L6 3 9 9',runic:'M3 6L6 2 9 6 6 10Z',basalt:'M2 8L4 4H8L10 8Z',
  emberguard:'M3 7L5 4 6 6 8 2 9 8 6 10Z',pinewatch:'M6 2L2 8H10ZM6 8V10',
  duskweave:'M8 2Q0 6 9 10Q4 6 8 2Z',dawnsteel:'M2 8H10M3 6Q6 1 9 6M6 2V1',
  crag:'M2 9L5 3 7 6 9 4 10 9',rift:'M7 2L3 6H8L5 10',daybreak:'M2 6H10M6 2V10M3 3L9 9M3 9L9 3',
  bastion:'M3 3V9H9V3M6 3V6',solace:'M6 2V10M2 6H10',nightspire:'M3 9L6 2 9 9 6 7Z',
  worldbreaker:'M3 2L6 5 4 7 8 10M6 5L10 4',cataclysm:'M2 8L6 2 10 8ZM6 6V10',
  divine:'M2 3L6 6 10 3M6 6V10',aegis:'M2 3H10L9 8 6 10 3 8Z',
  arcane:'M2 6L6 2 10 6 6 10ZM6 6h.1',dragon:'M2 3L6 6 10 3 8 9H4Z',
  glacial:'M6 2V10M2 4L10 8M2 8L10 4',thicket:'M3 9Q2 3 10 2Q10 10 3 9Z',
  crystal:'M3 5L6 2 9 5 6 10Z',caldera:'M2 9L5 4H7L10 9M6 2V1'
 }[name.split(' ')[0]]
 const mark=name.endsWith(' of ruin')?'M2 3L6 10 10 3M3 7H9':
  name.endsWith(' fragment')?'M3 2V9L6 6 9 9V2Z':
  /^(glacial|thicket|crystal|caldera) /.test(name)&&!/(cape|shield)$/.test(name)?null:maker
 if(mark){
  line(mark,ink,4)
  line(mark,name.startsWith('steel ')?'#bae0ff':pale,1.8)
 }
 // Heraldry follows the same family on every piece. Veteran trim has a second rim.
 const crest={solace:'M5 1V9M1 5H9',titan:'M1 2H9M5 3V9',guardian:'M1 2L5 1 9 2V6L5 9 1 6Z',templar:'M1 5L5 1 9 5 5 9Z',assassin:'M1 9L9 1M1 5L5 9',deadeye:'M1 9L8 2M3 2H8V7',archmage:'M1 8L5 1 9 8Z',oracle:'M1 5Q5 -1 9 5Q5 11 1 5ZM5 4V6',bloodforged:'M1 1L5 8 9 1M1 6L5 9 9 6'}[name.split(' ')[0]]
 if(crest&&/ (entry|veteran) /.test(name)){
   const veteran=name.includes(' veteran ')
   svg+='<g transform="translate(19 19)">'
   path('M-1 0L5 -2 11 0V7L5 12 -1 7Z',veteran?gold:'#93b5c8')
   plane('M0 1L5 0 10 1V6L5 10 0 6Z',ink)
   line(crest,veteran?pale:'#d4ebfa',1.75)
   svg+='</g>'
   if(veteran)line('M3 9L4 3 9 4M23 4L28 3 29 9',gold,2)
 }
 const art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" aria-hidden="true" style="pointer-events:none" stroke-linejoin="round" stroke-linecap="round">'+svg+'</svg>'
 cache.set(key,art)
 return art
}
