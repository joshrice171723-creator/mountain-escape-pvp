import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeActor} from './actors.js';
import {registerModel} from './wear-art.js';

const loading=makeActor({trial:true});
const state={equipped:{weapon:'sword1',armor:'armor1',helm:'helm1',shield:'shield1'}};
loading.update(state);
const previous=loading.root.getObjectByProperty('isSkinnedMesh',true);
for(const name of ['helm','cuirass','kiteshield','longsword','warbow','greataxe']){
  const bytes=await readFile(new URL('./studio/studio-'+name+'.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  registerModel(name,scene);
}
loading.update(state);
const updated=loading.root.getObjectByProperty('isSkinnedMesh',true);
assert.notEqual(updated,previous);
assert.ok(updated.skeleton.bones.some(b=>b.userData.model==='kiteshield'));
loading.dispose();
for(const trial of [true,false])for(const kind of ['hero','rival']){
  const actor=makeActor({kind,trial});
  function pose(equipped,capeColor=''){
    actor.update({equipped,capeColor,style:equipped.weapon?.startsWith('bow')?'ranged':'melee',
      armored:!!equipped.armor,armed:!!equipped.weapon,attack:.5,moving:true});
    const mesh=actor.root.getObjectByProperty('isSkinnedMesh',true);
    for(const a of ['position','color'])assert.ok(mesh.geometry.attributes[a].array.every(Number.isFinite));
    return mesh.skeleton.bones;
  }
  const chest=pose({armor:'basaltarmor'});
  const pads=chest.filter(b=>b.name==='Pauldron');
  assert.equal(pads.length,2);
  const g=actor.root.getObjectByProperty('isSkinnedMesh',true).geometry;
  for(const pad of pads){
    const index=chest.indexOf(pad);
    const weights=g.attributes.skinWeight,ids=g.attributes.skinIndex;
    for(let i=0;i<ids.count;i++)assert.ok(Math.abs(weights.getX(i)+weights.getY(i)-1)<1e-6);
    assert.ok(Array.from({length:ids.count},(_,i)=>i).some(i=>ids.getX(i)===index&&weights.getX(i)>.9));
    const old=pad.quaternion.clone();
    actor.update({equipped:{armor:'basaltarmor'},attack:0,moving:false,armed:false});
    assert.ok(old.angleTo(pad.quaternion)>.001);
    pose({armor:'basaltarmor'});
  }
  const bare=pose({});
  assert.ok(!bare.some(b=>b.name==='Pauldron'));
  const cloak=pose({},'#ab22dd').find(b=>!bare.includes(b));
  assert.ok(cloak);
  assert.ok(!pose({}).includes(cloak));
  const styles=new Set(),dyes=new Set();
  for(let i=1;i<=12;i++){
    const bones=pose({weapon:'sword'+i,shield:'shield'+i,helm:'helm'+i,armor:'armor'+i,cape:'cape'+i});
    assert.ok(bones.includes(cloak));
    for(const model of ['longsword','kiteshield','helm','cuirass']){
      const b=bones.find(b=>b.userData.model===model);
      assert.ok(b,model);
      if(model==='helm')dyes.add(b.userData.section.c.join(','));
    }
    const art=bones.find(b=>b.parent===cloak&&b.name.endsWith(' relief'));
    if(i>=8)styles.add(art.userData.section.p.join(','));
    else assert.ok(!art);
  }
  assert.equal(styles.size,5);
  assert.equal(dyes.size,12);
  for(const [weapon,model] of [['bow2','warbow'],['greataxe8','greataxe']]){
    assert.ok(pose({weapon}).some(b=>b.userData.model===model));
  }
  assert.ok(!pose({}).includes(cloak));
  for(const shield of ['squareShield','roundShield']){
    const bones=pose({weapon:'hatchet4',shield:shield+'4'});
    assert.ok(bones.some(b=>b.name===shield));
    assert.ok(bones.some(b=>b.userData.model==='greataxe'));
  }
  const lengths=['dagger','shortSword','sword','greatSword'].map(id=>{
    const b=pose({weapon:id+'1'}).find(b=>b.name==='Weapon');
    return Math.max(...b.userData.section.p.filter((v,i)=>i%3===1));
  });
  assert.ok(lengths.every((h,i)=>!i||h>lengths[i-1]));
  assert.ok(pose({weapon:'bow1'}).some(b=>b.name==='Bowstring'));
  actor.dispose();
}
console.log('Verified 12 dyes, 5 cape reliefs, six joint models and cosmetic visibility on heroes and rivals.');
