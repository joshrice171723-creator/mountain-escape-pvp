import {colors} from './spell-schools.js'
const shapes={
 lance:'M3 29L15 13 14 9 30 2 23 18 19 17Z M6 20L3 25 11 17Z',
 burst:'M16 1L19 10 28 5 23 14 31 18 21 20 24 29 16 23 8 30 10 20 1 18 10 13 5 5 14 10Z',
 tempest:'M30 7Q18 1 6 12Q16 6 24 11Q32 18 20 23Q26 17 20 14Q14 11 11 17Q10 23 20 25L8 31 12 25Q-4 16 6 8Q17 -1 30 7Z',
 spark:'M3 21L8 10 18 6 28 13 30 23 17 27Z M8 10L15 17 28 13 M15 17L17 27',
 flame:'M16 2Q18 10 8 14L7 9Q-2 28 16 30Q32 29 26 10L22 15Z M16 18L12 26 20 26Z',
 frost:'M16 1L22 17 16 30 10 17Z M2 7L7 11 6 23Z M30 7L25 11 26 23Z',
 gust:'M16 2H27L18 13H26L6 31 13 18H5Z',
 drain:'M16 2Q3 17 7 24Q16 34 25 24Q29 17 16 2Z M12 18H20V21H12Z',
 nova:'M16 2L20 12 30 16 20 20 16 30 12 20 2 16 12 12Z M16 11L21 16 16 21 11 16Z',
 snare:'M5 2L16 14 26 2 22 14 30 11 20 20 23 30 16 24 9 30 12 20 2 11 10 14Z',
 frail:'M3 5L15 2 11 15 17 15 12 28 4 19Z M20 3L29 5 28 19 17 30 23 11 17 11Z',
 leech:'M2 20Q7 8 14 15T30 13Q27 28 16 27Q7 27 2 20Z M16 1L11 10H21Z',
 comet:'M30 2L23 16Q24 30 10 28Q0 25 5 14Z M10 16L16 22 9 24Z',
 eclipse:'M24 4A14 14 0 1 0 28 22A12 12 0 0 1 24 4Z',
 balm:'M12 4H20V12H28V20H20V28H12V20H4V12H12Z',
 mend:'M16 29Q-4 14 5 6Q10 2 16 9Q22 2 27 6Q36 14 16 29Z M14 11V15H10V18H14V22H18V18H22V15H18V11Z',
 restore:'M16 2L20 13H28L21 18 24 29 16 23 8 29 11 18 4 13H12Z',
 townStep:'M3 29V6H7V10H11V6H15V15H18V6H22V10H26V6H30V29H20V21H12V29Z',
 arenaStep:'M3 2L10 5 27 28 22 26Z M29 2L22 5 5 28 10 26Z M2 20L12 28 M30 20L20 28',
 mineStep:'M3 12Q14 -4 29 16L18 11 8 30 4 27 14 10Z',
 recall:'M2 16L16 3 30 16H25V29H19V20H13V29H7V16Z',
 venom:'M16 30L10 14 3 6 13 8 16 1 19 8 29 6 22 14Z',
 quake:'M1 26L10 5 15 15 20 4 31 26H18L21 17 12 26Z',
 glacier:'M2 28L6 5 11 17 17 1 21 19 27 8 30 28Z',
 weaken:'M4 4H28L16 14Z M4 14H28L16 24Z M12 25H20L16 31Z',
 blight:'M4 18Q0 2 16 2Q32 2 28 18L22 21V28H10V21Z M7 11L13 13V17H7Z M25 11L19 13V17H25Z',
 eruption:'M2 28L11 14H21L30 28Z M16 12L10 1H22Z M3 7L10 12 6 4Z M29 7L22 12 26 4Z',
 sky:'M1 12Q4 5 10 8Q17 -2 23 8Q31 6 31 16H19L10 30 13 17H3Z',
 cleanse:'M16 2L28 6V16Q26 25 16 30Q6 25 4 16V6Z M7 16L15 24 26 10 22 9 14 18 10 14Z'
}
const crests={Earth:'quake',Frost:'glacier',Fire:'flame',Storm:'gust',Nature:'snare',Void:'nova',Blood:'drain',Radiance:'restore'}
const crowns=[
 'M3 10L7 2 12 7 16 1 20 7 25 2 29 10Z M5 24L16 30 27 24 16 27Z',
 'M10 3Q-4 11 7 27L10 21 6 12Z M22 3Q36 11 25 27L22 21 26 12Z',
 'M1 16L8 6 6 16 9 26Z M31 16L24 6 26 16 23 26Z M16 1L20 5 16 8 12 5Z M16 31L20 27 16 24 12 27Z',
 'M2 7L12 10 7 16 10 23 1 17Z M30 7L20 10 25 16 22 23 31 17Z M4 25L16 28 28 25 16 31Z',
 'M16 0L21 6 30 3 27 12 32 16 27 20 30 29 21 26 16 32 11 26 2 29 5 20 0 16 5 12 2 3 11 6Z M16 5L27 16 16 27 5 16Z'
]
export function spellArt(s){
 const c=colors[s.school],master=s.glyph==='master',key=master?crests[s.school]:s.name==='Skyfall'?'sky':s.glyph
 const metal=({Earth:'hide',Fire:'ruby',Frost:'azure',Storm:'brass',Blood:'ruby',Void:'violet',Nature:'jade',Radiance:'brass'})[s.school]||'steel'
 return '<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" fill-rule="evenodd" stroke-linejoin="round" fill="'+c+'">'+
 (master?'<path d="'+crowns[s.tier-3]+'" stroke="'+c+'" stroke-width=".5"/>':'')+
 '<g'+(master?' transform="translate(7 7) scale(.56)"':'')+'><path d="'+shapes[key]+'" stroke="#081023" stroke-width="2.4"/><path d="'+shapes[key]+'" fill="url(#mount-'+metal+') '+c+'" stroke="'+c+'" stroke-width="1.3"/><path d="'+shapes[key]+'" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".5"/>'+
 (key==='lance'?'<path d="M6 26L26 6" stroke="white"/>':'')+'</g></svg>'
}
