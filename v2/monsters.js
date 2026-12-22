import {finishField,bevel,wornStone,muscle} from './field-sculpt.js'
import {arthropods,throwers,buildMiner,buildCreeper,buildWraith} from './underground-art.js';
import {buildRat,buildViper,buildStag,buildBoar,buildEel,buildSpirit} from './cavern-fauna.js';
import {vaultForms,buildVaultCreature,poseVaultCreature} from './ashen-hall/creatures.js';
import {buildMage,poseMage} from './mage-art.js';
import * as T from 'three';
import {spiderType} from './habitats.js';

const templates=new Map();
const hide=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.85});
const luminous=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const pelt=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
const shell=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.43,metalness:.13});
const iron=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.58,metalness:.32});
const stone=muscle;
const spike=new T.ConeGeometry(.5,1,5).toNonIndexed();
const shaft=new T.CylinderGeometry(1,1,1,6,1,true).toNonIndexed();
const cube=bevel;
const gem=new T.OctahedronGeometry(.5);

// Bake rigid parts once per species. Clones share buffers and material.
const signatures={
  'Void stalker':'void','Lava Spider':'magmaPlate','Elder Rift Wyrm':'rift',
  Flinttusk:'splitTusk',Thornjaw:'briarJaw','Featherfang Guard':'plume',
  'Frost Hound':'rimeHound','Cinder Hound':'coalHound',
  'Rainfang Guard':'rainGuard',Cinderweb:'cinderWeb','Ice Spider':'iceFan',
  'Basalt Golem':'basalt','Basalt Golem Captain':'basalt',
  'Hollow Howl':'howl','Thornjaw Guard':'thorn','Rainfang':'rain','Flinttusk Guard':'flint',
  'The Rampart Breaker':'rampart','Duskhorn':'horn','Glacier Golem':'glacier','Glacier Golem Captain':'glacier',
  'Cinder magistrate':'judge','Kennel scouts':'kennel','Lock wardens':'lock','Barracks relief':'relief',
  'Revenue scouts':'revenue','Pay escort':'escort','Prism watchers':'prism','Skyhold Warden':'sky'
};
const shoals={
  'Brook spider':[0x164254,0x42aa97,0xc1ffd5],
  'Marsh spider':[0x293f3b,0x8c9d43,0xc5f796],
  'Reef spider':[0x183c65,0xe57953,0xffc895],
  'Abyss spider':[0x171836,0x5258a8,0x70e3ff],
  'Glacial spider':[0x24547f,0x91c6ec,0xe1f9ff]
};
const palettes={
  water:[0x123750,0xb5efff,0x259bad,0x71f7ff],
  scrub:[0x825030,0xffdfa1,0xc28746,0xff8427],
  pine:[0x34494b,0xe7ddb7,0x779586,0xffb322],
  fire:[0x46202c,0xffbb56,0xcc4220,0xff6925],
  frost:[0x436799,0xe5fbff,0x91cbee,0x2cdfff],
  moor:[0x48345a,0xeac8eb,0x926eaa,0xff52af],
  clay:[0x843728,0xffcf99,0xcc6943,0xffcb31]
};
function build(kind,dragonType,biome,role,tier,name,ashfall){
  const root=new T.Group(), body=new T.Group();
  root.add(body);
  body.name='body';
  function part(name,x,y,z){
    const positions=[],colors=[],joint=new T.Group();
    const coat=['wolf','stag','boar','ashJackal'].includes(kind),smooth=[];
    body.add(joint);
    joint.name=name;
    joint.position.set(x,y,z);
    function add(color,x,y,z,w,h,d,rx=0,rz=0,shape=stone){
      const rgb=new T.Color(color),v=new T.Vector3(),rot=new T.Euler(rx,0,rz);
      const a=(shape===cube&&kind==='golem'?wornStone:shape).attributes.position;
      if(coat&&shape===stone)smooth.push([positions.length/3,x,y,z,w,h,d,rot]);
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i);
        v.set(v.x*w,v.y*h,v.z*d).applyEuler(rot);
        positions.push(v.x+x,v.y+y,v.z+z);
        // Bake cavity shade into the lower edges of each plate, tuft and joint.
        const shade=.912+.266*v.y/Math.max(w,h,d)+.055*Math.sin(13*v.x+27*v.y+6*v.z);
        colors.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
      }
    }
    // A tapered bone between arbitrary joint centers. Local +Y is the narrow end.
    add.link=(tint,start,end,r1,r2=r1)=>{
      const axis=new T.Vector3(...end).sub(new T.Vector3(...start)),length=axis.length();
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
      const rgb=new T.Color(tint),p=new T.Vector3();
      const a=shaft.attributes.position;
      for(let i=0;i<a.count;i++){
        p.fromBufferAttribute(a,i);
        const t=p.y+.5,r=r1+(r2-r1)*t;
        p.set(p.x*r,length*t,p.z*r).applyQuaternion(q);
        positions.push(p.x+start[0],p.y+start[1],p.z+start[2]);
        const shade=.81+.19*t;
        colors.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
      }
    };
    // Join consecutive elliptical sections without seams. Counterclockwise
    // sections are supplied in the XZ plane from bottom to top.
    add.skin=(rings,paint)=>{
      const sides=rings[0].length;
      for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
        const next=(j+1)%sides,a=rings[i-1],b=rings[i];
        const tint=new T.Color(paint(i,j));
        for(const v of [a[j],b[j],a[next],b[j],b[next],a[next]]){
          positions.push(...v);
          colors.push(tint.r,tint.g,tint.b);
        }
      }
    };
    add.finish=(material=hide)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.computeVertexNormals();
      if(smooth.length&&material===hide){
        // Blend the faceted normals into oval guard-hair clumps. Retain the
        // original hard edges on noses, teeth, claws and metal.
        const pos=g.attributes.position,norm=g.attributes.normal,u=new T.Vector3(),v=new T.Vector3();
        for(const [start,x,y,z,w,h,d,rot] of smooth){
          const rotation=new T.Quaternion().setFromEuler(rot),inverse=rotation.clone().invert(),origin=new T.Vector3(x,y,z);
          for(let i=start;i<start+stone.attributes.position.count;i++){
            u.fromBufferAttribute(pos,i).sub(origin).applyQuaternion(inverse);
            u.set(u.x/(w*w),u.y/(h*h),u.z/(d*d)).normalize().applyQuaternion(rotation);
            v.fromBufferAttribute(norm,i).lerp(u,.68).normalize();
            norm.setXYZ(i,v.x,v.y,v.z);
          }
        }
        material=pelt;
      }
      // Bake cool underplanes and a narrow warm bevel into each rigid part.
      // Unlike a scene light, these accents stay on the ridges as limbs rotate.
      if(material!==luminous){
        const {normal:n,color:c}=g.attributes
        for(let i=0;i<c.count;i++){
          const up=n.getY(i),edge=Math.max(0,.56*n.getX(i)+.72*up-.42*n.getZ(i))
          const light=.825+.205*up+.14*edge,rim=.057*edge**4
          c.setXYZ(i,c.getX(i)*light+rim,c.getY(i)*(light+.027)+rim*.87,c.getZ(i)*(light+.09-.072*up)+rim*.72)
        }
      }
      if(material!==luminous)material=finishField(g,material,kind,name,...finishPalette)
      joint.add(new T.Mesh(g,material));
    };
    return add;
  }
  const core=part('core',0,0,0),dark=0x202034,ivory=0xffe6ac;
  // Keep ember eyes and mouths warm. Cool the outer edges against the lava.
  const palette=ashfall?[0x29394d,0xe1eff6,0xc86137,0xff9b34]:palettes[biome];
  const [base,pale,accent,glow]=palette??palettes.scrub;
  let finishPalette=[base,accent,pale,glow];
  const kit={part,core,gem,cube,spike,base,accent,pale,glow};
  if(kind==='stag'){
    buildStag(kit);
  }else if(arthropods.has(kind)){
    buildCreeper(kind,{...kit,artRole:role});
  }else if(kind==='miner'){
    buildMiner(role,{...kit,biome});
  }else if(kind==='wraith'){
    buildWraith(role,kit);
  }else if(kind==='viper'){
    buildViper({part,core,gem,cube});
  }else if(rats.has(kind)){
    buildRat(kind,{part,core,gem,cube,spike});
  }else if(vaultForms.has(kind)){
    buildVaultCreature(kind,{part,core,cube,gem,spike,luminous,role});
  }else if(kind==='binder'||kind==='iceMage'||kind==='emberMage'){
    buildMage(kind,{part,core,cube,spike,luminous,ashfall});
  }else if(kind==='boar'){
    buildBoar(role,{...kit,biome});
  }else if(kind==='eel'){
    buildEel(role,kit);
  }else if(kind==='spirit'){
    buildSpirit(role,{...kit,luminous});
  }else if(kind==='spider'){
    const type=biome==='water'?'water':spiderType(biome);
    const [base,accent,glow]={
      water:shoals[role]??[0x103655,0x239da8,0x81f4ff],
      shadow:biome==='frost'?[0x244d82,0x92deff,0xe7ffff]:[0x221536,0x773cb2,0xc797ff],
      poison:[0x253926,biome==='scrub'?0xa69727:0x508536,0xcbff45],
      lava:ashfall?[0x2e3d51,0xbd7337,0xffbc35]:[0x42202b,0xbd3816,0xffaf20]
    }[type];
    finishPalette=[base,accent,pale,glow];
    const mark=part('mark',0,0,0);
    if(role==='widow'){
      // A short brass spinneret on the face feeds a single forward cast.
      core(0x63301c,0,.505,.712,.305,.249,.249)
      core(0xd68b43,0,.51,.812,.218,.188,.137)
      core(dark,0,.51,.865,.135,.126,.058)
      const silk=part('silk',0,.51,.88)
      const thread=0xe8fbff,shadow=0x98cde6
      silk.link(thread,[0,0,0],[0,.119,1.033],.028,.016)
      for(const s of [-1,1]){
        silk.link(shadow,[s*.041,.004,0],[-s*.037,.108,.536],.012,.009)
        silk.link(shadow,[-s*.037,.108,.536],[0,.119,1.033],.009,.012)
      }
      // The leading knot opens into a small radial net, visible in profile and overhead.
      const hub=[0,.119,1.033],rim=[]
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,r=i%2?.178:.257
        const end=[Math.cos(a)*r,.119+Math.sin(a)*r,1.165+.092*Math.sin(a)]
        rim.push(end)
        silk.link(thread,hub,end,.014,.009)
      }
      for(let i=0;i<8;i++)silk.link(shadow,rim[i],rim[(i+1)%8],.012,.012)
      silk(thread,...hub,.115,.103,.144,0,0,gem)
      silk.finish(luminous)
    }
    // The dorsal structures sit between the leg hinges. Keep the strike end clear.
    if(role==='magmaPlate')for(let i=0;i<3;i++){
      core(0x241e2a,0,1.164-i*.027,-.716+i*.264,.784-i*.09,.307,.282,-.186,0,gem)
      mark(0xff932e,0,1.265-i*.027,-.713+i*.264,.419-i*.05,.132,.161,-.186,0,gem)
    }
    if(role==='cinderWeb'){
      for(let i=0;i<3;i++){
        const z=-.83+i*.278,h=i===1?1.325:1.221
        core(0x312134,0,h,z,.39,.32,.33,-.25,0,gem)
        mark(0xff7525,0,h+.071,z,.259,.24,.22,-.25,0,gem)
        for(const s of [-1,1])mark.link(0xffbf56,[0,h+.093,z],[s*.438,h-.259,z+.104],.032,.014)
      }
    }
    if(role==='iceFan')for(const s of [-1,1])for(let i=0;i<3;i++){
      const x=s*(.185+i*.082),z=-.659+i*.208
      core(i===1?0x5cb4ea:0xd5faff,x,1.214-i*.052,z,.179,.643-i*.086,.212,-.57,-s*.416,gem)
      mark(0xbfffff,x,1.253-i*.052,z+.065,.063,.392-i*.063,.09,-.57,-s*.416,gem)
    }
    if(role==='rainGuard')for(const s of [-1,1]){
      core(0x124d50,s*.37,.986,-.48,.37,.44,.78,-.32,-s*.24)
      for(let j=0;j<3;j++)mark(0x77efdb,s*.434,1.115-j*.052,-.678+j*.211,.114,.171,.113,-.32,0,gem)
      core.link(0xdfefcd,[s*.208,.553,.54],[s*.266,.321,.78],.075,.008)
    }
    if(role==='rain')for(const s of [-1,1]){
      core(0x41959e,s*.271,.804,-.744,.264,.627,.68,-.671,s*.274);
      core(0xacfff2,s*.231,1.108,-.731,.11,.496,.122,-.891,s*.283,gem);
    }
    if(role==='sap')for(const s of [-1,1]){
      core(0xdc7816,s*.351,1.04,-.512,.44,.497,.482);
      core(0xffdc6d,s*.364,1.16,-.488,.27,.278,.339,0,0,gem);
    }
    core(base,0,.74,-.42,1.19,1.02,1.36);
    for(let i=0;i<3;i++){
      const z=-.81+i*.255;
      core(i===1?accent:base,0,.86,z,1.08-Math.abs(i-1)*.19,.79-Math.abs(i-1)*.18,.54,-.16+i*.17);
      for(const s of [-1,1])core(glow,s*(.2-i*.045),1.19-Math.abs(i-1)*.09,z,.14,.075,.28,-.18+i*.21,s*.3,gem);
    }
    core(dark,0,.56,.27,.88,.72,.95);
    for(const s of [-1,1]){
      core(accent,s*.22,1.12,-.4,.24,.2,.69,0,s*.32);
      mark(glow,s*.12,.63,.682,.19,.2,.14,0,0,gem);
      mark(glow,s*.268,.697,.572,.11,.12,.13,0,0,gem);
      if(type==='water'){
        if(role==='Reef spider'||role==='Glacial spider')for(let j=0;j<3;j++)
          core(j===1?glow:accent,s*(.225+j*.075),1.15-.041*j,-.588+j*.17,.136,.442-.04*j,.124,-.49,-s*(.32+.136*j),role==='Reef spider'?spike:gem);
        if(role==='Abyss spider')core.link(glow,[s*.27,.667,.504],[s*.357,.873,.813],.021,.008);
        if(role==='Marsh spider')core(accent,s*.345,1.037,-.517,.317,.304,.7,-.562,s*.29,gem);
        for(let i=0;i<3;i++){
          core(accent,s*(.38+i*.034),.87-i*.06,-.71+i*.26,.36,.19,.52,-.37,-s*.58,gem)
          mark(glow,s*.3,1.08-i*.04,-.66+i*.24,.16,.1,.14,0,0,gem)
        }
      }else if(type==='shadow'){
        core(accent,s*.36,1.05,-.65,.21,.71,.28,-.85,-s*.46,spike);
        mark(glow,s*.24,1.175,-.4,.1,.14,.58,0,s*.49,gem);
      }else if(type==='poison'){
        for(const z of [-.59,-.26]){
          core(accent,s*.44,.91,z,.38,.42,.38);
          mark(glow,s*.46,1.08,z,.17,.12,.17);
        }
      }else{
        core(dark,s*.37,1.06,-.45,.34,.53,.53,-.39,-s*.56,gem);
        for(const z of [-.59,-.26])mark(glow,s*.32,1.08,z,.53,.096,.09,0,-s*.65,cube);
      }
      core(base,s*.176,.475,.652,.25,.28,.29);
      core.link(accent,[s*.278,.492,.481],[s*.442,.411,.739],.079,.047);
      core.link(dark,[s*.442,.411,.739],[s*.317,.35,.885],.055,.006);
      core(accent,s*.176,.756,.398,.272,.21,.431,-.34,-s*.45,gem);
      mark(glow,s*.122,.789,.541,.081,.083,.102,0,0,gem);
      core.link(pale,[s*.19,.47,.77],[s*.127,.24,.84],.081,.009);
      for(const pair of [-1,1]){
        const legs=part('leg'+s+','+pair,s*.27,.56,.19);
        for(const i of [0,2]){
          const n=i+(pair+1)/2,z=(n-1.5)*.6;
          const reach=Math.abs(z)>.5?.66:.94;
          const hip=[s*.02,0,.25*z],knee=[s*reach,.38-.07*(n%2),z*.78];
          const ankle=[s*(reach+.19),-.31,z*1.04],toe=[s*(reach+.26),-.557,z*1.11];
          legs.link(base,hip,knee,.103,.066);
          legs(accent,...knee,.224,.218,.243,0,0,gem);
          legs.link(base,knee,[knee[0]+s*.054,knee[1]+.141,knee[2]-.078],.068,.005);
          legs.link(dark,knee,ankle,.088,.049);
          legs(accent,...ankle,.127,.13,.135);
          legs.link(base,ankle,toe,.064,.008);
        }
        legs.finish(shell);
      }
    }
    mark(glow,0,1.19,-.4,.27,.19,.49,0,0,gem);
    mark.finish(luminous);
  }else if(kind==='skeleton'||kind==='giant'){
    const giant=kind==='giant';
    const royal=!!tier||/captain|chief|lord|king/i.test(name);
    const ice=/ice|glacier|frost/i.test(name)||biome==='frost';
    const ash=/magma|slag|pyre/i.test(name)||biome==='fire';
    const bow=/archer/i.test(name),mage=/mage|frost skeleton/i.test(name);
    const steel=ashfall?0x435970:ice?0x91c4db:0x939ba3,trim=ashfall?0xd9edf5:royal?0xffce64:ice?0xc5edff:0xca8543;
    const bone=giant?(ice?0x6996b2:ash?0x965043:0xbf8658):0xe6d4af;
    const leather=ashfall?0x382a2b:0x533329,wrap=ashfall?0x253549:ice?0x20475e:ash?0x511e28:0x753128;
    const lean=giant?(ash?.26:ice?.16:.09):.105;
    if(giant){
      core(bone,0,1.26,0,1.23,1.23,.96);
      core(bone,0,1.59,lean*.3,1.66,.93,1.01);
      core(wrap,0,.85,0,1.26,.48,1);
      core(leather,0,.99,0,1.29,.21,1.03);
      core(trim,0,.99,.495,.27,.2,.08,0,0,cube);
      core(dark,0,.99,.54,.15,.09,.046,0,0,cube);
      for(const s of [-1,1]){
        core(bone,s*.285,1.55,.345,.74,.45,.39,0,s*.12);
        core(leather,s*.27,.802,.422,.29,.37,.093,0,s*.13,cube);
        core(trim,s*.27,.85,.476,.09,.09,.05,0,0,gem);
        core.link(wrap,[-.32,1.05,s*.362],[.19,1.46,s*.506],.089,.095);
        core.link(wrap,[.19,1.46,s*.506],[.564,1.79,s*.296],.095,.106);
      }
      core(trim,.28,1.53,.544,.235,.235,.07,0,0,gem);
      core(ice?pale:dark,0,1.7,-.29,1.54,.64,.74);
    }else{
      core(bone,0,1.27,-.09,.137,.99,.145,0,0,cube);
      core(bone,0,1.408,.183,.092,.44,.1,0,0,cube);
      for(const s of [-1,1]){
        core.link(bone,[0,1.585,.067],[s*.367,1.565,.018],.047,.068);
        for(let i=0;i<4;i++){
          const w=.309-i*.036,y=1.495-i*.121;
          core.link(bone,[0,y,-.066],[s*w,y+.022,.016],.049,.038);
          core.link(bone,[s*w,y+.022,.016],[s*w*.84,y-.022,.142],.038,.036);
          core.link(bone,[s*w*.84,y-.022,.142],[s*.038,y-.051,.182],.036,.026);
        }
        core(wrap,s*.152,1.35,-.235,.34,s===1?.84:1.11,.073,.15,s*.14,cube);
      }
      core(leather,0,1.005,0,.602,.145,.424);
      core(trim,0,1.012,.213,.173,.14,.051,0,0,gem);
      core(wrap,0,1.643,0,.91,.214,.5);
    }
    const head=part('head',0,giant?1.967:1.9,lean);
    head(bone,0,.028,0,giant?.81:.61,.62,.57);
    head(bone,0,-.155,.11,giant?.615:.37,.22,.34,0,0,cube);
    head(dark,0,-.135,.286,giant?.43:.28,.062,.049,0,0,cube);
    head(giant?bone:dark,0,-.038,.28,giant?.184:.083,.139,.141,0,0,giant?stone:gem);
    if(giant){
      head(dark,0,.222,-.07,.8,.325,.68);
      head(dark,0,-.249,.12,.58,ash?.31:.47,.37,Math.PI,0,spike);
    }else{
      for(let i=-2;i<=2;i++)head(bone,i*.052,-.133,.315,.037,.053,.034,0,0,cube);
      head(mage?wrap:steel,0,.22,-.046,.666,mage?.52:.253,.622);
    }
    if(royal){
      head(trim,0,.236,0,giant?.853:.697,.116,.687);
      for(let i=-1;i<=1;i++)head(trim,i*.217,.39,.046,.167,i?.429:.62,.207,0,-i*.233,gem);
    }
    for(const s of [-1,1]){
      head(dark,s*.124,.034,.237,.207,.159,.12,0,s*.19);
      head(glow,s*.124,.035,.292,.083,.065,.04,0,0,gem);
      head(giant?dark:bone,s*.146,.115,.244,.274,.081,.115,0,s*.236);
      if(giant){
        head(ivory,s*.193,-.103,.318,.106,.243,.108,.18,-s*.15,spike);
        head(bone,s*.363,.023,-.038,.188,.278,.146,0,-s*.54);
        head(dark,s*.268,-.116,.095,.154,.366,.276,0,-s*.31);
      }
      const leg=part('leg'+s,s*(giant?.32:.19),.86,s*(ash?.108:.044));
      const width=giant?.42:.118;
      leg(bone,0,-.172,.031,width*1.13,.48,width*1.15,-.19);
      leg(giant?leather:bone,0,-.554,.018,width,.394,width,.14,0,stone);
      leg(giant?dark:bone,0,-.37,.069,width+.086,.2,width+.077);
      leg(steel,0,-.408,width*.5+.084,width*.84,.257,.102,.17,0,gem);
      leg(giant?dark:bone,0,-.763,.059,width+.083,.19,width+.18,0,0,stone);
      leg(trim,0,-.641,0,width+.035,.052,width+.044,0,0,cube);
      leg.finish();
      const arm=part('arm'+s,s*(giant?.705:.433),1.57+(s<0&&giant?.056:0),lean*.4);
      arm(bone,0,-.18,.04,width*1.29,.734,width*1.24,-.16);
      arm(bone,0,-.55,.231,width,.53,width,-1.21,0,stone);
      arm(leather,0,-.567,.294,width+.073,.209,width+.079,-1.21,0,cube);
      arm(bone,0,-.61,.436,width+.084,width+.073,width+.094);
      arm(s<0?dark:wrap,0,0,0,giant?.68:.33,giant?.58:.29,giant?.7:.36);
      if(s<0||royal){
        arm(steel,0,.105,0,giant?.744:.402,giant?.48:.288,giant?.775:.419);
        arm(trim,0,.02,0,giant?.798:.431,.097,giant?.825:.453);
        if(giant)for(let k=-1;k<=1;k++)
          arm(ashfall?trim:ice?pale:ash?dark:trim,s*.145,.29,k*.189,.19,(ice?.69:.48)-Math.abs(k)*.136,.196,0,-s*.508,spike);
      }
      if(s===1){
        if(bow){
          for(const t of [-1,1]){
            arm(leather,0,-.61+t*.293,.577,.079,.689,.092,t*.43,0,cube);
            arm(trim,0,-.61+t*.67,.633,.078,.245,.083,-t*.74,0,cube);
          }
          arm(ivory,0,-.61,.546,.015,1.49,.015,0,0,cube);
        }else if(mage){
          arm(leather,0,-.388,.491,.095,1.848,.095,.23,0,cube);
          arm(steel,0,.46,.69,.363,.471,.283,.23,0,gem);
          arm(glow,0,.664,.737,.243,.445,.243,.23,0,gem);
        }else if(giant){
          const maul=part('maul',0,-.61,.436);
          maul.link(leather,[0,-.29,0],[0,.92,0],.076,.092);
          maul(trim,0,-.269,0,.216,.16,.214);
          if(ice){
            maul(dark,0,.85,0,.713,.369,.379,0,0,cube);
            for(const t of [-1,1])maul(pale,t*.341,.85,0,.494,.457,.451,0,0,gem);
          }else if(ash){
            maul(dark,0,.76,0,.572,.768,.545);
            for(const y of [.632,.894])maul(glow,0,y,0,.565,.081,.544);
          }else{
            maul(steel,0,.8,0,.511,.744,.511);
            for(const t of [-1,1])maul(trim,t*.242,.8,0,.211,.476,.238,0,-t*1.57,spike);
          }
          maul.finish(iron);
        }else{
          arm(leather,0,-.563,.45,.088,.454,.107,.23,0,cube);
          arm(trim,0,-.396,.49,.49,.084,.115,.23,0,cube);
          arm(steel,0,.085,.604,.165,.94,.074,.23,0,cube);
          arm(0xeefaff,0,.646,.736,.2,.236,.1,.23,0,spike);
        }
      }else if(!giant&&!bow&&!mage){
        arm(steel,0,-.47,.52,.93,1.07,.24);
        arm(base,0,-.47,.575,.806,.944,.239);
        arm(trim,0,-.47,.69,.37,.666,.104,0,0,gem);
        arm(ivory,0,-.47,.75,.185,.19,.11,0,0,gem);
      }
      arm.finish();
    }
    head.finish();
  }else if(kind==='golem'){
    const [rock,,edge,fire]=palette??[0x4f5d77,null,0x919eaf,0xff9221];
    const forged=/iron|basalt|magistrate/i.test(name),crystal=/amber|ice|glacier|frost/i.test(name);
    const crest=tier||/captain|titan|warden/i.test(name);
    const mineral=crystal?pale:forged?0xba885f:edge;
    if(crest){
      for(let i=-1;i<=1;i++){
        core(0xbc874a,i*.244,2.17,-.145,.224,i?.51:.75,.297,-.23,-i*.258,gem);
        core(fire,i*.244,2.18,-.046,.119,i?.272:.46,.163,-.23,-i*.258,gem);
      }
    }
    for(const s of [-1,1]){
      core(rock,s*.264,1.398,-.375,.562,.889,.417,-.219,s*.18);
      core(mineral,s*.327,1.53,-.574,.323,.467,.137,-.219,s*.18,gem);
      core(dark,s*.278,1.238,-.542,.427,.144,.125,0,s*.225,cube);
    }
    core(dark,0,.84,0,.86,.61,.69);
    core(rock,0,1.32,0,1.32,.99,.89);
    for(const s of [-1,1]){
      core.link(dark,[s*.429,1.708,.47],[s*.391,1.609,.488],.014,.008);
      core.link(dark,[s*.391,1.609,.488],[s*.344,1.585,.493],.009,.003);
      core(0xb2b9bf,s*.477,1.686,.48,.104,.051,.032,0,s*.42,gem);
      for(let j=0;j<3;j++)core(dark,s*(.227+.07*j),1.219-.036*j,.381,.034,.073,.053,.11,s*.71,gem);
    }
    for(const s of [-1,1]){
      core(edge,s*.36,1.575,.226,.53,.32,.5,-.12,s*.19,cube);
      core(0x4a555e,s*.393,1.364,.33,.44,.119,.174,0,s*.19,cube);
      core(0x8a5839,s*.467,1.41,.417,.106,.157,.048,0,s*.14,cube);
      core(dark,s*.418,1.636,.482,.043,.17,.044,0,s*.5,gem);
    }
    core(dark,0,1.83,.09,.78,.63,.68);
    core(edge,0,2.01,.09,.87,.39,.77);
    core(fire,0,1.82,.398,.5,.074,.08,0,0,cube);
    core(0xffec84,0,1.82,.444,.131,.143,.043,0,0,gem);
    core(dark,0,1.29,.41,.67,.79,.24,0,0,gem);
    core(fire,0,1.29,.48,.48,.628,.226,0,0,gem);
    core(0xffdb56,0,1.29,.565,.242,.366,.143,0,0,gem);
    for(const s of [-1,1]){
      core(rock,s*.215,1.971,.347,.437,.121,.218,0,s*.19,cube);
      core(fire,s*.382,1.352,.395,.079,.365,.059,0,-s*.49,cube);
      if(role==='night'||name==='Abyssal sentinel'){
        core.link(0x845ab5,[s*.317,1.893,.018],[s*.528,2.311,-.214],.153,.012)
        core(0xe4bdff,s*.303,1.851,.388,.152,.099,.118,0,s*.19,gem)
      }else if(role==='rivet'||name==='Ironbound golem'){
        for(let i=0;i<3;i++)core(0xc19562,s*.474,1.493-i*.143,.421,.096,.096,.09,0,0,gem)
        core(0x47525a,s*.491,1.742,-.138,.228,.651,.282,-.286,-s*.233,cube)
      }else if(/Amber/.test(name)){
        for(let j=0;j<3;j++)core(j===1?0xffc960:0xaa5424,s*(.345+j*.117),1.875-j*.03,-.09,.206,.495-j*.051,.23,-.301,-s*(.628+j*.127),gem)
      }else if(/Ashen/.test(name)){
        core(0x402f36,s*.415,1.789,-.242,.235,.681,.244,-.311,-s*.24,cube)
        for(let j=0;j<2;j++)core(0xff962d,s*.419,1.864+.123*j,-.173,.204,.045,.221,-.311,-s*.24,cube)
      }
      if(role==='horn'||role==='glacier'||role==='sky'){
        const ice=role==='glacier'
        core(ice?0xc3ebff:0xd8c3a6,s*.317,2.084,-.016,.241,.571,.249,-.562,-s*.522,ice?gem:spike);
        if(ice)for(let i=0;i<3;i++)core(i===1?0xcaeaff:accent,s*(.472+i*.141),1.784+i*.023,-.083,.223,.606-i*.095,.32,-.673,-s*.729,gem);
      }
      const arm=part('arm'+s,s*.72,1.57,0);
      if(role==='basalt'){
        // Hexagonal columns fractured along the shoulder line.
        for(let j=0;j<3;j++){
          const x=s*(.144-j*.148),h=.392-j*.071
          arm.link(0x352c42,[x,.073,-.161],[x+s*.071,h,-.244],.139,.109)
          arm.link(0xff8948,[x+s*.071,h,-.244],[x+s*.08,h+.049,-.253],.111,.102)
        }
      }
      if(role==='rampart'){
        arm(0x3e3233,s*.212,-.671,.258,.779,.659,.538,-.143,s*.12,cube);
        for(let i=-1;i<=1;i++)arm(0xdfab68,s*.213+i*.208,-.693,.562,.177,.408,.219,-.12,s*.146,gem);
      }
      arm(edge,0,0,0,.71,.63,.76);
      arm(rock,s*.08,.096,0,.68,.32,.71,-.04,s*-.13,cube);
      arm(0x4a555e,s*.14,.089,.006,.16,.37,.739,-.045,s*-.13,cube);
      arm(0xc69565,s*.14,.114,.381,.091,.091,.05,0,0,gem);
      arm(dark,s*.12,-.35,0,.43,.58,.47);
      arm(fire,s*.13,-.41,0,.51,.14,.5);
      arm(rock,s*.17,-.747,.09,.71,.65,.711);
      arm(0x454653,s*.162,-.548,.047,.628,.152,.603,0,s*.076,cube);
      arm(0x9a6246,s*.16,-.59,.052,.637,.044,.617,0,s*.076,cube);
      arm(edge,-s*.104,-.78,.2,.232,.26,.31);
      for(let i=-1;i<=1;i++)arm(edge,s*.17+i*.153,-.835,.38,.143,.222,.174,-.16,0,cube);
      if(forged){
        arm(dark,s*.15,.3,0,.49,.42,.62,0,-s*.21,cube);
        arm(mineral,s*.15,.51,0,.523,.091,.667,0,-s*.21,cube);
      }else{
        arm(rock,s*.191,.329,0,.321,.671,.362,0,-s*.56,gem);
        if(crystal)arm(mineral,s*.238,.469,-.073,.294,.818,.231,-.21,-s*.56,gem);
      }
      arm(fire,s*.123,.328,.072,.22,.38,.27,0,-s*.46,gem);
      arm(edge,s*.344,.201,-.045,.24,.59,.282,0,-s*.95,gem);
      for(let i=0;i<3;i++){
        arm(dark,s*(.071+i*.062),.146-i*.027,.358,.023,.085,.021,0,-s*.61,gem);
        arm(0x959d9f,s*(.028+i*.126),-.527,.351,.063,.064,.044,0,0,gem);
      }
      arm.finish(iron);
      const foot=part('leg'+s,s*.32,.77,0);
      foot(dark,0,-.19,0,.52,.6,.5);
      foot(rock,0,-.53,.07,.62,.51,.78);
      foot(edge,0,-.298,.21,.452,.386,.242,0,s*.19,gem);
      for(let i=-1;i<=1;i++)foot(mineral,i*.165,-.659,.328,.155,.183,.221,-.19,0,cube);
      foot.finish();
    }
  }else{
    const dragon=kind==='wyrm';
    const [fur,light,trim]=({
      fire:ashfall?[0x303e53,0xffdb83,0xdd5929]:[0x801d1a,0xffdc6d,0xff5018],
      ice:[0x336dac,0xe7fbff,0x72dcff],
      baby:[0xb34316,0xffda55,0xff871f],
      twin:[0x16367e,0xa9eeff,0x2d89de],
      hydra:[0x482576,0xf5a8ff,0xa54fce]
    })[dragonType]??(dragon?[0x862648,0xff8747,0xc44442]:palette??[0x364668,0xbbdfec,0x6785af]);
    if(dragon)core(fur,0,.88,-.06,.91,.88,1.86);
    else{
      core(fur,0,.977,-.105,.766,.669,1.48);
      core(fur,0,.903,-.548,.842,.829,.83);
      core(fur,0,.957,.255,.897,.991,.983);
      core(fur,0,1.226,.421,.77,.845,.778,-.23);
    }
    core(trim,0,1.03,.41,dragon?1.01:.874,1.07,.98);
    core(light,0,.94,.69,.64,.84,.54);
    const head=part('head',0,dragon?1.5:1.25,.63);
    if(dragon)core(fur,0,1.26,.5,.77,1.02,.76,.32);
    if(dragon){
      for(let i=0;i<4;i++)core(light,0,1.021+i*.119,.775+i*.051,.527-i*.043,.176,.211,.26);
      for(const s of [-1,1]){
        if(tier==='Gold'||tier==='Silver'){
          const metal=tier==='Gold'?0xffc153:0xd6efff
          head(metal,s*.192,.268,.396,.392,.121,.281,0,s*.21,gem)
          head.link(metal,[s*.269,.203,.178],[s*.673,.537,-.155],.113,.005)
        }
        if(dragonType==='ice'){
          for(let i=0;i<3;i++)head(i===1?0x658fce:0xc0fcff,s*(.223+.057*i),.353-.072*i,.147,.146,.57-.038*i,.182,-.89,-s*.396,gem)
        }else if(role==='rift'){
          head.link(0x643386,[s*.227,.263,.064],[s*.498,.647,-.181],.141,.062)
          head.link(0xffb1ff,[s*.498,.647,-.181],[s*.248,.884,-.263],.068,.004)
        }
        head.link(ivory,[s*.252,.432,-.049],[s*.405,.614,-.462],.104,.003);
        head(dark,s*.141,.081,.679,.084,.056,.083,.32);
        for(let j=0;j<3;j++)head(trim,s*.338,.102-j*.117,.034,.177,.421-j*.063,.206,-1.99,-s*.428,spike);
      }
    }else{
      for(const s of [-1,1]){
        head(light,s*.263,.013,.306,.2,.127,.193,.211,s*.287);
        head.link(fur,[s*.147,.154,.411],[s*.326,.214,.226],.044,.081);
        core.link(trim,[s*.298,1.003,-.533],[s*.347,.781,-.716],.164,.069);
      }
    }
    head(fur,0,.03,.15,.768,.685,.751);
    if(!dragon){
      head.link(trim,[0,.018,.28],[0,-.036,.724],.252,.118);
      head.link(light,[0,-.147,.3],[0,-.157,.687],.174,.077);
      head(dark,0,-.023,.72,.272,.179,.145);
      head(0x8d8390,-.039,.031,.768,.095,.034,.037);
    }else{
    head(dark,0,-.13,.48,.5,.21,.48);
    head(trim,0,-.015,.48,.55,.29,.56);
    head(dragon?dark:light,0,-.217,.45,.46,.135,.45);
    head(dark,0,.015,.706,.32,.15,.14);
    }
    for(const s of [-1,1]){
      if(!dragon){
        if(role==='void'){
          head.link(0x753e9b,[s*.216,.184,.31],[s*.453,.504,-.227],.121,.013)
          for(let i=0;i<3;i++)core(0xc399ff,s*.347,1.17,-.179-.159*i,.096,.284,.121,-.619,0,gem)
        }else if(role==='hell'){
          head.link(0xf2a245,[s*.269,.127,.177],[s*.378,.579,-.194],.123,.006)
        }else if(!role){
          // Regional coats change the profile at the withers and the jaw.
          if(biome==='pine')for(let j=0;j<3;j++)core(j===1?light:trim,s*.266,1.541-.086*j,.133-.172*j,.206,.586-.079*j,.214,-.943,-s*.289,spike)
          if(biome==='scrub')head(light,s*.278,-.16,.191,.211,.574,.192,-.433,s*.29,gem)
          if(biome==='clay')head(fur,s*.29,.264,.053,.236,.552,.224,-.934,-s*.587,spike)
          if(biome==='fire')for(let j=0;j<3;j++)head(trim,s*.266,.18-j*.104,.061,.149,.468,.157,-1.08,-s*.534,spike)
          if(biome==='frost')core(light,s*.338,1.266,.262,.447,.882,.556,-.21,-s*.26)
        }
        if(role==='briarJaw'){
          head.link(0xe9d2a3,[s*.206,-.194,.516],[s*.242,.064,.643],.069,.012)
          for(let i=0;i<3;i++)head.link(i===1?0xc7e19b:0x825c39,[s*.311,.118-i*.112,.224],[s*(.47+.044*i),.368-i*.184,-.054],.096,.007)
        }
        if(role==='plume'){
          for(let k=0;k<4;k++){
            const x=s*(.273+.057*k),y=.277-.09*k
            head(k%2?0xc4693e:0xffdfb0,x,y,-.058,.135,.516-.039*k,.132,-.939,-s*.418,gem)
          }
          head.link(0xffeacf,[s*.192,-.072,.498],[s*.208,-.318,.579],.05,.005)
        }
        if(role==='rimeHound'||role==='coalHound'){
          const frost=role==='rimeHound',tip=frost?0xc9f7ff:0xffaf42
          // Short folded ears and a deep ribbed ruff distinguish hounds from wolves.
          head(frost?0x225384:0x412132,s*.337,.044,-.019,.216,.473,.221,-.343,-s*.492,gem)
          for(let i=0;i<4;i++)core(i%2?tip:trim,s*(.289+.044*i),1.503-i*.085,.327-.092*i,.203,.588-.039*i,.198,-.896,-s*.479,frost?gem:spike)
          head.link(tip,[s*.149,.118,.47],[s*.319,.205,.237],.043,.076)
        }
        if(role==='howl'||role==='thorn'||role==='coal'){
          const tint=role==='howl'?0x94c7d4:role==='coal'?0xed5b21:0xc2ab76;
          head(tint,s*.254,-.132,.26,.178,.413,.22,-2.315,s*.438,gem);
          for(let j=0;j<3;j++)core(tint,s*(.403+j*.045),1.322-.152*j,.389-.078*j,.179,.452,.189,-1.752,-s*.549,role==='thorn'?spike:gem);
          if(role==='howl')head(0xc8e7f3,s*.217,.167,.392,.183,.264,.1,0,-s*.258,gem);
        }
        if(role==='balance'){
          core.link(0x433654,[s*.307,1.401,.133],[s*.437,1.566,-.158],.081,.061)
          core(0xb9ecff,s*.433,1.498,-.146,.173,.328,.166,-.284,0,gem)
        }
        if(role==='crank'||role==='balance'){
          core(0x473831,s*.457,1.013,.284,.172,.521,.575);
          for(let i=0;i<5;i++)core(role==='crank'?0xd58436:0xb8cee4,s*.543,1.029,.283,.069,.528,.093,i*Math.PI/5,0,cube);
          core(dark,s*.583,1.029,.283,.11,.299,.301);
          core(light,s*.625,1.029,.283,.104,.153,.148,0,0,gem);
        }
        if(role==='night')head(light,s*.262,.284,.093,.192,.571,.176,-.628,-s*.314,gem);
        for(let i=0;i<5;i++){
          const t=i*.058;
          head(i%2?trim:fur,s*(.28+t*.29),.014-t*.52,.226-t*.747,.128,.241+t*.34,.119,-2.29+t,-s*.61,spike);
          core(i%2?trim:fur,s*(.34+.095*Math.sin(i*.76)),1.314-t,.491-t*.827,.168,.382-t*.271,.13,-2.203+t,s*.32,spike);
        }
        // A swept ruff widens the shoulders and tapers into the forelegs.
        for(let j=0;j<3;j++)core(j===0?light:trim,s*(.352+j*.033),1.249-j*.137,
          .377-j*.096,.372,.74,.35,-2.06+.16*j,s*.43,spike);
        head(trim,s*.263,.326,.124,.149,.32,.113,-.23,-s*.35,spike);
      }
      if(dragon)head(ivory,s*.25,.355,.04,.32,.85,.32,-.77,-s*.35,spike);
      head(light,s*.303,-.09,.14,.207,.493,.23,-2.65,s*.42,spike);
      if(dragon)head(dark,s*.211,.109,.441,.242,.139,.086,0,s*.31,cube);
      if(dragon)head(0xffe949,s*.205,.102,.468,.16,.065,.078,0,s*.31,cube);
      if(dragon)head(fur,s*.21,.19,.418,.309,.085,.145,0,s*.37,gem);
      if(dragon)head(ivory,s*.169,-.147,.638,.09,.197,.093,Math.PI,0,spike);
      for(const front of [-1,1]){
        const leg=part('leg'+s+','+front,s*.27,.82,front*.54);
        if(!dragon){
          const knee=[0,-.319,front===1?-.048:.14],hock=[0,-.548,front===1?-.029:-.117];
          leg(fur,0,-.085,front===1?0:.055,front===1?.318:.401,.623,front===1?.364:.484);
          leg.link(fur,[0,0,0],knee,.16,.122);
          leg.link(trim,knee,hock,.115,.074);
          leg(trim,...hock,.174,.17,.164);
          leg.link(fur,hock,[0,-.716,.034],.08,.071);
          leg(fur,0,-.721,.065,.264,.211,.354);
          for(const j of [-1,0,1])leg(dark,j*.062,-.748,.172,.093,.114,.154);
          leg.finish();
          continue;
        }
        leg(fur,0,-.17,0,.38,.67,.5);
        leg(trim,0,-.51,-.05,.24,.53,.26,-.2);
        leg(dark,0,-.69,.038,.31,.27,.44);
        for(const j of [-1,1])leg(ivory,j*.065,-.72,.214,.078,.15,.087,1.62,0,spike);
        leg.finish();
      }
      if(dragon){
        const wing=part('wing'+s,s*.32,1.24,.13);
        // The wrist anchors five tapered fingers and scalloped, two-sided folds.
        const wrist=[s*.79,.803,-.255],rootEdge=[0,.016,-.042];
        const tips=[[.25,-.2,-.789],[.667,-.12,-1.045],[1.059,.066,-.98],[1.382,.364,-.808],[1.414,.69,-.523]];
        function membrane(a,b,c,color){
          const position=new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...b],3);
          wing(color,0,0,0,1,1,1,0,0,{attributes:{position}});
        }
        const officer=tier==='Gold'||tier==='Silver'
        if(officer){
          // Elongated, forked trailing edges identify a captain from behind.
          tips[0]=[.153,-.36,-1.026]
          tips[1]=[.562,-.47,-1.269]
          tips[2]=[.944,.09,-.897]
          tips[3]=[1.367,-.014,-1.092]
        }
        const colors=tier==='Gold'?[0xffc153,0x911732]:[0xd6efff,0x30337a]
        if(officer){
          const [metal,cloth]=colors
          wing.link(metal,rootEdge,wrist,.159,.109)
          wing.link(metal,wrist,[s*1.217,1.177,-.529],.122,.006)
          wing(cloth,...wrist,.356,.336,.331,0,0,gem)

        }else wing.link(ashfall?0xe3eff4:trim,rootEdge,wrist,.127,.083);
        wing(light,...wrist,.226,.214,.235,0,0,gem);
        let prior=rootEdge;
        for(const [x,y,z] of tips){
          const tip=[s*x,y,z],fold=tip.map((v,i)=>.43*(v+prior[i])+.14*wrist[i]);
          membrane(wrist,prior,fold,officer?colors[1]:ashfall?0x782b2b:fur);
          membrane(wrist,fold,tip,new T.Color(fur).multiplyScalar(.69));
          wing.link(officer?colors[0]:ashfall?0xbcd7e4:trim,wrist,tip,officer?.074:.054,.014);
          prior=tip;
        }
        wing.link(ivory,wrist,[s*.982,1.061,-.32],.074,.004);
        wing.finish();
      }
    }
    head.finish();
    if(dragonType==='twin'||dragonType==='hydra'){
      const center=body.getObjectByName('head'),hydra=dragonType==='hydra';
      for(const s of [-1,1]){
        const neck=part('neck'+s,0,1.12,.43),offset=hydra?.81:.51;
        for(let i=0;i<5;i++){
          const f=i/4;
          neck(i%2?fur:trim,s*offset*f,.4*f,.3*f,.48,.44,.54);
        }
        neck.finish();
        const side=center.clone();
        side.name='sideHead'+s;
        side.position.set(s*offset,1.55,.76);
        side.scale.setScalar(.85);
        body.add(side);
      }
      if(hydra)center.position.y+=.31;
      else center.visible=false;
    }
    const tail=part('tail',0,.98,-.72);
    tail(fur,0,-.13,-.39,.4,.42,1.07,-.36);
    if(dragon){
      for(let i=0;i<3;i++)tail(trim,0,.021-i*.088,-.31-i*.252,.147,.33-i*.044,.222,-.84,0,spike);
    }else{
      tail(trim,0,-.194,-.556,.484,.492,.764,-.26);
      for(const s of [-1,1])tail(fur,s*.118,-.154,-.521,.177,.523,.189,-1.906,s*.29,spike);
    }
    tail(light,0,-.24,-.84,.32,.76,.33,-1.7,0,dragon?gem:spike);
    tail.finish();
    if(dragon){
      for(let i=0;i<4;i++)core(light,0,1.45-i*.079,.33-i*.274,.29,.518,.36,-.71,0,spike);
      for(const s of [-1,1])for(let i=0;i<4;i++)core(trim,s*(.293+.038*i),1.307-.127*i,.699-.08*i,.193,.234,.143,-.24,s*.39,gem);
    }else{
      for(const s of [-1,1])for(let i=0;i<4;i++){
        core(i%2?fur:trim,s*(.134+.047*i),1.386-.037*i,.362-.162*i,.291,.469,.24,-1.896,-s*.236,spike);
        core(i%2?trim:fur,s*.33,1.057-.043*i,-.274-.111*i,.217,.462,.248,-1.932,s*.17,spike);
      }
    }
  }
  if(kind!=='stag'&&(tier==='Silver'||tier==='Gold')){
    const metal=tier==='Silver'?0xc9e5f8:0xf7b437;
    const [x,y,z]=({wolf:[.395,1.222,.435],boar:[.488,1.28,.246],spider:[.381,.934,-.393],wyrm:[.395,1.333,.399],golem:[.46,1.615,.305],skeleton:[.326,1.547,.08],giant:[.573,1.703,.184]})[kind]??[.367,1.445,.12];
    if(['wolf','spider','boar','wyrm'].includes(kind)){
      const gold=tier==='Gold',enamel=gold?0x8d1b23:0x1b477a
      for(const side of [-1,1]){
        core(enamel,side*x,y+.125,z,.55,.313,.644,-.32,side*.33)
        core(metal,side*(x+.098),y+.172,z+.065,.477,.19,.586,-.32,side*.33,gem)
        // A tall split fan for gold, a swept blade for silver.
        for(let i=0;i<(gold?3:1);i++){
          const start=[side*x,y+.174,z-.159*i]
          const end=[side*(x+(gold?.287:.423)),y+(gold?.834-.139*i:.445),z-(gold?.199+.234*i:.518)]
          core.link(metal,start,end,gold?.112:.145,.009)
          core.link(enamel,[side*(x+.028),y+.214,z+.065-.159*i],[end[0],end[1]-.102,end[2]+.076],.066,.005)
        }
      }
    }
    for(const s of [-1,1]){
      core(0x332638,s*x,y,z,.451,.248,.431,0,s*.306);
      core(metal,s*x,y+.084,z,.47,.161,.448,0,s*.317);
      for(let i=0;i<(tier==='Gold'?3:1);i++)core(metal,s*(x+i*.052),y+.224-i*.051,z-.106*i,.154,.426-i*.074,.17,-.51,-s*.603,gem);
    }
  }
  core.finish(kind==='spider'||kind==='viper'||kind==='eel'||arthropods.has(kind)?shell:hide);
  return root;
}

const rats=new Set(['rat','gearRat','candleRat']);
const forms=new Set([...vaultForms,...arthropods,'eel','spirit','miner','wraith','stag',...rats,'viper','emberMage','binder','iceMage','boar','spider','giant','skeleton','wolf','golem']);
export function makeMonster(species,dragonType,form,biome,{artRole,eliteTier:tier,name,boss,ashfall=false}={}){
  const role=artRole??(Object.hasOwn(signatures,name)?signatures[name]:undefined)??(biome==='water'&&Object.hasOwn(shoals,name)?name:undefined);
  if(species==='wyrm'&&form==='fireDragon')dragonType='fire';
  if(species==='wyrm'&&form==='iceDragon')dragonType='ice';
  const kind=species!=='wyrm'&&forms.has(form)?form:species;
  const vault=vaultForms.has(kind);
  const heavy=kind==='vaultGuard'||kind==='golem'||kind==='giant';
  if(kind==='wyrm'||!Object.hasOwn(palettes,biome))biome=undefined;
  const identity=['giant','golem','skeleton'].includes(kind)?name:undefined;
  const key=[kind,dragonType,biome,role,tier,identity,ashfall].join(':');
  if(!templates.has(key))templates.set(key,build(kind,dragonType,biome,role,tier,identity,ashfall));
  const root=templates.get(key).clone(),body=root.children[0];
  const joints=Object.fromEntries(body.children.map(j=>[j.name,j]));
  if(joints.wick)joints.sling.add(joints.wick);
  if(joints.slag)joints.arm1.add(joints.slag);
  if(joints.maul)joints.arm1.add(joints.maul);
  const limbs=arthropods.has(kind)?body.children.filter(j=>j.name.startsWith('limb')):null;
  const wave=limbs&&joints.ring0?Array.from({length:6},(_,i)=>{
    const ring=joints['ring'+i]
    return {ring,x:ring.position.x,y:ring.position.y}
  }):null;
  const armedCaster=(kind==='skeleton'||kind==='giant')&&/archer|mage|frost skeleton/i.test(name);
  const meleeTool=kind==='miner'&&!throwers.has(role)&&!['bow','book','scales'].includes(role);
  const claw=kind==='wraith'&&role!=='seer';
  const beast=['wolf','boar','stag','wyrm'].includes(kind);
  const melee=beast||(kind==='spider'&&!joints.silk)||(kind==='golem'&&role!=='rivet')||
    ((kind==='giant'||kind==='skeleton')&&!armedCaster);
  let phase=0,run=0;
  function update({time=0,dt=.016,moving=false,attack=0,hurt=0,dead=0,reviewGait}={}){
    root.visible=!dead
    if(dead)return
    run+=(Number(!!moving)-run)*(1-Math.exp(-dt*14));
    phase=reviewGait==null?phase+dt*(heavy?6:kind==='spider'?15:10)*run:reviewGait*(heavy?.75:kind==='spider'?1.5:1);
    // The field and review arena send remaining attack time. Pose curves use elapsed time.
    attack=1-T.MathUtils.clamp(attack,0,1);
    const step=Math.sin(phase)*run,hit=Math.sin(Math.PI*attack),breath=Math.sin(time*3);
    // Wind up over the planted feet. The short drive reaches contact at half-time.
    // Keep the return independent of frame rate, including interrupted attacks.
    const ease=T.MathUtils.smoothstep;
    const wind=ease(attack,0,.285)*(1-ease(attack,.285,.5));
    const drive=ease(attack,.285,.5)*(1-ease(attack,.5,.775));
    const recoil=ease(attack,.53,.765)*(1-ease(attack,.765,1));
    const thrust=drive-.39*wind-.16*recoil;
    if(kind==='eel'){
      body.position.set(0,.014*breath,.069*hit);
      body.rotation.y=.106*breath+.167*step;
      joints.head.rotation.set(.149*hit-.092*hurt+.028*breath,.123*step-.071*breath,.029*breath);
      body.scale.y=1+.031*breath-.057*hit;
      return;
    }
    if(kind==='spirit'){
      body.position.set(0,.103*breath+.069*run,.113*hit);
      body.rotation.set(-.082*run+.106*hit-.108*hurt,.073*step,.051*breath);
      joints.circlet.rotation.z=role==='halo'?time*.348:breath*.133;
      joints.head.rotation.x=.041*breath-.062*hit;
      joints.lens.position.z=.302+.132*hit;
      joints.lens.scale.set(.93+.073*breath+.394*hit,1+.191*hit,1+.539*hit);
      return;
    }
    if(limbs){
      body.position.z=.153*thrust;
      joints.head.rotation.x=(kind==='beetle'?-.19:.271)*thrust-.135*hurt+.034*breath;
      body.rotation.x=(wave?.036:.077)*thrust;
      if(wave)for(let i=0;i<wave.length;i++){
        const {ring,x,y}=wave[i],pulse=Math.sin(phase-i*.86);
        ring.position.x=x+(kind==='leech'?.069:.027)*pulse*run;
        ring.position.y=y+.038*Math.max(0,pulse)*run+.009*breath;
        ring.rotation.y=.106*pulse*run;
      }
      for(const limb of limbs){
        const sign=Math.sign(limb.position.x)*(Number(limb.name.at(-1))%2?1:-1);
        const leading=limb.position.z>.15;
        limb.rotation.x=.29*sign*step+(leading?-.48*wind-.27*drive:.087*thrust);
        limb.rotation.z=Math.sign(limb.position.x)*.122*Math.max(0,Math.cos(phase)*sign)*run;
      }
      return;
    }
    if(kind==='miner'||kind==='wraith'){
      const bow=role==='bow',ranged=bow||throwers.has(role);
      const aim=T.MathUtils.smoothstep(attack,0,.43)*(1-T.MathUtils.smoothstep(attack,.49,.62));
      const released=attack>.5&&attack<.92;
      body.position.set(0,kind==='wraith'?.008+.009*breath+.039*Math.abs(step):.031*Math.abs(step),ranged?0:.18*hit);
      body.rotation.set((ranged?.018:.086)*hit-.091*hurt,.062*step+(bow?.081:-.266)*hit,.03*hurt);
      joints.head.rotation.x=.044*breath-.122*hurt+.092*hit;
      if(meleeTool||claw){
        body.position.z=.18*thrust;
        body.rotation.set(.105*thrust-.091*hurt,.062*step+.31*wind-.337*drive+.06*recoil,.03*hurt);
        joints.head.rotation.y=-.74*body.rotation.y;
        joints.head.rotation.x=.044*breath-.122*hurt+.083*thrust;
      }
      // Fit the wider shoulders and the extended nock to the existing miner footprint.
      if(ranged&&role!=='rock'){
        body.rotation.y=.042*step+(bow?.115:role==='sling'?-.16:.098)*aim
        body.position.y-=.042*aim
        joints.head.rotation.y=-body.rotation.y*.84
        joints.head.rotation.x-=.082*aim
      }
      if(bow)body.scale.z=.91
      if(role==='sling')body.scale.set(.95,1,.95)
      if(role==='rock'){
        body.scale.set(.85,1,.88)
        body.rotation.set(.043+.078*hit-.066*hurt,-.184*aim+.047*step,.064*aim)
        joints.head.rotation.y=.152*aim
      }
      if(bow){
        // Only the string stretches. Keep the shaft rigid until release.
        const tension=.25+.52*aim;
        joints.draw.position.z=.622;
        joints.draw.scale.z=tension;
        joints.arrow.position.z=.622-.443*tension;
        joints.arrow.visible=!released;
        const dz=joints.arrow.position.z-.336;
        joints.fore.rotation.set(0,Math.atan2(-.733,dz),0);
        joints.fore.scale.z=Math.hypot(.733,dz);
      }
      for(const s of [-1,1]){
        const arm=joints['arm'+s];
        if(joints['leg'+s])joints['leg'+s].rotation.x=-s*.394*step;
        if(ranged&&role!=='rock'){
          const leg=joints['leg'+s]
          leg.rotation.z=s*(.077+.115*aim)
          leg.rotation.y=s*.192
          leg.rotation.x+=s*(.077+.174*aim)
        }
        if(bow)continue;
        arm.rotation.x=.145*step*s-.042*breath-(s===1?.953:.227)*hit;
        if(meleeTool||claw){
          const right=s===1,leg=joints['leg'+s];
          const stride=.145*step*s-.042*breath;
          if(leg)leg.rotation.x+=s*(.093*wind-.116*drive);
          if(claw){
            arm.rotation.set(stride+(right?.34*wind-.73*drive+.12*recoil:-.27*wind+.18*drive),
              right?.26*wind-.35*drive:0,s*(.132+.032*breath+.41*wind+.094*drive));
          }else if(right){
            // The tool is rigid with the hand. Rotate its raised tip toward +Z.
            const cut=role==='pike'||role==='sword'?.79:role==='pick'||role==='hook'?.29:.414;
            arm.rotation.set(stride*(1-drive)-1.21*wind+cut*drive-.22*recoil,
              .18*wind-.116*drive,.243*wind-.095*drive);
          }else arm.rotation.set(stride-.32*wind+.141*drive,0,-.17*wind-.101*drive);
          continue;
        }
        if(role==='rock'&&s===1){
          arm.rotation.set(-.17-1.66*aim,.081,.073+.179*aim)
          joints.slag.visible=!released
        }else if(role==='sling'&&s===1){
          arm.rotation.x=0
          // Wind in a vertical plane outside the throwing shoulder.
          const turn=T.MathUtils.smoothstep(attack,.035,.81)
          joints.sling.rotation.set(-.64+2*Math.PI*turn+.057*breath,.32*aim,-.45*aim+.062*step)
          joints.wick.visible=!released
          joints['arm-1'].rotation.x=-.14-.91*aim
          joints['arm-1'].rotation.z=-.18-.43*aim
        }else if(role==='rivet'||role==='crossbow'){
          const kick=T.MathUtils.smoothstep(attack,.50,.58)*(1-T.MathUtils.smoothstep(attack,.58,.84))
          arm.rotation.x=-.088-.361*aim-.17*kick+.046*step;
          if(joints.bolt){
            joints.bolt.rotation.copy(arm.rotation);
            joints.bolt.visible=!released;
          }
        }else if(role==='book'&&s===1)arm.rotation.set(-.329*hit,.206,.112);
        else if(kind==='wraith')arm.rotation.z=s*(.132+.192*hit+.032*breath);
      }
      return;
    }
    if(kind==='viper'){
      body.rotation.y=.069*step;
      const {head,venom}=joints;
      if(venom.parent!==head)head.add(venom);
      venom.visible=attack>.16&&attack<.76;
      venom.scale.setScalar(venom.visible?Math.sin(Math.PI*(attack-.16)/.6):.001);
      joints.head.rotation.set(-.075*breath+.398*hit-.12*hurt,.083*step,.109*breath+.156*step);
      return;
    }
    if(rats.has(kind)){
      body.position.set(0,.005*breath+.02*Math.abs(step)+.036*drive,.122*thrust);
      joints.head.rotation.set(.069*breath+.263*thrust-.142*hurt,.079*step,.087*wind);
      joints.tail.rotation.y=.21*Math.sin(time*4)+.138*step-.325*thrust;
      for(const s of [-1,1])for(const n of [-1,1])joints['leg'+s+','+n].rotation.x=.422*s*n*step+(n===1?-.47*drive-.21*wind:.22*drive);
      return;
    }
    if(vault)return poseVaultCreature(kind,joints,body,time,step,hit,hurt,breath,wind,drive,recoil,attack);
    if(joints.seal)return poseMage(kind,joints,body,time,run,step,hit,hurt,wind,drive,recoil);
    body.position.set(0,.011*breath+.048*Math.abs(step)+(boss==='dragon'?.047*hit:0),hit*.23);
    body.scale.y=1-.8*dead;
    body.rotation.set(.115*hit-.14*hurt,.06*step,.07*hurt);
    if(melee){
      body.position.z=.23*thrust;
      body.rotation.x=(kind==='spider'?.041:.089)*thrust-.14*hurt;
      if(beast)body.position.y+=.036*drive-.017*wind;
    }
    if(joints.head){
      const bite=kind==='boar'?-.245:kind==='stag'?.49:kind==='wyrm'?.34:beast?.239:.112;
      joints.head.rotation.x=.065*breath+(melee?bite*thrust:.46*hit)-.21*hurt;
      if(beast)joints.head.rotation.z=.088*wind-.051*drive;
      if(joints.tail)joints.tail.rotation.y=.36*Math.sin(time*4)+.28*step;
    }
    for(const s of [-1,1]){
      const side=joints['sideHead'+s];
      if(side)side.rotation.set(joints.head.rotation.x+.09*Math.sin(time*2+s),s*(.19+.13*breath),0);
      if(kind==='skeleton'||kind==='giant'){
        const arm=joints['arm'+s];
        if(melee){
          body.rotation.y=.06*step+.336*wind-.432*drive+.093*recoil;
          joints.head.rotation.y=-.69*body.rotation.y;
          const sway=.31*step*s-.045*breath;
          arm.rotation.x=sway*(1-drive)+(s===1?-.998*wind+(joints.maul?-.24:.81)*drive-.138*recoil:-.362*wind-.119*drive);
          arm.rotation.z=s*(.08+.182*wind+.064*drive);
          if(s===1&&joints.maul)joints.maul.rotation.x=.23-.374*wind+1.492*drive-.172*recoil;
          joints['leg'+s].rotation.x=-.42*step*s+s*(.08*wind-.113*drive);
          continue;
        }
        body.rotation.y-=s===1?.51*hit:0;
        arm.rotation.x=.31*step*s-.045*breath+(s===1?.92:-.37)*hit;
        if(s===1&&joints.maul){
          const wind=Math.sin(Math.PI*Math.min(1,attack/.42));
          const slam=Math.sin(Math.PI*Math.max(0,(attack-.21)/.79));
          arm.rotation.x=(.31*step-.045*breath)*(1-slam)-.99*wind+.18*slam;
          joints.maul.rotation.x=.23-.37*wind+1.71*slam;
        }
        arm.rotation.z=s*(.08+.14*hit);
        joints['leg'+s].rotation.x=-.42*step*s;
      }else if(kind==='spider'){
        if(joints.silk)joints.silk.visible=attack>.27&&attack<.68;
        for(const pair of [-1,1]){
          const legs=joints['leg'+s+','+pair];
          legs.rotation.y=.18*step*pair+(melee?s*(.103*wind-.129*drive):0);
          legs.rotation.z=s*(.12*Math.max(0,Math.cos(phase)*run*s*pair)+(melee?.21*wind+.057*drive:.13*hit));
        }
      }else if(kind==='golem'){
        if(melee){
          body.rotation.y=.06*step+.24*wind-.339*drive;
          joints['arm'+s].rotation.set(-.42*step*s-.08*breath+
            (s===1?.362*wind-1.421*drive+.156*recoil:-.61*wind-.218*drive),0,s*(.26*wind+.111*drive));
        }else joints['arm'+s].rotation.x=-1.59*hit-.42*step*s-.08*breath;
        joints['leg'+s].rotation.x=.41*step*s;
      }else{
        const rake=kind==='wolf'||kind==='wyrm';
        joints['leg'+s+',1'].rotation.x=.55*step*s-(beast?(rake&&s===1?.813:.309)*drive+.227*wind:.33*hit);
        joints['leg'+s+',-1'].rotation.x=-.55*step*s+(beast?.19*drive-.106*wind:0);
        if(rake)joints['leg'+s+',1'].rotation.z=s*(.177*wind+.081*drive);
        if(joints['wing'+s])joints['wing'+s].rotation.z=s*(.18*Math.sin(time*4.4)-.48*hit);
      }
    }
  }
  return {root,update};
}
