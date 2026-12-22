// Tile width and model scale at the point of melee contact.
// Use the actual rig before the fallback species (a spider also reports wolf).
const forms={
  spider:[1,.69],skeleton:[1,.59],sealThief:[1,.62],oathMage:[1,.8],
  wolf:[2,.79],ashJackal:[2,.78],boar:[2,.78],coinMimic:[2,1.04],
  guard:[2,.91],knight:[2,.98],golem:[2,.91],vaultGuard:[2,1.15],troll:[2,.91],
  giant:[3,1.18],iceGiant:[3,1.18],wyrm:[5,1.62],dragon:[5,1.61],
  iceDragon:[5,1.61],fireDragon:[5,1.61],binder:[2,.9],iceMage:[2,.9]
}
const special={titan:[5,1.91],dragon:[5,6.2],nyra:[3,1.18],kaia:[3,1.48],selene:[3,1.02],
  baby:[3,1.03],twin:[4,1.28],hydra:[5,1.58]}
const unit=[1,1]
function profile(a){
  if(!a||a.player||a.rosterId)return unit
  return special[a.boss]??special[a.dragonType]??forms[a.form]??forms[a.species]??unit
}
export function gridSize(a){
  if(Number.isInteger(a?.gridFootprint)&&a.gridFootprint>=1&&a.gridFootprint<=5)return a.gridFootprint
  return profile(a)[0]
}
export function monsterScale(a){
  const cap=profile(a)[1]
  if(a.boss||a.dragonType||!a.species)return cap
  return cap*Math.min(1,.99+Math.max(0,a.level||0)*.0001+((a.variant||0)%4)*.01)
}
