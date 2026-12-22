// Joint-local stamps, +Z forward. Each group bakes once per pack.
const iron=0x354352,rim=0x98a2a4,black=0x171923,red=0xab2832,brass=0xe9aa51
export const keepKit={
 'Bolt crews':{
  head(add){
   add('stone',iron,0,.236,0,.733,.361,.712)
   add('stone',rim,0,.143,.055,.778,.087,.758)
   add('bar',0x368986,0,.242,.357,.273,.198,.047)
  },
  core(add){
   add('bar',0x265d61,-.19,1.25,-.32,.445,.644,.235)
   add('bar',brass,-.19,1.475,-.32,.47,.09,.27)
   for(let i=0;i<3;i++)add('gem',0x86dbcf,-.33+i*.142,1.635,-.331,.129,.319,.121)
  },
  arm1(add){
   for(const s of [-1,1]){
    add('bar',brass,-.216+s*.46,-.38,.56,.163,.14,.124)
    add('gem',0x6adcce,-.216+s*.46,-.295,.56,.131,.136,.127)
   }
   add('bar',iron,-.216,-.44,.789,.386,.118,.221)
  }
 },
 'M2 Captain Vey':{
  head(add){
   add('bar',brass,0,.182,.02,.687,.112,.643)
   for(let i=-2;i<=2;i++)add('gem',i===0?0xffc76b:0xc02837,i*.085,.394,-.078,.198,.712-Math.abs(i)*.107,.39,-i*.339,-.38)
  },
  core(add){
   add('bar',red,-.184,1.115,-.323,.62,.99,.145,0,.127)
   add('bar',brass,0,1.321,.333,.74,.127,.074,.49)
   add('gem',0xf7e6af,0,1.32,.402,.215,.282,.134)
  },
  stave(add){
   for(const s of [-1,1]){
    add('gem',brass,0,s*.436,.068,.143,.35,.167,0,-s*.21)
    add('gem',red,0,s*.761,-.055,.143,.29,.156,0,-s*.34)
   }
  }
 },
 'Pine sentries':{
  core(add){
   for(let i=0;i<3;i++){
    const y=1.06+i*.21,z=.42+i*.052
    add('bar',i===1?0x76452c:0x492d25,0,y,z,1+i*.08,.28,.18,0,-.14)
    add('bar',iron,0,y-.1,z+.09,1.03+i*.08,.065,.052)
   }
   add('bar',iron,0,2,.09,.94,.38,.87)
   add('bar',black,0,1.838,.5,.81,.17,.13)
   for(const s of [-1,1]){
    add('bar',0xffae24,s*.175,1.84,.575,.258,.066,.035,s*.13)
    add('bar',brass,s*.09,1.35,.654,.063,.314,.051,-s*.68)
   }
   add('bar',rim,0,1.946,.12,1,.066,.91)
   add('bar',brass,0,1.27,.66,.06,.37,.05)
  },
  arm1(add){
   add('bar',0x643e27,.14,-.55,.42,.129,1.27,.134,0,.19)
   add('bar',iron,.14,.053,.54,.55,.417,.47)
   add('bar',brass,.14,.053,.54,.135,.45,.49)
  }
 },
 'Cell rats':{
  core(add){
   for(const s of [-1,1])add('stone',0x58434a,s*.206,.487,.144,.409,.595,.542)
   add('ring',rim,0,.461,.299,.801,.67,1.68)
   for(let i=0;i<4;i++)add('ring',i%2?rim:iron,.34+i*.032,.291-i*.074,.24-i*.139,.165,.218,1.44,0,.98)
  },
  head(add){
   for(const s of [-1,1])add('bar',0xffedc5,s*.045,-.189,.482,.073,.17,.079,s*.081,-.21)
   add('bar',0xf2b09a,-.213,.215,.095,.045,.238,.032,-.64)
  }
 }
}
