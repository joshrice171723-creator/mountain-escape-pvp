import * as T from 'three'
import {armorFinish} from './armor-finish.js'
import {combineKit} from './combine-kit.js'

// Joint-local forgings for the ordinary trial rig. No fitted Studio mesh is used.
export function makeBasaltKit(palette,shape,finish={}){
  const armor=new T.Group(),shoulders=[new T.Group(),new T.Group()]
  const [shadow,slate,steel,pale]=palette||[0x303b52,0x52678b,0x9bb1d2,0xd8e6ff]
  const gold=finish.trim??0xe3a049,edge=finish.edge??0xffda82,brass=0x92522e,hide=0x683724,welt=0x412323
  const navy=shadow,blue=slate
  const {sin,cos,PI,abs}=Math
  const mat=new T.MeshBasicMaterial()
  function solid(parent,points,indices,colors){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors.flat(),3))
    geo.setIndex(indices);geo.computeVertexNormals()
    parent.add(new T.Mesh(geo,mat))
  }
  // Roll each rim into the profile itself. A shared ring prevents cracks between finishes.
  function forge(parent,rows,n=20,side=0){
    const points=[],indices=[],colors=[]
    for(const [y,w,d,c,dip=0,offset=0,tilt=0] of rows){
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,u=sin(a),v=cos(a),crest=1-abs(u)
        const pleat=shape==='robe'&&!side?.019*cos(12*a)*Math.max(.12,1-y):0
        const keel=side||shape==='robe'||shape==='hide'?0:.047*Math.max(0,1-abs(u)*2.1)*Math.max(0,v)
        points.push([(offset+w*u)*(side||1),y-dip*crest-tilt*u,(d+pleat)*v+keel])
        const gloss=.72+.2*abs(v)+.36*Math.pow(.5+.5*cos(5*a+.66),4)
        colors.push(new T.Color(c).multiplyScalar(gloss).toArray())
        const i=points.length-1,k=i-j+(j+1)%n
        if(i>=n)indices.push(i-n,k-n,i,i,k-n,k)
      }
    }
    const top=points.length-n
    for(let i=1;i<n-1;i++)indices.push(0,i+1,i,top,top+i,top+i+1)
    if(side<0)indices.reverse()
    solid(parent,points,indices,colors)
  }
  function panel(parent,rim,center,tones){
    const pts=[],faces=[],colors=[]
    for(let j=0;j<rim.length;j++){
      const i=pts.length
      pts.push(rim[j],rim[(j+1)%rim.length],center);faces.push(i,i+1,i+2)
      const rgb=new T.Color(tones[j%tones.length]).toArray()
      colors.push(rgb,rgb,rgb)
    }
    solid(parent,pts,faces,colors)
  }
  function stud(p,x,y,z,w,h){
    panel(p,[[x,y+h,z],[x-w,y,z],[x,y-h,z],[x+w,y,z]],[x,y,z+w*.61],[edge,gold,brass,gold])
  }
  function bar(p,x,y,z,w,h,d,c){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}))
    mesh.position.set(x,y,z);p.add(mesh)
  }
  // Stagger the links around the entire shirt, including the back.
  // A dark backing closes the gaps between the silver arcs.
  function mail(parent,rows,n){
    const pts=[],faces=[],colors=[]
    const row=(i,t,y,r,dy=0)=>{
      const [,w,d]=rows[i],a=t*2*PI/n
      return [w*r*sin(a),y+dy,d*r*cos(a)]
    }
    for(let i=0;i<rows.length-1;i++){
      const y=rows[i][0],h=rows[i+1][0]-y
      for(let j=0;j<n;j++){
        const x=j+.5*(i%2)
        for(let k=0;k<3;k++){
          const u=x+.5*k,b=pts.length
          const v=k===1?.02:.72
          for(const [rise,tone] of [[v,k===0?slate:steel],[v+.24,k===0?steel:pale]]){
            const a=row(i,u,y,1.018),c=row(i+1,u,y+h,1.018)
            pts.push(a.map((v,m)=>v+(c[m]-v)*rise))
            colors.push(new T.Color(tone).toArray())
          }
          if(k)faces.push(b-2,b,b-1,b-1,b,b+1)
        }
      }
    }
    solid(parent,pts,faces,colors)
  }
  const soft=shape==='robe'||shape==='hide'
  const straps=()=>{
    for(const sign of [-1,1]){
      const strap=[[.287,.716,.169],[.247,.604,.237],[.207,.486,.26],[.152,.343,.263],[.123,.21,.245],[.116,.118,.239]]
      for(let i=1;i<strap.length;i++){
        const [x,y,z]=strap[i-1],[u,v,w]=strap[i],width=soft?.026:.031
        const strip=(offset,d,c)=>panel(armor,[[sign*(x-width),y,z+offset],[sign*(x+width),y,z+offset],
          [sign*(u+width),v,w+offset],[sign*(u-width),v,w+offset]],
          [sign*(x+u)/2,(y+v)/2,(z+w)/2+offset+d],[c])
        strip(.012,.009,shape==='robe'?gold:hide)
        if(i===2||i===4)stud(armor,sign*u,v,w+.032,.015,.017)
      }
      bar(armor,sign*.174,.392,.29,.088,.018,.023,edge)
    }
  }
  if(soft){
    // A fitted hide vest ends at the belt. Cloth hangs below it in pleats.
    forge(armor,[[shape==='robe'?-.235:-.092,.383,.273,shadow],[-.065,.37,.266,slate],
      [.07,.312,.232,steel],[.22,.312,.222,slate],[.43,.365,.264,steel],
      [.57,.378,.261,steel],[.679,.329,.223,slate],[.76,.211,.195,shadow]],36)
    forge(armor,[[.665,.332,.224,shadow,.08],[.693,.342,.231,steel,.085],
      [.718,.329,.229,gold,.083],[.742,.286,.207,slate,.056],[.838,.207,.19,steel]],24)
    if(shape==='hide')straps()
    else for(const sign of [-1,1]){
      for(let i=0;i<4;i++){
        const x=sign*(.035+i*.073),u=x*1.22
        panel(armor,[[x-.034,.093,.231],[x+.034,.093,.231],[u+.038,-.239,.28-.041*i],
          [u-.038,-.239,.28-.041*i]],[u,-.159,.313-.036*i],[steel,slate,steel,pale])
      }
      const side=sign*.265
      panel(armor,[[side,.673,.218],[side*.75,.69,.262],[0,.337,.304],[0,.271,.299]],
        [side*.51,.505,.318],[pale,slate,gold,steel])
    }
    for(let i=0;i<4;i++)bar(armor,0,.24+i*.086,.27,.077,.012,.024,shape==='hide'?welt:edge)
  }else if(shape==='chain'){
    const rows=Array.from({length:14},(_,i)=>{
      const y=-.078+i*.062, t=Math.max(0,1-abs(y-.493)*3.6)
      return [y,.308+.081*t+.079*Math.max(0,1-i/3),.222+.082*t+.04*Math.max(0,1-i/3)]
    })
    // Use elliptical sections without a breastplate keel under the links.
    forge(armor,rows.map(([y,w,d])=>[y,w,d,shadow]),24,1)
    mail(armor,rows,24)
    forge(armor,[[-.09,.39,.268,welt],[-.063,.392,.27,brass],[-.051,.39,.269,gold]],24,1)
    forge(armor,[[.668,.333,.249,hide],[.704,.34,.248,brass],[.72,.334,.246,gold],[.80,.214,.192,welt],[.84,.21,.19,hide]],16,1)
  }else{
  // Flared fauld, fitted waist, breastplate and raised neck guard.
  forge(armor,[
    [-.084,.367,.232,brass,.033],[-.072,.38,.238,gold,.033],[-.054,.38,.238,edge,.033],
    [-.048,.376,.236,slate,.033],[.07,.304,.201,steel,.015],[.16,.284,.199,slate],
    [.311,.308,.212,steel,.035],[.367,.32,.223,pale,.044],[.393,.322,.221,shadow,.047]
  ])
  forge(armor,[
    [.35,.316,.233,shadow,.104],[.365,.331,.245,slate,.106],[.378,.335,.246,pale,.105],
    [.387,.334,.246,steel,.101],[.482,.373,.265,steel,.073],[.572,.388,.266,pale,.042],
    [.645,.355,.235,steel,.018],[.697,.284,.193,slate],[.737,.19,.155,shadow]
  ])
  forge(armor,[
    [.69,.29,.233,brass,.074],[.701,.297,.237,gold,.074],[.711,.298,.236,edge,.074],
    [.718,.292,.226,slate,.074],[.768,.219,.201,pale,.047],[.845,.205,.189,slate,.022],
    [.85,.208,.192,gold,.022],[.866,.208,.192,edge,.022]
  ])
  if(shape==='armor'&&/ mail$/.test(finish.familyName??'')){
    for(let i=0;i<5;i++){
      const y=.224+i*.074,w=.309+.018*i,d=.24+.008*i
      forge(armor,[[y,w,d,shadow,.052],[y+.013,w+.006,d+.006,pale,.052],
        [y+.057,w,d,steel,.052],[y+.087,w-.008,d-.008,slate,.052]],18)
    }
  }
  if(shape==='plate'){
    for(let j=0;j<2;j++){
      const y=.188+.08*j,w=.305+j*.01
      forge(armor,[[y,w,.222,brass,.034],[y+.014,w,.227,edge,.034],[y+.024,w,.224,steel,.034],[y+.078,w-.006,.218,slate,.034]])
    }
  }
  if(['iron','steel','blacksteel'].includes(finish.family))straps()
  if(shape==='armor'&&/ mail$/.test(finish.familyName??'')){
    const rows=Array.from({length:9},(_,i)=>[.144+i*.066,.319+.063*Math.sin(i*.314),.276+.045*Math.sin(i*.314)])
    mail(armor,rows,18)
  }
  // Heraldic strip follows the breastplate keel with a narrow gilt border.
  const rows=[[-.137,.102,.284],[-.061,.108,.293],[.082,.103,.261],[.191,.105,.259],
    [.277,.108,.302],[.425,.123,.323],[.541,.128,.325],[.584,.126,.314],[.62,.12,.289]]
  for(const side of [-1,1]){
    const pts=[],f=[],colors=[]
    for(const [i,[y,w,z]] of rows.entries()){
      const lift=i===0?.044:i>=7?.043:0
      for(const [k,t] of [0,.9,.91,.97,1].entries()){
        const j=pts.length
        pts.push([side*w*t,y+lift*t,z-.038*t])
        colors.push(new T.Color([blue,navy,brass,edge,gold][k]).toArray())
        if(k&&i)f.push(j-6,j-5,j,j-6,j,j-1)
      }
    }
    if(side<0)f.reverse()
    solid(armor,pts,f,colors)
  }
  // Small compass rose, with the rays embossed into the blue field.
  const rays=Array.from({length:(finish.points??4)*4},(_,i)=>{
    const r=i%2?.035:i%4?.072:.099
    const angle=i*PI/(2*(finish.points??4)),x=r*sin(angle)
    return [x,.505+r*cos(angle),.327-.28*abs(x)]
  })
  panel(armor,rays,[0,.505,.356],[edge,gold])
  panel(armor,rays,[0,.505,.3],[brass])
  stud(armor,0,.505,.344,.037,.045)
  for(const side of [-1,1]){
    if(finish.family==='mithril'||finish.specialist){
      const count=finish.veteran?4:finish.family==='mithril'?3:2
      for(let j=0;j<count;j++){
        const x=.136+.041*j
        panel(armor,[[side*x,.31,.258],[side*(x+.027),.475,.283-j*.008],
          [side*(x+.075),.636,.216-j*.01],[side*(x-.008),.49,.284-j*.008]],
          [side*(x+.019),.479,.305-j*.009],[slate,pale,finish.veteran?edge:steel,shadow])
      }
    }
    if(finish.family==='runic'||finish.family==='obsidian'){
      const chip=finish.family==='obsidian'
      for(let j=0;j<3;j++){
        const y=.353+j*.093,x=.139+.022*j
        panel(armor,[[side*x,y,.287],[side*(x+.122),y+.052,.235],
          [side*(x+.108),y+.078,.246],[side*x,y+.024,.29]],
          [side*(x+.051),y+.036,chip?.324:.284],chip?[shadow,steel,gold,slate]:[gold,edge])
      }
    }
  }
  if(finish.family==='adamant'||finish.veteran)for(const y of [.388,.48,.57]){
    forge(armor,[[y,.37,.274,shadow,.052],[y+.017,.382,.28,gold,.052],
      [y+.029,.379,.279,pale,.052],[y+.054,.369,.266,steel,.052]],18)
  }
  }
  forge(armor,[[.037,.323,.224,welt],[.048,.328,.226,hide],[.119,.315,.22,hide],[.131,.31,.213,welt]])
  bar(armor,0,.085,.295,.186,.105,.046,welt)
  for(const s of [-1,1]){
    bar(armor,s*.077,.085,.324,.021,.119,.025,gold)
    bar(armor,0,.085+s*.05,.324,.143,.019,.025,s>0?edge:gold)
    stud(armor,s*.131,.085,.251,.019,.021)
  }
  bar(armor,-.047,.085,.33,.067,.013,.017,edge)
  for(const [i,p] of shoulders.entries()){
    const s=i?1:-1
    if(soft){
      forge(p,[[-.201,.132,.163,shadow,0,.035,.025],[-.183,.144,.167,gold,0,.033,.024],
        [-.153,.14,.165,slate,0,.026,.021],[-.08,.161,.179,steel,0,.017,.012],
        [.008,.181,.19,steel],[.078,.14,.151,slate],[.126,.057,.072,shadow]],16,s)
      if(shape==='hide')stud(p,0,-.057,.205,.02,.022)
      continue
    }
    if(shape==='chain'){
      const rings=[[-.227,.129,.141],[-.169,.143,.158],[-.107,.166,.181],[-.047,.179,.191],[.014,.184,.198]]
      forge(p,rings.map(([y,w,d])=>[y,w,d,shadow]),14,1)
      mail(p,rings,14)
      forge(p,[[-.236,.133,.148,welt],[-.222,.138,.151,brass],[-.209,.134,.148,hide]],14,s)
      forge(p,[[.002,.186,.202,welt,0,0,.04],[.022,.193,.21,gold,0,0,.04],[.044,.184,.203,hide,0,0,.04],[.106,.136,.151,hide,0,-.02,.03],[.133,.071,.078,welt]],10,s)
      stud(p,0,.052,.201,.026,.029)
      continue
    }
    // Two nested lames. The lower one tucks under the bell even at full arm lift.
    forge(p,[
      [-.181,.18,.182,shadow,.018,.036,.031],[-.174,.19,.193,brass,.018,.036,.032],
      [-.158,.193,.196,gold,.018,.036,.032],[-.151,.191,.195,edge,.018,.036,.032],
      [-.141,.184,.19,slate,.018,.036,.032],[-.057,.161,.177,steel,.009,.021,.023],
      [.036,.129,.14,shadow,0,0,.021]
    ],16,s)
    forge(p,[
      [-.051,.212,.221,shadow,.028,.021,.045],[-.04,.224,.233,brass,.028,.021,.045],
      [-.021,.226,.237,gold,.028,.021,.045],[-.011,.225,.237,edge,.028,.021,.045],
      [-.003,.218,.231,slate,.027,.021,.045],[.078,.195,.201,steel,.014,.006,.042],
      [.13,.146,.165,pale,.007,-.012,.031],[.172,.085,.107,steel,0,-.032,.017],
      [.18,.043,.048,slate,0,-.038,.007]
    ],16,s)
    if(finish.specialist){
      // Rank bars follow the back of the shoulder and remain visible beside a cape.
      for(let rank=0;rank<(finish.veteran?2:1);rank++){
        const y=.048-rank*.092,z=rank?-.236:-.224
        panel(p,[[s*.135,y+.038,z+.04],[0,y-.006,z],[-s*.135,y+.038,z+.04],
          [-s*.124,y-.001,z+.031],[0,y-.057,z-.004],[s*.124,y-.001,z+.031]],
          [0,y-.028,z-.022],[gold,edge,brass,edge,gold,brass])
      }
    }
    stud(p,-s*.049,.044,.197,.038,.045)
  }
  combineKit([armor,...shoulders])
  // Tuck the collar under the chin and flare the fauld over the moving thighs.
  const geometry=armor.children[0].geometry,pos=geometry.attributes.position
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),flare=T.MathUtils.smoothstep(-y,-.065,.105)
    pos.setXYZ(i,pos.getX(i)*(1+.075*flare),y-.112*T.MathUtils.smoothstep(y,.69,.88)+.052*flare,pos.getZ(i)*(1+.14*flare))
  }
  for(const g of [armor,...shoulders])facetMetal(g.children[0].geometry)
  mat.dispose()
  return {armor,shoulders}
}

// Share the forged vertex data by dye. Bake it into the ordinary character draw.
const forged=new Map()
export function regularChest(item){
  if(!item||item.slot!=='armor')return
  const finish=armorFinish(item)
  if(!forged.has(finish.key)){
    const kit=makeBasaltKit(finish.palette,finish.shape,finish)
    const parts=[kit.armor,...kit.shoulders].map(group=>{
      const mesh=group.children[0],a=mesh.geometry.attributes
      const part={p:a.position.array,c:a.color.array,normals:a.normal.array,indices:Array.from({length:a.position.count},(_,i)=>i),gear:true}
      mesh.geometry.dispose()
      return part
    })
    kit.armor.children[0].material.dispose()
    forged.set(finish.key,parts)
  }
  return forged.get(finish.key)
}

// Merged kits have three independent vertices per face. Keep some soft edge light.
export function facetMetal(geometry){
  const n=geometry.attributes.normal,old=n.array.slice()
  geometry.computeVertexNormals()
  const face=new T.Vector3(),smooth=new T.Vector3()
  for(let i=0;i<n.count;i++){
    smooth.fromArray(old,i*3)
    face.fromBufferAttribute(n,i)
    if(face.dot(smooth)<0)face.negate()
    smooth.lerp(face,.63).normalize().toArray(n.array,i*3)
  }
}
