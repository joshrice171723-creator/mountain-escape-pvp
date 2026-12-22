// Shaped sections are baked into the existing joints. No new per-frame meshes.
const iron=0x283040,leather=0x613426,gold=0xcf8c40,edge=0xffcf7c,ink=0x181521
function shell(part,rows,colors,count=14){
  part.skin(rows.map(([y,w,d,z=0])=>Array.from({length:count},(_,k)=>{
    const a=k*Math.PI*2/count
    return [Math.sin(a)*w,y,z+Math.cos(a)*d]
  })),(i,j)=>colors[i-1])
}
export function minerFit(role,{core,head,base,accent,pale,gem,glow,spike}){
  const engineer=role==='engine',judge=role==='scales',knight=role==='sword',blind=role==='book'
  const hood=['bow','hook','sling','pike','book'].includes(role)
  const cloth=judge?0x353065:engineer?0x17566a:base
  const skin=judge?0xbc866e:engineer?0xc88052:0xb67451
  const hair=judge?0xdbd1b3:engineer?0x802f1c:role==='foreman'?0x98837b:0x422820
  shell(core,[[.76,.13,.1],[.8,.308,.212],[.92,.266,.203],[1.03,.238,.178],[1.26,.319,.238],[1.41,.377,.223],[1.49,.327,.173],[1.54,.125,.137],[1.66,.122,.12]],
    [iron,cloth,leather,cloth,cloth,cloth,leather,skin])
  shell(core,[[.89,.302,.225],[.91,.31,.229],[.99,.29,.21],[1,.267,.207]],[gold,leather,gold])
  core(gold,0,.948,.23,.162,.128,.046,0,0,gem)
  core(glow,0,.95,.254,.071,.069,.028,0,0,gem)
  for(const d of [-1,1]){
    core(leather,.269*d,.87,.115,.166,.222,.162,.04,-.16*d)
    core(gold,.267*d,.886,.192,.044,.04,.019)
    core.link(leather,[d*.236,1.478,.125],[d*.127,1,.171],.051,.035)
    core.link(gold,[d*.317,1.421,.119],[0,1.235,.271],.024,.016)
    for(let k=0;k<4;k++)core(gold,d*(.228-.023*k),1.39-.102*k,.187,.031,.032,.036)
    core(cloth,d*.16,1.112,-.219,.367,.854,.161,-.219,.149*d,gem)
    for(let k=0;k<3;k++)core(k===1?gold:cloth,d*(.316+k*.033),1.485-.061*k,0,.38,.214,.46,0,-d*.3)
  }
  if(judge||blind){
    for(let k=-3;k<=3;k++){
      const a=k*.31
      core(k===0?0xf1dfb1:cloth,Math.sin(a)*.322,.696,.248*Math.cos(a),.156,.569,.077,-.131,.103*k,gem)
    }
  }
  if(engineer)for(const d of [-1,1]){
    core(0x94ffff,d*.2,1.669,-.282,.178,.085,.195,0,0,gem)
    core(0x63edff,d*.2,1.317,-.428,.093,.242,.027)
    core(iron,d*.2,1.33,-.282,.25,.68,.296)
    for(const h of [1.14,1.48])core(gold,d*.2,h,-.282,.272,.064,.325)
  }
  // Rounded cranium, inset eyes, sculpted nose, cheekbones and a layered beard.
  shell(head,[[-.023,.066,.083,.094],[.04,.139,.142,.061],[.155,.171,.168,.039],[.269,.175,.166,.01],[.363,.109,.109],[.384,.025,.035]],
    [skin,skin,skin,hair,hair])
  head(skin,0,.125,.214,.075,.138,.085,-.235)
  head(0xc47754,0,.082,.238,.071,.05,.054)
  for(const d of [-1,1]){
    head(skin,d*.169,.119,.018,.069,.129,.065)
    head(skin,d*.102,.104,.166,.112,.079,.079)
    head(ink,d*.074,.164,.189,.111,.054,.036,0,d*.074)
    head(judge?glow:0xffe6b2,d*.071,.162,.206,.061,.028,.018)
    if(!judge)head(ink,d*.068,.162,.217,.023,.03,.011)
    head(hair,d*.076,.194,.195,.126,.041,.045,0,.19*d)
    head(hair,d*.145,.076,.059,.078,.27,.164,-.126)
    head(hair,d*.059,.047,.216,.148,.054,.065,0,-d*.28)
  }
  for(let k=-3;k<=3;k++){
    const h=(judge?.434:engineer?.322:hood?.146:.226)-Math.abs(k)*.024
    head.link(k%2?hair:judge?0xf5e4cb:engineer?0xb45329:0x59311d,
      [k*.041,.03,.169-.008*Math.abs(k)],[k*.025,.046-h,.245-.014*Math.abs(k)],.054,.008)
  }
  if(role==='diver'){
    head(0x99613b,0,.191,.042,.518,.57,.553)
    head(iron,0,.148,.265,.383,.354,.149)
    for(let k=-2;k<=2;k++)head.link(gold,[.062*k,.036,.326],[.062*k,.261,.326],.012)
  }else if(hood){
    head(cloth,0,.213,-.093,.478,.536,.493)
    for(const d of [-1,1]){
      head(cloth,d*.177,.12,.037,.137,.398,.276,-.24,d*.16)
      head.link(accent,[0,.329,.211],[.201*d,.193,.146],.038,.024)
    }
    if(blind)head(pale,0,.162,.147,.398,.104,.163)
  }else{
    shell(head,[[.21,.218,.237],[.234,.223,.242],[.254,.204,.221],[.31,.193,.211],[.409,.137,.152],[.439,.006,.006]],
      [gold,edge,iron,cloth,iron])
    for(let k=-4;k<=4;k++)head(gold,.199*Math.sin(k*.32),.281,.222*Math.cos(k*.32),.023,.022,.023)
    if(judge||knight){
      for(let k=-2;k<=2;k++){
        const x=k*(judge?.103:.078)
        head.link(gold,[x,.295,.178-Math.abs(x)*.36],[x*1.22,.561-.056*Math.abs(k),.107],.049,.004)
      }
      head(judge?0xbeffff:glow,0,.372,.173,judge?.128:.074,judge?.191:.143,.096,0,0,gem)
    }else{
      head(iron,0,.32,.211,.201,.184,.109)
      head(gold,0,.32,.256,.157,.151,.061)
      head(engineer?0xb1ffff:glow,0,.32,.284,engineer?.146:.114,engineer?.146:.114,.036)
    }
  }
}
