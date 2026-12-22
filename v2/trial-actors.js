// Original low-poly characters. All curves and panels are baked directly into
// the same rigid-joint mesh as the equipped weapon, including gem highlights.
import {Bone,Color} from 'three';
import {thighLength,shinLength,soleHeight} from './v2-gait.js';
const {sin,cos,PI,hypot}=Math, sides=[-1,1];
const dark=0x2b334b,steel=0x97adc8,light=0xe1f0ff,brass=0xe6a340,shine=0xffdf88;
const navy=0x182444,indigo=0x383571,cream=0xffdda2,sea=0x288ba0,ink=0x1e1420;
const brown=0x6f371f,hide=0x8d4827,sole=0x351e21,chestnut=0x8b391f,copper=0xc56429;
const frost=0xffefd3,white=0xfff9e6,silver=0xcbbba6,teal=new Color(.025,.49,1.15),ice=new Color(.74,1.12,1.4);
const ruby=[shine,0xf99d25,0xc74b15,0xff7218],sapphire=[ice,0x20b5da,0x116984,teal];

function loft(s,color,rows,n=8,makeRing){
  const rings=rows.map((row,k)=>Array.from({length:n},(_,i)=>{
    const a=2*PI*i/n;
    if(makeRing)return makeRing(row,a,k,i);
    const [y,w,d,x=0,z=0]=row;
    return [x+w*sin(a),y,z+d*cos(a)];
  }));
  for(let j=1;j<rings.length;j++){
    const b=rings[j-1],u=rings[j],c=Array.isArray(color)?color[j-1]:color;
    for(let i=0;i<n;i++){
      const k=(i+1)%n;
      s.face(c,[b[i],b[k],u[k],u[i]]);
    }
  }
  s.face(Array.isArray(color)?color[0]:color,rings[0].slice().reverse());
  s.face(Array.isArray(color)?color.at(-1):color,rings.at(-1));
}
function oval(s,c,x,y,z,w,h,d,n=8){
  loft(s,c,[-.92,-.52,.18,.74,.99].map(t=>{
    const r=Math.sqrt(1-t*t);return [y+t*h,r*w,r*d,x,z];
  }),n);
}
// Tapered sweep along a drawn contour. Each cross-section is normal to its
// tangent in the portrait plane. Depth follows a separate curve.
export function sweep(s,c,path,n=6,flat=1){
  loft(s,c,path,n,([x,y,z,r],a,k)=>{
    const b=path[Math.max(0,k-1)],u=path[Math.min(k+1,path.length-1)];
    const dx=u[0]-b[0],dy=u[1]-b[1],m=r*sin(a)/(hypot(dx,dy)||1);
    return [x+dy*m,y-dx*m,z+r*flat*cos(a)];
  });
}
function clasp(s,x,y,z,w,gem){
  s.gem(x,y,z,w,w*1.16,.038,[shine,brass,0xa35521,shine]);
  s.gem(x,y,z+.029,w*.68,w*.79,.039,gem);
}
const dyes=[
  ['Auburn',0x582420,chestnut,copper],['Raven',0x16121f,0x292339,0x494462],
  ['Walnut',0x321c1a,0x593529,0x915439],['Honey',0x94572d,0xd69945,0xffda80],
  ['Silver',0x667087,0xb3bbd0,0xf2f3ff],['Crimson',0x501729,0xa52540,0xf05253],
  ['Violet',0x351d52,0x673891,0xb075de],['Lagoon',0x11344d,0x176779,0x39bdc8]
];
const irises=[['Ocean',0x19769f],['Amber',0xf59418],['Hazel',0x8d5431],
  ['Jade',0x1caf79],['Amethyst',0x9856e9],['Ice',0x82eaff],['Ruby',0xe7334b]];
export const FACE_OPTIONS={
  sex:['Male','Female'],hair:['Windswept','Crop','Bob','High knot','Twin braids','Shaved'],
  hairColor:dyes.map(d=>d[0]),eyes:irises.map(d=>d[0]),
  beard:['Clean-shaven','Trimmed','Handlebar','Goatee','Full']
};
function portrait(s,mage,skin,appearance){
  const female=appearance?.sex===1;
  const warm=new Color(skin).lerp(new Color(0x9e4535),.19).getHex();
  const blush=new Color(skin).lerp(new Color(0xae4337),.15).getHex();
  const [,shadow,base,gloss]=dyes[appearance?.hairColor]||dyes[0];
  const shaved=appearance?.hair===5;
  if(female)loft(s,skin,[[-.265,.064,.092,0,.115],[-.234,.141,.161,0,.081],
    [-.165,.222,.218,0,.045],[-.085,.279,.252,0,.015],[.036,.302,.27],
    [.165,.307,.26],[.26,.237,.2],[.302,.135,.134]],20);
  else loft(s,skin,[[-.284,.095,.129,0,.075],[-.227,.213,.197,0,.048],
    [-.115,.289,.246,0,.016],[.035,.313,.27],[.164,.314,.26],[.26,.237,.2],[.302,.135,.134]],appearance?20:12);
  const hair=appearance?shadow:mage?silver:0x582420;
  if(!shaved)oval(s,hair,0,mage?-.013:.053,-.133,.322,mage?.153:.27,mage?.15:.206,10);
  for(const i of sides){
    const p=(x,y,z)=>[x*i,y,z],line=(color,coords,f=1)=>sweep(s,color,coords.map(([x,...rest])=>[x*i,...rest]),6,f);
    oval(s,skin,i*.296,-.056,.008,.064,.094,.059,6);
    oval(s,warm,i*.317,-.058,.062,.035,.058,.016,5);
    if(!shaved)line(hair,[[.216,.137,.045,.08],[.272,.024,.099,.047],[.239,-.146,.122,.02]]);
    // Turn the helix around the inset ear and taper down to the lobe.
    line(skin,[[.285,.003,.045,.009],[.326,.015,.043,.019],[.348,-.042,.039,.015],
      [.334,-.093,.044,.012],[.307,-.122,.032,.006]],.84);
    line(warm,[[.077,-.067,.257,.002],[.146,-.076,.229,.009],[.202,-.06,.197,.002]],.54);
    // Carved socket, bright sclera, iris, pupil and a glint.
    const ey=.004;
    if(appearance){
      line(blush,[[.145,-.096,.229,.002],[.186,-.09,.203,.009],[.228,-.08,.168,.001]],.5);
      line(shadow,[[.038,.019,.276,.002],[.092,.053,.282,.009],[.15,.055,.275,.011],[.218,.031,.241,.003]],.74);
    }
    oval(s,0x683121,i*.124,ey,.239,.096,.059,.043,14);
    oval(s,mage&&!appearance?teal:white,i*.122,ey-.003,.255,.088,.052,.042,16);
    oval(s,appearance?(irises[appearance.eyes]||irises[0])[1]:mage?ice:0x19769f,i*.113,ey,.29,.043,.046,.022,16);
    if(!mage||appearance){
      oval(s,ink,i*.111,ey,.31,.024,.032,.009,12);
      oval(s,white,i*.111-.009,ey+.017,.32,.013,.014,.006,8);
      oval(s,white,i*.111+.014,ey-.014,.319,.004,.005,.003,6);
    }
    if(female){
      line(shadow,[[.038,.08,.279,.007],[.128,.113,.262,.021],[.201,.119,.221,.013],[.245,.092,.182,.003]],.72);
      line(ink,[[.044,.027,.277,.004],[.124,.055,.269,.012],[.195,.038,.26,.011],[.24,.065,.228,.002]]);
    }else line(appearance?shadow:mage?frost:0x632520,[[.027,.047,.299,.012],[.076,.064,.298,.022],
      [.188,.101,.264,.031],[.254,.115,.199,.024],[.292,mage?.181:.081,.153,.003]],.7);
    if(appearance){
      const b=appearance.beard;
      if(b===1||b===4)
        line(shadow,[[.245,-.086,.134,.018],[.207,-.184,.165,.051],[.139,-.239,.214,.053],[0,-.26,.249,.054]],.88);
      if(b===2||b===4){
        line(base,[[.006,-.125,.292,.018],[.083,-.142,.279,.043],[.177,-.16,.249,.033],[.224,-.119,.206,.01],[.21,-.095,.207,.002]]);
        line(gloss,[[.035,-.115,.31,.004],[.087,-.13,.314,.009],[.164,-.149,.279,.002]]);
      }
      if(b===1||b===3)line(base,[[.006,-.125,.281,.016],[.083,-.129,.269,.024],[.157,-.163,.215,.01]]);
      if(b===3||b===4){
        const w=b===4?.122:.045;
        line(base,[[w,-.217,.226,w],[w*.62,-.286,.254,w*.98],[.011,b===4?-.459:-.368,.299,.005]]);
        line(gloss,[[w,-.248,.248+w,.012],[w*.66,-.297,.249+w,.016],[.021,b===4?-.421:-.347,.309,.002]]);
      }
    }else if(mage){
      line(white,[[.057,.061,.321,.012],[.164,.107,.302,.023],[.236,.156,.234,.002]]);
      line(frost,[[.227,.116,.064,.088],[.314,.034,.103,.064],[.416,.088,.008,.004]]);
      line(silver,[[.218,-.051,-.108,.101],[.327,-.123,-.137,.092],[.471,-.06,-.179,.004]]);
      line(frost,[[.246,-.084,.138,.048],[.255,-.171,.205,.075],[.328,-.264,.204,.004]]);
      line(silver,[[.112,-.157,.213,.125],[.15,-.273,.276,.139],[.082,-.391,.318,.108],[.147,-.572,.368,.002]]);
      line(frost,[[.075,-.18,.29,.074],[.102,-.288,.342,.126],[.126,-.407,.369,.082],[.147,-.572,.368,.002]],.69);
      line(white,[[.078,-.222,.379,.024],[.106,-.297,.414,.037],[.134,-.477,.408,.002]],.45);
      line(frost,[[.003,-.112,.341,.036],[.089,-.127,.344,.072],[.194,-.171,.318,.064],[.253,-.245,.282,.003]],.86);
    }else{
      line(0x6b301f,[[.245,-.086,.134,.018],[.207,-.184,.165,.051],[.139,-.239,.214,.053],[0,-.26,.249,.054]],.88);
      line(chestnut,[[.006,-.125,.281,.016],[.083,-.129,.269,.024],[.157,-.163,.215,.01]]);
      line(chestnut,[[.23,-.019,-.092,.069],[.277,-.128,-.156,.052],[.35,-.16,-.11,.003]]);
    }
    if(!appearance)s.face(0xc46946,[p(.058,-.073,.272),p(.128,-.075,.259),p(.191,-.064,.208),p(.135,-.089,.228)]);
  }
  const length=female?.319:mage?.404:.342;
  loft(s,appearance?warm:mage?0xe78a54:0xdf8c58,[[-.118,.022,.023,0,length-.026],[-.089,female?.038:.053,.068,0,length-.066],[.05,.026,.028,0,.264]],12);
  if(female)sweep(s,0x9b3946,[[-.099,-.149,.249,.003],[-.044,-.162,.268,.015],[0,-.166,.272,.019],[.044,-.162,.268,.015],[.099,-.149,.249,.003]],8,.66);
  else sweep(s,0x5e241f,[[-.103,-.164,.247,.004],[0,-.174,.284,.014],[.1,-.156,.248,.004]],5);
}
function hairstyle(s,appearance,skin){
  const [,shadow,base,gloss]=dyes[appearance.hairColor]||dyes[0];
  const style=appearance.hair;
  if(!style)return windswept(s,base,gloss,shadow,gloss,base,gloss,base);
  // Round off the crown above the last forehead ring.
  if(style===5)return oval(s,skin,0,.213,0,.249,.109,.215,20);
  oval(s,base,0,.18,-.034,.339,.183,.302,20);
  for(let j=-3;j<=3;j++){
    const x=j*.079,z=Math.sqrt(1-(x/.34)**2);
    sweep(s,j%2?base:gloss,[[x,.181,.241*z,.005],[x*.88,.277,.213*z,.026],
      [x*.56,.349,.051,.027],[x*.4,.329,-.14,.004]],8,.55);
  }
  // Taper the cropped back into separate locks below the crown.
  for(let j=-2;j<=2;j++){
    const x=j*.096,k=Math.abs(j);
    sweep(s,j%2?shadow:base,[[x*.54,.302,-.215,.035],[x*.87,.19,-.307+k*.021,.063],
      [x,.051,-.331+k*.023,.062],[x*1.08,-.074,-.295+k*.018,.04],
      [x*1.12+.024,-.197+k*.023,-.234+k*.019,.003]],6,.62);
  }
  if(style===1)return;
  if(style===3){
    oval(s,shadow,0,.333,-.157,.138,.072,.119,14);
    oval(s,brass,0,.365,-.164,.139,.04,.121,14);
    oval(s,base,0,.458,-.183,.178,.136,.166,16);
    for(const i of sides)sweep(s,gloss,[[i*.136,.407,-.106,.007],[i*.092,.499,-.05,.024],[0,.584,-.152,.003]],8);
    return;
  }
  for(const i of sides){
    const x=i*.298;
    sweep(s,base,[[i*.051,.309,.139,.052],[i*.224,.209,.143,.101],[x,.021,.128,.07],
      [x*1.07,-.127,.147,.051],[x*.9,-.239,.181,.003]],10);
    if(style===4){
      for(let k=0;k<7;k++){
        const r=.099-k*.007;
        oval(s,k%2?base:shadow,x+i*(k%2?.041:.009),.032-.069*k,-.128+.037*k,r,.102,r,10);
      }
      oval(s,brass,x*1.08,-.402,.113,.068,.035,.062,10);
      sweep(s,base,[[x*1.08,-.409,.116,.04],[x*1.13,-.475,.147,.061],[x,-.55,.168,.005]],8);
    }
  }
  if(style===2)for(let j=-6;j<=6;j++){
    const a=j*.255,x=.324*sin(a),z=-.289*cos(a)-.044;
    sweep(s,j%3?base:shadow,[[x*.76,.241,z*.69,.081],[x,.057,z,.088],
      [x*1.03,-.147,z,.079],[x*.93,-.267+.031*cos(3*a),z*.88,.024]],10);
  }
}
function windswept(s,chestnut=0x8b391f,copper=0xc56429,low=0x722e1c,ridge=0xab4c23,mid=0x9a3f1c,tip=0xe47f39,fringe=0xa54821){
  oval(s,chestnut,0,.195,-.03,.345,.188,.299,12);
  // Locks sweep across the nape as well as the forehead. The player sees
  // the back of this head for most of the walk out of town.
  for(let j=-2;j<=2;j++){
    const x=.105*j,z=.043*Math.abs(j);
    sweep(s,j%2?low:chestnut,[[x-.083,.227,-.235+z,.074],[x,.117,-.311+z,.09],
      [x+.04,-.031,-.319+z,.076],[x+.012,-.125,-.287+z,.041],[x+.101,-.19,-.254+z,.002]],6,.72);
    sweep(s,j%2?ridge:mid,[[x-.074,.309,-.151+z,.055],[x+.011,.225,-.272+z,.058],
      [x+.077,.14,-.325+z,.046],[x+.141,.138,-.31+z,.002]],6,.7);
  }
  sweep(s,chestnut,[[-.317,.063,.047,.024],[-.214,.213,.165,.13],[.002,.315,.168,.124],[.187,.299,.134,.083],[.28,.225,.114,.029]],8);
  sweep(s,copper,[[.113,.261,.198,.062],[.004,.335,.206,.099],[-.144,.309,.209,.108],[-.296,.236,.158,.083],[-.436,.253,.115,.002]],8);
  sweep(s,fringe,[[.097,.302,.246,.05],[-.079,.29,.276,.093],[-.143,.199,.299,.066],[-.116,.111,.279,.002]]);
  sweep(s,tip,[[.067,.364,.23,.01],[-.109,.358,.269,.031],[-.241,.273,.23,.002]]);
  for(const i of sides){
    for(let j=0;j<3;j++)sweep(s,j===0?copper:chestnut,[[i*.142,.275-.062*j,.152-.06*j,.064],
      [i*.258,.211-.06*j,.132-.064*j,.09],[i*.334,.134-.054*j,.04-.05*j,.054],[i*(.424-.02*j),.18-.051*j,-.041-.045*j,.003]]);
  }
}
function crookedHat(s){
  // Wavy brim with teal lining and brass piping. Keep the front lifted to
  // clear the eyebrows when viewed from above.
  const edge=a=>.15+.112*cos(a)+.064*sin(a*2+.62)+.018*sin(5*a);
  loft(s,[sea,brass,navy,0x32417a],[[.26,-.077],[.617,-.034],[.621,.007],[.56,.032],[.345,.109]],26,
    ([r,y],a)=>[r*sin(a),edge(a)+y,r*.907*cos(a)-.046]);
  sweep(s,0x24336a,[[0,.171,-.037,.391],[-.021,.385,-.057,.327],[-.083,.499,-.066,.298],
    [-.165,.64,-.1,.227],[-.258,.751,-.143,.156],[-.416,.799,-.147,.109],
    [-.517,.72,-.13,.081],[-.544,.61,-.121,.055],[-.615,.567,-.108,.047],
    [-.632,.476,-.101,.033],[-.567,.42,-.102,.018],[-.558,.494,-.093,.002]],11,.95);
  loft(s,[brass,brown,hide,brass],[[.258,.411,.392,-.012,-.055],[.282,.409,.39,-.012,-.055],
    [.334,.397,.379,-.014,-.055],[.369,.391,.374,-.022,-.055],[.388,.387,.37,-.024,-.055]],16,
    ([y,w,d,x,z],a)=>[x+w*sin(a),y+.039*sin(a)+.055*cos(a),z+d*cos(a)]);
  s.star(brass,-.165,.356,.313,.138,.035);
  clasp(s,-.165,.356,.352,.079,ruby);
}
function visor(s){
  loft(s,[dark,steel,steel,light],[[.118,.346,.322],[.153,.358,.343],[.247,.331,.312],[.325,.234,.217],[.351,.072,.079]],12);
  for(const i of sides){
    sweep(s,steel,[[i*.216,.19,.027,.113],[i*.292,.099,.059,.088],[i*.291,-.071,.084,.069],[i*.213,-.207,.155,.022]],6,1.35);
    oval(s,brass,i*.298,.063,.146,.046,.052,.039,6);
    sweep(s,brass,[[0,.122,.359,.019],[i*.162,.118,.308,.021],[i*.316,.102,.128,.016]],5);
  }
  clasp(s,0,.128,.35,.054,sapphire);
}
function tunic(s,skirt,mage,cloth,shade){
  const accent=mage?sea:cream;
  loft(s,cloth,[[-.088,.352,.232],[.139,.318,.221],[.441,.423,.274],[.639,.424,.241],[.707,.28,.202]],12);
  loft(s,[navy,accent],[[.564,.312,.259],[.677,.298,.256],[.812,.294,.219]],12);
  loft(skirt,[accent,shade],[[-.273,.416,.289],[-.213,.412,.277],[.071,.306,.212]],12);
  for(const i of sides){
    const p=(x,y,z)=>[x*i,y,z];
    // A folded yoke and two side darts follow the back of the tunic.
    sweep(s,shade,[p(0,.423,-.274).concat(.016),p(.164,.492,-.242).concat(.031),
      p(.311,.575,-.168).concat(.023),p(.36,.634,-.12).concat(.006)],6,.56);
    sweep(s,shade,[[i*.172,.131,-.177,.006],[i*.224,.239,-.178,.017],
      [i*.307,.371,-.166,.003]],5,.54);
    // Individually cut skirts with a gold edge and a contrasting lining.
    const panels=mage?8:6;
    const panel=(j,t,layer)=>{
      const a=j*PI/panels+.085*t*sin(j*PI/panels),r=.312+t*(mage?.252:.156);
      return p((r+layer)*sin(a),.039-t*((mage?.472:.325)+.049*cos(3*a)+.062*(j%2)),
        (r*.68+layer)*cos(a));
    };
    for(let j=0;j<panels;j++){
      for(const [t,u,c] of [[0,.91,j%2?cloth:mage?indigo:cloth],[.91,1,brass]]){
        skirt.face(c,[panel(j,t,.027),panel(j+1,t,.027),panel(j+1,u,.027),panel(j,u,.027)]);
      }
      if(mage)skirt.face(sea,[panel(j,0,.005),panel(j+1,0,.005),panel(j+1,1.12,.005),panel(j,1.12,.005)]);
      const a=panel(j,0,.03),b=panel(j,.93,.03);
      if(!j&&i===1)sweep(skirt,brass,[[...a,.014],[...b,.014]],4);
    }
    if(mage){
      s.face(indigo,[p(.03,.176,.266),p(.175,.786,.218),p(.559,.842,-.067),p(.386,.546,.174)]);
      s.face(sea,[p(.129,.561,.283),p(.267,.803,.199),p(.559,.842,-.067)]);
      sweep(s,brass,[p(.022,.141,.26).concat(.019),p(.225,.629,.275).concat(.023),p(.367,.773,.157).concat(.023),p(.559,.842,-.067).concat(.012)]);
      s.star(brass,i*.316,.569,.254,.09,.054);
    }else{
      for(const y of [.174,.293,.409,.533])oval(s,brass,i*.158,y,.26,.018,.02,.02,5);
    }
  }
  if(!mage){
    sweep(s,hide,[[-.323,.114,.111,.057],[-.213,.237,.235,.057],[.073,.472,.302,.057],[.313,.685,.183,.063],[.335,.7,-.119,.064]],6,.38);
    s.star(brass,.219,.571,.294,.154,.046);
    oval(s,shine,.219,.571,.334,.073,.073,.035);
  }
  loft(s,[sole,hide,brown],[[.003,.367,.266],[.023,.372,.271],[.12,.364,.264],[.14,.352,.257]],12);
  s.shape(brass,0,.071,.277,.194,.146,.057,1,4);
  s.shape(brown,0,.072,.312,.135,.087,.018,1,4);
  if(mage)clasp(s,0,.069,.332,.109,sapphire);
  s.shape(brown,-.362,-.053,.094,.216,.249,.212,.88,6);
  s.shape(hide,-.358,.009,.133,.238,.106,.211,.93,6);
  clasp(s,-.356,-.031,.242,.048,mage?sapphire:ruby);
}
// A closed shell also covers the shoulder sockets in the lightweight
// chain variant, which has no rigid outer pauldrons.
export function cuirassShell(s){
  loft(s,[dark,steel,dark,steel,steel,light,steel,dark],[
    [-.113,.384,.247],[-.081,.388,.252],[.046,.327,.223],[.146,.322,.221],
    [.361,.381,.284],[.565,.42,.298],[.604,.425,.292],[.69,.356,.224],[.746,.203,.177]
  ],12);
  loft(s,[brown,hide,brown],[[.019,.363,.247],[.04,.361,.246],[.119,.344,.24],[.137,.338,.229]],12);
  s.shape(brass,0,.076,.253,.156,.105,.035,1,4);
  for(const sign of sides){
    const p=(x,y,z)=>[sign*x,y,z];
    for(const side of sides){
      const face=(x,y,z)=>p(x,y,side*z);
      s.face(dark,[face(0,.249,.315),face(.334,.381,.167),face(.329,.454,.205),face(0,.314,.356)]);
      s.face(steel,[face(0,.31,.354),face(.329,.443,.205),face(.35,.597,.169),face(0,.583,.339)]);
      s.face(light,[face(0,.286,.353),face(.321,.422,.208),face(.329,.448,.211),face(0,.318,.361)]);
    }
  }
  s.star(brass,0,.493,.354,.127,.031);
  s.gem(0,.496,.384,.046,.059,.025,sapphire);
}
function shoulder(s,i){
  for(let k=0;k<2;k++){
    const y=-.12+k*.104,x=i*(.058-.034*k),r=.212+.014*k;
    loft(s,[dark,light,steel,steel],[[y-.026,r,.218,x],[y+.011,r+.023,.234,x],[y+.044,r,.22,x],
      [y+.159,.146,.162,x-.069*i],[y+.211,.065,.073,x-.106*i]],10);
    for(let j=-1;j<=1;j++){
      const z=.227-Math.abs(j)*.043;
      const cx=x+j*.112,cy=y+.024+Math.abs(j)*.03;
      const edge=(r,h)=>Array.from({length:7},(_,k)=>[cx+.071*r*cos(PI*k/6),cy-.074*r*sin(PI*k/6),z+h]);
      const outer=edge(1,.008),inner=edge(.83,.018);
      for(let k=0;k<6;k++){
        s.face(light,[outer[k],outer[k+1],inner[k+1],inner[k]]);
        s.face(steel,[inner[k],inner[k+1],[cx,cy+.061,z+.032]]);
      }
    }
  }
  oval(s,brass,.076*i,.069,.228,.041,.042,.021,6);
}
// Give the rigid section's vertices to a named joint in the shared skin.
// All three joints have a section, so bakePose includes the entire leg chain.
function legJoint(section,side,name){
  const part=section.finish(),bone=new Bone();
  bone.name=(side<0?'Right':'Left')+name;
  bone.position.copy(part.position);
  bone.userData=part.userData;
  part.parent.add(bone);
  part.removeFromParent();
  return bone;
}

export function trialParts({section,group,body,chest,head,cloth,shade,plates,ornaments,skin,mage,closedHelm,appearance}){
  const limbs=[];
  let s=section(chest);
  loft(s,skin,[[.62,.165,.154],[.883,.175,.171]]);
  const neck=s.finish(),hem=section(chest);
  s=section(chest);
  tunic(s,hem,mage,cloth,shade);
  const coat=s.finish(),skirt=hem.finish();
  coat.name='Tunic';skirt.name='Robe hem';
  s=section(chest);cuirassShell(s);plates.push(s.finish());
  s=section(head);portrait(s,mage,skin,appearance);s.finish().userData.section.portrait=true;
  s=section(head);
  if(appearance)hairstyle(s,appearance,skin);else if(mage)crookedHat(s);else windswept(s);
  const hood=s.finish();hood.userData.section.portrait=true;
  s=section(head);closedHelm(s);
  const hat=s.finish();
  s=section(head);visor(s);
  const openHelm=s.finish();
  s=section(head);
  sweep(s,cloth,[[0,.286,0,.045],[0,.412,-.095,.089],[0,.419,-.262,.066],[0,.322,-.443,.004]],8,1.25);
  const crest=s.finish();
  for(const i of sides){
    s=section(body,i*.174,-.045,0);
    loft(s,navy,[[-.404,.109,.114],[-.292,.163,.154],[-.141,.183,.176],[.016,.156,.14]]);
    const leg=legJoint(s,i,'Hip');
    s=section(leg,0,-thighLength);
    // Rounded overlaps keep cloth and leather continuous as the knee folds.
    oval(s,navy,0,0,0,.128,.109,.137);
    loft(s,[brown,sole,hide],[[-shinLength,.124,.146],[-.162,.129,.127],[-.093,.159,.164],[-.036,.147,.154]]);
    s.shape(brass,0,-.108,0,.294,.031,.31);
    s.gem(0,-.109,.167,.052,.059,.03,[shine,brass,hide,brass]);
    loft(s,[sole,hide],[[-.311,.141,.161],[-.286,.144,.168],[-.25,.138,.158]]);
    s.gem(.09*i,-.277,.128,.037,.031,.022,[shine,brass,brown,brass]);
    const shin=legJoint(s,i,'Knee');
    s=section(shin,0,-shinLength);
    loft(s,[sole,brown,hide,brown],[[-soleHeight,.155,.251,0,.081],[-.131,.164,.257,0,.077],
      [-.064,.159,.249,0,.069],[0,.124,.146],[.071,.111,.119]]);
    const foot=legJoint(s,i,'Ankle');
    s=section(chest,i*.414,.586);
    // A fitted cloth sleeve follows the arm. Cap its socket through overhead swings.
    oval(s,mage?indigo:cloth,0,.017,0,.144,.134,.143,8);
    loft(s,[mage?sea:shade,mage?indigo:cloth,cloth],
      [[-.36,.151,.147],[-.309,.164,.158],[-.17,.147,.137],[.083,.135,.142]]);
    if(mage)loft(s,[brass,cloth],[[-.129,.216,.203],[-.104,.212,.202],[.119,.139,.156]]);
    const arm=s.finish();
    s=section(arm);shoulder(s,i);plates.push(s.finish());
    s=section(arm);clasp(s,i*.137,.12,.211,.071,sapphire);ornaments.push(s.finish());
    s=section(arm,0,-.309);
    loft(s,[hide,sole,brown,hide],[[-.293,.095,.098],[-.242,.114,.119],[-.187,.117,.121],[-.07,.133,.137],[.012,.139,.141]]);
    if(mage)loft(s,[sea,brass,indigo],[[-.195,.159,.164],[-.183,.184,.185],[-.147,.176,.175],[.033,.13,.133]]);
    else {
      oval(s,sole,0,0,0,.127,.113,.127,7);
      s.shape(brass,0,-.068,0,.267,.026,.267);
      s.shape(hide,0,-.212,0,.236,.037,.245);
    }
    // Equipped gauntlets replace this section. Bare fists keep the portrait skin tone.
    const crease=new Color(skin).lerp(new Color(0x76382d),.34).getHex()
    const knuckleLight=new Color(skin).lerp(new Color(0xffd697),.17).getHex()
    oval(s,skin,i*.014,-.335,-.013,.099,.108,.093)
    for(let k=0;k<4;k++){
      const dy=[-.076,-.031,.017,.061][k],r=[.022,.025,.026,.023][k]
      const tip=[.057,.078,.083,.074][k]
      // The fingers curl back toward the shaft. The little finger is shorter.
      oval(s,skin,i*.045,-.335+dy,tip,.063,r,.042,6)
      oval(s,crease,-i*.038,-.34+dy,tip-.007,.038,r*.94,.029,5)
      oval(s,knuckleLight,i*.078,-.333+dy,tip-.011,.031,r*.91,.037,5)
    }
    sweep(s,skin,[[-i*.073,-.271,.018,.046],[-i*.093,-.301,.054,.042],
      [-i*.072,-.324,.097,.036],[-i*.035,-.337,.114,.027]],7,.95)
    const fore=s.finish(),grip=group(fore,0,-.333);
    limbs.push({arm,fore,grip,leg,shin,foot,i});
  }
  return {limbs,hood,hat,openHelm,crest,baseTorso:[neck,coat],skirt};
}
// Both rigs use the same shoulder, hip and wrist pivots. Only the Ultra
// boot has an independent ankle. Each piece replaces its covered body part.
export function fittedParts(section,chest,limbs){
  const parts=[];
  function build(slot,parent,name,draw){
    const s=section(parent);
    draw(s);
    const part=s.finish();
    part.name=name;
    parts.push([slot,part]);
  }
  build('armor',chest,'Arming coat',s=>{
    loft(s,[dark,navy,dark,navy],[
      [.047,.268,.175],[.072,.267,.175],[.39,.266,.175],[.636,.292,.176],[.728,.162,.142]
    ],12);
    loft(s,[dark,steel,dark],[[.632,.193,.169],[.739,.179,.168],[.774,.178,.169],[.922,.141,.135]],12);
  });
  for(const {arm,fore,leg,shin,foot,i} of limbs){
    build('armor',arm,'Sleeve',s=>{
      loft(s,[dark,navy,dark,steel,dark],[
        [-.358,.103,.106],[-.306,.118,.12],[-.256,.115,.118],
        [-.202,.134,.138],[-.177,.134,.138],[.031,.105,.109]
      ],10);

    });
    build('legs',leg,'Cuisses',s=>{
      loft(s,[dark,steel,steel,dark,navy],[
        [-.382,.123,.125],[-.356,.145,.147],[-.274,.155,.156],
        [-.117,.164,.165],[-.086,.163,.16],[.057,.142,.134]
      ],10);
      // Knee cap wraps the front, with a ridge running into the thigh.
      for(const side of sides){
        const p=(x,y,z)=>[x*side,y,z];
        const top=p(0,-.18,.188),wing=p(.148,-.288,.101),point=p(0,-.392,.148),peak=p(0,-.305,.22);
        s.face(side>0?steel:light,[top,wing,peak]);
        s.face(steel,[peak,wing,point]);
        s.face(dark,[point,wing,p(.121,-.348,.054),p(0,-.409,.121)]);
      }
    });
    build('boots',shin,'Greaves',s=>{
      oval(s,dark,0,0,0,.123,.104,.124);
      loft(s,[dark,steel,steel,light,dark],[
        [-shinLength-.033,.115,.129],[-.268,.123,.135],[-.143,.145,.153],
        [-.094,.153,.162],[-.066,.156,.164],[-.027,.139,.144]
      ],10);
      for(const side of sides){
        const p=(x,y,z)=>[x*side,y,z];
        s.face(side>0?steel:light,[p(0,-.286,.145),p(.105,-.095,.128),p(0,-.059,.187)]);
      }
      s.gem(0,-.105,.178,.046,.052,.017,[shine,brass,0x9e5926,brass]);
    });
    build('boots',foot||shin,'Sabatons',s=>{
      const ankle=foot?0:-shinLength;
      const rows=[[-soleHeight,.146,.236,.075],[-.135,.156,.245,.076],[-.097,.153,.241,.077],
        [-.063,.147,.221,.068],[-.037,.138,.157,.018],[.045,.119,.13,0]];
      loft(s,[ink,dark,steel,light,steel],rows.map(([y,w,d,z])=>[y+ankle,w,d,0,z]),10);
    });
    build('gloves',fore,'Gauntlets',s=>{
      oval(s,dark,0,-.003,0,.119,.116,.122);
      loft(s,[dark,steel,steel,dark,steel,light,steel,dark],[
        [-.446,.071,.074],[-.414,.1,.113],[-.349,.122,.123],
        [-.29,.108,.114],[-.259,.107,.111],[-.144,.144,.146],
        [-.092,.155,.159],[-.064,.151,.155],[-.027,.119,.128]
      ],10);
      oval(s,steel,-i*.083,-.327,.071,.048,.076,.053,6);
      s.gem(0,-.148,.148,.052,.078,.034,[light,steel,dark,steel]);
    });
  }
  return parts;
}
export function trialCape(s,mage){
  for(const i of sides){
    const p=(x,y,z)=>[x*i,y,z];
    s.face(mage?sea:navy,[p(.34,-.063,-.019),p(0,-.241,-.076),p(0,-.298,-.081),p(.35,-.119,-.021)]);
    s.face(brass,[p(.35,-.119,-.025),p(0,-.298,-.084),p(0,-.327,-.085),p(.353,-.145,-.024)]);
    s.face(brass,[p(0,-1.073,-.113),p(.286,-1.183,-.089),p(.287,-1.205,-.091),p(0,-1.106,-.116)]);
    for(let j=0;j<3;j++){
      const x=.286-j*.044,y=-.426-j*.084;
      s.face(j===1?brass:shine,[p(x,y,-.106),p(x-.026,y-.069,-.11),p(.085,y-.129,-.119),p(.093,y-.09,-.115)]);
    }
  }
  s.gem(0,-.26,-.087,.079,.099,-.03,[brass,shine,brass,shine]);
  s.gem(0,-.26,-.117,.047,.062,-.03,mage?sapphire:ruby);
  s.gem(0,-.601,-.168,.063,.087,-.029,mage?sapphire:ruby);
}
export function carvedStaff(s,ornate){
  sweep(s,0x925022,[[0,-.878,0,.04],[.019,-.72,0,.055],[0,-.354,0,.045],[0,.379,0,.049],[-.048,.673,0,.062],[.006,.837,0,.079],[-.028,.991,0,.094]],8);
  sweep(s,0xb56423,[[-.028,.946,0,.089],[.107,1.069,0,.066],[.153,1.202,0,.061],[.082,1.336,0,.077],
    [-.027,1.393,0,.066],[-.177,1.269,0,.058],[-.192,1.161,0,.042],[-.136,1.085,.008,.033],[-.086,1.112,.03,.008]],8);
  sweep(s,brass,[[.021,1.018,.07,.026],[.108,1.123,.061,.021],[.113,1.254,.066,.018],[-.026,1.392,.054,.017],[-.145,1.28,.051,.004]]);
  for(const y of [-.81,.283,.371,.855]){
    const width=y>.7?.192:.132;
    s.shape(brass,0,y,0,width,.069,width);
    s.shape(steel,0,y,0,width+.007,.039,width+.007);
  }
  oval(s,teal,-.023,1.203,0,.114,.116,.114,10);
  oval(s,ice,-.051,1.226,.093,.051,.05,.022,6);
  clasp(s,-.023,.91,.078,.068,ruby);
  if(ornate)for(const i of sides)sweep(s,light,[[.03*i,1.028,0,.04],[.243*i,1.098,0,.042],[.287*i,1.334,0,.004]]);
}
export function sunShield(s,ornate){
  const rows=[[-.057,.408],[-.012,.428],[.038,.418],[.069,.385],[.061,.351],[.093,.316],[.128,.187],[.152,.137],[.19,.082]];
  loft(s,[dark,steel,light,brass,steel,navy,brass,shine],rows,28,([z,r],a)=>[r*sin(a),r*cos(a),z]);
  s.star(brass,0,0,.147,.337,.026);
  oval(s,shine,0,0,.188,.112,.112,.056,10);
  for(let j=0;j<12;j++){
    const a=j*PI/6;
    s.gem(.366*sin(a),.366*cos(a),.075,.024,.024,.019,[shine,brass,brass,shine]);
  }
  s.star(brass,0,0,-.062,.254,-.034);
  if(ornate)clasp(s,0,0,.241,.085,sapphire);
}
