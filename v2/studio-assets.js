export const studioAssets=[
  ['titan','Faultline Titan','titan'],['vesper','Vesper, the Last Dragon','dragon'],
  ['hatchling','Ember Hatchling','baby'],['twin','Twin Azure Drake','twin'],
  ['hydra','Amethyst Hydra','hydra'],['kaia','Kaia Moonclaw','kaia'],
  ['nyra','Nyra Moonclaw','nyra'],['selene','Selene Moonclaw','selene'],
  ['boneguard','Bone Guard','boneguard'],['thornarcher','Thorn Archer','thornarcher'],
  ['cryptmage','Crypt Mage','cryptmage'],['frostgiant','Frost Giant','frostgiant'],
  ['sungiant','Sun Giant','sungiant'],
  ['helm','Sunward Greathelm','helm'],['cuirass','Sunward Plate','cuirass'],
  ['kiteshield','Sunward Kite Shield','kiteshield'],['longsword','Sunward Longsword','longsword'],
  ['greataxe','Sunward Greataxe','greataxe'],['warbow','Sunward War Bow','warbow']
].map(([slug,name,key])=>({id:'studio-'+slug,name,key,height:2.24,yaw:0}))

for(const [set,weapon] of [['Dragonsteel','Fang'],['Abyssal','Battle Axe'],['Infernal','Warhammer'],['Celestial','Longbow'],['Ancient','Scepter']]){
  for(const [part,label] of [['armor','Plate'],['cape','Cape'],['weapon',weapon]]){
    const key=set.toLowerCase()+part
    studioAssets.push({id:'studio-'+key,name:set+' '+label,key,height:2.24,yaw:0})
  }
}
