// Layered enamel symbols for the HUD. All coordinates use a 48-unit square.
import {iconColors} from './gear-colors.js'
const palette={
 brass:['fff7c7','ffda74','bd6a20','642614'],steel:['ffffff','d8eaff','7498bd','253952'],
 azure:['c4f9ff','42caff','2464ce','172051'],ruby:['ffd29e','ff6552','b72238','550c24'],
 jade:['dcffff','60eed8','159a9b','143154'],violet:['ffdcff','cb91ff','8347cd','37115d'],
 hide:['ffcf89','d7863c','944520','451828'],ink:['5b718c','334965','1d2944','111527']
}
const path=(d,m='brass',stroke='#10101c',w=1.5)=>'<path d="'+d+'" fill="'+(palette[m]?'url(#mount-'+m+')':m)+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const line=(d,c='#fff4bc',w=1.4)=>path(d,'none',c,w)
const gem=(x,y,r,m='azure')=>'<g transform="translate('+x+' '+y+') scale('+r/8+')">'+path('M0-9 7-2 5 5 0 9-6 4-7-2Z',m)+path('M0-9 0 5-6-2Z','#ffffff80','none')+line('M-5-2 0-6 4-2','#fff',1.4)+'</g>'
const flip=s=>s+'<g transform="translate(48 0) scale(-1 1)">'+s+'</g>'
const rays=(d,n,m)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+i*360/n+' 24 24)">'+path(d,m)+'</g>').join('')
const blade=path('M12 32 34 6 44 3 41 14 16 36Z','steel')+line('M15 33 42 5','#fff',1.8)+line('M16 34 39 13','#54759c')+path('M5 41 13 30 18 35 8 45Z','hide')+path('M5 24 14 27 21 34 23 43 17 40 15 35 9 29 4 29Z')+gem(14,33,4,'ruby')
const chest=flip(path('M22 12 14 6 6 12 12 22 15 33 12 39 23 44 25 40 25 12Z','steel'))+path('M15 6 24 10 33 6 32 11 24 17 16 11Z')+flip(path('M15 6 9 7 3 14 2 20 11 22 17 11Z','steel')+line('M4 17 10 19 15 11','#ffd578',2))+path('M13 22 24 27 35 22 33 27 24 32 15 27Z')+path('M14 32 24 36 34 32 34 37 24 41 14 37Z','ink')+gem(24,24,5)
const bag=path('M16 14V8Q24-2 32 8V13H28V9Q24 6 20 9V14Z')+path('M8 16Q8 8 16 8H32Q40 9 40 17L43 34Q42 44 33 44H14Q5 44 5 36Z','hide')+path('M3 26 11 24 13 41 4 39Z M45 26 37 24 35 41 44 39Z','hide')+path('M10 22H38V39L29 42H19L10 39Z','hide')+path('M7 17Q6 10 14 9H34Q42 10 41 17L38 24 25 29 10 24Z','hide')+line('M10 19 13 22 24 25 35 22 38 18','#ffca71')+path('M20 8H28V34L24 38 20 34Z','hide')+path('M17 23H31V33H17Z')+gem(24,28,4,'jade')
const book=path('M4 11 31 3 43 9 44 38 15 46 4 39Z','violet')+path('M7 13 31 6 38 9 14 17Z','steel')+path('M12 17 43 8 44 38 13 46Z','violet')+line('M16 19 39 13 40 35 17 41Z','#f3ce87',1.7)+path('M28 15 31 24 39 24 31 29 28 38 25 30 18 29 25 24Z')+gem(28,27,4,'violet')+line('M6 17 12 20M6 32 12 35','#ffdf84',3)
const shield=path('M24 3 44 10 41 27Q37 38 24 46Q11 38 7 27L4 10Z')+path('M24 8 39 13 36 27Q33 34 24 40Q15 34 12 27L9 13Z','azure')+path('M24 9V39L14 28 10 14Z','#ffffff30','none')+path('M22 11H26V18H35V22H26V34L24 37 22 34V22H13V18H22Z')
const sun=rays('M20 15 24 1 28 15Z',8,'brass')+path('M24 11A13 13 0 1 0 24 37A13 13 0 1 0 24 11Z')+gem(24,24,9,'jade')
const head=path('M9 28V17Q9 4 24 4Q39 4 39 17V28L34 40 27 44 26 27 35 19 24 22 13 19 22 27 21 44 14 40Z','steel')+path('M8 16 22 19 19 4 24 1 29 4 26 19 40 16 38 21 26 25 24 37 22 25 10 21Z')
const hood=(x,y,k,m)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+path('M4 43 6 33 15 27 11 18Q12 4 24 3Q36 4 37 18L33 27 43 33 45 43Z',m)+path('M15 18 24 11 33 18 30 26 24 30 18 26Z','ink')+line('M13 28 24 36 35 28','#f9d293',2.6)+gem(24,36,4)+'</g>'
const realm=path('M3 41 9 28 17 24 24 19 35 23 46 41Z','jade')+path('M7 31V12H11V16H15V12H19V29Z M17 26V9L24 2 31 9V26Z M30 29V13H34V17H38V13H42V32Z','steel')+path('M14 39V24H34V39H28V32Q24 26 20 32V39Z')+path('M15 11 24 1 33 11Z','azure')+line('M24 14V20M13 21V26M36 21V26','#22304b',3)+line('M4 42 17 39 32 39 44 42','#e3b764',2)
const scroll=path('M12 6H39L33 37Q33 43 27 43H5L12 12Z')+path('M7 14Q6 5 13 5H40Q46 6 44 14H36Q37 10 34 10H16V14Z','hide')+path('M4 35H25Q24 42 30 43H9Q1 42 4 35Z','hide')+line('M16 17H30M15 22H26M14 27H21','#734321',2)+path('M29 31 26 46 32 42 37 45 36 30Z','ruby')+gem(33,29,8,'ruby')
const bow=path('M5 4Q26 6 32 16Q42 23 44 44L39 42Q36 27 28 21Q21 13 7 9Z','hide')+line('M6 5 10 39 44 43','#ddd9bd')+path('M4 42 12 31 14 34 34 14 32 11 44 4 38 17 36 16 16 36 17 38Z','steel')+line('M25 11 35 21','#ffc364',3)
const heart=path('M24 43 6 26Q-2 12 11 6Q18 2 24 11Q32 1 40 7Q49 15 42 25Z','ruby')+line('M8 18Q8 10 15 10','#ffe9bb',3)+line('M6 24H16L21 17 26 31 31 23H42','#fff3b1',2)
const staff=path('M5 41 30 13 35 17 9 46Z','hide')+path('M19 8 26 20 39 27 33 30 20 25 16 12Z')+gem(33,13,12,'violet')+line('M7 36 13 41M12 30 19 36','#ffcd69',2)
const fire=path('M25 2Q29 14 16 19L13 11Q-5 34 20 45Q48 45 41 20L36 25Q38 10 25 2Z','ruby')+path('M24 44Q10 36 23 25L27 17Q40 36 24 44Z','brass')
const home=path('M8 20H40V43H8Z','steel')+path('M2 22 24 3 46 22 41 25 24 12 7 25Z','ruby')+path('M17 43V29Q24 20 31 29V43Z','hide')+gem(24,20,4)
const axe=path('M6 42 30 7 35 10 12 46Z','hide')+path('M14 6Q28 9 39 3L45 19 34 26Q28 16 13 15Z','steel')+line('M43 14 39 20 34 23','#fff',2)+gem(28,15,5)
const anvil=path('M2 12H45L41 23 31 26 29 34 39 38 38 42H12L11 38 20 34 17 26Q5 24 2 12Z','steel')+line('M4 14H43','#fff',2)+path('M18 23H34L32 27H20Z')
const quill=path('M6 45 17 23 26 9 43 2 41 16 36 19 40 20 29 31 18 31Z','jade')+line('M6 44 35 11','#ffe2a3',2)
const log=path('M4 26 23 5Q33 1 44 16L42 22 22 44Z','hide')+line('M14 25 29 8M22 31 39 15','#ffc485',2)+path('M3 26Q21 17 25 38Q19 51 6 41Q1 37 3 26Z')+path('M7 29Q17 23 21 37L15 41 8 37Z','hide')+line('M10 31 16 33 16 37','#ffe0a6')
const legs=path('M9 4H39L42 43H28L24 19 20 43H6Z','steel')+path('M8 5H40V12H8Z')+gem(24,9,4)+flip(path('M7 25 15 23 21 27 17 34 7 33Z','ink')+line('M8 29 15 27 19 29','#ffd68a'))
const gloves=flip(path('M6 14 9 14 10 7 14 6 16 9 19 8 21 20 24 18 22 30 19 41 6 40 4 24Z','steel')+path('M5 32 20 33 20 40 5 39Z')+line('M10 14 11 23M16 11 17 22','#36516d',2))
const art={
 toolBox:path('M14 16V7L18 4H30L34 7V16H29V10H19V16Z','brass')+path('M4 19L9 13H39L44 19V40L40 44H8L4 40Z','hide')+path('M4 19H44V26H4Z','ruby')+path('M8 14H13V43H8ZM35 14H40V43H35Z','steel')+path('M19 22H29V32H19Z','brass')+line('M24 25V29','#342315',3),

 guide:path('M24 3A21 21 0 1 0 24 45A21 21 0 1 0 24 3Z','hide')+line('M15 17C15 5 37 7 32 19L24 26V29','#ffdb87',5)+gem(24,37,4,'brass'),
 necklace:line('M5 5Q8 26 24 29Q40 26 43 5','#4b2d12',6)+line('M5 5Q8 26 24 29Q40 26 43 5','#edc475',3)+path('M24 19L35 30 24 45 13 30Z')+gem(24,31,8),
 ring:path('M24 10a17 17 0 1 1-.01 0M24 17a10 10 0 1 0 .01 0Z')+path('M13 10 18 3H30L35 10 24 22Z')+gem(24,11,7,'ruby'),
 axe,hatchet:axe,wood:log,bar:anvil,rawFish:bow,arrow:quill,legs,gloves,
 cape:path('M17 5H31L38 13 45 40 34 37 25 45 13 40 3 43 10 13Z','steel')+line('M10 13 24 20 38 13M5 39 13 36 25 41 34 33 42 36','#ffd477',2)+gem(24,12,6,'ruby'),
 ore:path('M3 32 13 12 27 5 42 17 46 32 29 43 12 41Z','steel')+path('M13 12 23 24 42 17 29 43 18 28Z','ink')+gem(27,21,9,'jade'),
 crown:path('M3 11 14 23 24 5 34 23 45 11 39 40H9Z')+line('M9 35H39','#fff',2)+gem(24,25,7,'ruby'),
 skull:path('M13 41 12 32 6 27 5 17Q8 3 24 3Q42 3 43 19L40 29 34 32 33 41Z','steel')+path('M10 19 21 22 18 28 11 26Z M38 19 27 22 30 28 37 26Z M24 28 26 32H22Z','#14192a')+line('M18 36V42M24 37V42M30 36V42','#202739',2),

 combat:'<g transform="translate(48 0) scale(-1 1)">'+blade+'</g>'+blade,
 skills:path('M4 42V28H14V42Z','ruby')+path('M19 42V19H29V42Z','azure')+path('M34 42V10H44V42Z','jade')+line('M4 21L17 10 23 12 36 3','#ffda82',3),
 inventory:bag,equipment:chest,prayer:sun,spells:book,
 friends:hood(-2,4,.76,'jade')+hood(14,5,.76,'violet')+hood(5,9,.8,'azure'),
 realm,journal:scroll,settings:rays('M19 13V3H29V13Z',8,'brass')+path('M24 7A17 17 0 1 0 24 41A17 17 0 1 0 24 7Z')+path('M24 13A11 11 0 1 0 24 35A11 11 0 1 0 24 13Z','ink')+gem(24,24,9),
 logout:path('M4 42V16Q5 3 18 3Q32 3 32 16V42Z')+path('M9 41V17Q10 8 18 8Q27 8 27 17V41Z','ink')+path('M17 22H33V14L46 26 33 38V30H17Z','ruby')+line('M18 24H35V20L41 25','#fff0ad'),
 sword:blade,attack:blade,melee:blade,armor:chest,helm:head,portrait:head,shield,defence:shield,heart,hitpoints:heart,bow,ranged:bow,magic:staff,staff,home,fireRune:fire,xp:gem(24,24,19),
 food:path('M4 23Q13 4 31 14L36 19 46 12 43 24 46 36 35 29Q16 42 4 27Z','hide')+line('M16 14Q21 22 16 33M23 14Q28 21 23 32M30 17Q34 23 30 30','#ffcd78',2)+gem(10,22,3),
 boots:path('M13 5 36 9 29 29 42 35 44 42H7L6 32 12 25Z','hide')+line('M12 11 34 15M10 20 30 24M6 38H43','#ffca61',3)+gem(17,23,5,'jade'),

 map:realm,party:hood(3,1,.94,'jade'),scroll,bag,bank:bag,
 gold:path('M4 27H29V43H4Z M20 8H43V37H20Z')+line('M5 32H20M5 37H19M21 15H42M21 21H42M21 27H42','#754118',2)+gem(30,33,12,'brass'),
 strength:path('M7 26 4 14 10 8 15 10 18 4 24 4 27 8 33 7 36 12 41 13 43 22 34 35 15 39Z','steel')+line('M12 11 16 21M23 6 24 17M33 10 32 18','#435677',2)+path('M11 34 35 29 38 40 14 46Z')+gem(24,37,5,'ruby')
}
art.rawFish=art.food.replaceAll('mount-hide','mount-azure')
art.steak=art.food
art.plate=chest
art.fullHelm=head
for(const [key,ramp] of Object.entries(iconColors)){
 if(ramp.length===5)palette['gear'+key]=[ramp[4],ramp[3],ramp[2],ramp[0]]
}
export function mountEnamel(){
 if(document.getElementById('mount-emblems'))return
 document.body.insertAdjacentHTML('afterbegin','<svg id="mount-emblems" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;pointer-events:none"><defs>'+Object.entries(palette).map(([id,colors])=>'<linearGradient id="mount-'+id+'" x1="0" x2=".25" y2="1">'+colors.map((c,i)=>'<stop offset="'+[0,.35,.65,1][i]+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>').join('')+'</defs></svg>')
}
export function emblem(key,fallback){
 if(!key)return fallback(key)
 const [type,tone]=key.split(':')
 let shape=art[type]
 if(shape&&tone&&palette['gear'+tone]){
   const metal=({shield:'azure',bow:'hide',boots:'hide',staff:'violet'})[type]||'steel'
   shape=shape.replaceAll('mount-'+metal+')','mount-gear'+tone+')')
 }
 if(!shape)return fallback(key)
 return '<svg aria-hidden="true" class="enamel-symbol" viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round">'+shape+'</svg>'
}
