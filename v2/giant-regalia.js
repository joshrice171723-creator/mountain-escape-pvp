import {BoxGeometry,BufferAttribute,Color,ConeGeometry,DodecahedronGeometry,Euler,OctahedronGeometry,Vector3} from 'three'

// Bake accessories into the existing indexed skin. The bind pose dimensions
// below are in the imported giant's one-unit space, before actor scaling.
const slab=new BoxGeometry().toNonIndexed()
const plate=new DodecahedronGeometry(.5)
const talon=new ConeGeometry(.5,1,6).toNonIndexed()
const facet=new OctahedronGeometry(.5)
const styles={
  pine:['antler',0x1a493f,0xc2ce87,0x8c582f],
  clay:['forge',0x581f29,0xe9a470,0x293949],
  scrub:['sun',0x274670,0xffd466,0x9e521f],
  moor:['raven',0x362054,0xbb91ef,0x52617c],
  fire:['vent',0x292334,0xff7327,0x4d485a],
  frost:['glacier',0x224271,0x98e2ff,0x35516d]
}
const titles={
  'The Ice Mason':'glacier','Basalt Knuckle':'forge','The Thunder Shepherd':'storm',
  'The Thunder Shepherd Guard':'storm','Grave Lantern':'lantern',Whiteout:'raven',
  'Ice Giant':'icicle','Ice Giant Captain':'icicle'
}
export function dressGiant(geometry,a,key){
  const [regional,coat,edge,steel]=styles[a.biome]??styles.scrub
  const shape=titles[a.name]??regional
  const silver=a.eliteTier==='Silver',gold=a.eliteTier==='Gold',high=silver||gold
  const trim=gold?0xffbc38:silver?0xd4efff:edge,shadow=0x211e2b
  const frost=key==='frostgiant',guard=a.name.endsWith(' Guard'),v=new Vector3(),n=new Vector3()
  const extra={position:[],normal:[],skinIndex:[],skinWeight:[],color:[],uv:[]}
  function add(bone,model,hex,x,y,z,w,h,d,rx=0,rz=0,ry=0){
    const rot=new Euler(rx,ry,rz),{position,normal}=model.attributes,rgb=new Color(hex)
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).multiply({x:w,y:h,z:d}).applyEuler(rot)
      n.fromBufferAttribute(normal,i).divide({x:w,y:h,z:d}).normalize().applyEuler(rot)
      extra.position.push(x+v.x,y+v.y,z+v.z)
      extra.normal.push(n.x,n.y,n.z)
      const value=.83+.26*v.y/Math.max(h,w,d)
      extra.color.push(rgb.r*value,rgb.g*value,rgb.b*value)
      extra.skinIndex.push(bone,0,0,0)
      extra.skinWeight.push(1,0,0,0)
      // The frost atlas has a white margin here. Solid dyes can share its sampler.
      extra.uv.push(.3203,.0703)
    }
  }
  // Keep ornament vertices on their source skin so the whole rank insignia
  // follows the shoulder, skull or spinal crest with no added draw calls.
  if(['boneguard','thornarcher','cryptmage'].includes(key)){
    const bone=key==='boneguard',bow=key==='thornarcher'
    const enamel=gold?0x701835:silver?0x173960:coat
    const metal=high?trim:bone?0xdba664:bow?0xbfc876:0xb682de
    for(const s of [-1,1]){
      const x=s*.156
      add(1,plate,shadow,x,.595,-.012,.175,.119,.234,0,s*.27)
      add(1,plate,metal,x,.611,-.012,.17,.103,.226,0,s*.27)
      add(1,plate,enamel,x,.628,-.012,.156,.09,.215,0,s*.27)
      if(high){
        for(let k=0;k<(gold?3:2);k++){
          const h=.204-.042*k
          add(1,bow?facet:talon,metal,s*(.182+.032*k),.675-.021*k,-.055,.058,h,.074,-.38,-s*(.51+.21*k))
        }
        add(1,facet,metal,s*.123,.854,-.017,.075,.243,.107,-.35,-s*.36)
        add(1,facet,enamel,s*.126,.853,.008,.045,.184,.091,-.35,-s*.36)
      }
      if(bow)for(let k=0;k<3;k++)add(0,facet,metal,s*(.075+.032*k),.59+.029*k,-.162,.047,.239,.047,-.38,-s*.33)
      if(bone&&high)add(1,slab,enamel,s*.105,.519,-.161,.144,.316,.033,.3,s*.16)
    }
    // These silhouettes follow the same skin as the original mask and collar.
    if(bow&&a.name.startsWith('Briar Archer')){
      for(const s of [-1,1]){
        const x=s*(guard?.167:.106)
        if(guard){
          add(1,slab,0x1a4940,x,.701,-.084,.113,.235,.135,-.22,-s*.48)
          add(1,facet,0xe6c182,x,.741,-.012,.099,.196,.071,-.19,-s*.48)
        }else{
          for(let k=0;k<3;k++){
            const angle=s*(.27+k*.317)
            add(1,talon,k===1?0xd79442:0xabc074,x+s*.041*k,.906-.032*k,-.069,.076,.229-.032*k,.084,-.47,-angle)
          }
        }
      }
      add(1,facet,guard?0x9af0be:0xfca945,0,.86,.151,.091,.152,.047)
    }
    if(bone&&a.name.startsWith('The Bell Archer')){
      if(guard){
        for(const s of [-1,1]){
          add(1,plate,0x5a3024,s*.133,.781,.023,.143,.194,.184)
          add(1,slab,0xffcd79,s*.147,.791,.101,.067,.143,.039,-.15,-s*.21)
        }
      }else{
        // A flared bronze bell and suspended striker sit above the helmet.
        add(1,plate,0xd38a37,0,.956,-.031,.166,.191,.161)
        add(1,plate,0xffdc82,0,.908,-.039,.231,.056,.226)
        add(1,facet,0xf78d2e,0,.859,.103,.085,.123,.073)
      }
    }
    if(bone){
      add(1,facet,metal,0,.568,.152,.104,.134,.064)
      add(1,facet,enamel,0,.571,.18,.058,.089,.037)
    }
  }else if(key==='titan'){
    const hot=a.name==='Skyhold Warden'?0x62eaff:0xff8439
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const x=s*(.112+.052*j),y=.895-.033*j
      add(0,facet,0x312e43,x,y,-.078,.139,.29,.164,-.54,-s*(.4+.17*j))
      add(0,facet,hot,x,y+.024,-.041,.083,.257,.12,-.54,-s*(.4+.17*j))
    }
  }else if(['dragon','hydra','twin','baby'].includes(key)){
    const scale=key==='hydra'?0xd493ff:key==='twin'?0xbcf8ff:key==='baby'?0xffb44d:0xff784a
    const spines=key==='hydra'?[[1,0],[7,-.235],[8,.235]]:key==='twin'?[[7,-.17],[8,.17]]:[[1,0]]
    for(const [joint,x] of spines)for(let i=0;i<5;i++){
      const t=i/4,y=.497+.28*t,z=-.046+.061*t
      add(joint,facet,0x251d39,x*(.51+.49*t),y,z,.116,.131,.183,.84)
      add(joint,facet,scale,x*(.51+.49*t),y+.018,z-.028,.076,.137,.159,.84)
    }
  }else{
  // Heavy mantle, bound front panel and shoulder relief share the torso pivot.
  add(0,plate,coat,0,.562,-.196,.483,.456,.156)
  add(0,facet,edge,0,.584,-.261,.184,.283,.038)
  add(0,facet,coat,0,.58,-.271,.099,.171,.034)
  add(0,plate,coat,0,.429,.132,.287,.338,.111,.109)
  add(0,facet,trim,0,.452,.194,.131,.166,.026)
  add(0,facet,shadow,0,.458,.204,.069,.097,.021)
  if(guard){
    add(0,slab,shadow,0,.557,.177,.237,.228,.071,-.134)
    add(0,facet,trim,0,.586,.221,.196,.271,.068)
    add(0,facet,coat,0,.59,.253,.11,.147,.032)
    add(1,plate,steel,0,.903,-.053,.392,.169,.291)
    add(1,slab,trim,0,.901,.074,.282,.041,.039)
  }
  for(const side of [-1,1]){
    const arm=side<0?2:3,z=frost?(side<0?-.108:.032):side<0?.021:-.113
    add(0,slab,steel,side*.106,.582,.137,.066,.359,.044,-.054,-side*.5)
    add(0,slab,trim,side*.126,.608,.161,.041,.264,.019,-.054,-side*.5)
    add(arm,plate,shadow,side*.282,.684,z,.314,.199,.32)
    add(arm,plate,coat,side*.28,.723,z,.317,.18,.318)
    add(arm,plate,trim,side*.288,.71,z+.019,.32,.069,.332)
    if(guard){
      add(arm,slab,coat,side*.283,.741,z+.027,.221,.107,.276,-.092,-side*.24)
      add(arm,slab,trim,side*.283,.761,z+.026,.236,.025,.285,-.092,-side*.24)
    }else if(shape==='antler'||shape==='glacier'||shape==='icicle'){
      for(let i=0;i<(shape==='glacier'?3:2);i++){
        const w=shape==='antler'?.066:.1
        add(arm,shape==='antler'?talon:facet,i%2?edge:trim,side*(.248+i*.057),.836-i*.026,z-.009,w,.272-i*.024,w,-.316,-side*(.28+i*.245))
      }
    }else if(shape==='forge'||shape==='vent'){
      for(let i=0;i<2;i++){
        add(arm,slab,steel,side*(.289+i*.028),.762-i*.063,z,.209,.082,.273,-.034,-side*.144)
        add(arm,slab,edge,side*(.292+i*.028),.757-i*.063,z+.139,.158,.025,.017,0,-side*.144)
      }
      if(shape==='vent')add(arm,talon,shadow,side*.306,.845,z,.129,.225,.141,-.24,-side*.397)
    }else if(shape==='raven'||shape==='lantern'){
      for(let i=0;i<4;i++)add(arm,facet,i%2?coat:edge,side*(.258+i*.036),.744-.028*i,z-.009*i,.103,.307-i*.018,.102,-.691,-side*.615)
      if(shape==='lantern')add(arm,facet,0xffd865,side*.304,.628,z+.158,.116,.156,.084)
    }else{
      add(arm,plate,trim,side*.302,.742,z+.058,.227,.2,.187)
      add(arm,plate,coat,side*.317,.747,z+.097,.153,.147,.159)
      if(shape==='storm')add(arm,talon,edge,side*.293,.839,z,.119,.267,.126,-.61,-side*.424)
    }
    if(frost&&high){
      for(let i=0;i<(gold?3:2);i++){
        const x=side*(.207+i*.079)
        add(arm,facet,0x162858,x,.834-i*.057,-.074,.138,.367,.184,-.47,-side*.58)
        add(arm,facet,trim,x,.866-i*.057,-.044,.092,.386,.114,-.47,-side*.58)
      }
      add(arm,plate,steel,side*.277,.69,z+.073,.293,.199,.305)
      add(arm,facet,trim,side*.278,.736,z+.163,.198,.242,.163)
      add(arm,facet,coat,side*.279,.732,z+.223,.122,.142,.062)
    }
    if(high){
      add(1,facet,trim,side*.143,.912,-.074,.087,.255,.108,-.147,-side*.287)
      if(gold)add(1,facet,trim,side*.197,.904,-.098,.078,.179,.094,-.128,-side*.719)
    }
  }
  if(!frost){
    // The right hand swings a different head on the same haft and contact path.
    if(shape==='antler'){
      add(3,facet,0xaac5c7,.305,.122,.232,.246,.193,.197,.267)
      add(3,slab,steel,.305,.126,.22,.046,.22,.146,.235)
    }else if(shape==='forge'||shape==='vent'){
      add(3,slab,steel,.306,.117,.229,.202,.168,.189,.124)
      for(const s of [-1,1])add(3,slab,trim,.305+s*.08,.12,.232,.027,.179,.202,.124)
      add(3,facet,edge,.305,.102,.325,.08,.117,.024,.124)
      // Iron cheeks and a hot central wedge define both sides of the mallet.
      for(const s of [-1,1]){
        add(3,slab,shadow,.305+s*.102,.119,.211,.044,.191,.248,.094)
        add(3,facet,trim,.305+s*.129,.128,.221,.032,.132,.148,.095)
        add(3,slab,steel,.305,.119,.218+s*.115,.257,.197,.047,.094)
      }
      add(3,slab,shadow,.305,.122,.357,.188,.141,.013,.094)
      add(3,facet,edge,.305,.122,.372,.118,.117,.036,.094)
    }else if(shape==='sun'){
      add(3,plate,steel,.305,.124,.216,.228,.213,.217)
      add(3,plate,trim,.305,.124,.247,.16,.145,.19)
    }else{
      add(3,facet,steel,.305,.129,.226,.237,.243,.222)
      for(const s of [-1,1])add(3,facet,trim,.305+s*.069,.142,.238,.079,.202,.166,.188,s*.287)
    }
  }
  }
  const start=geometry.attributes.position.count
  for(const [name,attr] of Object.entries(geometry.attributes)){
    const values=extra[name],len=attr.count*attr.itemSize,buffer=new attr.array.constructor(len+values.length)
    if(attr.isInterleavedBufferAttribute){
      for(let i=0;i<attr.count;i++)for(let j=0;j<attr.itemSize;j++)
        buffer[i*attr.itemSize+j]=attr.array[i*attr.data.stride+attr.offset+j]
    }else buffer.set(attr.array)
    buffer.set(values,len)
    geometry.setAttribute(name,new BufferAttribute(buffer,attr.itemSize,attr.normalized))
  }
  const indices=Array.from(geometry.index.array)
  for(let i=0;i<extra.position.length/3;i++)indices.push(start+i)
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
}
