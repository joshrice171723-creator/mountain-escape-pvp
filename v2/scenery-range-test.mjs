import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const source=fs.readFileSync(new URL('./world.js',import.meta.url),'utf8');
const update=Function(source.slice(source.indexOf('function updateScenery('),source.indexOf('export function createWorld'))+';return updateScenery')();
const mesh=new THREE.Mesh();
const parts=Array.from({length:12},(_,i)=>({
  box:new THREE.Box3(new THREE.Vector3(i*8,0,0),new THREE.Vector3(i*8+6,4,6)),
  indices:Uint16Array.from({length:600},(_,j)=>600*i+j),main:300,count:0
}));
const index=new THREE.BufferAttribute(new Uint16Array(7200),1);
mesh.geometry.setIndex(index);
const uploaded=new Uint16Array(7200);
let transfers=0,baseline=0,pending=0,previous='',draws=0;
for(let frame=0;frame<240;frame++){
  const v=new THREE.Vector3(frame%120,1,1);
  const frustum={intersectsBox:box=>box.min.x<=frame%96};
  const visible=parts.map(p=>{
    const d=p.box.distanceToPoint(v);
    return d<75&&frustum.intersectsBox(p.box)?d<35?600:300:0;
  });
  const expected=parts.flatMap((p,i)=>Array.from(p.indices.slice(0,visible[i])));
  if(previous!==visible.join()&&expected.length)pending=expected.length;
  previous=visible.join();
  update({mesh,parts,land:true},v,35,75,75,frustum);
  assert.equal(mesh.visible,expected.length>0);
  if(!mesh.visible)continue;
  assert.equal(mesh.geometry.drawRange.count,expected.length);
  assert.deepEqual(Array.from(index.array.slice(0,expected.length)),expected);
  // Simulate missed uploads when a mesh misses the camera pass.
  if(frame%5===1)continue;
  for(const {start,count} of index.updateRanges){
    uploaded.set(index.array.subarray(start,start+count),start);
    transfers+=count;
  }
  baseline+=pending; pending=0;
  index.clearUpdateRanges();
  assert.deepEqual(Array.from(uploaded.slice(0,expected.length)),expected);
  draws++;
}
console.log({draws,transfers,baseline});
assert.ok(transfers<baseline);

