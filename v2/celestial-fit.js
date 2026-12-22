import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const finishes = {
  enamel: [0xf5edff,.22], silver: [0xbcb3d6,.38], gold: [0xffbc42,.55],
  shadow: [0x211b35,.14], visor: [0x060410,.05], sapphire: [0x008aff,.27]
};
export function celestialPart(slot,side=1) {
  const part = new T.Group(), batches = new Map();
  part.name = 'Celestial fit '+slot;
  part.scale.x = side;
  function add(key,g) {
    if (!batches.has(key)) batches.set(key,[]);
    g.deleteAttribute('uv');
    batches.get(key).push(g.index ? g.toNonIndexed() : g);
  }
  function oval(key,x,y,z,w,h,d) {
    add(key,new T.SphereGeometry(1,16,10).scale(w,h,d).translate(x,y,z));
  }
  // Each row describes an elliptical section from bottom to top.
  function shell(key,rows,tilt=0) {
    const points=[],indices=[],n=20;
    rows.forEach(([y,w,d,z=0,x=0],j)=>{
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n,u=Math.sin(a);
        points.push(x+w*u,y+tilt*u,z+d*Math.cos(a));
        const k=j*n+i,l=j*n+(i+1)%n;
        if(j) indices.push(k-n,l-n,k,k,l-n,l);
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(indices);g.computeVertexNormals();add(key,g);
  }
  function band(y,w,d,z=0,tilt=0,h=.034) {
    shell('gold',[[y-h/2,w*.92,d*.92,z],[y-h*.32,w,d,z],[y+h*.32,w,d,z],[y+h/2,w*.92,d*.92,z]],tilt);
  }
  function plate(key,points,z,depth=.012) {
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    add(key,new T.ExtrudeGeometry(shape,{depth,bevelSize:.003,bevelThickness:.004,bevelSegments:1}).translate(0,0,z));
  }
  function jewel(x,y,z,r) {
    for(const [key,s,d] of [['gold',1,0],['enamel',.75,.012],['sapphire',.59,.022]])
      add(key,new T.OctahedronGeometry(1).scale(r*s,r*s*1.24,r*.42*s).translate(x,y,z+d));
  }
  function feather(x,y,tx,ty,w,z,key) {
    const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy);
    const pts=[],idx=[];
    for(let j=0;j<=8;j++){
      const t=j/8,arc=Math.sin(Math.PI*t),radius=w*Math.pow(arc,.72);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,p=radius*Math.sin(a)-w*.64*arc*(x<0 && tx<0 ? -1 : 1);
        pts.push(x+t*dx-dy*p/len,y+t*dy+dx*p/len,z+radius*.52*Math.cos(a)+arc*.012);
        const k=8*j+i,l=8*j+(i+1)%8;
        if(j)idx.push(k-8,k,l-8,k,l,l-8);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setIndex(idx);g.computeVertexNormals();add(key,g);
  }
  if(slot==='helm'){
    shell('silver',[[-.28,.035,.06],[-.21,.274,.24],[-.05,.323,.295],[.12,.313,.292],[.215,.257,.242],[.293,.13,.12],[.315,0,0]]);
    for(const s of [-1,1]){
      const panel=(key,p,z)=>plate(key,p.map(([x,y])=>[x*s,y]),z);
      for(let i=0;i<5;i++)feather(.24*s,.015,(.455+.027*Math.sin(i)) *s,.50-i*.102,.073,.012+i*.009,'silver');
      for(let i=0;i<3;i++)feather(.255*s,.035,(.38+.025*i)*s,.335-i*.115,.048,.104+i*.01,'enamel');
      oval('gold',s*.302,.022,.16,.057,.082,.05);
      panel('enamel',[[.018,-.267],[.224,-.162],[.286,.075],[.12,.157],[.018,.111]],.266);
      panel('gold',[[0,-.292],[.067,-.254],[.096,-.08],[.217,-.01],[.28,.135],[.107,.084],[0,.031]],.29);
      panel('visor',[[0,-.28],[.036,-.259],[.061,-.061],[.186,.004],[.222,.082],[.082,.04],[0,-.003]],.308);
      panel('gold',[[.15,.088],[.179,.227],[.272,.365],[.246,.229],[.227,.115]],.228);
    }
    plate('gold',[[-.068,.183],[0,.449],[.068,.183],[0,.067]],.254);
    jewel(0,.173,.306,.106);
  }else if(slot==='shoulder'){
    oval('silver',.022,0,0,.196,.152,.19);
    band(-.064,.193,.184,0,-.036);
    for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
      const y=.14-i*.083-j*.045;
      feather(-.07,.07-j*.043,.295+.018*i-j*.069,y,.065-j*.005,.08+j*.049+i*.004,j?'enamel':'silver');
    }
    feather(-.097,.022,.29,.203,.041,.19,'gold');
    jewel(-.064,.016,.208,.082);
  }else if(slot==='legs'){
    shell('shadow',[[-.362,.107,.112],[-.12,.145,.144],[0,.131,.133]]);
    for(let i=2;i>=0;i--){
      const y=-.091-i*.083,w=[.151,.159,.145][i],d=.17-i*.009;
      shell('enamel',[[y,w,d],[y+.079,w-.025,d-.026],[y+.098,w-.035,d-.04]],-.041);
      band(y,w+.004,d+.004,0,-.041,.026);
    }
  }else if(slot==='boots'){
    shell('enamel',[[-.414,.119,.123],[-.28,.11,.11],[-.207,.113,.121],[-.083,.145,.15],[.004,.116,.128]]);
    band(-.064,.151,.157);band(-.296,.135,.142);
    jewel(0,-.024,.156,.115);
    oval('enamel',0,-.401,.091,.146,.098,.224);
    shell('gold',[[-.5,0,0,.09],[-.5,.149,.226,.09],[-.49,.154,.23,.09],[-.447,.154,.23,.09],[-.439,.143,.217,.09]]);
    oval('gold',0,-.397,.103,.014,.102,.217);
    for(const s of [-1,1])feather(s*.076,-.285,s*.133,-.091,.015,.087,'gold');
  }else if(slot==='gloves'){
    shell('enamel',[[-.296,.084,.093],[-.223,.093,.096],[-.097,.119,.122],[-.031,.105,.11]]);
    band(-.06,.119,.121);band(-.112,.125,.126);band(-.256,.109,.113);
    oval('enamel',0,-.326,0,.098,.082,.093);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.046;
      oval('silver',x,-.375,.033,.026,.055,.055);
      oval('gold',x,-.365,.037,.027,.012,.056);
    }
    oval('enamel',-.081,-.327,.062,.038,.052,.048);
  }else throw new RangeError('Unknown fit slot '+slot);
  for(const [name,geometries] of batches){
    const [color,metalness]=finishes[name];
    const material=new T.MeshStandardMaterial({color,metalness,roughness:.32,name});
    const mesh=new T.Mesh(mergeGeometries(geometries),material);
    mesh.castShadow=true;mesh.receiveShadow=true;part.add(mesh);
  }
  return part;
}

