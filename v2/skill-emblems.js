// Same enamel palette and 48-unit geometry as the field HUD. Keep the large
// silhouettes clear at 21px and reserve the fine highlights for the book.
import {emblem} from './field-emblems.js'

const ink='#120f20'
const fill=tone=>tone.startsWith('#')?tone:'url(#mount-'+tone+')'
const shape=(tone,d)=>`<path fill="${fill(tone)}" stroke="${ink}" stroke-width="2" d="${d}"/>`
const facet=(tone,d)=>`<path fill="${fill(tone)}" d="${d}"/>`
const line=(tone,w,d)=>`<path fill="none" stroke="${tone}" stroke-width="${w}" d="${d}"/>`
const shine=d=>line('#fff8da',1.8,d)
const star=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/6})">`+
  facet('#fff6bb','M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5Z')+'</g>'

const pictures={
  agility:
    shape('hide','M15 4 35 10 29 23Q32 28 39 26 46 26 45 35L32 41 11 45Q6 38 14 30L17 21Z')+
    facet('#cf6531','M15 37 21 27 28 25Q31 30 40 28L41 32 29 36Z')+
    shape('brass','M14 3 37 9 34 16 13 10Z M10 39 31 35 44 30 46 36 32 42 12 45Z')+
    line('#ffd080',2.4,'M25 17 31 19M23 22 29 24')+
    shape('steel','M19 33Q7 34 6 25L11 27Q3 23 2 11Q9 17 17 17Q26 19 21 26Z')+
    line('#496292',1.8,'M8 20 17 23M10 26 16 27')+
    shine('M6 17 17 19M14 41 31 37 42 33M18 6 30 9'),

  fish:
    shape('jade','M17 22 12 12Q16 7 25 6L33 14 28 21Z M24 31 32 37 34 23Z')+
    shape('azure','M4 25 13 29Q17 12 35 9L43 10 45 17 39 18 43 21Q34 36 18 34L20 45 11 40 8 35Z')+
    facet('#cbf9f4','M16 32Q30 29 33 22L42 21Q32 35 16 32Z')+
    line('#19365d',2.2,'M32 11Q26 20 37 25')+
    shape('brass','M28 22 22 31 19 25Z')+
    shine('M18 22Q22 16 28 15M7 29 12 32')+
    facet(ink,'M35 15a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1-5 0')+
    facet('#fff','M36 14h2v2h-2Z'),

  cook:
    line('#fff1cb',3,'M12 15C5 11 15 8 10 4M21 14C15 9 25 7 21 3')+
    shape('hide','M26 22 41 8Q47 6 46 14L31 27Z')+
    shine('M34 18 42 11')+
    shape('ruby','M19 45Q7 44 7 35L13 38 17 30 23 36 29 32Q32 43 19 45Z')+
    facet('#ffe37e','M18 45Q13 44 15 39L18 41 21 36Q25 43 18 45Z')+
    shape('steel','M2 23 35 22Q35 36 18 36 4 36 2 23Z')+
    shape('ink','M2 23C2 14 35 14 35 23S2 33 2 23Z')+
    facet('brass','M5 24C7 19 30 18 32 24Q19 32 5 24Z')+
    shine('M7 24Q11 21 19 22M7 30Q16 36 29 31'),

  wood:
    shape('hide','M4 30 7 24 31 23 33 34 39 42 27 41 20 45 13 41 3 43 7 35Z')+
    line('#ffb361',2,'M12 32 10 39M24 32 26 38')+
    shape('brass','M5 26C5 18 32 17 33 25S4 34 5 26Z')+
    line('#a54723',1.7,'M10 26Q12 23 17 24L16 27')+
    shape('hide','M12 9 15 4 45 25Q47 29 41 32Z')+
    shine('M26 13 43 26')+
    shape('steel','M10 10 16 3 28 10 25 17Q21 21 23 26 12 27 4 15Z')+
    facet('#34476a','M11 11 18 6 26 11 23 16 20 20 13 16Z')+
    shine('M7 16Q12 23 20 24M14 9 17 6 25 10'),

  fletch:
    shape('brass','M9 35 34 7 41 13 13 40Z')+
    shape('steel','M25 10 45 3 39 23 34 14Z')+
    facet('#fff','M28 10 43 5 34 13Z')+
    shape('jade','M4 38 4 25 11 18 12 24 17 13 23 19 12 36Z')+
    shape('jade','M10 43 23 43 31 36 24 35 35 30 29 24 13 35Z')+
    line('#ffe38a',3.2,'M4 44 33 14')+
    shine('M7 28 7 33M17 24 18 19M19 40 24 39'),

  mine:
    shape('ink','M20 39 28 29 40 27 46 37 42 44 24 44Z')+
    facet('steel','M23 39 29 30 39 28 33 36 31 42Z')+
    facet('jade','M30 31 32 21 39 24 39 33 33 38Z')+
    shine('M31 30 33 23 37 25')+
    shape('hide','M3 39 30 4 36 9 10 45 5 45Z')+
    line('#ffc66f',2.4,'M7 40 26 16')+
    shape('steel','M3 7Q14 1 29 9L33 12Q42 18 45 33L38 25 27 18 21 14 11 10Z')+
    facet('#57668d','M12 7 23 10 35 18 42 27 37 23 23 14Z')+
    shape('brass','M21 14 27 6 35 12 29 20Z')+
    shine('M9 6 17 6M24 13 27 9M36 16 41 23'),

  smith:
    shape('hide','M21 11 25 7 45 21 41 26Z')+
    line('#ffc475',2,'M29 13 42 22')+
    shape('steel','M11 17 21 3 31 9 21 24Z')+
    facet('#536b92','M13 17 22 6 28 10 20 21Z')+
    line('#ffe18a',2.5,'M19 10 25 14')+
    shape('steel','M2 24H42V31L34 33Q28 40 39 40L41 45H10L12 40Q22 39 16 33 7 33 2 24Z')+
    facet('#41537c','M17 31 38 29 32 33 30 38H21Z')+
    line('#b7d3e7',2.3,'M18 32 22 38M31 37 33 32')+
    shape('ruby','M10 21 30 22 31 27H9Z')+
    line('#ffd46a',3,'M10 24H26')+
    shine('M4 25 10 25M32 26H40M14 41H34')+
    star(6,13,5)+star(33,18,3.5),

  jewel:
    shape('brass','M24 11a17 17 0 1 1-.01 0M24 18a10 10 0 1 0 .01 0Z')+
    line('#ffea88',2,'M10 24Q6 38 22 42M38 30Q38 20 32 18M33 39 37 34')+
    shape('brass','M7 11 14 13 33 12 40 9 34 20 24 25 13 19Z')+
    shape('azure','M10 11 17 3H31L38 11 24 24Z')+
    facet('#b6ffff','M12 11 18 4 24 4 19 11 24 21Z')+
    facet('#162b89','M24 22 29 11H36Z')+
    shine('M13 11H35M19 10 24 4 29 10')+
    star(37,9,6),

  enchant:
    shape('violet','M5 15 22 3 38 8 44 30 26 45 9 40Z')+
    facet('#3b1b62','M11 18 23 9 34 12 38 28 25 39 14 36Z')+
    line('#deb2ff',2,'M7 17 10 34M13 12 22 6 31 8M41 28 37 13')+
    line('#5ef4ff',3.3,'M17 33 24 13 34 28 19 25 30 18')+
    line('#e2ffff',1.3,'M17 33 24 13 34 28 19 25 30 18')+
    star(39,9,7)+star(8,35,5),

  herb:
    shape('#7dd640','M21 35Q5 36 3 12Q21 14 21 35Z')+
    facet('#337735','M6 16 20 33Q9 32 6 16Z')+
    shape('#88dc59','M21 25Q12 8 35 2Q34 23 21 25Z')+
    facet('#309563','M22 24 32 7Q31 21 22 24Z')+
    shape('#50cf77','M23 38Q24 21 46 20Q43 40 23 38Z')+
    facet('#25704b','M25 36 43 24Q40 38 25 36Z')+
    line('#16332b',5,'M14 44Q23 35 22 23')+
    line('#d6f46d',2.4,'M14 44Q22 35 22 23L29 11M20 34 9 20M20 37 39 26')+
    shape('ruby','M12 35a5 5 0 1 1-10 0a5 5 0 1 1 10 0M19 39a5 5 0 1 1-10 0a5 5 0 1 1 10 0')+
    shine('M5 34 6 33M12 38 13 37'),

  alchemy:
    shape('hide','M17 3H31L29 13H19Z')+
    shape('steel','M14 9H34V15H31V20C48 31 43 45 24 45S0 31 17 20V15H14Z')+
    facet('#112340','M20 14H28V22Q39 30 37 35 35 42 24 42T11 35Q9 30 20 22Z')+
    facet('#09ac94','M14 28Q19 31 26 28L33 26Q46 42 24 42 5 42 14 28Z')+
    line('#9dffbe',2.7,'M14 28Q20 31 26 28L32 27')+
    facet('#cbff9d','M27 33a3 3 0 1 1-.01 0 M21 21a2 2 0 1 1-.01 0 M18 34a1.5 1.5 0 1 1-.01 0')+
    shape('brass','M14 9H34V15H14Z')+
    shine('M18 11H28M18 17V21Q6 31 14 37M31 22Q38 27 39 32')+
    star(39,17,5),

  inscription:
    shape('hide','M5 17Q2 8 10 8H34Q40 8 38 16Z')+
    shape('brass','M7 8H33Q29 10 31 16L37 37Q39 44 32 44H10L12 38 8 15Q10 10 7 8Z')+
    facet('#ffe09a','M11 11H28L33 35 15 36Z')+
    shape('hide','M4 36H29Q26 42 33 44H10Q3 43 4 36Z')+
    line('#844326',2.4,'M14 17H22M15 23H20M16 30H26')+
    shape('jade','M19 33 25 14 34 6 45 3 44 13 38 16 42 17 36 22 28 23Z')+
    line('#2d3156',4,'M20 32 39 10')+
    shine('M20 32 39 10M31 11 37 7M7 38H23'),

  leather:
    shape('hide','M3 10 13 3Q24 13 35 3L45 10Q32 23 45 36L34 45Q24 36 14 45L3 36Q15 23 3 10Z')+
    facet('#efac5b','M8 11 13 6Q24 14 35 6L39 11Q28 23 40 35L33 41Q24 33 15 41L8 35Q19 24 8 11Z')+
    facet('#bc632e','M12 11Q22 22 13 34L18 34 24 31 31 35 36 34Q26 20 36 12 24 18 12 11Z')+
    line('#672834',4,'M17 35 32 13')+
    line('#ffebac',2.6,'M26 13 33 18M22 19 29 24M18 25 25 30M14 31 21 36')+
    shine('M8 10 13 6 18 9M33 39 39 35'),

  tailor:
    shape('brass','M6 9Q18-1 32 9V14Q19 20 6 14Z M6 35Q19 29 32 35V41Q19 49 6 41Z')+
    shape('violet','M9 12Q19 16 29 12V36Q19 42 9 36Z')+
    line('#ffd0fa',2.5,'M10 18 28 15M10 25 28 21M10 32 28 27M15 37 28 34')+
    shape('steel','M23 44 37 9Q41 2 45 8L43 14ZM39 13 42 9 41 13Z')+
    line('#fff',1.6,'M27 38 39 14')+
    line('#ec80cb',2.7,'M22 24Q27 7 41 10T39 25Q30 40 44 41')+
    shine('M11 8Q17 5 24 8M7 38Q13 42 22 40')
}

// Preserve the combat and fire emblems players already see elsewhere.
const skills=new Map(Object.entries(pictures).map(([key,art])=>[key,
  '<svg aria-hidden="true" class="enamel-symbol" viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round">'+art+'</svg>'
]))
for(const key of ['attack','strength','defence','hitpoints','ranged','magic','prayer','fire']){
  skills.set(key,emblem(key==='fire'?'fireRune':key))
}
export function skillEmblem(key){
  return skills.get(key)??''
}
