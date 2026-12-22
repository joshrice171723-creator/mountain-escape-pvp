import {Box3,Color,Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {gearPalette} from './gear-colors.js';
import {armorFinish} from './armor-finish.js';
import {paintCuirass} from './cuirass-paint.js';

// Studio exports face +Z and span Y=0..1. Each weapon pivots at its grip.
const ascendants=[
  ['dragonsteel','sword8',1.49,.24],
  ['abyssal','greataxe9',1.64,.24],
  ['infernal','warhammer10',1.44,.23],
  ['celestial','bow11',1.76,.5],
  ['ancient','staff12',1.89,.37]
];
const ascendantItems=new Map();
for(const [index,[set,weapon]] of ascendants.entries()){
  ascendantItems.set('plate'+(8+index),set+'armor');
  ascendantItems.set('cape'+(8+index),set+'cape');
  ascendantItems.set(weapon,set+'weapon');
}
export function ascendantModel(id){
  const name=ascendantItems.get(id);
  if(typeof __STUDIO_FILES__!=='undefined'&&!__STUDIO_FILES__.includes('studio-'+name+'.glb'))return;
  return name&&request(name);
}

function wearable(name,scene,entry){
  // Clone only the transform hierarchy per actor. Keep mesh buffers, UVs,
  // textures and materials shared by all instances of this studio asset.
  const root=new Group();
  root.name='Ascendant '+name;
  root.userData.model=name;
  root.add(scene);
  const size=new Box3().setFromObject(scene).getSize(new Vector3());
  if(Math.min(size.x,size.y)<=0)throw new Error('Empty wearable '+name);
  scene.traverse(node=>{
    if(node.isMesh)node.castShadow=node.receiveShadow=true;
  });
  if(name.endsWith('armor')){
    root.scale.set(1.38/size.x,.91,.79/Math.max(.32,size.z));
    root.position.set(0,-.065,.035);
  }else if(name.endsWith('cape')){
    root.scale.set(1.19/size.x,1.46,.31/Math.max(.16,size.z));
    root.position.set(0,-1.39,-.09);
  }else{
    const [,,height,grip]=entry;
    root.scale.setScalar(height);
    const pivot=scene.userData.grip??[0,grip,0];
    scene.position.sub(new Vector3().fromArray(pivot));
    if(name==='celestialweapon')root.rotation.y=-Math.PI/2;
  }
  return root;
}

const models=new Map();
export let revision=0;
export function registerModel(name,scene){
  const entry=ascendants.find(([set])=>name.startsWith(set));
  if(entry){
    models.set(name,wearable(name,scene,entry));
    return;
  }
  const mesh=scene.getObjectByProperty('isMesh',true);
  const {position,_slot,normal}=mesh.geometry.attributes;
  const indices=mesh.geometry.index?.array??Array.from({length:position.count},(_,i)=>i);
  models.set(name,name==='cuirass'&&normal
    ?paintCuirass(position,normal,indices)
    :{position,_slot,normal,indices});
  if(name==='helm'&&normal)models.set('paintedHelm',paintCuirass(position,normal,indices,true));
  revision++;
}
function request(name){
  if(!models.has(name)&&typeof window!=='undefined'&&window.location.protocol!=='file:'){
    models.set(name,null);
    new GLTFLoader().load('/studio/studio-'+name+'.glb',
      ({scene})=>registerModel(name,scene),undefined,e=>console.warn('Using fallback for '+name,e));
  }
  return models.get(name);
}

// Scale in joint space. The hand is the origin of each weapon.
const fits={
  helm:['helm',.85,-.36],fullHelm:['helm',.91,-.397],medHelm:['helm',.79,-.31],
  armor:['cuirass',.84,-.058],plate:['cuirass',.87,-.075],chain:['cuirass',.81,-.04],
  sword:['longsword',1.43,-.28],shortSword:['longsword',1.06,-.21],greatSword:['longsword',1.84,-.37],
  hatchet:['greataxe',.98,-.23],greataxe:['greataxe',1.75,-.42],bow:['warbow',1.68,-.84],shield:['kiteshield',1.04,-.52]
};
export function fitModel(joint,item,previous=false){
  const shape=item?.icon.split(':')[0],fit=fits[shape];
  if(!fit)return false;
  const [name,h,offset]=fit,original=request(name);
  const painted=name==='helm'&&!previous&&item.requirement?.level<60&&models.get('paintedHelm');
  const model=painted||original,y=offset+(painted ? .095 : 0);
  if(!model)return false;
  const {position,_slot,normal,indices}=model,p=[],c=[];
  const normals=normal&&new Float32Array(3*position.count);
  const crowned=name==='helm'&&item.tier>=8;
  const finish=armorFinish(item);
  const tones=(finish.named?finish.palette:gearPalette(item.icon)).map(v=>new Color(v));
  const colors=[tones[2],new Color(0xf6b94e),tones[1],new Color(0x613521),new Color(0x211c29),tones[4]];
  const forged=item.name&&/^(iron|steel|blacksteel) /i.test(item.name)&&name!=='warbow';
  if(forged){
    const {palette,trim}=armorFinish(item);
    colors[0].set(palette[2]);
    colors[1].set(trim);
    colors[2].set(palette[1]);
    colors[5].set(palette[3]);
  }
  const paint=new Color();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),v=position.getY(i),z=position.getZ(i);
    // Rotate the bow out of the concept plane and align its nocks with the grip.
    if(name==='warbow')p.push(z*h,v*h+y,(-x-.067+.11*(v-.5))*h);
    else if(name==='helm'){
      const skirt=shape==='fullHelm'?Math.max(0,1-v/.31):0;
      // The stock plume is welded into the dome. Fold its vertices into
      // the crown for tiers that supply a separate sculpted headpiece.
      const fold=crowned?Math.min(1,Math.max(0,(v-.67)/.33)):0;
      const tuck=crowned?Math.min(1,Math.max(0,(v-.38)/.19))*Math.min(1,Math.max(0,(-z-.08)/.10)):0;
      p.push(x*h*(1+.16*skirt)*(1-.6*fold)*(1-.35*tuck),
        v*h+y-.25*fold*h,z*h*(1+.12*skirt)*(1-.76*fold)*(1-.26*tuck));
    }
    else if(name==='cuirass')p.push(x*h*1.34,v*h+y,z*h*1.46);
    else if(shape==='hatchet')p.push((x<-.04?-.04+(x+.04)*.12:x)*h,v*h+y,z*h);
    else p.push(x*h,v*h+y,z*h);
    const slot=_slot.getX(i);
    paint.copy(colors[slot]);
    if(forged&&normal){
      // Bake scuffing only into existing rolled edges and raised fasteners.
      const up=Math.max(0,normal.getY(i));
      if(slot===5||slot===1){
        const burnish=.5+.5*Math.sin(31*x+12*v-7*z);
        paint.multiplyScalar(.84+.34*up+.25*burnish);
      }else if(slot===0){
        paint.multiplyScalar(.81+.23*v+.14*up);
      }else if(slot===3){
        paint.multiplyScalar(.78+.21*v);
      }
    }
    paint.toArray(c,i*3);
    if(normal){
      const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
      if(name==='warbow')normals.set([nz,ny,-nx],i*3);
      else if(name==='cuirass')normals.set([nx/1.34,ny,nz/1.46],i*3);
      else normals.set([nx,ny,nz],i*3);
    }
  }
  joint.userData.section={p,c,indices,normals,gear:true};
  joint.userData.model=name;
  return true;
}

// Reliefs are built in the same joint space as their backing, including the cape.
export function relief(section,parent,item,x,y,z,size,side=1){
  if(!(item?.tier>=8))return;
  const s=section(parent,x,y,z),[dark,low,mid,high,shine]=gearPalette(item.icon);
  const point=(u,v,d=0)=>[u,v,d*side];
  const kite=(a,b,c,d)=>{
    const peak=point((a[0]+c[0])/2,(a[1]+c[1])/2,.18);
    for(const [i,v] of [a,b,c,d].entries())s.face([shine,high,mid,low][i],[v,[b,c,d,a][i],peak]);
  };
  for(const i of [-1,1]){
    const p=(u,v,d)=>point(i*u,v,d);
    switch(item.tier){
      case 8: // swept horns, cheek scales and eyes
        kite(p(.16,.23),p(.24,.6),p(.88,1.19),p(.56,.22));
        kite(p(0,-.72),p(.53,-.06),p(.74,.39),p(0,.26));
        s.face(shine,[p(.09,-.08,.21),p(.46,.09,.21),p(.26,-.17,.21)]);
        break;
      case 9:
        for(let j=0;j<3;j++){
          const path=t=>p(.08+.29*j+.18*Math.sin(t*6+j),.32-t*(1.39-.19*j),.07+.1*t);
          for(let k=0;k<10;k++){
            const a=path(k/10),b=path((k+1)/10),w=.13*(1-k/11);
            s.shape(k%2?high:mid,b[0],(a[1]+b[1])/2,b[2],w,b[1]<a[1]?a[1]-b[1]:0,w,1.1,6,a[0]-b[0],a[2]-b[2]);
          }
        }
        break;
      case 10:
        for(let j=0;j<3;j++){
          const u=.26*j,h=1.15-.24*j;
          kite(p(u,-.52),p(u-.1,.18),p(u+.22,h),p(u+.26,-.14));
          s.face(shine,[p(u,-.48,.19),p(u+.04,.11,.19),p(u+.18,h*.81,.19),p(u+.13,.04,.19)]);
        }
        break;
      case 11:
        for(let j=0;j<5;j++)kite(p(.04,-.37),p(.33,.29-j*.1),p(1.28-j*.11,1.04-j*.32),p(.42,-.1-j*.11));
        break;
      case 12:
        for(let j=0;j<8;j++){
          const ray=(a,r)=>p(Math.sin(a)*r,Math.cos(a)*r);
          const a=(j+.5)*Math.PI/8;
          kite(ray(a,.26),ray(a-.18,.5),ray(a,j%2?.83:1.15),ray(a+.18,.5));
        }
        break;
    }
  }
  if(item.tier!==8)s.gem(0,0,.17*side,.31,.36,.18*side,[shine,high,mid,dark]);
  const joint=s.finish();
  joint.scale.setScalar(size);
  joint.name=item.name+' relief';
  joint.userData.section.gear=true;
  return joint;
}
