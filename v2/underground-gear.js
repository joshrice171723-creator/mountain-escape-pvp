import {captainAt} from './dungeon-tiers.js'
import {tuneTrophy} from './mine-trophies.js'
import {encounterTables} from './underground-tables.js'
import {MATERIALS} from './equipment.js'

export const signatureId=name=>name==='Faultline maul'?'faultMaul':'under'+name.replace(/[^a-zA-Z0-9]/g,'')
const materialFor=level=>MATERIALS.filter(m=>m.level<=level).at(-1)
const model=name=>{
  for(const [pattern,type] of [
    [/dagger|fang/i,'dagger'],[/sabre/i,'sword'],[/staff|spellbook|hymnal|crozier|focus/i,'staff'],
    [/gavel|warhammer/i,'warhammer'],[/buckler|bulwark|guard$/i,'shield'],[/robe|cuirass|plate$/i,'armor'],
    [/helm|mask|visor|crown/i,'helm'],[/mantle|standard/i,'cape'],[/glove|grip|bracer|gauntlet/i,'gloves']
  ])if(pattern.test(name))return type
  return /ring|seal|setting/i.test(name)?'watchRing':'valePendant'
}
export function registerUndergroundGear(items){
  for(const [id,name,price] of [['echoShard','Echo shard',12],['kilnEmber','Kiln ember',24]]){
    items[id]={...items.fireRune,name,price,slot:'raw',stats:{},monsterOnly:true,desc:'Treasure recovered underground. Sell to a merchant.'}
  }
  for(const [id,name,desc] of [['witnessLeaf','Witness leaf','A bound clue from the archive.'],
    ['brassCounterweight','Brass Counterweight','A bound shield appearance from Last Withdrawal.']]){
    items[id]={name,desc,price:0,slot:'raw',tier:1,icon:id==='witnessLeaf'?'rune':'ring',stats:{},
      bound:true,tradeable:false,monsterOnly:true,stackable:false,requirement:null}
  }
  items.riverMeat={...items.food,name:'River meat',price:48,stats:{Healing:14},monsterOnly:true,desc:'Eat to restore up to 14 health.'}
  for(const [name,,slots,,level,enemy,,,grade=level] of Object.values(encounterTables)){
    if(slots!==2||enemy==='Cinder magistrate')continue
    const base=items['cape'+materialFor(grade).tier]
    items[signatureId(enemy+' mantle')]={...base,name:enemy+' mantle',stats:{...base.stats},rarity:'Rare',
      monsterOnly:true,desc:'A rare mantle from '+enemy+'.'}
  }
  for(const [name,,,,level,,,,grade=level] of [...Object.values(encounterTables),['Cinderbound robes',0,0,0,70],['Vaultkeeper’s crown',0,0,0,70]]){
    const id=signatureId(name)
    if(items[id])continue
    const m=materialFor(grade),base=model(name),original=items[base+m.tier]??items[base]??(base==="warhammer"?items.warhammer10:null)
    if(!original)throw Error('Missing signature base '+base)
    const stats={...original.stats}
    if(base==='warhammer'){
      // The only crafted hammer is Infernal. Scale the dungeon variant to its drop tier.
      const heavy=items['greatSword'+m.tier].stats
      Object.assign(stats,{Power:heavy.Power+4,Accuracy:Math.max(1,heavy.Accuracy-5)})
    }
    if(name==='Nettle fang')stats.Accuracy+=5
    if(name==='Vey’s sabre'){stats.Power+=4;stats['Seconds per hit']=2.4}
    if(name==='Iri’s hymnal')stats.Accuracy+=8
    if(name==='Cinderfang dagger')stats.Power+=5
    if(name==='Ashbound spellbook')stats.Accuracy+=9
    if(name==='Choir staff')stats.Accuracy+=12
    if(name==='Red crozier')stats.Power+=15
    if(name==='Kiln focus')stats.Power+=5
    if(name==='Prismatic focus'){stats.Power+=12;stats.Accuracy+=6}
    if(base==='watchRing'||base==='valePendant')stats.Defence=1+Math.floor(m.level/12)
    items[id]={...original,name,stats,tier:m.tier,requirement:{...original.requirement,level:m.level,...(base==='warhammer'?{strength:m.level-5}:{})},
      price:m.cost,monsterOnly:true,rarity:'Rare',desc:'Underground trophy · '+name+'.'}
    if(name==='Vey’s sabre')items[id].baseInterval=2.4
    tuneTrophy(items[id])
  }
}
export function sourceTable(a){
  if(a.alarmGuard||a.temporary||a.scout||a.patrol&&!a.encounterId)return
  if(captainAt(a.encounterId,a.slot))return encounterTables[a.encounterId+'-boss']
  return encounterTables[a.vaultGuardian?'Cinder magistrate':a.card?.card??a.encounterId]??encounterTables[a.name]
}
export function gearRolls(a,random=Math.random){
  const row=sourceTable(a)
  if(!row)return []
  const [name,p,slots,extra,level]=row
  // Passive camps still roll their named trophy at its stated marginal
  // chance. Their regular gear rate is lower than a guarded camp's.
  const optional=a.mineSlot&&a.card?.kind==='Training'?Math.min(1,extra):extra
  const n=slots+Number(random()*100<optional)
  if(!n)return []
  const material=materialFor(row[8]??level)
  const results=[]
  const ordinary=()=>['sword','staff','shield','helm','armor','gloves','bow','legs'][Math.floor(random()*8)]+material.tier
  // Draw inside the first awarded slot. An optional slot has conditional odds.
  const draw=random()*(slots?100:optional)
  if(a.vaultGuardian){
    results.push('ledgerSignet',draw<25?signatureId(name):draw<50?signatureId('Cinderbound robes'):
      draw<65?signatureId('Vaultkeeper’s crown'):ordinary())
  }else{
    // Deep Ledger Keepers award 0.25% per kill. Vault guards award 1.25%.
    const maul=row[5]==='Vault guards'&&draw>=p&&draw<p+1.25
    results.push(draw<p?signatureId(name):maul?'faultMaul':slots===2?signatureId(row[5]+' mantle'):ordinary())
  }
  while(results.length<n)results.push(ordinary())
  return results
}
