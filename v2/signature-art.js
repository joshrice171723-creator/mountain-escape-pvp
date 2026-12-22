// The inventory, loot and trade views share these 32-unit icon silhouettes.
// Match exact catalog names so equipment metadata and item IDs stay untouched.
import {iconColors} from './gear-colors.js'

const designs=new Map(),cache=new Map()
function family(shape,rows){
  for(const row of rows.split('|')){
    const [tone,mark,...words]=row.split(' ')
    designs.set(words.join(' '),[shape,tone,mark])
  }
}
family('ring','t eye Watch ring|f spark Spark ring|p moon Shadow setting|s quill Clerk ring|g split Counterfeiter’s ring|b chevron Pursuit ring|v leaf Recovery ring|x wall Fortification ring|t target Precision ring|r crossed Berserker ring|r heart Vitality ring|p drop Siphoning ring|g book Ledger signet')
family('seal','p arch Usher seal|b scales Audit seal|s shield Guard seal|f eye Thief seal|o crack Seal fragment|g scales Stamp die')
family('key','s arch Cell key charm|g hook Lockpick charm|f spark Fire Gate Key')
family('fang','v leaf Nettle fang|p split Rift tooth|s scales Balance tooth|f spark Wyrm fang|c moon Pale claw|b crack Rift fang')
family('purse','w wave Mill purse|x bolt Rivet pouch')
family('strand','v wave Reed filament|d wheel Mill strand|t sound Echo string|p moon Veil thread|g spark Wick cord|s scales Bond string|o eye Dusk bowstring')
family('organ','d drop Oil gland|f spark Coalheart|c crack Rime marrow')
family('gem','t split Splitglass shard|c moon Glacial splinter|g leaf Resin charm|p sound Echo shard|f spark Kiln ember|o moon Eclipse stone')
family('lens','t wave Diver lens|p eye Seer lens|s eye Chalk eye|a drop Ivory bead|g bolt Amber button')
family('gear','g wheel Brass Counterweight|s bolt Axle bearing|w wheel Gear stud')
family('branch','v leaf Briar tuft|a leaf Orchard antler|v wall Pine crest|g quill Witness leaf')
family('scale','v split Thorn shell|d wave Foam scale|t crack Ice scale|p arch Runic scale')
family('clasp','g arch Worn brass clasp|v chevron Scout’s clasp|x moon Ash collar|s crossed Chain collar|f spark Cinder chain')
family('tool','s bolt Bolt crank|p eye Widow’s spindle|w wheel Foreman handle|x wall Slate haft|v leaf Chitin pin|g sound Bell clapper')
family('bottle','p quill Ink vial|g drop Lamp oil|s sound Choir ash')
family('light','d spark Wisp lantern|c sound Glass chime')
family('cloth','t crack Frost silk|f spark Embercloth')
family('cloak','o chevron Marshal Venn mantle|g scales The Last Juror mantle|c sound Choir Matriarch mantle|f spark Crown of Cinders mantle|s crack Pale mantle|p moon Night mantle|r wall Marshal’s standard')
family('shield','w leaf Bark guard|f spark Slag buckler|d scales Magistrate’s bulwark')
family('hand','v chevron Scout’s bracer|s bolt Tarn’s grip|p crossed Duelist glove|w leaf Bark bracer|g wheel Steam gauntlet|d book Shadowledger gloves')
family('helmet','b wall Warden visor|g scales Juror’s mask|f spark Coalmaw helm')
family('crown','t crack Rimehorn crown|r crossed Regent crown|f spark Crown of Embers|g arch Vaultkeeper’s crown')
family('blade','f spark Cinderfang dagger|p chevron Vey’s sabre')
family('staff','f spark Kiln focus|c sound Choir staff|r arch Red crozier|d eye Deep focus')
family('book','o sound Iri’s hymnal|f spark Ashbound spellbook')
family('hammer','x scales Silent gavel|f arch Magistrate’s warhammer|o crack Faultline maul')
family('chest','f spark Pyre cuirass|s arch Etched plate|p sound Echo plate|r split Cinderbound robes')

const marks={
  eye:'M-5 0Q0-6 5 0Q0 6-5 0ZM0-1V1',spark:'M1-5L-3 0H1L-1 5 4-1H0Z',
  moon:'M2-5A5 5 0 1 0 4 3Q-3 3 2-5Z',quill:'M-4 5L3-3M-2 2Q-3-5 4-5L3 0Z',
  split:'M-4-3L0 1 4-3M-4 1L0 5 4 1',chevron:'M-4 4L0 0 4 4M-4 0L0-4 4 0',
  leaf:'M-3 3Q-6-4 4-5Q5 4-3 3ZM-4 5L1-1',wall:'M-4-4V4H4V-4M-4-1H4M0-4V-1',
  target:'M0-5V-3M0 3V5M-5 0H-3M3 0H5M0-3A3 3 0 1 1 0 3A3 3 0 1 1 0-3Z',
  crossed:'M-4-4L4 4M4-4L-4 4M-4 1L-1 4M1 4L4 1',heart:'M0 4L-4 0Q-6-6 0-3Q6-6 4 0Z',
  drop:'M0-5Q-8 4 0 5Q8 4 0-5Z',book:'M0 4L-5 2V-4L0-2 5-4V2ZM0-2V4',
  arch:'M-4 4V-1Q0-8 4-1V4M0 0V3',scales:'M0-5V4M-4-3H4M-5 1L-3-3-1 1ZM1 1L3-3 5 1ZM-2 4H2',
  shield:'M-4-3L0-5 4-3V1L0 5-4 1Z',crack:'M0-5L-2-1 2 0-1 5M2 0L5-2',
  hook:'M1-5V2Q-1 6-4 2V0',wave:'M-5-1Q-3-4 0-1T5-1M-5 3Q-3 0 0 3T5 3',
  bolt:'M0-5L4-2V2L0 5-4 2V-2ZM-2 1L2-1',wheel:'M-4-4L4 4M4-4L-4 4M0-5V5M-5 0H5',
  sound:'M-4-1V2M0-5V5M4-3V3'
}

export function signatureArt(item){
  const name=item?.name,recipe=designs.get(name)
  if(!recipe)return null
  if(cache.has(name))return cache.get(name)
  const [shape,tone,mark]=recipe
  const [shade,dark,mid,hi,light]=iconColors[tone].map(c=>'#'+c)
  const ink='#171321',bronze='#854423',gold='#efac43',cream='#fff1b8',bone='#edd6ae',silver='#c3d4ec'
  let art=''
  const path=(d,fill,stroke=ink,w=1.35)=>{art+='<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'}
  const plane=(d,color)=>path(d,color,'none',0)
  const line=(d,color,w=1.6)=>path(d,'none',color,w)
  const disc=(x,y,r,fill,stroke=ink,w=1.3)=>{art+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'}
  function symbol(x,y,size=1){
    art+='<g transform="translate('+x+' '+y+') scale('+size+')">'
    line(marks[mark],shade,3.15);line(marks[mark],light,1.6)
    art+='</g>'
  }
  function gem(x,y,r){
    art+='<g transform="translate('+x+' '+y+') scale('+r/8+')">'
    path('M-8-2L-4-7H4L8-2 6 4 0 8-6 4Z',dark)
    plane('M-8-2L-4-7H4L8-2 3-1-3-2Z',hi)
    plane('M-8-2L-3-2 0 8-6 4Z',mid)
    plane('M-3-2L3-1 0 8Z',hi)
    plane('M3-1L8-2 6 4 0 8Z',shade)
    line('M-6-3L-3-6 1-6',light,1.2)
    art+='</g>'
  }
  switch(shape){
    case 'ring':{
      const band=['s','t','b','c','x'].includes(tone)?silver:gold
      // An open centre keeps the hoop readable on bright and dark inventory cells.
      line('M8 9C-3 19 8 31 18 28S32 10 22 7',ink,7.4)
      line('M8 9C-3 19 8 31 18 28S32 10 22 7',bronze,5.1)
      line('M8 9C-3 19 8 30 18 27S31 11 22 7',band,3.3)
      line('M6 16Q4 22 12 26M24 21L26 16',cream,1.35)
      const bezel=mark==='heart'?'M16 17L7 10Q4-1 16 4Q29-1 25 10Z':
        mark==='book'||mark==='wall'?'M7 4L23 2 26 13 9 16Z':'M6 9L10 3 20 2 26 8 21 15 11 16Z'
      path(bezel,band);path('M9 9L12 5 20 4 23 8 20 13 12 14Z',mid)
      plane('M10 9L12 5 20 4 17 7Z',hi);symbol(16,9,.8)
      break
    }
    case 'seal':
      if(mark==='crack'){
        path('M3 10L11 3 20 4 15 11 20 14 13 19 15 28 6 24 2 17Z',mid)
        path('M24 7L30 13 27 23 20 28 18 21 24 15 20 12Z',dark)
        line('M5 11L11 6 15 6M24 10L27 14 25 21',hi,2.2)
      }else{
        path('M7 17L4 30 11 27 15 30 17 18 22 29 24 25 30 27 24 14Z',dark)
        path('M5 7L12 2 22 3 28 10 26 19 17 24 7 21 3 14Z',gold)
        disc(15.5,12.5,8.4,mid);line('M9 10L13 6 19 6',hi,1.8);symbol(16,13,1.15)
      }
      break
    case 'key':
      path('M2 25L16 11 20 15 14 21 17 24 14 27 11 24 9 26 11 28 8 30Z',mark==='arch'?silver:gold)
      line('M5 25L17 13',cream,1.7)
      if(mark==='hook'){
        line('M15 14L21 8 27 8 30 4',ink,5);line('M15 14L21 8 27 8 30 4',gold,2.6)
        disc(19,12,4.3,dark);symbol(19,12,.6)
      }else{
        path('M14 9L21 2 28 5 30 12 24 18 16 16Z',gold)
        disc(22,10,5.4,mid);symbol(22,10,.87)
      }
      break
    case 'fang':
      path('M4 29Q17 19 12 6L20 2 29 9Q28 26 4 29Z',bone)
      plane('M4 29Q23 23 21 8L28 9Q28 26 4 29Z',bronze)
      plane('M5 28Q21 17 15 7L19 7Q21 20 5 28Z','#fff9de')
      path('M11 8L14 3 22 2 30 8 27 15 18 12Z',mid)
      line('M12 8L27 14',gold,2);symbol(21,8,.77)
      if(name==='Pale claw')line('M11 24Q16 23 19 19',dark,1.2)
      break
    case 'purse':
      path('M10 10L6 3 14 5 20 2 25 5 21 11Q33 18 28 26Q18 33 5 26Q0 19 10 10Z',dark)
      plane('M11 11Q3 20 7 25L16 28 21 25Q24 19 19 11Z',mid)
      line('M10 10L22 9M9 12L23 11',gold,2);line('M12 15Q7 19 10 23',hi,2)
      line('M22 11Q30 11 27 18',cream,1.4);disc(27,19,1.8,gold)
      disc(17,21,5.1,bronze);symbol(17,21,.76)
      break
    case 'strand':
      for(let i=0;i<3;i++){
        art+='<g transform="translate('+i*2+' '+i*2+')">'
        const loop='M7 23C-2 15 13 0 22 4S17 29 7 23Z'
        line(loop,ink,4.2);line(loop,i===1?hi:mid,2.3);line('M6 15Q8 9 14 7',light,1)
        art+='</g>'
      }
      path('M13 21L19 17 25 22 19 28Z',gold);symbol(19,22,.66)
      line('M24 23Q29 24 29 30',hi,2)
      break
    case 'organ':
      if(mark==='crack'){
        path('M5 18Q0 18 2 12Q4 8 9 10L18 5Q19 0 24 3Q29 2 28 8Q32 14 24 16L15 23Q17 29 11 30Q7 30 7 26Q0 26 5 18Z',bone)
        path('M7 18L21 8 24 14 11 25Z',mid);line('M9 19L20 11',light,2);symbol(15,17,.71)
      }else{
        path('M10 10L8 4 12 2 15 8 18 2 22 3 21 10Q33 11 27 21L15 30Q3 25 3 16Q3 10 10 10Z',shade)
        plane('M6 13Q11 7 17 14Q22 8 26 13L23 21 15 28 7 22Z',mid)
        line('M8 13Q5 19 11 22M13 11L16 17 22 20',hi,1.8);symbol(18,18,.81)
        if(mark==='drop')disc(25,26,3.1,hi)
      }
      break
    case 'gem':
      gem(15,16,13.7);symbol(15,15,1.04)
      if(mark==='split'||mark==='crack')gem(25,23,5.9)
      if(mark==='moon')line('M6 23Q18 34 28 16',gold,2.6)
      break
    case 'lens':
      disc(16,16,13.2,bronze);disc(16,15,11.6,gold);disc(16,15,9.6,mid)
      plane('M8 18Q9 5 20 7L16 13Z',hi);line('M10 12Q12 7 17 8',light,2.2)
      if(name==='Amber button')for(const x of [13,19])for(const y of [12,18])disc(x,y,1.7,shade)
      else if(name==='Ivory bead'){disc(16,15,8.8,bone);disc(16,14,3.5,bronze);line('M10 12Q12 8 16 9',cream,2)}
      else if(name==='Chalk eye'){disc(16,15,7.4,cream);disc(16,15,4,shade);disc(14,13,1.4,light)}
      else symbol(16,16,1.12)
      break
    case 'gear':
      for(let i=0;i<8;i++)art+='<path transform="rotate('+i*45+' 16 16)" d="M13 7V2H19V7" fill="'+hi+'" stroke="'+ink+'" stroke-width="1.4"/>'
      disc(16,16,11.6,dark);disc(16,16,9.3,mid);disc(16,16,5.3,shade)
      line('M8 14L11 9 17 7',light,1.7)
      if(name==='Axle bearing')for(let i=0;i<6;i++)disc(16+7.5*Math.cos(i*Math.PI/3),16+7.5*Math.sin(i*Math.PI/3),1.3,silver,shade,.6)
      else symbol(16,16,.83)
      break
    case 'branch':
      if(name==='Orchard antler'){
        path('M5 29L2 25Q14 20 12 4L16 10 22 2 19 13 30 7 26 14 17 18 24 20 29 18 25 24 14 22Z',bone)
        line('M6 26L15 17 17 11M15 18L24 13',bronze,1.4)
        path('M2 24L6 21 11 27 6 30Z',gold)
      }else{
        path('M4 25L2 14 9 15 9 6 14 9 21 2 22 8 29 7 25 15 30 17 19 24 11 23 6 30Z',mid)
        plane('M6 23L10 16 14 15 20 6 19 15 25 12 19 19Z',hi)
        line('M4 28L22 11M14 19L22 19M11 21L8 17',light,1.45)
        if(name==='Pine crest'){path('M5 24L16 16 27 24 16 29Z',bronze);symbol(16,23,.74)}
      }
      break
    case 'scale':
      path('M4 10L10 3 22 3 28 10 26 19 16 30 6 19Z',shade)
      path('M6 10L11 5H21L26 10 23 18 16 26 9 18Z',mid)
      plane('M7 10L12 6H20L16 12 16 25 9 17Z',hi)
      line('M5 12L16 20 27 12',dark,2);line('M7 10L16 17 25 10',light,1.6)
      symbol(16,10,.73)
      break
    case 'clasp':
      for(let i=0;i<3;i++){
        art+='<g transform="translate('+i*7+' '+(14-i*6)+') rotate(42 8 8)">'
        const loop='M3 6Q3 1 8 1T13 6V11Q13 16 8 16T3 11Z'
        line(loop,ink,5.1);line(loop,i===1?gold:mid,2.9);line('M4 6Q4 2 8 2',light,1.2)
        art+='</g>'
      }
      if(mark!=='spark'){disc(16,16,6.7,gold);disc(16,16,5.1,dark);symbol(16,16,.73)}
      break
    case 'tool':
      path('M2 26L20 7 25 12 7 30Z',dark)
      line('M5 25L19 11',hi,2);line('M7 22L11 26M10 18L14 22',gold,2)
      if(name==='Bolt crank'){
        path('M15 12L18 8 24 13 27 9 24 5 27 2 31 7 30 13 24 19Z',silver);disc(20,13,3,bronze)
      }else if(name==='Bell clapper'){
        disc(22,10,8.4,gold);disc(21,9,5.7,mid);line('M18 8L21 5',cream,2);symbol(21,10,.75)
      }else if(name==='Chitin pin'){
        path('M7 21L2 30 12 25Z',silver);gem(21,10,8.7)
      }else{
        path('M12 9L18 3 29 14 23 20Z',mid)
        line('M15 7L25 17M20 3L29 12',gold,2);symbol(21,11,.76)
      }
      break
    case 'bottle':
      path('M11 6H21V11L27 16 28 25 23 29H9L4 25 5 16 11 11Z',silver)
      path('M10 3H22V8H10Z',bronze);line('M11 9H21',gold,2)
      path('M7 17L24 15 26 24 22 27H10L6 23Z',mid)
      line('M8 17L23 16M8 20V23',light,1.7);symbol(17,22,.78)
      break
    case 'light':
      line('M10 9Q10 1 16 2Q22 2 22 9',ink,4);line('M10 9Q10 1 16 2Q22 2 22 9',gold,2)
      path('M4 12L12 7H20L28 12 25 24 16 30 7 24Z',shade)
      path('M8 13L24 13 21 23 16 26 11 23Z',mid);line('M6 12H26M9 24L16 28 23 24',gold,2)
      if(mark==='spark')gem(16,19,5.6)
      else{line('M12 14L11 22M16 14V26M20 14L21 22',light,2);disc(16,28,2,gold)}
      break
    case 'cloth':
      path('M4 9L17 2 29 7 25 22 19 30 4 24 8 16Z',dark)
      plane('M5 9L17 3 27 7 15 14Z',hi);plane('M15 14L27 7 22 20 19 25 8 21Z',mid)
      line('M7 11L15 15 27 8M6 23L18 27 24 20',light,1.6);symbol(17,19,.87)
      break
    case 'cloak':
      if(name==='Marshal’s standard'){
        path('M5 30V6L3 5 7 1 11 5 9 6V30Z',gold)
        path('M9 6L29 4 25 13 30 22 19 20 9 24Z',mid);symbol(18,13,1.1)
      }else{
        path('M8 5L15 2 24 5 27 17 30 27 22 26 16 30 10 26 2 27 6 16Z',shade)
        plane('M9 6L15 7 9 24 4 25Z',hi);plane('M16 8L23 6 26 24 20 22 16 28 11 23Z',mid)
        line('M7 6Q16 15 25 6M5 24L10 23 16 27 22 23 27 24',gold,1.7)
        disc(16,8,3.7,gold);symbol(16,17,1.12)
      }
      break
    case 'shield':
      if(mark==='spark'){disc(16,16,14,bronze);disc(16,16,11,mid);disc(16,16,7.4,dark)}
      else{
        path('M3 7L16 2 29 7 27 20 16 30 5 20Z',gold)
        path('M6 9L16 5 26 9 24 19 16 26 8 19Z',dark)
        plane('M7 9L16 6V25L9 18Z',mid);line('M8 10L15 7',hi,2)
      }
      symbol(16,15,1.37)
      break
    case 'hand':
      path('M4 12L8 12 9 5 13 6 16 2 21 4 25 4 29 15 24 21 27 27 11 30 8 22 3 18Z',shade)
      for(let i=0;i<4;i++){
        const x=8+i*4,y=i===0?7:5
        path('M'+x+' '+y+'l4 -1 3 8 -4 1Z',mid)
        line('M'+(x+1)+' '+(y+1)+'l2 -1',light,1.2)
      }
      path('M8 16L24 12 24 21 12 24Z',mid);path('M10 23L24 20 27 27 11 30Z',dark)
      line('M12 25L24 22M13 28L25 25',gold,1.6);symbol(17,18,.75)
      break
    case 'helmet':
      path('M3 14L6 6 15 2 25 5 29 13 26 27 20 30 16 24 11 30 5 26Z',dark)
      plane('M5 13L8 7 15 4 15 24 10 26 7 21Z',mid)
      path('M5 13L16 16 27 13 24 19 16 21 8 19Z',ink)
      line('M7 15L13 17M19 17L25 15',light,1.8)
      path('M13 11L16 7 19 11 17 25H15Z',gold);symbol(16,9,.71)
      break
    case 'crown':
      path('M2 6L10 13 16 2 22 13 30 6 26 25 16 29 6 25Z',gold)
      plane('M4 10L11 16 16 6 21 16 28 10 24 21 16 24 8 21Z',dark)
      line('M6 21L16 25 26 21M7 24L16 27 25 24',cream,1.5)
      gem(16,17,6.7);symbol(16,17,.73)
      if(mark==='crack')line('M7 14L4 2M25 14L28 2',hi,2)
      break
    case 'blade':
      path('M2 26L12 16 17 21 7 30Z',bronze)
      path(mark==='spark'?'M9 16L18 7 18 11 30 2 24 18 16 23Z':'M10 17Q23 12 29 2Q29 16 16 23Z',mid)
      line('M14 18Q23 14 27 7',light,2);line('M7 14L19 26',ink,4.8);line('M7 14L19 26',gold,2.7);gem(13,20,3.9)
      break
    case 'staff':
      line('M5 29L22 9',ink,5.8);line('M5 29L22 9',bronze,3.3);line('M5 28L16 15',gold,1.6)
      path('M12 12L14 3 19 8 24 2 29 4 30 13 24 18 17 17Z',dark)
      line('M14 6L16 13 23 16 28 11 27 5',gold,2)
      gem(22,10,6.2);symbol(22,10,.77)
      if(mark==='sound')line('M11 5V11M8 7V9',hi,1.7)
      break
    case 'book':
      path('M3 7L22 2 29 6V25L10 30 3 26Z',shade)
      path('M5 7L21 4 26 6 10 10Z',bone)
      path('M10 10L28 6V25L10 29Z',mid);line('M7 11V26M12 13L25 10V22L12 25Z',gold,1.6)
      symbol(19,17,1.16)
      break
    case 'hammer':
      path('M3 26L18 9 22 13 7 30Z',bronze);line('M5 26L14 16',gold,1.7)
      path('M8 9L15 2 30 15 23 23Z',dark)
      plane('M10 9L15 4 28 15 23 18Z',mid)
      line('M12 6L25 18M15 3L28 15',hi,1.6)
      line('M11 13L18 5M20 21L27 13',gold,2);symbol(19,12,.8)
      break
    case 'chest':
      path('M2 11L5 5 11 3 16 8 21 3 28 6 30 13 25 16 24 27 16 30 7 26 7 15Z',dark)
      plane('M4 11L7 6 11 5 15 10 15 27 9 24 8 13Z',mid)
      plane('M18 10L22 5 27 8 28 12 23 14 18 20Z',hi)
      line('M6 6L16 13 26 6M8 23L16 27 24 23',gold,1.8)
      symbol(16,18,1.15)
      break
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" aria-hidden="true" style="pointer-events:none" stroke-linejoin="round" stroke-linecap="round">'+art+'</svg>'
  cache.set(name,svg)
  return svg
}
