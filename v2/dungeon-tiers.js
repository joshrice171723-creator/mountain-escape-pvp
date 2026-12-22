// Indexed by the stable portal and instance IDs. Keep UI and combat gates
// in one place. A recommendation is for a supplied five-person expedition.
export const dungeonTiers=[
  [68,72,81], // The Rift
  [30,34,42], // Emberwatch
  [38,42,50], // Thornwatch
  [52,56,64], // Juniper Gate
  [20,25,35], // Blackpine Keep
  [75,80,90], // Icefall
  [45,50,58], // Dusk Court
  [60,65,74], // Ashen Vault
  [85,90,99]  // Ashfall
].map(([minCombat,low,high])=>({minCombat,recommended:low+'–'+high}))
// The placement book also supplies the pre-upgrade levels used to migrate
// wounded actors. Never renumber encounters, save slots or reward item IDs.
const levels={
  M12M:{85:94},
  M12T:{82:64,94:70,116:76},
  M12U:{166:120,188:129,202:138,224:150},
  M12V:{178:130,192:142,204:154,222:166,240:180},
  M12O:{3:39,5:41,7:44,8:46,9:48},
  M12P:{4:54,6:56,8:59,9:61,10:63},
  M12Q:{5:71,7:74,8:76,9:78,10:82}
}
export const dungeonLevel=(id,legacy)=>levels[id?.slice(0,4)]?.[legacy]??legacy
// Promote one stationary member guarding each major objective. Its linked
// pack, existing home tile, attack lane, return path and identity stay intact.
export const captains={
  'M12S-1-G3':{slot:3,name:'Kilnmaster Orr',level:57,reward:'Kilnheart ring',type:'pool',action:'Slag shower',clock:[5,16,4,19]},
  'M12O-1-G3':{slot:3,name:'Thornwarden',level:64,reward:'Thornwarden bracer',type:'fan',action:'Briar sweep',clock:[4,14,4,20]},
  'M12P-1-G3':{slot:3,name:'Sluice Keeper',level:82,reward:'Sluice seal',type:'strip',action:'Flood surge',clock:[4,13,4,20]},
  'M12Q-1-G5':{slot:5,name:'Prism Warden',level:106,reward:'Prismatic focus',type:'double',action:'Split light',clock:[4,16,4,17]}
}
export const captainAt=(id,slot)=>captains[id]?.slot===slot?captains[id]:null
// Equipment requirements follow player progression, not monster combat levels.
// The two columns are the ordinary room and the capstone reward.
const grades={
  'Blackpine Keep':[20,30],Emberwatch:[30,40],Thornwatch:[40,40],
  'Dusk Court':[50,50],'Juniper Gate':[50,60],'Ashen Vault':[60,70],
  'The Rift':[70,80],Icefall:[80,90],Ashfall:[90,99]
}
export const dungeonGrade=(area,boss)=>grades[area]?.[boss?1:0]
export const echoLevel=dungeonLevel('M12Q',8)
