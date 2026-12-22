// Each shop faces along its local +Z axis. Quarter turns keep the counter,
// merchant, lantern, map footprint and collision bounds on the same grid.
function shop(id,name,shopLabel,cx,cz,turn,side){
  const yaw=turn*Math.PI/2,s=Math.round(Math.sin(yaw)),c=Math.round(Math.cos(yaw))
  return {id,name,shopLabel,cx,cz,yaw,s,c,
    x:cx-1.7*s,z:cz-1.7*c,
    w:s?4.04:5,d:s?5:4.04,
    lampX:cx+side*5.96*c+4.36*s,lampZ:cz-side*5.96*s+4.36*c}
}
export const SHOP_SITES=[
  shop('weaponsTrader','Torren','Weapons',-18,37,1,-1),
  shop('armorTrader','Anya','Armor',-15,61,2,1),
  shop('rangedTrader','Fenn','Ranged',74,12,0,1),
  shop('magicTrader','Mira','Magic',43,61,2,1),
  shop('merchant','Orin','Supplies',32,12,0,1)
]

export function department(item){
  if(item.trapMaterial)return 'Supplies'
  if(item.slot==='tool'||item.slot==='food'||item.slot==='potion')return 'Supplies'
  if(item.slot==='weapon'||item.slot==='ammo')
    return item.style==='magic'?'Magic':item.style==='ranged'?'Ranged':'Weapons'
  return 'Armor'
}

export const INN={cx:-17,cz:16,w:6.16,d:4.56,c:1,s:0}
const inside=(site,x,z)=>Math.abs(x-site.cx)<site.w-.3&&Math.abs(z-site.cz)<site.d-.3
export const isInsideInn=(x,z)=>inside(INN,x,z)
export function isInsideShop(id,x,z){
  const site=SHOP_SITES.find(a=>a.id===id)
  return !!site&&inside(site,x,z)
}
// Intersect the camera-to-hero segment with the shop shell. A player on the
// far side of a shop can be hidden even when standing outside its footprint.
export function shopOccludes(site,hero,eye){
  if(cutaway(site,hero.x,hero.z))return true
  const dx=eye.x-hero.x,dz=eye.z-hero.z
  const x=site.cx-hero.x,z=site.cz-hero.z,w=site.w+.35,d=site.d+.35
  if(Math.abs(x)>Math.abs(dx)+w||Math.abs(z)>Math.abs(dz)+d)return false
  const tx=dx||1e-9,tz=dz||1e-9
  const a=(x-w)/tx,b=(x+w)/tx,c=(z-d)/tz,e=(z+d)/tz
  const enter=Math.max(0,Math.min(a,b),Math.min(c,e))
  const exit=Math.min(1,Math.max(a,b),Math.max(c,e))
  return enter<=exit&&1+(eye.y-1)*enter<9.6
}
export function cutaway(site,x,z){
  return Math.abs(x-site.cx)<site.w+1.8&&Math.abs(z-site.cz)<site.d+1.8
}
