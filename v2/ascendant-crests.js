import {Color} from 'three';
import {sweep} from './trial-actors.js';

// All profiles share the brow socket. The head joint owns their complete
// silhouette, so none of the ornaments lag behind a turn or an attack.
export function crestFor(section,head,item){
  if(!item)return;
  if(/visor$/.test(item.name)){
    const band=section(head);
    band.shape(0xc4934a,0,.06,0,.61,.066,.59,1,12);
    band.gem(0,.065,.3,.067,.094,.045,[0xffeda4,0xffcd57,0xbe7323,0xffda70]);
    return band.finish();
  }
  if(!Number.isInteger(item.tier)||item.tier<8||item.tier>12)return;
  const s=section(head),tier=item.tier;
  const [metal,edge,gem]=[
    [0x971526,0xffc55a,0xff4926],[0x08424c,0xffbb4b,0x24ffe6],
    [0x372433,0xe96815,0xffca2d],[0xe5edff,0xf6bc45,0x34caff],
    [0x27212b,0xffca55,0xffeb9a]
  ][tier-8];
  const light=0xfff0b6,shadow=0x291526;
  const fire=new Color(1.7,.245,.014);
  s.shape(metal,0,.074,-.016,.603,.068,.605,.96,12);
  s.shape(edge,0,.04,-.016,.612,.021,.612,1,12);
  for(const sign of [-1,1]){
    const p=(x,y,z)=>[sign*x,y,z];
    const arc=(color,rows,n=8,depth=1)=>sweep(s,color,rows.map(([x,y,z,r])=>[sign*x,y,z,r]),n,depth);
    if(tier===8){
      // A plated socket turns outwards before the horn sweeps aft.
      arc([metal,edge,0xc29463,0xffdd98,0xffeac3,0xfff5d5],[
        [.202,.065,.043,.112],[.303,.103,.031,.117],[.342,.122,.008,.108],
        [.405,.168,-.043,.085],[.457,.236,-.144,.062],
        [.477,.342,-.285,.035],[.448,.489,-.426,.001]
      ],9,1.16);
      arc(edge,[[.235,.054,.14,.019],[.313,.102,.143,.026],[.368,.144,.096,.012]],6);
    }else if(tier===9){
      // Front opening, raised piping and deep side panels of the cowl.
      const hood=[[0,.416,.093],[.174,.34,.121],[.305,.217,.117],
        [.362,.046,.095],[.355,-.138,.088],[.423,-.28,.018]];
      for(let j=0;j<hood.length-1;j++){
        const panel=(k,t)=>{
          const [x,y,z]=hood[k];
          return p(x*(1-.10*t),y-.087*t,z-.535*t);
        };
        s.face(j%2?0x074553:0x09586a,[panel(j,0),panel(j+1,0),panel(j+1,1),panel(j,1)]);
        s.face(0x063443,[panel(j,1),panel(j+1,1),p(0,-.135,-.404)]);
      }
      arc(0x0a777c,hood.map(([x,y,z])=>[x,y,z,.046]),8,1.36);
      arc(0x62ffda,hood.map(([x,y,z])=>[x,y,z+.056,.011]),6);
      arc([0x073543,0x0a6f79,0x13aaa0,0x62ffda,0x62ffda],[
        [.322,.097,.128,.059],[.422,.013,.136,.051],[.494,-.069,.093,.043],
        [.552,-.032,.038,.034],[.554,.047,.019,.018],[.51,.085,.018,.001]
      ]);
    }else if(tier===10){
      // Two fractured volcanic horns. Narrow, incandescent channels separate
      // the dark plates and continue into the branch at each root.
      const tip=sign===1?.525:.418;
      arc([0x381d29,fire,0x462a33,0xffad24,0x241829,fire,0x542835],[
        [.214,.073,.014,.119],[.361,.144,.015,.11],[.378,.159,.012,.107],
        [.447,.259,-.018,.09],[.451,.284,-.022,.082],[.434,.36,-.048,.064],
        [.425,.378,-.055,.061],[.338,tip,-.114,sign===1?.005:.048]
      ],7,1.2);
      arc([0x34202c,fire,0x4d2630],[[.316,.113,.003,.076],[.488,.148,.009,.053],
        [.502,.161,.009,.047],[.59,.258,.005,.001]],6);
      arc(fire,[[.253,.07,.133,.013],[.339,.113,.144,.018],[.39,.201,.132,.014],
        [.418,.194,.117,.01],[.454,.273,.078,.005]],5);
    }else if(tier===11){
      arc([edge,0xc19e58,edge],[[.222,.056,.089,.057],[.291,.054,.066,.084],
        [.356,.022,.033,.062],[.391,-.038,.008,.033]],8);
      for(let j=0;j<4;j++){
        const x=.278+j*.023,y=.058-j*.036,z=.065-j*.016;
        const dx=.049+.087*j,dy=.475-.086*j;
        // Narrow gilded edge, separate white vanes and a blue-gray fold.
        const point=(t,w,d)=>p(x+t*dx+w*dy,y+t*dy-w*dx,z-.131*t+d);
        const root=point(0,0,0),l=point(.54,-.13,0),r=point(.54,.13,0),tip=point(1,0,0);
        for(const side of [-1,1]){
          const m=point(.5,0,.041*side),a=point(.54,-.107,.009*side),b=point(.54,.107,.009*side);
          s.face(edge,[root,l,tip,a]);s.face(edge,[root,r,tip,b]);
          s.face(0xfffdf4,[root,a,tip,m]);s.face(0xbad4ff,[root,m,tip,b]);
        }
      }
    }else{
      // A complete ring stands behind the helmet. Leave sky between rays.
      const at=(angle,r,z)=>p(Math.sin(angle)*r,.11+Math.cos(angle)*r,z);
      const step=Math.PI/24;
      for(let j=0;j<24;j++){
        const a=j*step,b=a+step;
        for(const [r,u,color,z] of [[.376,.393,light,-.296],[.393,.425,edge,-.302],[.425,.438,0xb87723,-.31]]){
          s.face(color,[at(a,r,z),at(b,r,z),at(b,u,z),at(a,u,z)]);
        }
        s.face(edge,[at(a,.393,-.296),at(b,.393,-.296),at(b,.393,-.302),at(a,.393,-.302)]);
        s.face(edge,[at(a,.425,-.302),at(b,.425,-.302),at(b,.425,-.31),at(a,.425,-.31)]);
      }
      for(let j=0;j<7;j++){
        const a=(j+.5)*Math.PI/9;
        const base=at(a,.415,-.301),tip=at(a,j%2?.514:.595,-.306);
        s.face(light,[at(a-.068,.433,-.305),base,tip]);
        s.face(0xf4a725,[at(a+.068,.433,-.305),base,tip]);
      }
      arc(edge,[[.203,.01,-.177,.044],[.367,.044,-.303,.028],[.404,.11,-.302,.017]]);
    }
  }
  s.gem(0,.088,.303,.079,.106,.037,[edge,light,edge,0xa05a1d]);
  s.gem(0,.088,.336,.048,.071,.025,[gem,light,gem,shadow]);
  const joint=s.finish();
  joint.name=item.name+' crest';joint.userData.section.gear=true;
  return joint;
}
