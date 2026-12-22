// Both live and preview rigs reach contact at the same point in the swing.
// Flight and damage timing remain authoritative simulation inputs.
export function strikeDuration(item,style,flight=0,monster=false){
  const heavy=/^(greataxe|warhammer|hammer|greatSword):/.test(item?.icon||'')
  const contact=monster?.5:heavy?.65:.59
  if(!flight)return heavy?.54:.36
  return style==='melee'?flight/contact:Math.min(style==='magic'?.46:.38,flight/contact)
}
