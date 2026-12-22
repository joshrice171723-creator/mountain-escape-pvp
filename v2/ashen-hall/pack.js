const packs = new Map([
  ['Ash jackals', {species:'wolf', form:'ashJackal', biome:'fire', style:'melee'}],
  ['Coin mimics', {species:'wolf', form:'coinMimic', biome:'scrub', style:'melee'}],
  ['Vault guards', {species:'golem', form:'vaultGuard', biome:'fire', style:'melee'}],
  ['Oath mages', {species:'wolf', form:'oathMage', biome:'moor', style:'magic', spell:'spark'}],
  ['Seal thieves', {species:'wolf', form:'sealThief', biome:'pine', style:'ranged'}]
])

export function vaultPack(p){
  return p.kind==='Pack' ? {...packs.get(p.label)} : {}
}
