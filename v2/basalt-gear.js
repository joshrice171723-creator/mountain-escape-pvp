import * as T from 'three'
import {combineKit} from './combine-kit.js'
import {shinLength,soleHeight} from './v2-gait.js'

// All dimensions are relative to an ordinary trial joint. The actor mirrors limbs.
export function makeBasaltGear(palette,shape,finish={}){
  const result=new T.Group()
  result.name=shape
  const [shadow,slate,steel,pale]=palette
  const gold=finish.trim??0xe3a049,edge=finish.edge??0xffda82,brass=0x995332,ink=0x111522
  const navy=shadow,blue=steel,hide=0x643c2b
  const {sin,cos,PI,abs}=Math
  const source=new T.MeshBasicMaterial()
  function solid(group,points,faces,rgb){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setIndex(faces);geo.computeVertexNormals()
    group.add(new T.Mesh(geo,source))
  }
  // One continuous section includes the fold, rolled gold lip and inset edge.
  function rings(group,rows,n,point){
    const pts=[],faces=[],colors=[]
    for(const row of rows){
      const tint=new T.Color(row[0])
      for(let j=0;j<n;j++){
        const angle=2*PI*j/n
        const [x,y,z]=point(row,sin(angle),cos(angle),j)
        const i=pts.length/3,k=i-j+(j+1)%n
        pts.push(x,y,z)
        const gloss=.74+.2*abs(cos(angle))+.31*Math.pow(.5+.5*cos(5*angle+.66),4)
        colors.push(tint.r*gloss,tint.g*gloss,tint.b*gloss)
        if(i>=n)faces.push(i-n,k-n,i,i,k-n,k)
      }
    }
    const end=pts.length/3-n
    for(let j=1;j<n-1;j++)faces.push(0,j+1,j,end,end+j,end+j+1)
    solid(group,pts,faces,colors)
  }
  function forge(rows,n=16,group=result){
    rings(group,rows,n,([,y,w,d,dip=0,z=0,keel=0],u,v)=>{
      const center=Math.max(0,1-abs(u)*1.3)*Math.max(0,v)
      return [w*u,y-dip*center,z+d*v+keel*center]
    })
  }
  function oval(c,x,y,z,w,h,d,group=result,n=10){
    const geo=new T.SphereGeometry(1,n,6)
    const rgb=new T.Color(c),colors=[]
    for(let i=0;i<geo.attributes.position.count;i++)colors.push(rgb.r,rgb.g,rgb.b)
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const m=new T.Mesh(geo,source)
    m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m)
    return m
  }
  function rays(x,y,z,w,h,depth,count=4,tones=[edge,gold,brass,gold]){
    const pts=[],f=[],colors=[]
    const at=i=>{
      const a=2*PI*i/count,r=count===4?1:i%2?.32:i%4?.7:1
      return [x-w*r*sin(a),y+h*r*cos(a),z]
    }
    for(let i=0;i<count;i++){
      pts.push(...at(i),...at(i+1),x,y,z+depth)
      f.push(i*3,i*3+1,i*3+2)
      const c=new T.Color(tones[i%tones.length]).toArray()
      colors.push(...c,...c,...c)
    }
    solid(result,pts,f,colors)
  }
  // Swept ribs share the brow socket. Each specialist keeps its own silhouette.
  function crest(){
    const {family,veteran}=finish
    function rib(path,wide=.052){
      const rows=path.map(([x,y,z,r],i)=>[i===0?shadow:i===path.length-1?edge:i%2?gold:steel,x,y,z,r*wide])
      rings(result,rows,6,([,x,y,z,r],u,v)=>[x+r*u,y,z+r*v*.86])
    }
    for(const s of [-1,1]){
      if(family==='solace'){
        for(let j=0;j<(veteran?4:3);j++)rib([[s*.275,.094,-.012,1],[s*.334,.218,.068,1],
          [s*(.438-.037*j),.313+.046*j,.029-j*.043,.03]],.046)
      }else if(family==='titan'){
        rib([[s*.259,.124,-.009,.91],[s*.345,.219,.016,1],[s*.424,.295,-.017,.58],
          [s*.462,veteran?.439:.382,-.074,.06]],.091)
      }else if(family==='guardian'){
        for(const u of [.108,.268])rib([[s*u,.158,.146,1],[s*u,.271,.134,.91],
          [s*u,u>.2?.373:.437,.119,.9]],.052)
      }else if(family==='templar'){
        rib([[s*.115,.152,.282,.6],[s*.104,.209,.282,.84],[s*.088,.244,.268,.04]],.052)
      }else if(family==='assassin'){
        rib([[s*.247,.1,.109,1],[s*.284,.224,-.02,.85],[s*.359,.301,-.268,.04]],.078)
      }else if(family==='deadeye'&&s<0){
        for(let j=0;j<3;j++)rib([[-.26,.117,.056,1],[-.314,.239,-.043,.91],
          [-.403+j*.054,.395+j*.063,-.157,.03]],.049)
      }else if(family==='archmage'){
        rib([[s*.174,.178,.216,1],[s*.221,.305,.135,.62],[s*.265,.467,.066,.024]])
      }else if(family==='oracle'){
        rib([[s*.159,.267,.05,.6],[s*.241,.362,.02,1],[s*.226,.456,0,.62],
          [s*.129,.527,-.033,.03]],.044)
      }else if(family==='bloodforged'){
        rib([[s*.254,.164,.05,.92],[s*.358,.319,.03,1],[s*.307,.397,.012,.68],
          [s*.286,.482,-.06,.02]],.074)
      }
    }
    if(family==='templar'||family==='archmage'){
      rib([[0,.114,.314,1],[0,.217,.282,1],[0,.363,.163,.86],[0,.503,.046,.025]],.058)
      if(family==='templar')oval(edge,0,.231,.282,.147,.023,.026)
    }
  }
  function helmet(){
    const open=shape==='medHelm',full=shape==='fullHelm'
    const brow=open?.143:.084
    // The open helmet leaves the brows and eyes visible. The closed visor
    // sits inside the lower and upper rolls, with no exposed skin behind it.
    forge([
      [brass,brow-.026,.332,.318,.035],[gold,brow-.014,.343,.33,.035],
      [edge,brow+.006,.344,.332,.035],[slate,brow+.014,.338,.326,.035],
      [steel,.209,.322,.303,.018],[pale,.277,.274,.263],
      [steel,.333,.192,.19],[slate,.364,.093,.104],[steel,.369,.023,.038]
    ],24)
    if(finish.specialist)crest()
    // Ridges run over the crown. The lower lip stays clear of the jaw.
    if(finish.family==='mithril'||finish.specialist){
      const count=finish.veteran?3:2
      for(const side of [-1,1])for(let j=0;j<count;j++){
        const x=(.077+j*.079)*side
        oval(j===0?edge:pale,x,.25,.225-j*.026,.016,.135-j*.013,.068).rotation.x=-.71
      }
    }
    if(finish.family==='adamant'||finish.veteran)for(const y of [.212,.263]){
      const w=y<.24?.326:.304
      forge([[shadow,y,w,w-.017],[edge,y+.011,w+.006,w-.009],[steel,y+.035,w-.006,w-.021]],20)
    }
    if(finish.family==='runic'||finish.family==='obsidian'){
      for(const sign of [-1,1])for(let k=0;k<3;k++){
        const x=sign*(.108+.063*k)
        rays(x,.184+.014*k,.319-.042*k,.038,.075,.021,finish.family==='obsidian'?3:4,[edge,gold,slate])
      }
    }
    if(open){
      for(const s of [-1,1]){
        oval(slate,s*.298,-.016,-.029,.078,.164,.179)
        oval(steel,s*.317,-.025,.039,.067,.148,.136)
        oval(gold,s*.367,.036,.037,.027,.046,.046)
      }
      rays(0,.179,.325,.038,.047,.019)
      return
    }
    forge([[ink,-.115,.292,.27],[ink,-.028,.317,.307],[ink,.086,.321,.305]],24)
    forge([
      [brass,-.177,.245,.238,.037,0,.028],[gold,-.164,.258,.247,.037,0,.035],
      [edge,-.15,.259,.251,.037,0,.035],[slate,-.144,.258,.25,.037,0,.036],
      [steel,-.071,.301,.295,.029,0,.038],[pale,-.029,.326,.311,.021,0,.042],
      [gold,-.021,.33,.315,.021,0,.042],[edge,-.009,.33,.315,.021,0,.042],
      [shadow,-.005,.314,.292,.021]
    ],24)
    for(const s of [-1,1]){
      oval(steel,s*.297,.013,-.035,.055,.132,.178)
      oval(brass,s*.344,.029,.021,.028,.066,.069)
      oval(gold,s*.352,.029,.021,.03,.054,.057)
      // Narrow punched vents lie on the raised planes beside the keel.
      for(let j=0;j<3;j++){
        const x=.061+.038*j
        const slit=oval(ink,s*x,-.108+.008*j,.319-.48*x,.009,.038-.004*j,.011,result,7)
        slit.rotation.x=.46;slit.rotation.z=-s*.095
      }
    }
    if(full){
      oval(gold,0,.018,.341,.021,.094,.025)
      forge([[brass,.336,.108,.11],[gold,.36,.112,.115],[edge,.375,.107,.111],[navy,.391,.087,.09]],16)
      // A short swept crest follows the crown without entering the collar.
      rings(result,[[navy,-.34,.244,.012,.013],[blue,-.263,.313,.061,.072],
        [navy,-.161,.386,.076,.077],[blue,-.062,.411,.082,.068],
        [blue,.047,.397,.071,.064],[navy,.116,.356,.031,.042]],12,
        ([,z,y,w,h],u,v)=>[w*u,y-h*v,z])
    }
    rays(0,.117,.331,.053,.071,.029,finish.specialist?finish.points*2:4)
  }
  function shield(){
    const round=shape==='roundShield',square=shape==='squareShield'
    // Counter-clockwise contours as viewed from the front of the shield.
    const half=square?[[0,.407],[.264,.407],[.331,.39],[.36,.347],[.365,.24],[.365,0],
      [.365,-.24],[.36,-.347],[.331,-.39],[.264,-.407],[0,-.407]]:
      [[0,.449],[.125,.431],[.264,.387],[.347,.347],[.36,.288],[.351,.122],
        [.322,-.054],[.265,-.222],[.179,-.359],[.081,-.475],[0,-.546]]
    const contour=[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
    // The player sees the back while travelling. Carry the rolled trim
    // around the lip so a dark shield stays distinct from a dark cape.
    rings(result,[[shadow,.79,-.061],[slate,.828,-.067],[brass,.862,-.076],
      [gold,.918,-.076],[edge,.944,-.069],[steel,1,-.04],[steel,1,.017],[pale,.978,.039],
      [steel,.92,.06],[brass,.899,.063],[gold,.861,.07],[edge,.844,.073],
      [slate,.822,.063],[steel,.692,.084],[pale,.598,.092],[navy,.58,.093],
      [blue,.345,.113],[navy,.18,.123]],round?32:contour.length,
      ([,r,z],u,v,j)=>{
        const [x,y]=round?[u*.412,v*.412]:contour[j]
        return [-x*r,y*r,z]
      })
    rays(0,0,.122,.182,round?.182:.215,.038,(finish.points??4)*4,[edge,gold])
    oval(brass,0,0,.139,.085,.085,.038)
    oval(gold,0,0,.153,.073,.073,.046)
    oval(steel,0,0,.177,.052,.052,.03)
    for(let j=0;j<8;j++){
      const a=j*PI/4
      const [x,y]=round?[.412*sin(a),.412*cos(a)]:contour[Math.round(j*contour.length/8)]
      oval(gold,x*.94,y*.94,.054,.016,.016,.013,result,6)
    }
    // A padded grip and two metal keepers support the reverse face.
    oval(hide,0,0,-.09,.035,.19,.039)
    for(const s of [-1,1])oval(slate,0,s*.149,-.073,.06,.042,.042)
  }
  function gauntlet(){
    oval(shadow,0,0,0,.12,.112,.122)
    forge([
      [shadow,-.299,.105,.109],[steel,-.272,.11,.117],[brass,-.265,.115,.12],
      [gold,-.251,.116,.121],[edge,-.247,.117,.122],[slate,-.238,.109,.114],
      [steel,-.15,.131,.141,.021],[pale,-.101,.148,.154,.022],
      [slate,-.088,.152,.159,.024],[gold,-.075,.154,.16,.024],
      [edge,-.059,.154,.16,.024],[steel,-.053,.147,.153,.022],[shadow,-.019,.116,.122]
    ])
    rays(0,-.157,.145,.032,.044,.017)
    oval(shadow,0,-.354,0,.108,.09,.11)
    forge([[slate,-.364,.119,.117,.011],[pale,-.318,.119,.124],[steel,-.29,.103,.111]],12)
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.052
      oval(steel,x,-.386,.054,.029,.053,.056,result,8)
      oval(slate,x,-.422,.012,.028,.029,.06,result,8)
      oval(pale,x,-.361,.088,.027,.028,.028,result,7)
    }
    oval(steel,-.092,-.333,.083,.042,.065,.045).rotation.z=.46
  }
  function cuisse(){
    forge([[shadow,-.389,.126,.131],[slate,-.336,.144,.151],[steel,-.24,.156,.162],
      [pale,-.152,.16,.166],[slate,-.117,.159,.164],[gold,-.108,.158,.161],
      [edge,-.097,.156,.159],[shadow,-.09,.146,.151],[shadow,.014,.137,.137]])
    // A vaulted poleyn overlaps the shin guard at the knee hinge.
    rings(result,[[shadow,1,.084],[slate,.994,.118],[gold,.95,.132],
      [edge,.888,.143],[steel,.865,.144],[pale,.61,.183],[steel,.24,.202]],16,
      ([,r,z],u,v)=>[-.153*u*r,-.294+(.108+.011*v)*v*r,z-.048*abs(u)*r])
    rays(0,-.29,.204,.027,.035,.014)
  }
  function greave(){
    oval(shadow,0,0,0,.121,.101,.127)
    forge([[shadow,-shinLength-.027,.111,.124],[slate,-.312,.124,.139,-.021],
      [gold,-.303,.127,.14,-.023],[edge,-.29,.127,.141,-.025],
      [slate,-.283,.119,.136,-.025],[steel,-.198,.122,.142,0,0,.016],
      [pale,-.123,.14,.154,0,0,.02],[slate,-.087,.151,.16,.018],
      [gold,-.074,.155,.164,.018],[edge,-.064,.155,.164,.018],[shadow,-.026,.135,.14]])
    result.foot=new T.Group();result.foot.name='Sabatons'
    forge([[ink,-soleHeight,.146,.234,0,.075],[shadow,-.145,.155,.245,0,.076],
      [brass,-.134,.156,.245,0,.076],[gold,-.123,.156,.245,0,.076],
      [edge,-.117,.155,.244,0,.076],[slate,-.111,.154,.243,0,.076],
      [steel,-.074,.148,.225,0,.069],[pale,-.048,.138,.171,0,.035],
      [slate,-.029,.134,.149,0,.016],[steel,.025,.118,.132],[shadow,.048,.106,.119]],16,result.foot)
  }
  function codex(){
    // Page block, leather boards, raised spine and two clasps.
    function block(color,x,y,z,w,h,d){
      const geo=new T.BoxGeometry(w,h,d)
      const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color}))
      mesh.position.set(x,y,z)
      result.add(mesh)
    }
    block(0xf1dcac,0,0,.018,.384,.53,.11)
    for(const z of [-.055,.091])block(slate,0,0,z,.431,.57,.037)
    block(hide,-.203,0,.017,.063,.57,.177)
    for(const y of [-.19,.19]){
      block(gold,-.203,y,.017,.081,.032,.197)
      block(edge,.174,y,.04,.081,.041,.175)
    }
    // The cover remains visible from behind the off hand.
    block(gold,-.195,0,-.082,.041,.49,.018)
    block(steel,0,0,-.081,.255,.344,.018)
    rays(0,0,.112,.125,.166,.035,(finish.points??3)*4)
    rays(0,0,-.092,.107,.149,-.014,(finish.points??3)*4)
  }
  if(finish.veteran&&['gloves','legs','boots'].includes(shape)){
    const y=shape==='legs'?-.157:-.112
    forge([[shadow,y,.159,.161],[gold,y+.008,.162,.169],[edge,y+.021,.16,.166],[steel,y+.041,.152,.157]])
  }
  switch(shape){
    case 'scroll':codex();break
    case 'helm':case 'fullHelm':case 'medHelm':helmet();break
    case 'shield':case 'squareShield':case 'roundShield':shield();break
    case 'gloves':gauntlet();break
    case 'legs':cuisse();break
    case 'boots':greave();break
    default:throw new Error('Unsupported Basalt fitting '+shape)
  }
  combineKit(result.foot?[result,result.foot]:[result])
  source.dispose()
  return result
}
