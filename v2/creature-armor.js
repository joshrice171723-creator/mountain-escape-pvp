// Protection by anatomy. The lowest value is the opening a player can
// exploit. Bad matchups cost real time, food and ammunition.
// Order is stab, slash, crush, ranged, magic.
const profiles={
  hide:[1.05,.24,1.38,.85,1.21],
  shell:[.05,1.85,1.15,1.65,1.25],
  stone:[5.8,2.8,.06,4.6,2.7],
  plate:[1.4,2,.72,1.65,.12],
  cloth:[1,1.21,1.35,.07,3.2],
  spirit:[3.6,3.3,3.8,2.15,.04],
  scales:[.21,1.51,1.26,1.07,.86]
}
function armorFor(name,form){
  if(/wraith|shade|eclipse|ghost|specter|spirit|phantom/i.test(name))return 'spirit'
  if(/construct|brute|golem|titan|sentinel|stone|slate|beetle|engineer|granite|shardling/i.test(name))return 'stone'
  if(/knight|warden|worker|keeper|diver|guard|foreman|iron|armou?r|steel|paladin/i.test(name))return 'plate'
  if(/cler[kic]|seer|mage|archer|thrower|slinger|thief|auditor|priest|caster|witch/i.test(name))return 'cloth'
  if(/wyrm|drake|dragon|hydra/i.test(name)||form==='wyrm')return 'scales'
  if(/grub|mite|rat|larva|spider|leech|cricket|crawler|widow/i.test(name)||form==='spider')return 'shell'
  return form==='golem'?'stone':'hide'
}
// Training prey last longer per pull. Guards and dragons put pressure on
// supplies. Ordinary farm targets are faster to kill for their ingredients.
export function fieldHealth(level,{training=false,heavy=false,dragon=false}={}){
  if(training)return Math.max(20,10+2*level)
  if(dragon)return 15+level*2
  return Math.ceil(heavy?8+level*1.28:5+level*.88)
}
// A species can be a shared model rig, especially underground. Select the
// physical attack by its weapon or anatomy, never by the player's armour.
const puncture=new Set(['spider','boar','coinMimic'])
const cutting=new Set(['wolf','ashJackal','knight'])
export function monsterMeleeType(a,technique=false){
  if(technique){
    switch(a.card?.action){
      case 'Shield drive':case 'Ice pound':case 'Chain sweep':case 'Stamp':return 'crush'
      case 'Horn drive':case 'Long thrust':case 'Root nip':case 'Gnaw':case 'Snap shut':return 'stab'
      case 'Tail rake':case 'Hook snag':return 'slash'
    }
  }
  if(puncture.has(a.form)||a.card?.action==='Long thrust'||
    /\brats?\b|spider|\bmites?\b|beetle|mimic|leech|widow|\bstag\b|tusk|horn\b|larva/i.test(a.name))return 'stab'
  if(cutting.has(a.form)||
    /wolf|wolves|jackal|hound|cinder dogs|knight|duelist|thief|thieves|stalker|scavenger|\beels?\b/i.test(a.name))return 'slash'
  return 'crush'
}
export function creatureArmor(name,form,defence){
  const scale=Math.max(4,defence*3)
  const [stab,slash,crush,ranged,magic]=profiles[armorFor(name,form)].map(f=>Math.round(f*scale))
  return {stab,slash,crush,ranged,magic}
}
