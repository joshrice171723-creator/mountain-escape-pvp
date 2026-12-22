import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const output=process.env.RIFT_TEST_OUTPUT;
assert(output,'Set RIFT_TEST_OUTPUT to an isolated preview directory');
await mkdir(output,{recursive:true});
const bundle=await build({stdin:{contents:`
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeActor,finishGear} from './actors.js';
import {registerModel} from './wear-art.js';
import {Realm} from './realm.js';
import {addPracticePlayers} from './practice.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setClearColor(0x283449);
document.body.style.margin=0;
document.body.append(renderer.domElement);
renderer.setScissorTest(true);
window.load=async files=>{
  for(const [name,data] of files){
    const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer,'');
    registerModel(name,scene);
  }
};
window.render=(sheet)=>{
  const scene=new T.Scene(),sun=new T.DirectionalLight(0xfff4df,2.06);
  sun.position.set(-4,6,5);
  scene.add(new T.HemisphereLight(0xfffaff,0xb2bdff,1.62),sun);
  const crest=sheet==='crest',mixed=sheet==='mixed',rivals=sheet==='rivals';
  const w=crest?266:244,h=crest?218:360,rows=crest?3:4,cols=rivals?6:5;
  const realm=rivals?new Realm():null;
  if(realm)addPracticePlayers(realm);
  renderer.setSize(cols*w,rows*h);
  const z=crest?.795:1.51,x=z*w/h;
  const camera=new T.OrthographicCamera(-x,x,z,-z,.1,20);
  const y=crest?2.035:1.35;
  camera.position.set(0,y+1.45,8);camera.lookAt(0,y,0);
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const trial=crest||row%2===1;
    finishGear(trial);
    const n=col+8,standing=row<2;
    const id=['r30','r36','r42','r48','bot2','bot4'][col];
    const rival=realm?.sim.rivals.find(a=>a.id===id)??realm?.players.get(id)?.hero;
    if(rivals&&!rival)throw Error('Missing rival '+col);
    const a=makeActor({trial,kind:rivals||row>=2?'rival':'hero',variant:rival?.variant??1,color:rival?.color,style:rival?.style});
    const equipped=mixed?[
      {armor:'plate8',helm:'fullHelm8',legs:'legs9',boots:'boots9',gloves:'gloves8'},
      {armor:'chain3',helm:'medHelm2',boots:'boots3',gloves:'gloves3',legs:'legs3',weapon:'staff3'},
      {weapon:'staff4',gloves:'gloves4',legs:'legs3',boots:'boots4'},
      {armor:'armor1',helm:'helm1',weapon:'sword1',boots:'boots1',legs:'legs1',gloves:'gloves1'},
      {armor:'armor4',helm:'fullHelm4',weapon:'bow4',boots:'boots4',legs:'legs4',gloves:'gloves4',cape:'cape4'}
    ][col]:{armor:'plate'+n,helm:'fullHelm'+n,legs:'legs'+n,boots:'boots'+n,gloves:'gloves'+n};
    const state=rival??{equipped,armed:!!equipped.weapon,armored:!!equipped.armor,style:equipped.weapon?.startsWith('staff')?'magic':equipped.weapon?.startsWith('bow')?'ranged':'melee'};
    for(let k=0;k<12;k++)a.update({...state,moving:!standing&&!crest,attack:!standing&&!crest?.48:0,time:k/30,dt:1/30});
    a.root.rotation.y=crest?[0,1.48,Math.PI][row]:[.19,-.43,1.3,2.96][row];
    scene.add(a.root);
    renderer.setViewport(col*w,(rows-1-row)*h,w,h);renderer.setScissor(col*w,(rows-1-row)*h,w,h);
    renderer.render(scene,camera);
    scene.remove(a.root);a.dispose();
  }
};
`,resolveDir:process.cwd()},bundle:true,write:false});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
  const page=await browser.newPage({viewport:{width:1500,height:1500}});
  const blank=resolve(output,'blank.html');
  await writeFile(blank,'<!doctype html><body></body>');
  await page.goto(pathToFileURL(blank).href);
  await page.route('**/*',route=>route.abort());
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  if(!process.env.RIFT_NO_STUDIO)await page.evaluate(files=>window.load(files),await Promise.all(
    ['helm','cuirass','warbow','longsword','kiteshield','greataxe'].map(async name=>[name,await readFile('studio/studio-'+name+'.glb','base64')])));
  for(const sheet of process.argv.slice(2)){
    await page.evaluate(sheet=>window.render(sheet),sheet);
    await page.locator('canvas').screenshot({path:resolve(output,sheet+'.png')});
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}

