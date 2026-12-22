// The live roster keeps one actor per founder. A restart abandons an unfinished practice bout.
const world=new WeakMap()
export const founderWorld=a=>world.get(a)??a
export const onFounderCourt=a=>world.has(a)
export function enterFounderCourt(a){
  world.set(a,{...a})
  a.bag=a.bag.slice()
  a.equipped={...a.equipped}
  a.aggro={}
  a.boosts={}
  a.autocast=a.style==='magic'
}
export function leaveFounderCourt(a){
  const original=world.get(a)
  if(!original)return
  for(const key of Object.keys(a))if(!Object.hasOwn(original,key))delete a[key]
  Object.assign(a,original)
  world.delete(a)
}
