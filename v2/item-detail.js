// Presentation recipes for items that share a gameplay icon stem.
// Only local paths and literal palette values enter the SVG.
import {iconColors} from './gear-colors.js'

const grades=['Chipped','Cut','Polished','Flawless','Pristine','Radiant','Perfect']
const gradeTones=['w','s','d','b','p','f','g']
const stones={Ruby:'r',Sapphire:'b',Emerald:'v',Diamond:'s',Amethyst:'p',Topaz:'g',Onyx:'x',Bloodstone:'o',Aquamarine:'t','Fire opal':'f',stone:'a'}
const books={
  'Astral Codex':['c','star'],'Blood Grimoire':['r','drop'],'Book of Cataclysm':['f','crack'],
  'Divine Revelation':['g','sun'],Eternity:['p','loop'],'Glacial Codex':['t','ice'],
  'Judgment scripture':['g','scale'],'Martyr testament':['r','blade'],Purity:['s','wing'],
  Restoration:['v','cross'],Sanctuary:['b','ward'],'Scripture of Life':['d','leaf'],
  'Shadow Tome':['o','moon'],Stormcaller:['b','bolt'],'Tome of Binding':['p','link'],
  'Tome of Embers':['f','flame'],'Glacial grimoire':['t','peak'],'Crystal grimoire':['c','gem'],
  'Caldera grimoire':['r','peak']
}
const fish={dace:'s',bream:'a',perch:'v',pike:'d','arctic char':'b',trout:'t'}
const spiders={brook:'d',marsh:'v',reef:'f',abyss:'p',glacial:'t'}
const cores={Vespar:'p','Molten dragon':'f',King:'g',Widow:'o',Titan:'x',Phoenix:'r',Restoration:'v',Shadow:'b'}
const regions={Valley:'a',Thicket:'v',Highland:'g',Ridge:'w',Glacial:'t',Crystal:'c',Caldera:'f'}
const tinctures={attack:'f',strength:'r',defence:'b',magic:'p',ranged:'v',Energy:'t',Antidote:'d'}
const coatings={Poison:'v','Frost oil':'t',Dragonbane:'r','Undead oil':'o',Stone:'s','Wizard oil':'p','Sacred oil':'g',Wounding:'f',Sapping:'d'}
const marks={
  star:'M0-6L1-1 5 0 1 1 0 6-1 1-5 0-1-1Z',
  drop:'M0-6Q-8 4 0 5Q8 4 0-6Z',crack:'M1-6L-3 0 2-1-2 6M2-1L5-3',
  sun:'M0-6V-4M0 4V6M-6 0H-4M4 0H6M0-3L3 0 0 3-3 0Z',
  loop:'M0 0C-7-9-7 9 0 0S7 9 0 0Z',ice:'M0-6V6M-5-3L5 3M-5 3L5-3',
  scale:'M0-5V5M-5-3H5M-5 1L-3-3-1 1ZM1 1L3-3 5 1ZM-2 5H2',
  blade:'M0-6V6M-4 2H4M-2-1L0-6 2-1',wing:'M0 5L-5-4 0-1 5-4ZM0-1V5',
  cross:'M0-5V5M-4-1H4',ward:'M-5-4L0-5 5-4 4 2 0 6-4 2Z',
  leaf:'M-3 3Q-6-4 4-5Q6 4-3 3ZM-4 5L1-1',moon:'M2-5A5 5 0 1 0 4 3Q-3 3 2-5Z',
  bolt:'M1-6L-4 1H1L-1 6 5-2H0Z',link:'M-1-3Q-6-5-5 1T-1 2M1 3Q6 5 5-1T1-2M-2 0H2',
  flame:'M-4 1L-2-2-1 0 1-6 5 1 1 5-2 4Z',peak:'M-5 4L0-5 5 4 0 1Z',gem:'M0-6L5 0 0 6-5 0Z'
}
const recipes=new Map()
function register(name,type,color,variant,rank){
  recipes.set(name,[type,color,variant,rank])
}
for(const [name,[color,emblem]] of Object.entries(books))register(name,'book',color,emblem)
for(const [i,grade] of grades.entries()){
  for(const [name,color] of Object.entries(stones))register(grade+' uncut '+name,'matrix',color,name,i)
  register(grade+' gem','gem',gradeTones[i],grade,i)
  register(grade+' dust','dust',gradeTones[i],grade,i)
}
for(const [name,color] of Object.entries(stones))register(name,'gem',color,name,2)
for(const [name,color] of Object.entries(cores))register(name+' core','core',color,name)
for(const [name,tone] of Object.entries(fish)){
  register('Raw '+name,'fish',tone,name,0)
  register((name==='trout'?'Roast ':'Grilled ')+name,'fish',tone,name,1)
}
for(const [name,tone] of Object.entries(spiders)){
  register('Raw '+name+' spider','spider',tone,name,0)
  register('Roast '+name+' spider','spider',tone,name,1)
}
register('Frostberry bite','berry','p')
register('Smoked trail bite','smoked','w')
register('River meat','meat','r')
for(const [i,name] of ['Logs','Knotty logs','Seasoned logs','Dense logs','Heartwood logs','Ancient logs'].entries())
  register(name,'log',['w','a','g','x','r','p'][i],name,i)
for(const [name,color] of Object.entries(regions))
  for(const variant of ['vial','dye','ink','fish oil','concentrate','thread','clasp'])register(name+' '+variant,'material',color,variant)
for(const [name,color] of Object.entries(coatings))register(name+' coating','material',color,'coating')
for(const [variant,color] of Object.entries(tinctures))
  for(const [i,size] of ['Small','Medium','Large'].entries())register(size+' '+variant+' tonic','tonic',color,variant,i)
register('Energy draught','tonic','t','Energy',1)
register('Antidote','tonic','d','Antidote',1)
for(const [i,name] of ['Heavy plating','Light frame','Sharp edge','Balanced grip','Reinforced shield','Serration','Counterweight','Tempered plate'].entries())
  register(name+' reinforcement','tab',['x','s','c','w','b','o','g','f'][i],name,i)
const cache=new Map()
export function itemDetail(item){
  const name=item?.name,recipe=recipes.get(name)
  if(!recipe)return null
  if(cache.has(name))return cache.get(name)
  const [kind,tone,variant,grade]=recipe
  const [shade,dark,mid,hi,light]=iconColors[tone].map(c=>'#'+c)
  const ink='#151322',gold='#efaa42',cream='#fff0b9',iron='#647088',silver='#bdd1eb',russet='#7c3924'
  let svg=''
  const path=(d,fill,edge=ink,width=1.4)=>{svg+='<path d="'+d+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>'}
  const plane=(d,fill)=>path(d,fill,'none',0)
  const line=(d,color,width=1.5)=>path(d,'none',color,width)
  const disc=(x,y,r,fill,edge=ink,width=1.2)=>{svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>'}
  function symbol(x,y,mark,size=1){
    svg+='<g transform="translate('+x+' '+y+') scale('+size+')">'
    line(marks[mark],shade,3.25);line(marks[mark],light,1.65)
    svg+='</g>'
  }
  function crystal(x,y,scale,angle=0){
    svg+='<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">'
    path('M-6-6L0-12 6-7 7 6 0 10-6 6Z',dark)
    plane('M-5-6L0-10 4-7 0-4Z',light)
    plane('M-5-6L0-4V8L-5 5Z',mid)
    plane('M0-4L5-6 6 5 0 8Z',hi)
    plane('M0-4L5-6 1 1Z',light)
    plane('M-5 5L0 1V8Z',shade)
    line('M-4-3V2',light,1.5)
    svg+='</g>'
  }
  if(kind==='book'){
    const sacred=/scripture|testament|revelation|purity|restoration|sanctuary/i.test(name)
    path('M3 7L21 2 28 5 29 25 10 30 3 26Z',shade)
    path('M5 7L21 3 26 6 10 10Z',cream)
    path('M10 10L28 6V25L10 29Z',dark)
    plane('M12 11L26 8V17L12 24Z',mid)
    line('M5 10L7 11V24M12 12L26 9V23L12 26Z',gold,1.35)
    if(sacred){
      path('M4 9L9 10V28L4 25Z',gold)
      path('M16 24L22 23V30L19 28 16 31Z','#b52f37')
      line('M5 14L8 15M5 21L8 22',cream)
    }else{
      path('M26 13L30 12V19L26 20Z',gold)
      line('M12 11L16 10M22 24L26 23M11 23V27',cream,1.65)
    }
    symbol(19,17.5,variant,1.03)
  }else if(kind==='matrix'){
    // Preserve the mineral hue even on Perfect stones. The host rock and
    // projecting crystal count carry the grade independently of the hue.
    path('M2 21L6 13 14 11 24 13 29 21 24 28 10 29Z','#3b4358')
    plane('M3 21L7 14 13 13 11 24Z',iron)
    if(grade>=1)crystal(8,17,.55,-32)
    if(grade>=3)crystal(23,16,.66,27)
    crystal(15,15,grade===0?.79:grade===1?.9:1,grade<2?-13:0)
    path('M3 21L9 18 14 22 20 19 25 21 28 19 29 23 24 28 11 29Z',grade>4?shade:'#48516a')
    plane('M4 21L9 19 12 22 10 27Z',silver)
    plane('M13 23L20 20 23 23 19 26Z',grade>=2?mid:iron)
    if(grade===0)plane('M9 8L14 6 13 12Z','#3b4358')
    if(grade>=4)line('M6 15L4 10M2 13L8 12',light,1.8)
    if(grade>=5)line('M21 4L25 6 27 10',gold,2)
    if(grade===6)line('M6 24L11 27 21 26 26 23',cream,2)
    if(variant==='Bloodstone')line('M14 14L17 12 15 19','#e23845',1.6)
  }else if(kind==='gem'){
    path('M3 12L9 5H22L29 12 16 28Z',dark)
    plane('M4 12L10 6H21L27 12 21 14 11 13Z',hi)
    plane('M5 13L11 14 16 26Z',mid)
    plane('M11 14L21 14 16 26Z',hi)
    plane('M12 12L15 6 19 12Z',light)
    line('M5 12L11 13 16 6 21 13 27 12',shade,1.1)
    if(grade===0)path('M3 12L9 12 7 16 11 18 7 19Z',ink)
    if(grade>=3)line('M7 8L10 6H17',light,2)
    if(grade>=4)line('M23 3V10M20 6H26',cream,1.85)
    if(grade>=5)line('M3 19L15 30 25 20',gold,1.6)
    if(grade===6)line('M5 2V9M2 5H9',light,1.8)
  }else if(kind==='dust'){
    path('M3 23L8 17 11 16 15 10 19 14 21 18 28 22 20 27 8 27Z',mid)
    plane('M5 22L10 18 15 12 15 23Z',hi)
    plane('M15 12L20 20 25 22 18 25Z',dark)
    for(let i=0;i<grade;i++)disc([8,22,11,18,5,26][i],[11,13,6,5,17,17][i],1.7,i%2?hi:light)
    line('M9 22L13 19M15 24L18 23',light,1.5)
  }else if(kind==='core'){
    path('M4 14L7 7 16 2 25 6 29 16 25 24 15 29 5 24Z',shade)
    for(let i=0;i<5;i++)svg+='<path transform="rotate('+i*72+' 16 16)" d="M8 8L16 2 20 5 15 10Z" fill="'+mid+'" stroke="'+ink+'"/>'
    disc(16,16,8.3,dark);symbol(16,16,({Vespar:'star','Molten dragon':'flame',King:'sun',Widow:'link',Titan:'peak',Phoenix:'wing',Restoration:'cross',Shadow:'moon'})[variant],1.13)
  }else if(kind==='fish'){
    const cook=!!grade,skin=cook?'#ce6d32':mid,belly=cook?'#ffce75':light
    const tall=variant==='bream',slim=variant==='pike'
    path('M12 20L2 18 6 24 5 30 14 23Z',cook?russet:dark)
    path(tall?'M8 21Q3 8 27 4Q31 24 12 25Z':slim?'M8 21Q13 10 30 3L27 11Q19 22 12 24Z':'M8 21Q9 6 28 4Q29 18 12 24Z',skin)
    plane(tall?'M10 23Q24 17 27 6Q29 23 12 24Z':'M10 22Q24 14 27 6Q27 16 12 23Z',belly)
    path(variant==='perch'?'M9 16L5 10 9 11 10 6 13 8 16 4 19 8Z':'M10 15L8 8 18 9Z',dark)
    line('M18 8Q18 14 24 15',cook?russet:shade,1.3)
    disc(24,8,1.7,ink,cream,1)
    if(variant==='arctic char')line('M11 20L20 12','#eb6258',2.3)
    if(variant==='trout')for(let i=0;i<3;i++)disc(11+i*2,14-i*2,.84,shade,'none')
    if(cook){
      for(let i=0;i<3;i++)line('M'+(10+i*3)+' '+(18-i*3)+'l4 4',russet,2.2)
      line('M6 6Q4 4 7 2M12 5Q10 3 12 2',cream,1.3)
    }else line('M11 16Q14 9 20 8',hi,1.65)
  }else if(kind==='spider'){
    const cook=!!grade,chitin=cook?'#b9562d':mid
    for(const side of [-1,1]){
      svg+='<g transform="translate(16 0) scale('+side+' 1)">'
      for(let i=0;i<4;i++){
        const root=13+i*2,x=[9,12,13,10][i],y=[5,11,18,24][i]
        const branch='M4 '+root+'L'+x+' '+y+' '+(cook?x-3:x+1)+' '+(y+5)
        line(branch,ink,3.6);line(branch,cook?'#e58a42':hi,1.6)
      }
      svg+='</g>'
    }
    path('M9 10Q8 3 16 3T23 10L20 17H12Z',chitin)
    path('M9 19L12 14H20L23 19 20 25H12Z',cook?russet:shade)
    const mark=({brook:'M12 9L16 11 20 9',marsh:'M12 7L16 12 20 7',reef:'M12 6L20 12M12 12L20 6',abyss:'M16 6V13',glacial:'M12 10H20M16 6V13'})[variant]
    line(mark,light,2)
    disc(13.5,19,1.4,hi);disc(18.5,19,1.4,hi)
    path('M11 22L14 23 15 28ZM21 22L18 23 17 28Z',cream)
    if(cook){line('M8 27L24 5',ink,3.2);line('M8 27L24 5',gold,1.7)}
  }else if(kind==='berry'){
    path('M13 11L9 3Q17 2 19 8Q22 3 29 6Q25 13 17 14Z','#78ac62')
    for(const [x,y] of [[11,16],[22,16],[16,23]]){
      disc(x,y,6.5,dark);disc(x-1,y-1,4.5,mid,'none');line('M'+(x-3)+' '+(y-2)+'l2 -1',light,2.1)
    }
  }else if(kind==='meat'||kind==='smoked'){
    path('M4 15Q7 5 22 5Q29 5 29 13L23 23 10 28Q1 26 4 15Z',dark)
    path('M6 14Q11 6 23 7L27 12 20 21 10 25Q4 24 6 14Z',mid)
    if(kind==='meat'){disc(20,12,4.3,cream);disc(20,12,2.3,russet);line('M8 18Q13 16 15 9',light,1.9)}
    else for(let i=0;i<3;i++)line('M'+(8+i*5)+' '+(16-i*4)+'l5 5',shade,2)
  }else if(kind==='log'){
    for(const [x,y] of [[2,14],[10,17],[5,9]]){
      svg+='<g transform="translate('+x+' '+y+')">'
      path('M0 5L11-4Q18-5 18 3L8 12Z',dark)
      line('M3 5L13-2M7 7L16 1',hi,1.3)
      disc(5,8,4.7,'#d29253');disc(5,8,2.5,'#ffd290',russet,.9)
      svg+='</g>'
    }
    if(grade===1)path('M14 12L12 4 16 3 18 9Z',mid)
    if(grade>=2)line('M9 10L22 21',gold,2.5)
    if(grade>=3)line('M14 6L26 17',silver,2.2)
    if(grade>=4)symbol(20,12,grade===4?'leaf':'star',.81)
  }else if(kind==='tab'){
    path(grade===1?'M3 21L20 3 29 11 12 29Z':grade===5?'M3 21L7 12 10 15 13 7 16 10 21 2 30 11 12 29Z':'M3 20L7 11 20 3 29 11 22 23 12 29Z',dark)
    plane('M5 20L9 13 19 6 25 11 13 24Z',mid)
    line('M7 19L20 6M14 26L25 15',hi,1.8)
    disc(10,21,2.3,ink,light,1.2);disc(21,10,2.3,ink,light,1.2)
    if(grade===1)path('M12 17L16 13 20 16 16 20Z',ink)
    if(grade===3||grade===6)line('M11 12L20 21M14 9L23 18',gold,2.4)
    if(grade===4||grade===7)symbol(16,16,'ward',.76)
  }else if(kind==='tonic'){
    const bottle=['M10 8H22V15L26 21 23 28H9L6 21 10 15Z','M11 8H21V12Q31 18 25 27Q16 31 7 27Q1 18 11 12Z','M10 8H22L28 14 27 26 22 29H10L5 26 4 14Z'][grade]
    const y=[21,17,13][grade]
    path(bottle,silver);path('M10 3H22V8H10Z',russet)
    line('M11 8H21',gold,2.1);line('M13 4V6',cream,1.3)
    plane(['M8 21H24L22 26H10Z','M8 17H24Q29 28 16 28T8 17Z','M9 13H23L26 15 25 25 21 27H11L7 25 6 15Z'][grade],mid)
    line('M9 '+y+'H23',hi,1.8);line('M9 18L10 22',cream,1.2)
    symbol(16,21,({attack:'blade',strength:'peak',defence:'ward',magic:'star',ranged:'wing',Energy:'bolt',Antidote:'cross'})[variant],.77)
  }else if(kind==='material'){
    if(variant==='thread'){
      path('M5 5L26 3 28 7 24 9 25 23 29 25 27 28 5 29 3 25 7 22 6 10 3 8Z',russet)
      path('M6 9L25 7 26 24 7 25Z',mid)
      for(let j=0;j<4;j++)line('M8 '+(11+4*j)+'l16 -2',j%2?hi:dark,1.6)
      line('M21 21Q31 20 26 27',light,1.5)
    }else if(variant==='clasp'){
      for(const x of [9,22]){
        const d='M'+(x-5)+' 10Q'+x+' 4 '+(x+5)+' 10V22Q'+x+' 28 '+(x-5)+' 22Z'
        line(d,ink,6);line(d,mid,3.4)
      }
      path('M9 14L16 10 23 14 21 20 12 21Z',gold);disc(16,16,3.4,hi)
    }else{
      const inkpot=variant==='ink',oil=variant==='fish oil',coat=variant==='coating',vial=variant==='vial'
      path(inkpot?'M8 11H24L29 17 26 27H6L3 17Z':oil?'M11 9H21L22 13Q35 25 19 29H13Q-2 25 10 13Z':vial?'M10 6H22L21 25Q16 32 11 25Z':coat?'M10 7L20 6 28 14 24 26 9 29 4 20Z':'M10 8H22V12L27 16 26 27 6 27 5 16 10 12Z',silver)
      path(inkpot?'M8 8H24V13H8Z':'M10 3H22V9H10Z',russet)
      line(inkpot?'M9 12H23':'M10 9H22',gold,2)
      path(vial?'M12 19H20V25Q16 29 12 25Z':oil?'M8 18H24Q30 28 16 28T8 18Z':inkpot?'M6 17H26L24 25H8Z':coat?'M7 18L25 15 22 24 10 27Z':'M7 17H25L24 25H8Z',mid,shade,1)
      line(vial?'M13 11V19':'M10 18L11 22',light,1.6)
      if(inkpot){path('M14 21L22 6 29 2 28 10 19 18Z',hi);line('M16 20L26 7',shade,1.4)}
      if(oil)symbol(16,21,'drop',.77)
      if(coat)symbol(16,20,'blade',.77)
      if(variant==='dye'){line('M20 19L28 4',ink,4.7);line('M20 19L28 4',gold,2.4);path('M16 24L17 17 23 20Z',hi)}
      if(variant==='concentrate')symbol(16,21,'gem',.72)
    }
  }
  const detail='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" aria-hidden="true" style="pointer-events:none" stroke-linejoin="round" stroke-linecap="round">'+svg+'</svg>'
  cache.set(name,detail)
  return detail
}
