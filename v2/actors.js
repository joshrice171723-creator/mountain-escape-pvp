import {dressKnight} from './beast-material.js'
import {balanceArms,obstacleLeg,fieldTorso} from './pond-log.js'
import {skillRig} from './skill-rig.js'
import {fullSet} from './sets.js'
import {setAura} from './aura.js'
import {makeBasaltGear} from './basalt-gear.js'
import {armorFinish} from './armor-finish.js'
import {regularChest,facetMetal} from './basalt-atelier.js'
import {crestFor} from './ascendant-crests.js';
import {ascendantModel,fitModel,relief,revision} from './wear-art.js';
import {poseV2Gait} from './v2-gait.js';
import {trialParts,trialCape,carvedStaff,sunShield,fittedParts,cuirassShell} from './trial-actors.js';
import {gearPalette} from './gear-colors.js';
import {ITEMS} from './game.js';
import * as THREE from 'three';

// Cache joint-local buffers. Mirrored limbs share them across characters.
const gearSections=new Map();
function fittedSection(item,mirror=false,foot=false,legacyFoot=false){
  if(!item)return;
  const finish=armorFinish(item),shape=finish.shape,key=[finish.key,mirror,foot,legacyFoot].join('/');
  if(!gearSections.has(key)){
    const kit=makeBasaltGear(finish.palette,shape,finish);
    const mesh=(foot?kit.foot:kit).children[0],a=mesh.geometry.attributes;
    if(item.slot==='shield'){
      // Keep the hand grip fixed, raise the boss and bow out the rim.
      mesh.geometry.translate(0,0,.09).scale(1.23,1.23,1.48).translate(0,0,-.09)
    }
    facetMetal(mesh.geometry)
    const p=a.position.array.slice(),normals=a.normal.array.slice(),indices=[];
    for(let i=0;i<p.length;i+=3){
      if(mirror){p[i]*=-1;normals[i]*=-1}
      if(legacyFoot)p[i+1]-=.326;
    }
    for(let i=0;i<a.position.count;i+=3)indices.push(i,i+(mirror?2:1),i+(mirror?1:2));
    gearSections.set(key,{p,c:a.color.array,indices,normals,gear:true});
    for(const group of [kit,kit.foot])if(group){group.children[0].geometry.dispose();group.children[0].material.dispose()}
  }
  return gearSections.get(key);
}

const material = new THREE.MeshStandardMaterial({vertexColors:true,flatShading:false,side:THREE.DoubleSide,roughness:.77});

// View-space fill on the existing character material. No extra light pass,
// additional model, environment texture or per-character shadow map.
const portraitMix={value:0},polish={value:0};
export function finishGear(on){polish.value=on?1:0}
export function lightActors(enabled){portraitMix.value=enabled?.53:0}
material.onBeforeCompile=shader=>{
  shader.uniforms.portraitMix=portraitMix;
  shader.uniforms.polish=polish;
  shader.vertexShader='attribute float isGear; varying float metalSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n metalSurface=isGear;');
  // Studio exports carry sculpted normals. Keep the other panels faceted.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    vec3 facet = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
    if(metalSurface<1.5) normal=facet;
  `);
  shader.fragmentShader='uniform float polish; varying float metalSurface; uniform float portraitMix;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float key = max(0.0,dot(normal,vec3(-0.36,0.61,0.705)));
    vec3 fill = mix(vec3(.26,.30,.56),vec3(.56,.56,.54),normal.y*.5+.5);
    vec3 studio = diffuseColor.rgb * (fill + key*vec3(.66,.61,.46));
    float shine = max(0.0,dot(normal,vec3(-.20,.33,.922)));
    studio += vec3(.037,.039,.047) * pow(shine,16.0);
    outgoingLight = mix(outgoingLight,studio,portraitMix);
    if(metalSurface>2.5){
      outgoingLight=mix(outgoingLight,studio,.23);
    }else if(polish*metalSurface>.5){
      vec3 eyeDir=normalize(vViewPosition);
      float edge=1.-abs(dot(eyeDir,normal));
      float sky=reflect(-eyeDir,normal).y;
      float band=smoothstep(.12,.23,sky)-smoothstep(.28,.43,sky);
      outgoingLight*=.84+.26*smoothstep(-.2,.4,sky);
      outgoingLight+=vec3(.7,.85,1.)*(.13*band+.25*edge*edge*edge);
      outgoingLight+=vec3(.42,.37,.29)*pow(shine,36.);
    }
    if(max(diffuseColor.r,diffuseColor.b)>1.01)outgoingLight+=diffuseColor.rgb*.72;
    #include <opaque_fragment>
  `);
};

const {sin,cos,PI}=Math;
const group=(parent,x=0,y=0,z=0)=>{
  const g=new THREE.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
};

// Bake each articulated section into one colored mesh.
function section(parent,x=0,y=0,z=0) {
  const p=[],c=[],indices=[],ids=new Map(),g=group(parent,x,y,z);
  function tri(color,...points) {
    // Adjacent panels share points but need separate vertices at a color seam.
    let batch=ids.get(color);
    if(!batch){batch={rgb:new THREE.Color(color),points:new Map()};ids.set(color,batch)}
    const {rgb,points:vertices}=batch;
    for(const a of points){
      let id=vertices.get(a);
      if(id===undefined){
        id=p.length/3;vertices.set(a,id);
        p.push(...a);c.push(rgb.r,rgb.g,rgb.b);
      }
      indices.push(id);
    }
  }
  function face(color,points) {
    for(let i=2;i<points.length;i++)tri(color,points[0],points[i-1],points[i]);
  }
  function shape(color,X,Y,Z,w,h,d,t=1,n=8,dx=0,dz=0){
    const ring=(scale,level)=>Array.from({length:n},(_,i)=>{
      const a=(2*i+1)*PI/n,k=scale*.5/cos(PI/n);
      return [X+dx*level+w*k*sin(a),Y+h*(level-.5),Z+dz*level+d*k*cos(a)]
    });
    const b=ring(1,0),u=ring(t,1);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if(t)face(color,[b[i],b[j],u[j],u[i]]);
      else tri(color,b[i],b[j],u[0]);
    }
    face(color,b.reverse());if(t)face(color,u);
  }
  function star(color,X,Y,Z,r,depth=0){
    const point=i=>[X+sin(i*PI/8)*r*(i%2?.31:i%4?.65:1),Y+cos(i*PI/8)*r*(i%2?.31:i%4?.65:1),Z];
    const center=[X,Y,Z+depth],rim=Array.from({length:16},(_,i)=>point(i));
    for(let i=0;i<16;i++)tri(color,center,rim[i],rim[(i+1)%16]);
  }
  // Four planes share a raised point. A negative depth faces the back.
  function gem(x,y,z,w,h,depth,tones){
    const corners=[[x,y+h,z],[x+w,y,z],[x,y-h,z],[x-w,y,z]],peak=[x,y,z+depth];
    for(let i=0;i<4;i++)tri(tones[i],corners[i],corners[(i+1)%4],peak);
  }
  function finish(){
    g.userData.section={p,c,indices};
    // Keep vertex spans grouped by their original material for independent dyes.
    for(const batch of ids.values())batch.points=Uint32Array.from(batch.points.values());
    g.userData.dye=(palette,roles)=>{
      g.userData.section.gear=!!palette;
      for(const [source,index] of roles){
        const batch=ids.get(source);
        if(!batch)continue;
        const rgb=palette?new THREE.Color(palette[index]):batch.rgb;
        for(const id of batch.points.values())rgb.toArray(c,id*3);
      }
    };
    return g;
  }
  return {shape,finish,star,face,gem};
}

// Each vertex belongs to exactly one joint. Keep the original section-local
// coordinates and use identity inverse binds so equipment follows its grip.
function bakePose(root,material){
  const positions=[],colors=[],joints=[],weights=[],indices=[],bones=[],gearMask=[],sculpts=[];
  root.traverseVisible(joint=>{
    const part=joint.userData.section;
    if(!part||joint.userData.replaced)return;
    const bone=bones.push(joint)-1,offset=positions.length/3;
    // The imported cuirass includes both pauldrons. Balance their motion
    // between the collar and each upper arm without splitting the draw call.
    const shoulders=!part.forged&&joint.userData.model==='cuirass'&&joint.shoulderBones;
    const firstPad=shoulders?bones.push(...shoulders)-2:0;
    const folds=joint.clothBones||joint.parent?.clothBones;
    const baseFold=folds?(bones.includes(folds[0])?bones.indexOf(folds[0]):bones.push(...folds)-folds.length):-1;
    if(part.normals)sculpts.push([offset,part.normals]);
    positions.push(...part.p);
    colors.push(...part.c);
    for(let i=0;i<part.p.length;i+=3){
      const x=part.p[i],y=part.p[i+1];
      if(folds&&y<-.01&&(!joint.position.y||joint.clothBones)){
        const at=Math.min(4.999,-y*5/1.28),k=Math.floor(at),mix=at-k;
        joints.push(baseFold+k,baseFold+k+1,0,0);
        weights.push(1-mix,mix,0,0);gearMask.push(part.gear?1:0);
        continue;
      }
      const follow=shoulders?THREE.MathUtils.smoothstep(Math.abs(x),.265,.402)*
        THREE.MathUtils.smoothstep(y,.27,.35):0;
      joints.push(bone,follow?firstPad+(x>0?1:0):0,0,0);
      weights.push(1-follow,follow,0,0);gearMask.push(part.portrait?3:part.normals?2:part.gear?1:0);
    }
    for(const index of part.indices)indices.push(offset+index);
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('isGear',new THREE.Uint8BufferAttribute(gearMask,1));
  geo.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  for(const [offset,normals] of sculpts)geo.attributes.normal.array.set(normals,3*offset);
  const mesh=new THREE.SkinnedMesh(geo,material);
  mesh.bind(new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4())),new THREE.Matrix4());
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),3.6);
  mesh.castShadow=true;mesh.receiveShadow=false;
  root.add(mesh);
  return mesh;
}

// A long fauld shares the chest material but its lower plates follow the
// thighs. Cache the weights on the source geometry, never on a particular pose.
const faulds=new WeakMap();
function bindFauld(armor,chest,limbs){
  const panel=armor.children[0];
  if(!panel?.isMesh||panel.isSkinnedMesh)return;
  const source=panel.geometry;
  let geo=faulds.get(source);
  if(!geo){
    geo=source.clone();
    const pos=geo.attributes.position,ids=[],weights=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i);
      const lower=THREE.MathUtils.smoothstep(-y,-.065,.095);
      const right=THREE.MathUtils.smoothstep(x,-.09,.09);
      ids.push(0,1,2,0);
      weights.push(1-lower,lower*(1-right),lower*right,0);
    }
    geo.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(ids,4));
    geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
    faulds.set(source,geo);
  }
  const joints=[chest,...[-1,1].map(sign=>limbs.find(l=>l.i===sign).leg)];
  const bind=joints.map(j=>new THREE.Matrix4().compose(j.position,new THREE.Quaternion(),j.scale).invert()
    .multiply(new THREE.Matrix4().makeScale(chest.scale.x,chest.scale.y,chest.scale.z)));
  const mesh=new THREE.SkinnedMesh(geo,panel.material);
  mesh.bind(new THREE.Skeleton(joints,bind),new THREE.Matrix4());
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.25,0),1.3);
  mesh.castShadow=panel.castShadow;mesh.receiveShadow=panel.receiveShadow;
  armor.remove(panel);armor.add(mesh);
  return mesh.skeleton;
}

const costumes={
  knight:{style:'melee',equipped:{weapon:'sword1',armor:'armor1',shield:'shield1'}},
  mage:{style:'magic',equipped:{weapon:'staff1'}}
};
export function makeActor(options={}){
  if(!options.trial)return createActor(options);
  const root=new THREE.Group(),preview=costumes[options.preview];
  let actor,wasMage;
  function update(state={}){
    if(preview)state={...state,...preview,armed:true,armored:!!preview.equipped.armor,tier:1,inactive:null,capeColor:''};
    const equipped=state.equipped??{};
    const weapon=state.inactive?.includes('weapon')?null:ITEMS[equipped.weapon];
    const mage=state.armed!==false&&(weapon?.style==='magic'||(!state.equipped&&(state.style??options.style)==='magic'));
    if(!actor||wasMage!==mage){
      actor?.dispose();
      actor=createActor({...options,kind:preview?'hero':options.kind,mage},root);
      root.userData.outfit=mage?'mage':'knight';
      wasMage=mage;
    }
    actor.update({...state,style:state.style??weapon?.style??options.style,
      armed:state.armed??!!weapon,armored:state.armored??!!equipped.armor});
    if(state.form==='knight'&&!root.userData.knightFinish){dressKnight(root);root.userData.knightFinish=true}
  }
  update();
  return {root,update,reviewParts:options=>actor.reviewParts(options),dispose:()=>actor.dispose()};
}

function createActor({kind='hero',style='melee',color=0x215ad0,variant=0,trial=false,mage=false,fitKit=null,chestKit=null,legacyChest=false,appearance},root=new THREE.Group()){
  const hero=kind==='hero',shop=!trial&&(kind==='merchant'||kind==='traveler'),initial=style;
  let aura
  const body=group(root,0,.92),chest=group(body),head=group(chest,0,1.02);
  const cloth=trial?(mage?0x243b73:hero?0x27448a:color):hero?0x294888:color,shade=new THREE.Color(cloth).multiplyScalar(.43);
  const skin=[0xe9ab76,0xffd9b5,0xeebd99,0xc98658,0x9f603f,0x77412b,0x4e2e22][appearance?.skin]??[0xe9ab76,0xb27149,0xf0bd90,0x904e35][variant%4];
  const hair=[0x4c2a21,0x23191a,0xca8032,0x763321][variant%4];
  const dark=0x2b334b,steel=0x97adc8,light=0xe1f0ff,gold=0xffbd39,leather=0x623521,ink=0x161322;
  const bronze=0xaf5f19,glint=0xffe78c;
  const trim=hero||shop?gold:0xe7c688;
  const metal=trial||hero||style==='melee'?steel:style==='magic'?shade:leather;
  const plates=[];
  const metals=new Map([[dark,0],[shade,1],[metal,2],[steel,2],[cloth,2],[light,3],[trim,4],[gold,4],[glint,4],[bronze,1]]);
  const ornaments=[];
  const crystal=[0x9fffff,0x1377bb,0x04427f,0x39edea];
  const facets=[light,metal,dark,trim];
  function closedHelm(s){
    s.shape(steel,0,.088,0,.568,.19,.542,.91);
    s.shape(light,0,.232,0,.517,.098,.494,.34);
    s.shape(dark,0,-.103,-.088,.505,.254,.354,1.09);
    s.shape(trim,0,.041,0,.596,.057,.566);
    s.shape(ink,0,-.046,.18,.446,.116,.232,1,6);
    for(const i of [-1,1]){
      const p=(x,y,z)=>[i*x,y,z];
      s.face(steel,[p(0,-.267,.301),p(.221,-.18,.201),p(.234,-.05,.234),p(0,-.095,.343)]);
      s.face(light,[p(0,-.095,.343),p(.234,-.05,.234),p(.234,-.025,.23),p(0,-.067,.342)]);
      for(const x of [.055,.12]){
        const vent=(a,y)=>p(a,y+a*.29,.345-a*.46+(y+.098)*.23);
        s.face(ink,[vent(x,-.222),vent(x+.026,-.217),vent(x+.026,-.13),vent(x,-.129)]);
      }
      s.shape(steel,i*.244,-.072,.022,.095,.266,.244,1.14,5);
      s.shape(trim,i*.274,.012,.035,.093,.108,.135,1,6);
    }
    s.shape(trim,0,.017,.292,.048,.251,.056,1,4,0,-.05);
    s.shape(trim,0,.282,0,.133,.078,.151,1,6);
  }
  function classicParts(){
    let s=section(chest);
    s.shape(cloth,0,.36,0,.49,.69,.34,1.43);
    s.shape(shade,0,-.056,0,.68,.27,.44,.79);
    s.shape(trim,0,-.18,0,.685,.03,.445);
    s.shape(leather,0,.075,0,.63,.12,.442);
    s.shape(trim,0,.08,.235,.16,.115,.03,1,4);
    s.shape(leather,0,.08,.255,.09,.065,.025,1,4);
    s.shape(0x99532c,.295,.026,.075,.157,.19,.18,.9,4);
    s.shape(trim,.295,.04,.17,.035,.035,.02);
    s.shape(skin,0,.755,0,.26,.24,.25);
    if(hero){
      s.shape(shade,0,.696,0,.711,.116,.515,.87);
      s.shape(trim,0,.642,0,.718,.033,.522);
      s.star(gold,0,.431,.233,.15);
      for(const i of [-1,1])s.shape(gold,i*.24,.681,.226,.075,.071,.084);
    }
    if(kind==='traveler'){
      // Bulging canvas sack, gathered neck, knotted rope and leather harness.
      s.shape(0x925328,0,.15,-.54,1.05,.72,.85,1.27,9)
      s.shape(0xc78c46,0,.75,-.54,1.04,.58,.84,.46,9)
      s.shape(0x70401c,0,1.055,-.54,.53,.12,.44,.88,9)
      s.shape(0xe7ba69,0,1.18,-.54,.43,.20,.36,1.55,8)
      s.shape(0xf1c06d,0,.34,-.54,1.24,.05,1.00,1,9)
      for(const i of [-1,1]){
        s.shape(leather,i*.215,.4,.19,.09,.62,.075,1,5,.10*i)
        s.shape(trim,i*.215,.39,.233,.11,.10,.032)
      }
      s.star(0xffdc7f,0,.39,-1.05,.19)
    }
    if(shop){
      s.shape(cloth,0,-.442,0,.86,.78,.617,.67);
      s.shape(trim,0,-.78,0,.855,.06,.61);
      s.shape(shade,0,-.44,.268,.19,.759,.105,.83,4,0,-.084);
    }
    const tunic=s.finish();tunic.name='Tunic';
    s=section(chest);cuirassShell(s);
    plates.push(s.finish());

    s=section(head);
    s.shape(skin,0,-.036,.013,.392,.406,.36,1.14);
    s.shape(hair,0,.126,-.024,.494,.143,.452,.76);
    s.shape(hair,0,-.03,-.152,.414,.31,.175,1.14);
    for(const i of [-1,1]){
      s.shape(ink,.096*i,-.023,.22,.053,.057,.02,1,4);
      s.shape(hair,.095*i,.029,.222,.115,.029,.016,1,4);
      s.shape(skin,.218*i,-.04,.008,.068,.117,.081);
    }
    s.shape(0xc47c53,0,-.078,.224,.069,.09,.084,.58);
    s.shape(hair,0,-.162,.186,.111,.02,.025,1,4);
    if(shop||variant%3===1)s.shape(shop?0xe9d8b8:hair,0,-.224,.125,.157,.21,.139,2.14);
    s.finish();
    s=section(head);
    if(!shop)closedHelm(s);
    else{
      s.shape(shade,0,.119,-.038,.56,.174,.539,.94);
      s.shape(cloth,0,-.058,-.139,.571,.411,.352,.97);
      s.shape(trim,0,.083,-.009,.564,.045,.539);
      s.shape(cloth,0,.273,-.04,.54,.174,.515,.39,8,.083,-.064);
    }
    const hat=s.finish();
    let hood,crest,openHelm;
    if(!shop){
      s=section(head);
      s.shape(shade,0,-.046,-.134,.55,.379,.331,.973);
      s.shape(cloth,0,.134,-.021,.576,.174,.561,.94);
      s.shape(trim,0,.082,-.019,.556,.035,.542);
      s.shape(cloth,0,.271,-.021,.541,.129,.527,.59,8,.016,-.055);
      s.shape(cloth,.016,.372,-.076,.319,.078,.311,.18,8,.015,-.186);
      s.shape(cloth,0,-.234,-.155,.579,.146,.421,1.26,6);
      s.shape(shade,0,-.297,-.171,.475,.115,.365,1.29,6);
      for(const i of [-1,1]){
        s.shape(cloth,i*.228,-.082,.049,.106,.331,.257,1.08);
        s.shape(trim,i*.23,-.064,.19,.031,.302,.024,1,4);
      }
      hood=s.finish();
      s=section(head);
      for(const i of [-1,1])s.shape(gold,i*.215,.205,-.036,.114,.28,.157,.09,5,.129*i,-.063);
      crest=s.finish();
      s=section(head);
      s.shape(steel,0,.103,0,.56,.19,.53,.89);
      s.shape(light,0,.216,0,.5,.06,.48,.58);
      s.shape(trim,0,.034,0,.57,.044,.54);
      for(const i of [-1,1])s.shape(steel,.226*i,-.075,0,.082,.208,.29,.82);
      openHelm=s.finish();
    }
    const limbs=[];
    for(const i of [-1,1]){
      s=section(body,i*.174,-.045,0);
      s.shape(dark,0,-.187,0,.219,.398,.226,1.25);
      const leg=s.finish();
      s=section(leg,0,-.362);
      s.shape(leather,0,-.224,0,.217,.401,.239,1.12);
      s.shape(leather,0,-.414,.066,.249,.144,.414,.91);
      s.shape(ink,0,-.475,.064,.257,.057,.425);
      s.shape(hero?leather:metal,0,-.121,.03,.246,.224,.239,1.08);
      s.shape(trim,0,-.232,.027,.252,.036,.245);
      const shin=s.finish();
      s=section(chest,i*.414,.586);
      s.shape(cloth,0,-.135,0,.197,.395,.215,1.2);
      if(hero){
        s.shape(steel,0,.014,0,.295,.184,.314,.81,6,.025*i);
        s.shape(light,0,-.081,0,.308,.035,.325,1,6);
      }
      const arm=s.finish();
      s=section(arm);
      s.shape(dark,0,-.051,0,.354,.156,.386,1.055,6);
      s.shape(metal,.033*i,-.094,0,.349,.085,.398,.965,6);
      s.shape(trim,.021*i,-.04,0,.408,.047,.45,1,6);
      s.shape(metal,.021*i,.059,0,.409,.168,.451,.77,6,-i*.057);
      s.shape(hero||style==='melee'?light:metal,-.036*i,.17,0,.317,.074,.35,.63,6,-i*.045);
      for(const z of [-1,1]){
        s.face(light,[[.211*i,-.016,.115*z],[.111*i,.138,.086*z],[.082*i,.14,.13*z],[.178*i,-.014,.176*z]]);
      }
      for(const z of [-1,1]){
        const p=(x,y,d)=>[x*i,y,d*z];
        s.face(metal,[p(-.101,.109,.17),p(.138,.125,.164),p(.264,-.068,.196),p(.122,-.128,.212),p(-.067,-.042,.237)]);
        s.face(light,[p(-.067,-.042,.237),p(.122,-.128,.212),p(.264,-.068,.196),p(.247,-.035,.204),p(.117,-.079,.233)]);
        s.face(dark,[p(.122,-.128,.212),p(.264,-.068,.196),p(.236,-.135,.172),p(.106,-.178,.182)]);
        s.gem(.059*i,.031,.224*z,.071,.084,.042*z,facets);
      }
      plates.push(s.finish());
      s=section(arm,0,-.309);
      s.shape(leather,0,-.145,0,.193,.301,.205,1.19);
      s.shape(hero?leather:metal,0,-.118,0,.212,.202,.225,1.14);
      s.shape(trim,0,-.235,0,.222,.047,.224);
      s.shape(shop?skin:leather,0,-.331,0,.189,.186,.213,.95,6);
      const fore=s.finish(),grip=group(fore,0,-.333);
      if(!shop){
        s=section(arm);
        for(const z of [-1,1]){
          s.shape(trim,i*.112,.137,.092*z,.137,.055,.134,.75,5);
          s.shape(metal,i*.112,.258,.092*z,.103,.204,.1,0,5,i*.104,-.043*z);
        }
        for(const z of [-1,1])s.gem(.059*i,.031,.263*z,.044,.057,.025*z,crystal);
        ornaments.push(s.finish());
      }
      limbs.push({leg,shin,arm,fore,grip,i});
    }
    return {hat,hood,crest,openHelm,limbs,baseTorso:[tunic]};
  }
  // Use articulated hips, knees and ankles for the local player in both modes.
  // Classic keeps its low-cost crowd rig and equipment.
  const articulated=trial||hero;
  const {hat,hood,crest,openHelm,limbs,baseTorso,skirt}=articulated?
    trialParts({section,group,body,chest,head,cloth,shade,plates,ornaments,skin,mage,closedHelm,appearance}):classicParts();
  const extras=shop?[]:fittedParts(section,chest,limbs);
  const originalExtras=extras.map(([,part])=>part.userData.section);
  let s;
  s=section(chest,0,.699,-.294);
  // Keep the center panel broad enough for the rose. The outer pleats
  // fold forward into the lining, with a continuous piping and split hem.
  for(const i of [-1,1]){
    const pleats=[[0,0,-1.197,-.105],[.094,.132,-1.278,-.087],[.198,.303,-1.263,-.062],
      [.235,.366,-1.245,.033],[.281,.43,-1.252,-.016],[.318,.477,-1.244,.008],[.345,.528,-1.19,.087]];
    const strip=(t)=>pleats.map(([x,u,y,z])=>[i*(x+(u-x)*t),t*y,z*(.34+.66*t)]);
    const rows=[0,.053,.18,.32,.46,.6,.74,.86,.953,1].map(strip);
    for(let j=0;j<rows.length-1;j++){
      const a=rows[j],b=rows[j+1];
      for(let k=0;k<a.length-1;k++){
        const border=k===4||((j===0||j===rows.length-2)&&k<4);
        s.face(border?trim:k===2||k===5?shade:cloth,[a[k],a[k+1],b[k+1],b[k]]);
      }
    }
    s.shape(trim,i*.291,-.04,-.024,.093,.111,.067,.76,5);
  }
  s.star(trim,0,-.601,-.092,.257,-.049);
  s.star(glint,0,-.601,-.138,.079,-.034);
  if(fitKit&&(!fitKit.live||fitKit.cape)){
    for(const i of [-1,1]){
      s.star(gold,i*.206,-.728,-.128,.098,-.026);
      for(let j=0;j<6;j++){
        const x=i*(.036+.078*j),y=-1.17+j*.038;
        const tip=[x*1.19,y-.36+j*.016,-.102];
        const quill=[x,y-.15,-.155];
        s.face(0xe4dafd,[[x-.073,y,-.07],quill,tip]);
        s.face(0xfffaff,[[x+.073,y,-.07],tip,quill]);
        s.face(0xb8b6e5,[[x-.073,y,-.07],[x+.073,y,-.07],quill]);
      }
    }
    s.star(gold,0,-.93,-.13,.136,-.033);
    s.gem(0,-.082,-.091,.123,.137,-.041,facets);
    s.gem(0,-.082,-.132,.088,.104,-.036,crystal);
  }else if(trial)trialCape(s,mage);
  const cape=s.finish(),baseCape=cape.userData.section.c.slice(),baseCloth=new THREE.Color(cloth);
  // Bones share the cape origin. Motion increases toward the free hem.
  const folds=Array.from({length:6},(_,i)=>{
    const fold=group(cape);fold.name='Cape fold '+i;return fold;
  });
  cape.clothBones=folds;
  // A folded metal collar and long heraldic feathers follow the cape joint.
  // Their dye follows the cuirass while the cloth keeps its chosen color.
  if(!shop){
    s=section(cape);
    for(const i of [-1,1]){
      const p=(x,y,z)=>[i*x,y,z];
      const bands=[[.01,-.04,-.055],[-.065,-.186,-.098],[-.108,-.242,-.115],[-.13,-.277,-.106]];
      for(let j=0;j<3;j++){
        const [a,b,z]=bands[j],[c,d,u]=bands[j+1];
        s.face([metal,light,dark][j],[p(.352,a,-.032),p(0,b,z),p(0,d,u),p(.356,c,-.033)]);
      }
      for(let j=0;j<3;j++){
        const y=-.392-.098*j,x=.312-.039*j;
        s.face(j===1?metal:light,[p(.055,y-.178,-.126),p(x,y,-.102),p(x-.025,y-.089,-.107),p(.056,y-.218,-.126)]);
      }
      s.face(trim,[p(0,-1.145,-.133),p(.32,-1.207,-.097),p(.301,-1.159,-.102),p(0,-1.095,-.137)]);
      s.face(metal,[p(.015,-1.09,-.14),p(.206,-.888,-.124),p(.14,-1.045,-.131)]);
    }
    s.gem(0,-.202,-.121,.096,.132,-.044,facets);
    s.gem(0,-.202,-.163,.048,.074,-.027,crystal);
    s.gem(0,-.601,-.171,.074,.115,-.044,crystal);
    ornaments.push(s.finish());
  }
  let lastCape='';

  // A winged sun on the left shoulder identifies recruitable companions
  // even when they change gear or have no armor.
  let badge;
  function companionBadge(){
    const s=section(chest,.41,.765,0);
    for(const i of [-1,1]){
      s.face(gold,[[0,0,0],[.129*i,.177,0],[.117*i,.049,0],[.042*i,-.035,0]]);
      s.face(glint,[[0,0,0],[.129*i,.177,0],[.036*i,.037,.026*i]]);
      s.star(gold,0,.054,.034*i,.116,.038*i);
    }
    s.shape(bronze,0,-.05,0,.14,.135,.126,.69,6);
    return s.finish();
  }

  const [right,left]=limbs;
  let cached;
  function equip(type,tier,items){
    const weapon=ITEMS[items.weapon],shape=weapon?.icon.split(':')[0];
    const blade=shape==='knife'?[items.weapon,'dagger']:type==='melee'&&/^(dagger|shortSword|greatSword)\d+$/.exec(items.weapon);
    const knife=type==='melee'&&!!ITEMS[items.shield]?.offhand;
    const staff=type==='melee'&&(/^staff\d+$/.test(items.weapon)||ITEMS[items.weapon]?.style==='magic');
    const crossbow=type==='ranged'&&shape==='crossbow';
    const signature=(items.weapon&&fitKit?.weapon)||ascendantModel(items.weapon);
    const key=[revision,type,tier,items.weapon,items.shield,signature?.uuid].join('/');
    if(cached?.key===key)return cached;
    if(cached){cached.main.removeFromParent();cached.off?.removeFromParent()}
    const ornate=weapon?.tier>=5;
    const jewel=[0x92cdea,0x67f7fb,0xdc8aff,0xff6426][tier]??light;
    const a=section(right.grip),b=section(left.grip);
    let off=null;
    function makeStaff(){
      if(trial)return carvedStaff(a,ornate);
      a.shape(0x773e22,0,.196,0,.071,1.655,.071,1,6);
      a.shape(trim,0,-.592,0,.092,.12,.092,.84,5);
      a.shape(trim,0,.948,0,.107,.147,.107,1.8,6);
      a.shape(jewel,0,1.163,0,.042,.277,.042,6.9,5);
      a.shape(dark,0,.632,0,.089,.327,.089,.82,5);
      a.shape(light,0,.795,0,.114,.062,.114,1.15,5);
      a.shape(jewel,0,1.422,0,.29,.242,.29,0,5);
      for(const i of [-1,1]){
        if(ornate)a.gem(0,1.308,.147*i,.123,.197,.076*i,crystal);
        a.shape(trim,.044*i,1.083,0,.103,.202,.103,.88,5,.147*i);
        a.shape(glint,.191*i,1.245,0,.091,.129,.091,0,5,.035*i);
      }
    }

    if(type==='melee'){
      function sword(part,id,kind){
        const accent=dark;
        if(ITEMS[id]?.tier>=5)for(const i of [-1,1])
          part.shape(light,i*.081,.324,0,.071,.213,.072,0,5,.081*i);
        const [h,w,guard]=kind==='dagger'?[.31,.118,.26]:
          kind==='shortSword'?[.593,.151,.36]:
          kind==='greatSword'?[1.12,.218,.56]:[.777+Math.min(tier,4)*.058,.153,.436];
        const long=kind==='greatSword';
        part.shape(leather,0,long?-.09:0,0,.079,long?.59:.41,.079);
        part.shape(trim,0,long?-.39:-.218,0,.125,.11,.119,.83);
        part.shape(bronze,0,.18,0,guard*.91,.071,.11,.91,4);
        part.shape(trim,0,.203,0,guard,.065,.12,.89,4);
        part.shape(accent,0,.195,0,.134,.136,.147,.79,6);
        // A raised fuller and opposing bevels catch the sun through the swing.
        const tip=.233+h+(kind==='dagger'?.137:long?.276:.213);
        for(const i of [-1,1]){
          part.shape(trim,i*guard*.413,.226,0,guard*.21,.129,.119,.43,4,i*guard*.093);
          for(const side of [-1,1]){
            const p=(x,y,z)=>[i*x*w,.233+y,side*z];
            const top=[0,tip,0],base=p(.55,0,0),edge=p(.411,h,0);
            const ridge=p(.115,0,.047),end=p(.048,h,.032);
            const bevel=p(.401,0,.025),point=p(.29,h,.018);
            part.face(i===side?glint:light,[base,edge,top,point,bevel]);
            part.face(i===side?steel:light,[bevel,point,top,end,ridge]);
            if(i===1&&ITEMS[id]?.tier>=5){
              part.gem(0,.204,.076*side,.072,.108,.051*side,crystal);
              part.gem(0,.233+h*.34,.056*side,w*.17,h*.16,.016*side,[glint,light,steel,glint]);
            }
            part.face(accent,[p(0,0,.055),ridge,end,top,p(0,h,.039)]);
          }
        }
      }
      if(shape==='hatchet'||shape==='greataxe'){
        const heavy=shape==='greataxe',y=heavy?.93:.56;
        a.shape(leather,0,y*.38,0,.077,y*1.64,.077);
        for(const i of heavy?[-1,1]:[1]){
          a.shape(steel,i*.126,y,0,.31,.25,.107,1.24,5,i*.052);
          a.shape(light,i*.273,y,0,.085,.46,.071,1.1,4,i*.033);
        }
      }else if(shape==='hammer'){
        a.shape(leather,0,.312,0,.092,1.014,.094,1,6);
        a.shape(trim,0,-.18,0,.13,.09,.13);
        a.shape(steel,0,.74,0,.462,.295,.242,.97,4);
        for(const i of [-1,1]){
          if(i===1&&items.weapon==='giltPick'){
            a.face(light,[[.2,.879,.11],[.56,.57,0],[.2,.633,.11]]);
            a.face(steel,[[.2,.879,-.11],[.56,.57,0],[.2,.633,-.11]]);
            a.face(trim,[[.2,.879,.11],[.56,.57,0],[.2,.879,-.11]]);
          }else a.shape(light,i*.241,.74,0,.118,.365,.311,.98,4);
          a.star(trim,0,.74,.124*i,.14,.066*i);
        }
      }else if(staff)makeStaff();
      else sword(a,items.weapon,blade?.[1]);
      if(knife){
        sword(b,items.shield,'dagger');
        off=b.finish();
        off.scale.set(1.18,1.08,1.12);
      }else if(!trial){
        if(ITEMS[items.shield]?.tier>=5)for(const i of [-1,1]){
          b.shape(light,i*.215,.323,0,.106,.236,.101,0,5,i*.078);
          b.star(trim,i*.2,.179,.061,.066,.033);
        }
        const rim=[[-.327,.248],[0,.368],[.327,.248],[.278,-.137],[0,-.459],[-.278,-.137]];
        const ring=(k,z)=>rim.map(([x,y])=>[x*k,y*k,z-Math.abs(x)*.164]);
        const rings=[ring(1,-.036),ring(1,.025),ring(.89,.068),ring(.816,.049)];
        for(let i=0;i<rim.length;i++){
          const j=(i+1)%rim.length;
          for(let k=0;k<3;k++){
            const a=rings[k],c=rings[k+1];
            b.face([bronze,trim,glint][k],[a[i],a[j],c[j],c[i]]);
          }
          b.face(cloth,[rings[3][i],rings[3][j],[0,0,.102]]);
          b.face(shade,[rings[0][i],rings[0][j],[0,0,-.037]]);
        }
        b.star(trim,0,-.007,.106,.206,.042);
        b.star(glint,0,-.007,.147,.068,.031);
        if(hero)b.star(trim,0,0,-.077,.173,-.028);
        if(ITEMS[items.shield]?.tier>=5){
          b.gem(0,0,.179,.071,.102,.047,crystal);
          b.gem(0,0,-.104,.062,.087,-.038,crystal);
        }
        off=b.finish();off.position.set(hero?.214:.12,.084,.11);off.rotation.y=hero?.49:.904;
        if(hero)off.scale.setScalar(1.14);
      }
    }else if(type==='magic'){
      makeStaff();
    }else if(crossbow){
      // A second limb and a wide metal stirrup identify a heavy crossbow.
      if(/heavy crossbow/i.test(weapon.name)){
        for(const side of [-1,1]){
          a.shape(steel,side*.207,.047,.428,.419,.065,.089,1,4)
          a.shape(trim,side*.127,.086,.611,.043,.059,.24,1,4)
        }
        a.shape(light,0,.086,.718,.288,.05,.05,1,4)
      }
      // Stock, trigger, reinforced limbs, taut string and loaded bolt.
      a.shape(leather,0,.09,.175,.115,.112,.77,1,4);
      a.shape(trim,0,.082,-.20,.15,.154,.062,1,4);
      a.shape(leather,0,-.014,0,.086,.233,.092,1,4);
      a.shape(trim,0,.11,.44,.19,.151,.144,1,4);
      a.shape(light,0,.164,.28,.034,.034,.74,1,4);
      a.shape(jewel,0,.164,.652,.091,.082,.119,1,4);
      for(const i of [-1,1]){
        a.shape(trim,i*.205,.107,.433,.403,.081,.075,1,4);
        a.shape(leather,i*.434,.107,.342,.079,.072,.242,1,4);
        a.shape(trim,i*.434,.107,.222,.093,.091,.059,1,4);
        a.face(light,[[0,.155,-.084],[i*.434,.155,.222],[i*.434,.17,.222],[0,.17,-.084]]);
      }
    }else{
      // Mirror the recurve in grip space so both nocks meet the string.
      for(const i of [-1,1]){
        const limb=(col,y,z,u,v,w)=>a.shape(col,0,i*(y+u)/2,i>0?z:v,w,u-y,w,1,5,0,(v-z)*i);
        limb(steel,0,0,.31,.026,.091);
        limb(trim,.31,.026,.397,-.012,.098);
        limb(steel,.397,-.012,.712,-.306,.071);
        limb(trim,.712,-.306,.841,-.284,.064);
      }
      a.shape(leather,0,0,0,.108,.31,.109);
    }
    if(trial&&items.shield&&!knife){
      sunShield(b,ITEMS[items.shield]?.tier>=5);
      off=b.finish();off.position.set(.139,.037,.135);off.rotation.y=.49;
    }
    if(ornate&&type==='ranged')for(const i of [-1,1]){
      if(crossbow)a.shape(light,.378*i,.116,.499,.108,.142,.191,.24,5,.082*i,.085);
      else a.shape(light,0,i*.393,.042,.105,.187,.104,.16,5,0,.135);
    }
    if(!trial&&ornate&&(staff||type==='magic'))for(const i of [-1,1])
      a.shape(light,i*.191,1.335,0,.088,.321,.086,0,5,-i*.103);
    const set={key,main:a.finish(),off,knife,crossbow,cut:type==='melee'&&!staff&&(blade?.[1]||'sword'),twoHanded:!!weapon?.twoHanded};
    // The broad faces are authored in XY. Point the cutting edge along +Z.
    if(set.cut)set.main.rotation.y=-Math.PI/2;
    if(knife&&off)off.rotation.y=-Math.PI/2;
    set.main.name=staff||type==='magic'?'Staff':'Weapon';
    if(off)off.name='Offhand';
    if(hero&&type==="melee"&&!staff)set.main.scale.set(1.18,1.08,1.12);
    const weaponRoles=new Map([...metals,[leather,0],[0x773e22,2],[jewel,3],[trim,3],[light,3],[glint,4]]);
    const finish=weapon&&armorFinish(weapon)
    if(weapon)set.main.userData.dye(finish.named?finish.palette:gearPalette(weapon.icon),weaponRoles);
    if(/shortbow/i.test(weapon?.name))set.main.scale.y*=.79;
    const secondary=ITEMS[items.shield];
    if(off&&secondary)off.userData.dye(gearPalette(secondary.icon),knife?weaponRoles:metals);
    if(signature){
      set.main.userData.replaced=true;
      set.main.scale.setScalar(1);
      set.main.add(signature.clone());
    }else{
      const fitted=fitModel(set.main,weapon);
      if(type==='ranged'&&!crossbow){
        // Both half strings bake into the original draw call as movable joints.
        const back=fitted?-.198:-.306,span=fitted?.8385:.712;
        const nock=new THREE.Vector3(),line=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
        const halves=[-1,1].map(side=>{
          const cord=section(set.main);
          cord.shape(0xe5dfcd,0,0,0,.011,1,.011,1,4);
          const joint=cord.finish();
          joint.name='Bowstring';
          return {joint,tip:new THREE.Vector3(0,side*span,back)};
        });
        set.pullString=tension=>{
          nock.set(0,0,back);
          if(tension){
            set.main.worldToLocal(left.grip.localToWorld(line.set(0,0,0)));
            nock.lerp(line,tension);
          }
          for(const {joint,tip} of halves){
            line.subVectors(tip,nock);
            joint.position.copy(nock).lerp(tip,.5);
            joint.scale.y=line.length();
            joint.quaternion.setFromUnitVectors(up,line.normalize());
          }
        };
      }
    }
    if(!signature&&weapon&&!/\d$/.test(items.weapon)){
      // Named weapons show their school in the grip and pommel.
      const trim=section(set.main);
      const accents={thornHowl:0x91ffdd,nightSpire:0xaa74ff,faultMaul:0xff6818};
      const stone=finish.named?finish.trim:accents[items.weapon]??gearPalette(weapon.icon)[3];
      const y=shape==='bow'?-.19:shape==='staff'?-.24:-.14;
      for(const side of [-1,1]){
        trim.shape(0xe8ae47,0,y+side*.047,0,.127,.027,.13,1,8);
        trim.gem(0,y,.06*side,.05,.06,.043*side,[stone,0xffebac,stone,0x653c23]);
      }
      if(weapon.monsterOnly)trim.star(stone,0,y,.113,.105,.029);
      trim.finish();
    }
    const focus=shape==='greataxe'?1.04:shape==='staff'?1.12:crossbow?.19:shape==='bow'?.32:.21;
    if(!signature)relief(section,set.main,weapon,0,focus,crossbow?.55:.072,shape==='dagger'?.09:.18);
    // Place the rear fist close to the pommel. Long handles otherwise
    // pass through the breastplate when the weapon points forward.
    if(set.twoHanded&&set.cut){
      const bottom=signature?new THREE.Box3().setFromObject(signature).min.y:
        set.main.userData.section.p.reduce((low,v,i)=>i%3===1?Math.min(low,v):low,0);
      set.main.position.y=Math.max(0,-bottom*set.main.scale.y-.27);
    }
    if(off){
      const shield=secondary?.icon.split(':')[0];
      const forgedShield=!legacyChest&&(!fitKit||fitKit.live)&&secondary?.slot==='shield'&&fittedSection(secondary);
      if(forgedShield){
        off.userData.section=forgedShield;
        off.name=shield;
        off.userData.model=shield==='shield'?'kiteshield':shield;
      }else if(shield==='roundShield'||shield==='squareShield'){
        const round=shield==='roundShield',n=round?20:4;
        const [shadow,base,plate,rim,edge]=gearPalette(secondary.icon);
        const panel=section(off);
        const ring=(r,z)=>Array.from({length:n},(_,k)=>{
          const t=(k+.5)*2*PI/n;
          return [r*sin(t),r*cos(t)*(round?1:1.24),z];
        });
        const rings=[ring(.5,-.05),ring(.5,.039),ring(.45,.089),ring(.406,.067),ring(.14,.108)];
        panel.face(shadow,rings[0]);
        for(let j=0;j<4;j++)for(let k=0;k<n;k++){
          const u=(k+1)%n,a=rings[j],b=rings[j+1];
          panel.face([base,edge,rim,k%2?plate:base][j],[a[k],a[u],b[u],b[k]]);
        }
        panel.face(rim,rings[4]);
        panel.gem(0,0,.109,.13,.13,.07,[edge,rim,plate,base]);
        const surface=panel.finish();
        surface.userData.section.gear=true;
        surface.name=shield;
        delete off.userData.section;
      }else {
        fitModel(off,secondary);
        if(secondary&&/ward$/.test(secondary.name)){
          const boss=section(off);
          boss.star(0xf7c158,0,0,.112,.23,.09);
          boss.finish();
        }
      }
      if(!forgedShield)relief(section,off,secondary,0,knife?.16:0,knife?.055:.18,knife?.09:.31);
    }
    cached=set;
    return set;
  }
  const inverseArm=new THREE.Quaternion();
  // Shared compact rig for the fitting room and equipped sets. Equipment and skin
  // share the parent joints, so removing a piece preserves the pose.
  if(fitKit){
    head.scale.setScalar(1.13);
    head.position.y=1.075;
    chest.scale.set(1.07,.97,1.04);
    for(const {leg,arm,i} of limbs){
      leg.position.x=i*.19;
      leg.scale.set(1.07,.88,1.07);
      arm.position.x=i*.434;
    }
  }
  const fittings=[];
  if(fitKit){
    const mount=(joint,slot,i)=>{const piece=fitKit.part(slot,i);joint.add(piece);fittings.push({slot,piece,joint,i})};
    mount(head,'helm',1);
    for(const {i,leg,fore,shin,foot} of limbs){
      if(fitKit.ankle&&foot)mount(foot,'ankle',i);
      mount(leg,'legs',i);mount(fore,'gloves',i);mount(shin,'boots',i);
    }
  }
  let armorKey,bodyArt,headArt,capeArt,fauld;
  // Counter the arm pivot translation because the sculpt uses chest coordinates.
  let padPivots,forgedParts;
  function bindPauldrons(){
    if(padPivots)return;
    padPivots=limbs.map(({arm})=>{
      const pivot=group(chest,arm.position.x,arm.position.y,arm.position.z);
      const bone=group(pivot,-arm.position.x,-arm.position.y,-arm.position.z);
      bone.name='Pauldron';
      return {arm,pivot,bone};
    });
    plates[0].shoulderBones=padPivots.map(p=>p.bone);
  }
  const shoulderKit=chestKit||fitKit?.shoulders&&fitKit;
  if(shoulderKit){
    bindPauldrons();
    padPivots.forEach((pad,i)=>{
      pad.shell=shoulderKit.shoulders[i].clone();
      // Compact sets author geometry in chest space. Basalt uses arm-local space.
      const anchor=chestKit?pad.pivot:pad.bone;
      anchor.add(pad.shell);
    });
  }
  const originalPlate=plates[0]?.userData.section,originalHat=hat.userData.section;
  let studioHelm=false;
  let gait=0,run=0,gear,mesh,loadout,bakedGear;
  const down=new THREE.Vector3(0,-1,0), wrist=new THREE.Vector3(), axis=new THREE.Vector3();
  const upperDir=new THREE.Vector3(),lowerDir=new THREE.Vector3(),elbowPole=new THREE.Vector3();
  // Solve in chest space. The elbow bends down and out, while both hands
  // stay on the same shaft even as the attack changes direction.
  function reachGrip(arm,fore,i){
    const d=THREE.MathUtils.clamp(wrist.length(),.025,.6419);
    wrist.normalize();
    const along=(d*d+.309**2-.333**2)/(2*d);
    elbowPole.set(i*1.05,-.9,.10);
    elbowPole.addScaledVector(wrist,-elbowPole.dot(wrist)).normalize();
    upperDir.copy(wrist).multiplyScalar(along).addScaledVector(elbowPole,Math.sqrt(Math.max(0,.309**2-along*along)));
    lowerDir.copy(wrist).multiplyScalar(d).sub(upperDir);
    arm.quaternion.setFromUnitVectors(down,upperDir.normalize());
    fore.quaternion.setFromUnitVectors(down,lowerDir.normalize()).premultiply(inverseArm.copy(arm.quaternion).invert());
  }
  const bladePose=new THREE.Quaternion(), bladeAngles=new THREE.Euler();
  function phase(t,a,b){
    const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  }
  const skills=hero?skillRig(root,chest,limbs):null;
  function update({skillPose,logPose,obstaclePhase,time=0,dt=.016,reviewGait,reviewPace,strideState,reviewStrideFactor=1,moving=false,running=false,attack=0,hurt=0,dead=0,switchProgress=1,specialAttack=false,style=initial,stance='balanced',armed=true,armored=true,tier=0,equipped={},inactive,capeColor="",id=""}={}){
    if(inactive?.length){
      equipped={...equipped}
      for(const slot of inactive)delete equipped[slot]
    }
    if(inactive?.includes('weapon'))armed=false;
    if(inactive?.includes('armor'))armored=false;
    const next=shop||(!armed&&!(trial&&equipped.shield))?null:equip(style,tier,equipped);
    if(next!==gear){
      if(gear){gear.main.visible=false;if(gear.off)gear.off.visible=false}
      gear=next;
      if(gear){gear.main.visible=true;if(gear.off)gear.off.visible=true}
    }
    if(trial&&gear)gear.main.visible=armed;
    if(fitKit||aura){
      const grade=armed&&armored&&!shop&&!dead&&fitKit?.armor?fullSet(equipped,inactive):0
      aura=setAura(root,aura,grade,time)
    }
    const prototypeChest=chestKit&&armored&&!shop&&equipped.armor==='basaltarmor';
    const cuirass=armored&&!shop&&((prototypeChest&&chestKit.armor)||fitKit?.armor||ascendantModel(equipped.armor));
    const cloak=!shop&&equipped.cape&&(fitKit?.cape||ascendantModel(equipped.cape));

    if(gear?.off)gear.off.visible=!!equipped.shield;
    hat.visible=shop||!!equipped.helm;
    const mantle=ITEMS[equipped.cape];
    cape.visible=!!(mantle||capeColor)&&!shop;
    if(mantle)capeColor=armorFinish(mantle).palette[2];
    if(lastCape!==capeColor){
      const rgb=capeColor?new THREE.Color(capeColor):baseCloth,c=cape.userData.section.c;
      for(let i=0;i<c.length;i+=3){
        const k=baseCape[i]===baseCloth.r&&baseCape[i+1]===baseCloth.g?1:baseCape[i]===shade.r&&baseCape[i+1]===shade.g?.43:0;
        if(k){c[i]=rgb.r*k;c[i+1]=rgb.g*k;c[i+2]=rgb.b*k}
      }
      lastCape=capeColor;loadout=-1;
    }
    let extraMask=0;
    const companion=kind==='rival'&&/^bot[0-4]$/.test(id);
    if(companion&&!badge)badge=companionBadge();
    if(badge)badge.visible=companion;
    if(companion)extraMask|=2048;
    if(openHelm){
      openHelm.visible=!!ITEMS[equipped.helm]?.icon?.startsWith('medHelm:');
      if(openHelm.visible){hat.visible=false;extraMask|=8}
      hood.visible=(trial||hero||style==='magic')&&!hat.visible&&!openHelm.visible;
      crest.visible=!!equipped.helm&&!openHelm.visible&&ITEMS[equipped.helm]?.tier<8;
    }
    if(trial&&armed)extraMask|=4096;
    const mask=extraMask|(armored?1:0)|(equipped.helm?2:0)|(equipped.shield?4:0);
    const nextArmor=[revision,cuirass?.uuid,cloak?.uuid,equipped.cape,armored,equipped.armor,equipped.helm,equipped.legs,equipped.boots,equipped.gloves].join('/');
    if(armorKey!==nextArmor){
      armorKey=nextArmor;
      const covered=armored&&!shop&&!!ITEMS[equipped.armor];
      // Omit covered geometry at bake time. The joint must still drive
      // its children, including the weapon grip, knee and ankle.
      for(const part of baseTorso)part.visible=!covered;
      if(skirt)skirt.visible=!covered&&!equipped.legs;
      for(const {arm,fore,leg,shin,foot} of limbs){
        arm.userData.replaced=covered;
        fore.userData.replaced=!!equipped.gloves;
        leg.userData.replaced=!!equipped.legs;
        shin.userData.replaced=!!equipped.boots;
        if(foot)foot.userData.replaced=!!equipped.boots;
      }
      for(const [slot,part] of extras)part.visible=slot==='armor'?covered:!!equipped[slot];
      fauld?.dispose();fauld=null;
      bodyArt?.removeFromParent();
      headArt?.removeFromParent();
      releaseCape();
      capeArt=null;
      if(originalPlate)plates[0].userData.section=originalPlate;
      extras.forEach(([,part],i)=>part.userData.section=originalExtras[i]);
      hat.userData.section=originalHat;
      delete hat.userData.model;
      delete plates[0].userData.model;
      const dye=(g,slot)=>{
        const item=ITEMS[equipped[slot]];
        g?.userData.dye(item&&gearPalette(item.icon),metals);
      };
      for(const g of [...plates,...ornaments]){g.name='Armour';dye(g,'armor')}
      for(const g of [hat,crest,openHelm])dye(g,'helm');
      for(const [slot,g] of extras)dye(g,slot);
      if(!legacyChest&&(!fitKit||fitKit.live))for(const [slot,part] of extras){
        if(slot==='armor'||!part.visible)continue;
        const foot=part.name==='Sabatons';
        const limb=limbs.find(l=>[l.leg,l.shin,l.fore,l.foot].includes(part.parent));
        const sectionData=fittedSection(ITEMS[equipped[slot]],limb?.i<0,foot,foot&&!limb?.foot);
        if(sectionData)part.userData.section=sectionData;
      }
      const torso=armored&&!shop&&ITEMS[equipped.armor],helmet=!shop&&ITEMS[equipped.helm];
      forgedParts=torso&&!cuirass&&!legacyChest&&regularChest(torso);
      if(forgedParts){
        bindPauldrons();
        plates[0].userData.section={...forgedParts[0],forged:true};
        plates[0].userData.model='cuirass';
      }
      if(padPivots)padPivots.forEach(({pivot},i)=>{
        pivot.name='Pauldron';
        pivot.userData.section=forgedParts?forgedParts[i+1]:null;
      });
      const studioChest=forgedParts||torso&&!cuirass&&fitModel(plates[0],torso);
      if(studioChest)bindPauldrons();
      // The Studio breastplate already includes a belt, flared skirts,
      // and both pauldrons. Never put a second shell through that mesh.
      const complete=!!(cuirass||studioChest),chain=/^chain/.test(equipped.armor);
      plates.forEach((part,i)=>part.visible=covered&&!cuirass&&(!i||(!complete&&!chain)));
      ornaments.forEach(part=>part.visible=covered&&torso.tier>=5&&!chain&&
        (part.parent===cape?!cloak&&!fitKit:!complete));
      const forgedHelm=helmet&&!legacyChest&&(!fitKit||fitKit.live&&!fitKit.helm)&&fittedSection(helmet);
      if(forgedHelm){
        hat.userData.section=forgedHelm;
        hat.userData.model='helm';
      }
      studioHelm=!!forgedHelm||helmet&&(!fitKit||fitKit.live&&!fitKit.helm)&&fitModel(hat,helmet,legacyChest);
      head.children[0].visible=!helmet||!!openHelm?.visible;
      if(cuirass){
        bodyArt=cuirass.clone();
        if(fitKit?.armor===cuirass)fauld=bindFauld(bodyArt,chest,limbs);
        chest.add(bodyArt);
      }else if(equipped.armor==='pinearmor'&&torso){
        const badge=section(chest,0,.48,.31);
        for(const sign of [-1,1])for(let i=0;i<3;i++){
          const x=sign*(.075+i*.037),y=.11-i*.069;
          badge.face(0xffda76,[[0,y,.038],[x,y-.114,.013],[0,y-.069,.047]]);
        }
        badge.shape(0xffbe53,0,-.082,.05,.018,.145,.02);
        bodyArt=badge.finish();
      }else if(!forgedParts)bodyArt=relief(section,chest,torso,0,.43,studioChest?.393:.46,.21);
      headArt=fitKit||forgedHelm||(!legacyChest&&studioHelm&&helmet.requirement?.level<60)?null:crestFor(section,head,helmet);
      cape.userData.replaced=!!cloak;
      if(cloak){
        capeArt=cloak.clone();
        capeArt.clothMotion=new THREE.Vector3();
        // Sample every trim and panel in the same mantle frame.
        const mantleBox=new THREE.Box3().setFromObject(capeArt);
        const bounds=new THREE.Vector2(mantleBox.max.y,Math.max(.01,mantleBox.max.y-mantleBox.min.y));
        capeArt.traverse(node=>{
          if(!node.isMesh||Array.isArray(node.material))return;
          const panel=node.matrixWorld.clone();
          const inversePanel=panel.clone().invert();
          node.material=node.material.clone();
          node.material.customProgramCacheKey=()=> 'flowing-cloak-v2';
          const motion=capeArt.clothMotion;
          node.material.onBeforeCompile=shader=>{
            shader.uniforms.fabricTime={value:motion};
            shader.uniforms.fabricRange={value:bounds};
            shader.uniforms.panel={value:panel};
            shader.uniforms.inversePanel={value:inversePanel};
            shader.vertexShader='uniform mat4 panel, inversePanel; uniform vec3 fabricTime; uniform vec2 fabricRange;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
              #include <begin_vertex>
              vec3 fabric=(panel*vec4(position,1.)).xyz;
              float t=clamp((fabricRange.x-fabric.y)/fabricRange.y,0.,1.);
              float wave=fabricTime.x-t*5.4+fabric.x*2.;
              float lag=fabricTime.y-t*4.6+fabric.x*2.;
              vec3 offset=vec3(0.);
              offset.z=fabricRange.y*t*(.036*sin(wave)+fabricTime.z*(.066*sin(lag)-.05));
              offset.x=fabricRange.y*t*t*(.028*sin(wave*.81)+.046*fabricTime.z*sin(lag*.5));
              transformed+=(inversePanel*vec4(offset,0.)).xyz;
            `);
          };
        });
        cape.add(capeArt);
      }else capeArt=fitKit?null:relief(section,cape,mantle,0,-.61,-.227,.48,-1);
      loadout=-1;
    }
    if(headArt&&crest)crest.visible=false;
    if(studioHelm){
      hat.visible=true;
      if(openHelm)openHelm.visible=false;
      if(crest)crest.visible=false;
    }
    if(fitKit){
      for(const f of fittings){
        if(fitKit[f.slot]&&!f.native){
          f.native=fitKit[f.slot].clone();
          if(f.i<0)f.native.scale.x*=-1;
          f.joint.add(f.native);
        }
        const worn=!!equipped[f.slot==='ankle'?'boots':f.slot];
        f.piece.visible=!f.native&&worn;
        if(f.native)f.native.visible=worn;
      }
      for(const [slot,part] of extras)if(slot!=='armor'&&(!fitKit.live||fitKit[slot]))part.visible=false;
      if(equipped.helm&&(!fitKit.live||fitKit.helm)){
        hat.visible=false;crest.visible=false;openHelm.visible=false;hood.visible=false;
        head.children[0].visible=false;
        if(headArt)headArt.visible=false;
      }
    }
    if(!mesh||loadout!==mask||bakedGear!==gear){
      if(mesh){
        root.remove(mesh);
        mesh.geometry.dispose();
        mesh.skeleton.dispose();
      }
      mesh=bakePose(root,material);
      bakedGear=gear;
      loadout=mask;
    }
    run=reviewPace??(run+((moving?1:0)-run)*(1-Math.exp(-dt*16)));
    gait=reviewGait??(gait+dt*((running?14:9.3)+run*1.5));
    const breath=sin(time*2.6+variant*2),step=sin(gait)*run,blow=sin(attack*PI),swing=sin(attack*PI*2);
    if(strideState)body.userData.sprint=strideState.sprint;
    const sprint=articulated?(body.userData.sprint??+running):0;
    const pump=sin(gait-.11+.26*sprint)*run;
    const shift=articulated?cos(gait+.12+.41*sprint)*run:0;
    const bow=style==='ranged'&&armed,spell=style==='magic'&&armed;
    body.position.y=.92+.011*breath+.049*Math.abs(step)-.633*dead;
    const lean=(articulated?.064+.206*sprint:running?.21:.09)*run;
    body.rotation.set(lean-.21*hurt-1.51*dead,
      (articulated?.119:.083)*step,.079*hurt+.155*dead);
    chest.rotation.set(.021*breath+.181*blow,.131*step+(gear?.crossbow?.08*step:bow?.84*blow:.63*swing),.027*step);
    // Attack counts down. Lead with the shoulders and let the edge overtake the hand.
    const cut=gear?.cut,heavy=cut&&gear.twoHanded;
    const guard=stance==='defensive',chop=stance==='aggressive';
    const jab=stance==='balanced'&&cut==='dagger';
    const thrust=stance==='accurate'||jab;
    // Stance changes the preparation, never the contact clock in strike-pose.js.
    const t=1-THREE.MathUtils.clamp(attack,0,1);
    const icon=ITEMS[equipped.weapon]?.icon||'';
    const weighted=/^(greataxe|warhammer|hammer|greatSword):/.test(icon);
    const hafted=heavy&&weighted&&!icon.startsWith('greatSword:');
    const end=weighted?.65:.59;
    const load=phase(t,0,cut?(chop||weighted?.31:thrust?.19:.25):.23);
    const drive=phase(t,guard?.35:chop||weighted?.30:thrust?.23:.255,end);
    // A signed follow-through crosses zero precisely at impact. The edge
    // still travels at contact while the hands have reached full extension.
    const through=cut?(phase(t,end-.12,end+.12)-.5*drive)*(1-phase(t,end+.12,1)):0;
    const withdraw=cut?phase(t,end+.055,end+.215)*(1-phase(t,end+.215,1)):0;
    const settle=phase(t,end,end+.078)*(1-phase(t,end+.078,.956));
    const reset=phase(t,end+.06,1), wind=load-drive, finish=drive-reset, active=load-reset;
    const swap=(1-phase(switchProgress,0,1))*(1-active);
    const recoil=phase(hurt,0,.74)*(1-phase(hurt,.74,1));
    const gather=phase(t,0,.28)*(1-phase(t,.28,end));
    const accent=specialAttack?1:0;
    const draw=phase(t,.17,.52)*(1-phase(t,end+.045,.87));
    const loose=phase(t,end,end+.075)*(1-phase(t,end+.075,.86));
    const arc=cut==='shortSword'?.85:cut==='dagger'?.73:1;
    if(cut){
      // Aim down the point, load overhead, brace behind the shield or use
      // the full shoulder turn for the sweeping cut.
      const turn=thrust?-(jab?.14:.32)*wind+(heavy?-.04:.25)*finish:
        chop?-.21*wind+(heavy?0:.27)*finish:
        guard?-.45*wind+(heavy?-.03:.36)*finish:
        arc*((heavy?-.06:.28)*finish-.73*wind+(heavy?.43:.34)*through);
      chest.rotation.y=.131*step-.214*step*active+turn+(heavy?.035:.092)*(settle-wind);
      body.rotation.x+=(heavy?.091:.061)*(finish-wind)-.048*settle;
      // Keep a moving strike at chest height without changing the feet.
      chest.rotation.x=.021*breath-lean*active+(chop?-.24*wind+.32*finish:guard?.08*wind+.14*finish:-.12*wind+.19*finish);
      chest.rotation.z+=chop?-.12*wind+.06*finish:.09*wind-.08*finish;
    }else if(!shop){
      // Keep the stock, bowstring and spell focus attached as the actor
      // leans into a shot, braces away from it or takes a steadier aim.
      chest.rotation.x+=chop?-.19*wind+.18*finish:guard?-.26*wind:thrust?-.14*blow:0;
      chest.rotation.y+=guard?-.42*wind:thrust?-.21*blow:chop?.19*finish:0;
      chest.rotation.z+=guard?.22*wind:chop?-.17*wind:0;
    }
    // Turn the ribcage against the advancing hip. A two-handed weapon
    // limits shoulder travel, and an attack takes over the torso entirely.
    if(articulated){
      chest.rotation.y-=(.25*step+(heavy?.046:.105+.045*sprint)*pump)*(1-active);
      chest.rotation.z-=.027*step+.047*shift*(1-active);
      chest.rotation.y+=.13*recoil-.14*swap+.12*accent*(finish-gather);
      chest.rotation.x+=.06*finish-.047*gather-.09*recoil;
      chest.rotation.z-=.087*recoil+.046*swap;
      body.rotation.y+=.062*(finish-gather);
    }
    head.rotation.set(-.066+.029*breath-.112*blow-.073*sprint*run,
      -.48*chest.rotation.y+.061*sin(time*1.21+variant)-(articulated?.085*step:0),
      articulated?.037*shift:-.036*step);
    cape.rotation.x=.182+.332*run+.046*breath+.069*step+.061*blow+(chop?.33:heavy?.18:0)*wind+.16*recoil;
    cape.rotation.z=.069*step;
    if(cape.visible){
      const breeze=time*2.6+variant*.75;
      for(let j=1;j<folds.length;j++){
        const t=j/5,wave=breeze-t*5.4,lag=gait-t*4.6;
        const flutter=sin(wave)*.068+run*.125*sin(lag);
        folds[j].position.set(t*t*(.071*sin(wave*.81)+.108*run*sin(lag*.5)),
          t*t*(.015+.055*run+.022*run*cos(lag)),t*(flutter-.11*run-.035));
        folds[j].rotation.y=t*(.10*sin(wave)+run*.17*cos(lag));
      }
      if(capeArt?.clothMotion)capeArt.clothMotion.set(breeze,gait,run);
    }
    for(const {arm,leg,fore,shin,i,grip} of limbs){
      if(articulated)leg.position.x=i*((fitKit?.19:.174)+.026*run);
      leg.rotation.x=.537*i*step;
      shin.rotation.x=.024+.59*run*Math.max(0,cos(gait)*i);
      arm.rotation.y=fore.rotation.y=fore.rotation.z=0;
      arm.rotation.z=i*(.171+.023*breath+.65*dead+.13*swap+.095*recoil);
      arm.rotation.x=-i*(running&&!armed?.53:.391)*step-.088;
      fore.rotation.x=-.389-.064*breath-(running&&!armed?.66:.162)*run;
      if(articulated){
        const carrying=i<0?armed:!!equipped.shield;
        const amplitude=carrying?.24+.105*sprint:.45+.35*sprint;
        const shoulder=-.088+(.18+.17*sprint)*run-i*amplitude*pump;
        const elbow=-.389-.064*breath-(.042+.71*sprint)*run-(.1+.15*sprint)*i*pump;
        arm.rotation.x+=(shoulder-arm.rotation.x)*(1-active);
        fore.rotation.x+=(elbow-fore.rotation.x)*(1-active);
      }
      arm.rotation.x+=.24*swap+.16*recoil;
      fore.rotation.x-=.4*swap+.21*recoil;
      grip.rotation.set(.735,0,i<0?.18:.226);
      if(i<0&&armed&&gear?.cut&&!gear.twoHanded){
        // Keep the point forward, independent of the arm swing.
        bladePose.setFromEuler(bladeAngles.set(.86+step*.13+.26*swap,-.21*swap,.04,'YXZ'));
        grip.quaternion.copy(bladePose).premultiply(inverseArm.copy(arm.quaternion).invert())
          .premultiply(inverseArm.copy(fore.quaternion).invert());
      }
      if(trial&&mage&&i<0){
        fore.rotation.x-=.42;
        grip.rotation.set(.976,0,.285);
      }
      if(shop){fore.rotation.x=-1.11;arm.rotation.z=i*.059;continue}
      if(heavy){
        // Solve each elbow to a point on the same rigid hilt.
        const pitch=.54+(thrust?.71:chop?-.67:-.39)*wind+(chop?.58:.68)*finish+
          (thrust?.08:chop?.93:.56)*through+.08*settle;
        bladePose.setFromEuler(bladeAngles.set(pitch-.17*accent*gather+.23*swap,-.13*swap,.09*(1-blow)-(guard?.63*wind:0)));
        axis.set(0,1,0).applyQuaternion(bladePose);
        const lift=thrust?.04:chop?.39:guard?.22:.31;
        const y=-.17+lift*wind+(chop?.325:.238)*finish+.045*accent*gather-.08*swap-.07*settle;
        // Limit the whole hilt to the shorter reach. Clamping each wrist
        // independently otherwise leaves the support hand off the shaft.
        const span=.092,depth=.385-(chop?.004:.077)*wind+.058*finish-.028*settle-.086*withdraw;
        const room=.641**2-(Math.abs(arm.position.x)+axis.x*span)**2;
        const front=Math.sqrt(Math.max(0,room-(y+axis.y*span)**2))-axis.z*span;
        const rear=Math.sqrt(Math.max(0,room-(y-axis.y*span)**2))+axis.z*span;
        wrist.set(-arm.position.x,y,Math.min(depth,front,rear)).addScaledVector(axis,-i*span);
        reachGrip(arm,fore,i);
        grip.quaternion.copy(bladePose).premultiply(inverseArm.copy(arm.quaternion).invert())
          .premultiply(inverseArm.copy(fore.quaternion).invert());
        // Turn the flat head into the descending arc without shifting either palm.
        if(hafted)grip.rotateY(-(chop?1.42:.97)*active);
      }else if(gear?.crossbow){
        const pitch=.38*(1-active)+.04*step*(1-active)-.084*loose;
        wrist.set(-arm.position.x-.055,-.17+.12*active,(i<0?.39:.52)-.042*loose);
        reachGrip(arm,fore,i);
        grip.rotation.set(pitch,0,0);
        grip.quaternion.premultiply(inverseArm.copy(arm.quaternion).invert())
          .premultiply(inverseArm.copy(fore.quaternion).invert());
      }else if(bow){
        // Extend the bow arm as the other hand draws back to the cheek.
        // Relax the string hand just after release without tipping the bow.
        if(i<0)wrist.set(.051,-.29+.27*active-.035*swap,.35+.23*active+.036*draw-.021*loose);
        else wrist.set(-.035-.36*active+.066*loose,-.49+.49*active+.052*draw+.024*loose,.24+.20*active-.19*draw-.074*loose);
        reachGrip(arm,fore,i);
        if(i<0){
          bladePose.setFromEuler(bladeAngles.set(.08*(1-active)+.18*swap,-.80*active,.065*(1-active)+.043*loose,'YXZ'));
          grip.quaternion.copy(bladePose).premultiply(inverseArm.copy(arm.quaternion).invert())
            .premultiply(inverseArm.copy(fore.quaternion).invert());
        }
      }else if(cut&&i<0&&active>0){
        arm.rotation.x+=.391*i*step*active-(chop?1.96:thrust?.13:guard?.52:.98)*wind-(chop?1.84:1.57)*finish;
        arm.rotation.z+=thrust?(jab?.07:-.13)*wind+.11*finish:chop?-.48*wind+.17*finish:guard?-.18*wind:-.79*wind+.19*finish;
        fore.rotation.x+=(guard?-1.39:chop?-.48:thrust?-.98:-.94)*wind+.32*finish-.16*settle;
        // Interpolate in chest space before removing the arm transform.
        // This keeps the wrist from reversing the swing as the elbow resets.
        const pitch=(.86+step*.13)*(1-active)+.26*swap+
          (thrust?1.36:chop?-.43:guard?.31:.85)*wind+
          (thrust?1.24:chop?1.10:guard?1.30:1.21)*finish+
          (thrust?.04:chop?.90:.35)*through+.09*settle-.19*accent*gather-
          (thrust?.16:chop?.32:.74)*withdraw;
        const yaw=-.21*swap+(thrust?.29:chop?.08:guard?.18:-.82*arc)*wind+
          (thrust?-.05:chop?.08:guard?-.21:-.17)*finish+(thrust||chop?0:.67)*through;
        const roll=.04*(1-active)+(guard?-.27:chop?.23:thrust?0:-.32)*wind;
        bladePose.setFromEuler(bladeAngles.set(pitch,yaw,roll,'YXZ'));
        grip.quaternion.copy(bladePose).premultiply(inverseArm.copy(arm.quaternion).invert())
          .premultiply(inverseArm.copy(fore.quaternion).invert());
      }else if(i<0){
        arm.rotation.x-=blow*(spell?1.13:1.47)+.724*swing;
        fore.rotation.x-=.227*blow;
        grip.rotation.x+=1.74*blow-.623*swing;
        grip.rotation.z-=.425*blow;
        if(gear?.main.name==='Staff'){
          fore.rotation.x-=.47*run*(1-blow);
          bladePose.setFromEuler(bladeAngles.set(.14+.26*wind+1.19*finish+.21*swap,-.12*gather,.04,'YXZ'));
          grip.quaternion.copy(bladePose).premultiply(inverseArm.copy(arm.quaternion).invert())
            .premultiply(inverseArm.copy(fore.quaternion).invert());
        }
      }else if(equipped.shield&&!gear?.knife){
        // Hold the shield clear of the leading knee. Brace its face against
        // the hit without letting forearm rotation roll the rim into the chest.
        const brace=guard?wind:recoil;
        wrist.set(.055-.15*brace,-.27+.19*brace+.05*active,.4+.12*brace+.046*run);
        reachGrip(arm,fore,i);
        bladePose.setFromEuler(bladeAngles.set(.09-.18*brace,-.22-.23*brace,-.085,'YXZ'));
        grip.quaternion.copy(bladePose).premultiply(inverseArm.copy(arm.quaternion).invert())
          .premultiply(inverseArm.copy(fore.quaternion).invert());
      }else if(spell){
        arm.rotation.x-=.46*wind+1.03*finish;
        fore.rotation.x-=.84*wind+.17*finish;
        arm.rotation.z-=.29*wind-.18*finish;
      }else if(guard){
        arm.rotation.x-=.9*wind+.4*finish;
        fore.rotation.x-=.72*wind;
        grip.rotation.x+=1.18*wind+.25*finish;
        grip.rotation.z-=.41*wind;
      }else if(gear?.knife){
        const thrust=blow*(1-.65*swing);
        arm.rotation.x-=.89*thrust;
        fore.rotation.x-=.22*thrust;
        bladePose.setFromEuler(bladeAngles.set(.86+.77*thrust,0,-.04,'YXZ'));
        grip.quaternion.copy(bladePose).premultiply(inverseArm.copy(arm.quaternion).invert())
          .premultiply(inverseArm.copy(fore.quaternion).invert());
      }else{
        arm.rotation.x-=.303*blow;
        grip.rotation.x+=.295*blow;
      }
    }
    if(gear?.pullString)gear.pullString(phase(t,.17,.31)*(1-phase(t,end,end+.047)));
    if(articulated){
      poseV2Gait(body,limbs,gait,run,running,dead,dt,reviewStrideFactor);
      if(strideState)strideState.sprint=body.userData.sprint;
    }
    // The Dragonsteel belt is a separate rigid piece. Lift its front lip
    // with the leading thigh while leaving the breastplate on the ribs.
    if(bodyArt&&equipped.armor==='plate8'&&fitKit?.armor===cuirass){
      const belt=bodyArt.children[1];
      if(belt){
        const rise=phase(Math.max(-limbs[0].leg.rotation.x,-limbs[1].leg.rotation.x),.08,.76)*run;
        belt.position.y=cuirass.children[1].position.y+.075*rise;
        belt.rotation.x=-.16*rise;
      }
    }
    if(skills){
      skills.update(skillPose,time)
      if(gear)gear.main.visible=!skillPose&&(!trial||armed)
      if(skillPose&&gear?.off)gear.off.visible=false
    }
    if(logPose){
      fieldTorso(chest,logPose,obstaclePhase)
      for(const {arm,fore,i,leg,shin} of limbs){
        balanceArms(arm,fore,i,logPose,time,obstaclePhase)
        obstacleLeg(leg,shin,i,logPose,time,obstaclePhase)
      }
      if(gear){gear.main.visible=false;if(gear.off)gear.off.visible=false}
    }
    const separatePads=shoulderKit&&cuirass===shoulderKit.armor;
    if(shoulderKit)for(const {shell} of padPivots)shell.visible=separatePads;
    if(padPivots&&(separatePads||plates[0].userData.model==='cuirass')){
      for(const {arm,pivot} of padPivots){
        pivot.quaternion.identity().slerp(arm.quaternion,fitKit?.shoulders ? .54 : .72);
        pivot.position.y=arm.position.y+(separatePads||forgedParts?0:.035)+.045*Math.min(1,Math.abs(arm.rotation.x));
      }
    }
    // Lift and flare the hem as the leading knee comes forward.
    if(skirt?.visible){
      const rise=Math.min(1,Math.max(0,-limbs[0].leg.rotation.x,-limbs[1].leg.rotation.x)*.85)*run;
      skirt.scale.set(1+.06*rise,1-.55*rise,1+.42*rise);
      skirt.rotation.x=-.28*rise;
    }
  }
  if(!trial)update();
  function releaseCape(){
    if(capeArt?.clothMotion)capeArt.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))o.material.dispose()});
    capeArt?.removeFromParent();
  }
  function dispose(){
    skills?.clear();releaseCape();fauld?.dispose();
    for(const {piece} of fittings)piece.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of [o.material].flat())m.dispose()});
    mesh?.geometry.dispose();mesh?.skeleton.dispose();root.clear();
  }
  function reviewParts({includeFittings=false}={}){
    const parts={armor:plates[0],helm:hat,cape,weapon:cached?.main,shield:cached?.off,shoulders:padPivots?.map(p=>p.pivot)}
    for(const [slot,part] of extras)if(part.visible)parts[part.name==='Sabatons'?'ankle':slot]??=part
    if(includeFittings){
      parts.worn={armor:[plates[0],bodyArt,...(parts.shoulders||[])],helm:[hat,openHelm,crest],legs:[],gloves:[],boots:[]}
      for(const [slot,part] of extras)parts.worn[slot]?.push(part)
      for(const {slot,native} of fittings)parts.worn[slot==='ankle'?'boots':slot]?.push(native)
    }
    return parts
  }
  return {root,update,dispose,reviewParts};
}


