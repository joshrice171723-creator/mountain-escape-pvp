// The caller resolves the available action. A target alone need not be actionable.
const gold='#ffd16a', ice='#9eeaff', mint='#85ffc2', red='#ff7658', white='#fffbea'
const icons={
  agility:[[gold,'M20 7a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0M9 15L14 10L21 11L25 15L29 11L31 14L26 20L21 17L19 20L25 22L25 30L21 30L21 25L15 23L11 28L4 28L4 24L9 24L16 14L15 14L11 18Z']],
  mining:[[gold,'M10 28L23 14L26 17L13 30Z'],[ice,'M13 12Q28 8 30 27L24 19L21 18L20 16Z']],
  fishing:[[ice,'M10 16L16 19Q23 11 30 21Q23 30 16 23L10 27L12 21Z'],['#172335','M24 19h1v1h-1Z']],
  woodcutting:[[gold,'M10 28L24 11L27 14L13 30Z'],[ice,'M17 12L22 10L30 17Q29 22 24 24L22 17Z']],
  gathering:[[mint,'M13 27Q11 13 29 11Q30 27 13 27Z'],[gold,'M10 29L23 18L13 30Z']],
  cooking:[[red,'M21 10Q32 20 28 26Q23 33 15 28Q10 24 15 17L18 21Q22 16 21 10Z'],[gold,'M21 21Q26 26 21 29Q16 27 21 21Z']],
  banking:[[gold,'M11 17L20 11L30 17ZM13 19H16V26H13ZM19 19H22V26H19ZM25 19H28V26H25ZM11 28H30V30H11Z']],
  talk:[[white,'M14 12H27Q30 12 30 15V22Q30 25 27 25H21L14 30L15 25H14Q11 25 11 22V15Q11 12 14 12Z'],['#283349','M16 18h1v1h-1ZM20 18h1v1h-1ZM24 18h1v1h-1Z']],
  attack:[[white,'M15 22L24 12L30 10L28 16L19 26Z'],[red,'M10 28L15 23L12 20L14 18L22 26L20 28L17 25L12 30Z']],
  loot:[[gold,'M16 11L21 13L26 11L24 17Q35 29 22 30H18Q6 29 17 17Z'],[red,'M16 16H25V18H16Z']],
  exchange:[[gold,'M11 14H23V10L30 16L23 21V18H11Z'],[mint,'M30 26H18V30L11 24L18 19V22H30Z']],
  glider:[[ice,'M10 20L30 10L24 30L19 22L15 26L16 21Z'],[white,'M16 21L30 10L19 22Z']],
  scope:[[ice,'M10 22L25 11L30 19L13 26Z'],[gold,'M22 12L25 10L30 19L27 21ZM18 24L21 23L25 30H22L20 27L18 30H15Z']],
  aim:[[red,'M18 11H22V17H18ZM18 24H22V30H18ZM11 19H17V22H11ZM24 19H30V22H24Z'],[white,'M19 19H22V22H19Z']],
  stairs:[[gold,'M10 26H15V21H20V16H25V11H30V30H10Z']],
  smithing:[[ice,'M10 16H30V20H26Q22 24 27 27V29H14V27Q19 23 15 21Z'],[gold,'M17 11H29V15H17Z']]
}
const aliases=new Map(Object.entries({
  shortcut:'agility',gate:'agility',course:'agility',climb:'agility',mine:'mining',
  fish:'fishing',tree:'woodcutting',cut:'woodcutting',woodcut:'woodcutting',
  gather:'gathering',herb:'gathering',harvest:'gathering',cook:'cooking',fire:'cooking',
  bank:'banking',merchant:'talk',traveler:'talk',take:'loot',trade:'exchange',
  gallery:'stairs',skyOrb:'aim',smith:'smithing'
}))

function makeCursor(parts){
  const pointer=[white,'M2 2L15 11L9 12L5 18Z']
  const layer=(paths,width,stroke)=>paths.map(([color,d])=>
    `<path d="${d}" fill="${color}" stroke="${stroke}" stroke-width="${width}"/>`).join('')
  const draw=paths=>layer(paths,3.6,'#fffbea')+layer(paths,1.8,'#101729')
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" stroke-linejoin="round">${draw(parts)}${draw([pointer])}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 2, pointer`
}

const cursors=new Map(Object.entries(icons).map(([kind,parts])=>[kind,makeCursor(parts)]))
export function cursorForAction(kind){
  return cursors.get(aliases.get(kind)??kind)??(kind?'pointer':'default')
}
