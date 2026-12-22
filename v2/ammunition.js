// Ammo grades use the same permanent metal suffixes as existing weapons.
// The original arrow and bolt remain usable in all launchers of that family.
// Suffix, level, material, arrow strength, bolt strength, price, log, tip.
const grades=[
  [1,1,'Iron',7,10,1,1,'ironBar'],
  [2,5,'Steel',10,10,2,5,'steelBar'],
  [4,10,'Blacksteel',16,46,3,5,'steelBar'],
  [5,20,'Mithril',22,46,4,15,'mithrilBar'],
  [6,30,'Adamant',31,64,5,30,'adamantBar'],
  [3,40,'Runic',49,82,7,30,'runiteBar'],
  [7,50,'Obsidian',55,91,9,50,'obsidianBar'],
  [8,60,'Dragonsteel',60,100,11,50,'dragonsteelBar'],
  [9,70,'Abyssal',65,110,14,75,'dragonsteelBar'],
  [10,80,'Infernal',70,122,17,75,'dragonsteelBar'],
  [11,90,'Celestial',75,122,20,75,'dragonsteelBar'],
  [12,99,'Ancient',75,122,20,75,'dragonsteelBar']
]
const ammoTypes=new Map()
export const projectileRecipes=[]
for(const [tier,level,material,arrow,bolt,price,log,bar] of grades){
  for(const kind of ['arrow','bolt']){
    const strength=kind==='arrow'?arrow:bolt
    if([...ammoTypes.values()].some(a=>a.kind===kind&&a.strength===strength))continue
    const id=tier===1?kind:kind+tier
    const name=material+' '+kind,count=kind==='arrow'?12:10
    ammoTypes.set(id,{name,level,tier,kind,strength,price:price*(kind==='arrow'?1:2)})
    if(tier!==1)projectileRecipes.push([id,count+' '+name+'s',level,count,log,bar])
  }
}
export function registerProjectiles(item,items){
  for(const [id,a] of ammoTypes){
    if(items[id])continue
    item(id,a.name,a.price,'ammo',a.kind,'+'+a.strength+' ranged strength. Load into your quiver. Limited by the launcher.',a.tier,'ranged',
      {'Ranged strength':a.strength,'Units per purchase':1},{supplyLevel:a.level,monsterOnly:a.level>60})
  }
  for(const [id,it] of Object.entries(items)){
    if(it.slot!=='cape')continue
    const rate=id==='kitDeadeyeVeterancape'?50:id==='kitDeadeyeEntrycape'?40:
      /^crafted(?:Hide)?Cape\d+$/.test(id)?10+5*Number(id.at(-1)):0
    if(rate){
      it.recoverAmmo=rate
      it.stats['Ammo recovery %']=rate
      it.desc+=' Saves '+rate+'% of ammunition on average.'
    }
  }
}
export function projectile(id){return ammoTypes.get(id)}
export function projectileFor(actor,kind){
  const q=actor.quiver
  if(q?.n>0&&projectile(q.id)?.kind===kind)return q.id
  // Never auto-upgrade a cheap stack while the player still carries it.
  if(actor.bag?.includes(kind))return kind
  return actor.bag?.find(id=>projectile(id)?.kind===kind)??kind
}
export function prepareLauncher(id,it,items){
  const heavy=id.startsWith('heavyCrossbow')
  it.ammo=heavy||id.startsWith('crossbow')?'bolt':'arrow'
  it.heavyBolt=heavy
  const grade=grades.reduce((best,row)=>row[1]<=it.requirement.level?row:best,grades[0])
  it.ammoCap=grade[it.ammo==='arrow'?3:4]
  // Ballista frames add only the difference from the equivalent crossbow.
  const standard=items['crossbow'+it.tier]
  it.frameRating=it.stats.Power
  it.launcherPower=heavy?Math.max(0,it.stats.Power-(standard.frameRating??standard.stats.Power)):
    id==='horizonGreatbow'?49:0
  it.stats.Power=it.launcherPower
  it.stats['Ammo limit']=it.ammoCap
  it.desc+=' Uses '+it.ammo+'s up to +'+it.ammoCap+'.'
  if(it.ammo==='bolt')it.desc+=' Pierces '+(heavy?65:40)+'% of applicable monster armour.'
}
