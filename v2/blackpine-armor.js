// Blackpine armour dies. +Z faces the enemy. Coordinates are in joint space.
// Each articulated piece shares a single flat-shaded, vertex-coloured mesh.
import * as T from 'three'

const pale=0xe6efff,edge=0xb4c6dd,steel=0x8594aa,shade=0x52617b,iron=0x303849,black=0x11141f
const honey=0xffdf8c,gold=0xffb94e,ochre=0xaa5f24,blue=0x1654b3,navy=0x102b6d,azure=0x3072d4
const hide=0x543224,wax=0x815039,wine=0x741b2b,red=0xd92734,fire=0xff463e
const tau=Math.PI*2
const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,
  roughness:.52,metalness:.09})
const assets=new Map()

function forge(draw,boss){
  const vertices=[],colors=[]
  const tint=new T.Color()
  function tri(a,b,c,color,light=1){
    vertices.push(...a,...b,...c)
    tint.setHex(color).multiplyScalar(light)
    for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)
  }
  function quad(a,b,c,d,color,light=1){
    tri(a,b,c,color,light)
    tri(a,c,d,color,light)
  }
  function join(a,b,color,closed=true){
    for(let i=0;i<a.length-(closed?0:1);i++){
      const n=(i+1)%a.length
      quad(a[i],a[n],b[n],b[i],Array.isArray(color)?color[i%color.length]:color)
    }
  }
  function cap(r,c){
    for(let i=2;i<r.length;i++)tri(r[0],r[i-1],r[i],c)
  }
  function ring(n,fn){
    return Array.from({length:n},(_,i)=>fn(Math.sin(tau*i/n),Math.cos(tau*i/n),i))
  }
  // Closed elliptical sections. The colour on a row belongs to its lower face.
  function loft(n,rows){
    let last
    for(const [y,w,d,c,z=0,x=0] of rows){
      const r=ring(n,(u,v)=>[x+w*u,y,z+d*v])
      if(last)join(last,r,c)
      else cap(r,c)
      last=r
    }
    const c=rows.at(-1)[3]
    cap(last,Array.isArray(c)?c[0]:c)
  }
  function rod(a,b,r,color,s=r,n=8){
    const e=new T.Vector3().fromArray(a),axis=new T.Vector3().fromArray(b).sub(e).normalize()
    const u=new T.Vector3(0,Math.abs(axis.y)<.94?1:0,Math.abs(axis.y)<.94?0:1).cross(axis).normalize()
    const v=new T.Vector3().crossVectors(axis,u)
    const row=(p,w)=>ring(n,(x,z)=>p.map((k,j)=>k+w*(x*u.getComponent(j)+z*v.getComponent(j))))
    const start=row(a,r),end=row(b,s)
    join(start,end,color)
    cap(start,color);cap(end,color)
  }
  function stud(x,y,z,r,c=gold){
    rod([x,y,z-r*.32],[x,y,z+r*.22],r,ochre)
    rod([x,y,z+r*.2],[x,y,z+r*.57],r,c,r*.72)
  }
  function ribbon(rows,color){
    for(let i=1;i<rows.length;i++)join(rows[i-1],rows[i],color,false)
  }
  draw({tri,quad,join,cap,ring,loft,rod,stud,ribbon},boss)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

function helm({loft,rod,join,quad,tri},boss){
  // The recessed black lining is visible through actual slots in the visor.
  loft(12,[[-.157,.158,.153,iron],[-.086,.183,.175,shade],[.099,.183,.182,steel],
    [.166,.166,.158,edge],[.218,.096,.103,pale],[.23,.049,.061,edge]])
  loft(12,[[-.115,.179,.184,iron,.022],[.09,.188,.193,black,.021]])
  // Six slotted breaths wrap onto the two cheek planes.
  const cheek=(f,t,s,offset=0)=>[s*.166*f,-.154+.046*f+t*(.184-.025*f),.267-.132*f+.016*t+offset]
  for(const s of [-1,1]){
    const cuts=[0,.148,.246,.434,.528,.707,.798,1]
    for(let j=0;j<cuts.length-1;j++){
      const a=cuts[j],b=cuts[j+1]
      const strip=(lo,hi,tint)=>quad(cheek(a,lo,s),cheek(b,lo,s),cheek(b,hi,s),cheek(a,hi,s),tint)
      const c=s===1?edge:steel
      if(j%2===0)strip(.08,.94,c)
      else{
        strip(.08,.205,c);strip(.795,.94,c)
        const window=d=>[cheek(a,.205,s,d),cheek(b,.205,s,d),cheek(b,.795,s,d),cheek(a,.795,s,d)]
        join(window(0),window(-.014),[edge,shade,iron,pale])
        const [q,w,e,r]=window(-.014)
        quad(q,w,e,r,black)
      }
      strip(0,.08,edge);strip(.94,1,pale)
    }
    const lip=t=>[s*.171*t,.034+.016*t,.259-.102*t]
    const brow=t=>[s*.177*t,.067+.033*t,.267-.112*t]
    quad(lip(0),lip(1),brow(1),brow(0),black)
    const ridge=[0,.143,.223],outer=[s*.176,.147,.104]
    quad(brow(0),brow(1),outer,ridge,s===1?pale:edge)
    tri(ridge,outer,[0,.222,.077],s>0?edge:steel)
    join([cheek(1,0,s),cheek(1,1,s)],[[s*.195,-.133,-.09],[s*.19,.075,-.078]],shade,false)
    // Flared nape and rotating brass hinge.
    rod([s*.146,.046,.013],[s*.199,.046,.013],.063,edge,.057)
    rod([s*.194,.046,.013],[s*.212,.046,.013],.035,boss?gold:steel,.027)
    rod([0,.133,.225],outer,.008,boss?honey:pale)
    if(boss){
      const fan=[[s*.179,.05,.012],[s*.265,.248,-.079],[s*.178,.139,-.075]]
      tri(...fan,gold)
      tri(fan[0],fan[1],[s*.278,.198,-.039],ochre)
    }
  }
  loft(12,[[-.18,.201,.18,iron,-.052],[-.159,.199,.18,boss?gold:edge,-.05],
    [-.094,.174,.161,steel,-.046]])
  loft(8,[[.212,.061,.067,ochre],[.251,.057,.061,gold],[.266,.037,.045,honey]])
}

function plume({ring,join,cap},boss){
  // Sweep elliptical bundles over the comb, then taper them down the nape.
  const rows=[[0,0,.028],[.061,.018,.078],[.136,-.012,.103],[.174,-.094,.115],
    [.169,-.187,.124],[.118,-.286,.115],[.017,-.34,.095],[-.096,-.369,.059],[-.19,-.393,.012]]
  let last
  for(let i=0;i<rows.length;i++){
    const [y,z,r]=rows[i],a=rows[Math.max(i-1,0)],b=rows[Math.min(rows.length-1,i+1)]
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    const row=ring(10,(u,v,j)=>[r*u*(boss?1.23:1),y-r*v*Math.sin(angle),z+r*v*Math.cos(angle)-(j%2)*r*.08])
    if(last)join(last,row,i<3?[fire,red,red,wine,red]:[fire,red,0xe61c2b,0xa8142a,wine,0x991529,0xb61723,red,fire,0xf72a39])
    else cap(row,red)
    last=row
  }
  cap(last,wine)
}

function cuirass({loft,join,quad,rod,stud,ribbon},boss){
  const cloth=boss?0x243784:blue
  loft(12,[[-.112,.249,.145,iron],[.021,.268,.175,shade],[.16,.226,.145,iron],
    [.383,.322,.197,cloth],[.534,.344,.185,cloth],[.598,.19,.153,navy]])
  // Overlapping gorget plates and a gilded V across the breast.
  loft(12,[[.52,.228,.204,iron],[.554,.234,.207,boss?gold:edge],
    [.61,.179,.158,steel],[.656,.15,.141,shade],[.686,.146,.14,iron]])
  for(const s of [-1,1]){
    const seam=[[0,.393,.21],[s*.189,.461,.192],[s*.278,.552,.139]]
    ribbon(seam.map(([x,y,z])=>[[x,y,z],[x,y+.048,z+.008]]),gold)
    ribbon([[s*.265,.556,.153],[s*.198,.349,.159],[s*.15,.129,.138]]
      .map(([x,y,z])=>[[x,y,z],[x+s*.032,y,z-.014]]),honey)
    rod([s*.24,.55,.107],[s*.299,.604,-.07],.031,ochre)
    stud(s*.232,.521,.168,.058,honey)
  }
  const cross=[[-.23,.536,.19],[-.108,.376,.224],[.056,.236,.19],[.197,.098,.113]]
  ribbon(cross.map(([x,y,z])=>[[x-.027,y-.023,z],[x+.027,y+.023,z]]),hide)
  for(const [x,y,z] of cross.slice(1,3))stud(x,y,z,.012)
  // Leather waist belt, articulated brass keeper and square buckle.
  loft(12,[[.032,.266,.187,iron],[.045,.275,.196,wax],[.135,.268,.194,hide],[.145,.26,.188,wax]])
  for(const s of [-1,1]){
    stud(s*.133,.095,.173,.013)
    rod([s*.065,.045,.202],[s*.065,.137,.202],.013,boss?honey:edge)
    rod([-.063,.091+s*.046,.202],[.063,.091+s*.046,.202],.013,gold)
    rod([s*.213,.04,.122],[s*.209,.14,.122],.015,ochre)
  }
  rod([0,.092,.21],[.072,.092,.21],.009,honey)
}

function tabard({join,tri},boss){
  const row=(y,w,z,drop)=>[-1,-.79,0,.79,1].map(k=>[k*w,y-drop*(1-Math.abs(k)),z+.027*(1-Math.abs(k))])
  const top=row(0,.146,.181,0),fold=row(-.2,.157,.223,.016)
  const seam=row(-.411,.142,.244,.079),hem=row(-.465,.158,.246,.085)
  const trim=[gold,blue,azure,honey]
  join(top,fold,trim,false)
  join(fold,seam,trim,false)
  join(seam,hem,gold,false)
  if(boss){
    tri([0,-.342,.28],[-.059,-.239,.268],[0,-.15,.253],gold)
    tri([0,-.342,.28],[.059,-.239,.268],[0,-.15,.253],honey)
  }
}

function cloak({join},boss){
  const folds=[-.99,-.83,-.68,-.4,-.18,0,.18,.4,.68,.83,.99]
  const row=(y,w,z,rag)=>folds.map((k,i)=>[w*k,y-rag*(i%3)*.039,
    z+.051*k*k-(i%2)*.052])
  const color=[wine,0xb41c2c,0xd32637,0xa11425,red,wine,0xe22e38,0xae162b,red,wine]
  const length=boss?1.129:.958
  const a=row(.034,.267,-.204,0),b=row(-.218,.307,-.23,0),
    c=row(-.62,.348,-.277,0),d=row(-length,.383,-.444,1),e=row(-length-.037,.385,-.449,1)
  join(a,b,color,false);join(b,c,color,false);join(c,d,color,false)
  join(d,e,boss?gold:wine,false)
}

function shoulder({loft,stud},boss){
  loft(10,[[-.164,.152,.179,iron],[-.139,.17,.211,gold],[-.091,.172,.213,honey],
    [.045,.139,.177,boss?0x284394:blue],[.098,.079,.111,azure],[.106,.064,.087,boss?gold:edge]])
  if(boss){
    loft(10,[[.046,.146,.178,ochre],[.08,.137,.171,gold],[.143,.078,.114,pale]])
    stud(0,-.03,.2,.029)
  }
}
function upperArm({loft}){
  loft(8,[[-.373,.082,.089,hide],[-.257,.091,.099,iron],[-.242,.107,.106,pale],
    [-.098,.118,.119,steel],[-.024,.103,.113,shade],[.048,.09,.093,iron]])
}
function bracer({loft}){
  loft(8,[[-.332,.065,.074,hide],[-.268,.086,.082,wax],[-.256,.095,.096,edge],
    [-.078,.108,.115,steel],[-.07,.13,.129,shade],[.01,.121,.13,edge],[.058,.079,.087,iron]])
}
function fist({loft,rod,stud}){
  loft(8,[[-.078,.079,.067,hide],[0,.097,.084,wax],[.067,.075,.065,hide]])
  for(let i=0;i<4;i++){
    const y=-.056+.037*i
    rod([-.063,y,.036],[.045,y,.05],.023,i%2?iron:shade,.021,6)
  }
  rod([.072,-.002,.013],[.054,.046,.057],.033,wax,.027,7)
  rod([.054,.046,.057],[.003,.065,.06],.028,wax,.024,7)
}
function thigh({loft,rod}){
  loft(10,[[-.479,.094,.098,hide],[-.336,.111,.127,hide],[-.322,.126,.145,edge],
    [-.168,.133,.147,steel],[-.153,.14,.158,pale],[-.034,.126,.148,shade],[.04,.113,.112,iron]])
  rod([0,-.311,.145],[0,-.049,.153],.012,edge)
}
function shin({loft,rod}){
  loft(8,[[-.446,.085,.084,hide],[-.278,.091,.099,wax],[-.254,.113,.108,shade],
    [-.083,.128,.119,edge],[-.06,.12,.119,pale],[-.032,.106,.114,iron],
    [.049,.124,.136,steel,.012],[.096,.074,.091,shade]])
  rod([0,-.242,.11],[0,-.068,.122],.013,pale)
}
function boot({loft,rod}){
  loft(10,[[0,.092,.166,black,.057],[.042,.096,.173,0x322326,.061],
    [.088,.097,.174,hide,.063],[.127,.09,.165,wax,.06],[.169,.082,.098,hide],
    [.232,.087,.088,hide],[.248,.093,.092,wax]])
  rod([-.081,.171,.03],[.081,.171,.03],.015,ochre)
}

function sword({loft,rod,quad,join,stud},boss){
  // A diamond-section blade and flared quillons share the grasp origin.
  loft(8,[[-.214,.015,.015,ochre],[-.173,.053,.053,gold],[-.146,.045,.045,honey],
    [-.129,.029,.029,ochre],[.122,.028,.028,hide],[.156,.045,.036,gold]])
  for(const s of [-1,1]){
    const a=[0,.128,0],b=[s*.134,.13,0],c=[s*.184,.166,0]
    rod(a,b,.044,gold,.029)
    rod(b,c,.032,honey,.044)
  }
  stud(0,.128,.031,.038,boss?red:azure)
  const section=(y,r,d)=>[[0,y,d],[-r*.75,y,d*.28],[-r,y,0],[-r*.75,y,-d*.28],
    [0,y,-d],[r*.75,y,-d*.28],[r,y,0],[r*.75,y,d*.28]]
  const h=boss?1.08:1
  const blade=[section(.146,.048,.034),section(.231,.069,.032),section(h-.157,.048,.024),
    section(h,.0007,.0003)]
  for(let i=1;i<blade.length;i++)join(blade[i-1],blade[i],[edge,pale,pale,steel,edge,pale,pale,steel])
  for(const s of [-1,1])quad([-.012,.219,s*.032],[.012,.219,s*.032],
    [.006,.703,s*.028],[-.006,.703,s*.028],boss?gold:0x627792)
}

function shield({tri,join,rod,stud},boss){
  // The central keel is proud of both curved wings. Wrap every rim over the
  // wood core and return it into the back, including the pointed bottom.
  const shape=[[0,.48],[-.134,.426],[-.303,.392],[-.3,.133],[-.271,-.084],
    [-.205,-.25],[-.111,-.385],[0,-.508],[.111,-.385],[.205,-.25],[.271,-.084],[.3,.133],[.303,.392],[.134,.426]]
  const face=(x,y,z=0)=>[x,y,.183-.24*Math.abs(x)+z]
  const outline=(scale,depth)=>shape.map(([x,y])=>face(x*scale,y*scale,depth))
  const back=outline(.985,-.073),side=outline(1,-.053),lip=outline(1,.015)
  const ridge=outline(.965,.035),inner=outline(.844,.031),field=outline(.824,0)
  join(back,side,ochre);join(side,lip,gold);join(lip,ridge,honey)
  join(ridge,inner,[gold,honey,gold,0xf4aa3c]);join(inner,field,ochre)
  for(let i=0;i<shape.length;i++){
    const n=(i+1)%shape.length
    tri(back[i],back[n],face(0,0,-.073),i<7?hide:wax)
    tri(field[i],field[n],face(0,0),i<7?boss?navy:0x17489c:boss?0x173674:blue)
  }
  // Blackpine crest. A lone star rests above three split, upswept boughs.
  const relief=(path,peak)=>{
    for(let i=0;i<path.length;i++){
      const a=path[i],b=path[(i+1)%path.length]
      tri(face(...a,.01),face(...b,.01),face(...peak,.042),i%2?honey:gold)
    }
  }
  relief([[0,.351],[-.05,.279],[0,.21],[.05,.279]],[0,.28])
  for(let i=0;i<3;i++){
    const y=.198-i*.097,w=.104+i*.037
    for(const s of [-1,1])
      relief([[0,y],[s*w,y-.193],[s*w*.51,y-.158],[0,y-.127]],[s*w*.37,y-.109])
  }
  relief([[0,-.062],[-.034,-.257],[0,-.34],[.034,-.257]],[0,-.225])
  for(const s of [-1,1]){
    if(boss)for(const y of [.344,.156,.021])stud(s*.266,y,.151,.014,honey)
    rod([0,s*.091,0],[0,s*.106,.117],.019,iron,.024)
    rod([s*.21,-.1,.062],[s*.21,.253,.062],.017,iron)
  }
  rod([0,-.108,0],[0,.108,0],.022,hide)
}

const recipes={helm,plume,cuirass,tabard,cloak,shoulder,upperArm,bracer,fist,thigh,shin,boot,sword,shield}
export function armorPart(parent,name,boss){
  const key=(boss?'marshal/':'warden/')+name
  if(!assets.has(key))assets.set(key,forge(recipes[name],boss))
  const part=new T.Mesh(assets.get(key),material)
  part.name=name
  part.castShadow=true
  part.receiveShadow=true
  parent.add(part)
  return part
}
