import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,MeshStandardMaterial,Texture} from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeActor} from './actors.js';
import {registerModel} from './wear-art.js';
import {ITEMS} from './game.js';

globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
};
const fixture=new Mesh(new BoxGeometry(.6,1,.25),new MeshStandardMaterial());
fixture.position.y=.5;
const bytes=await new GLTFExporter().parseAsync(fixture,{binary:true});
const {scene}=await new GLTFLoader().parseAsync(bytes,'');
const source=scene.getObjectByProperty('isMesh',true);
source.material.map=new Texture();
const visible=actor=>{
  actor.root.updateMatrixWorld(true);
  const parts=[];
  actor.root.traverseVisible(o=>{if(o.name.startsWith('Ascendant '))parts.push(o)});
  return parts;
};
const hero=makeActor({trial:true}),rival=makeActor({kind:'rival'});
for(const [i,set] of ['dragonsteel','abyssal','infernal','celestial','ancient'].entries()){
  const tier=8+i,weapon=['sword8','greataxe9','warhammer10','bow11','staff12'][i];
  const equipped={weapon,armor:'armor'+tier,cape:'cape'+tier};
  const style=ITEMS[weapon]?.style??'melee';
  hero.update({equipped,style,armed:true});
  hero.update({equipped:{}});
  for(const slot of ['armor','weapon','cape']){
    const model=scene.clone();
    if(slot==='weapon')model.userData.grip=[.08,.28,-.01];
    registerModel(set+slot,model);
  }
  hero.update({equipped:{}});
  assert.equal(visible(hero).length,0);
  for(const actor of [hero,rival]){
    actor.update({equipped,style,armed:true});
    const parts=visible(actor);
    assert.equal(parts.length,3);
    const signature=parts.find(o=>o.userData.model===set+'weapon');
    assert.deepEqual(signature.children[0].position.toArray(),[-.08,-.28,.01]);
    const before=parts.map(o=>o.matrixWorld.clone());
    actor.update({equipped,style,armed:true,attack:.5,moving:true});
    visible(actor).forEach((o,j)=>{
      assert.equal(o,parts[j]);
      assert.ok(!o.matrixWorld.equals(before[j]));
      const mesh=o.getObjectByProperty('isMesh',true);
      assert.equal(mesh.geometry.attributes.uv,source.geometry.attributes.uv);
      assert.equal(mesh.material.map,source.material.map);
      assert.equal(mesh.geometry,source.geometry);
    });
    for(const shape of ['chain','plate']){
      actor.update({equipped:{...equipped,armor:shape+tier},style,armed:true});
      assert.equal(visible(actor).length,3);
    }
    actor.update({equipped:{...equipped,weapon:'dagger'+tier},style:'melee'});
    assert.equal(visible(actor).length,2);
    actor.update({equipped,inactive:['armor','cape','weapon']});
    assert.equal(visible(actor).length,0);
  }
}
hero.dispose();rival.dispose();
console.log('Verified 15 wearable GLB slots, animation, shared UVs and maps, delayed registration, variants and removal.');
