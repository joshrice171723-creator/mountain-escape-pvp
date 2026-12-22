import {readFile,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mineWalkable} from './mines.js'
// Reuse the inspection scene without the full census or writing any game save.
const [kit,world]=await Promise.all(['mine-inspect.mjs','world.js'].map(f=>readFile(f,'utf8')))
const primitives=world.slice(world.indexOf('  let seed=16237;'),world.indexOf('  const wood=0x65351f'))
const fixture=kit.split('const source=`')[1].split('function viewpoint(')[0].replace('${primitives}',()=>primitives)
assert(fixture.includes('buildMines(tools,scene)'))
for(const [x,z] of [[1034,-169],[1259,-298],[1274,-620],[1001,-841]]){
  for(const side of [-1,1])for(let dx=-.4;dx<=.41;dx+=.2)for(let dz=-.4;dz<=.41;dz+=.2){
    assert(!mineWalkable(x+side*4.3+dx,z+dz))
  }
}
const source=fixture+String.raw`
import {shaftOres} from './shaft-ores.js'
import {makeActor} from './actors.js'
import {equippedArt} from './equipped-art.js'
const sites=[1179,1480.1,1522,1170]
window.capture=multiplayer=>{
  output.width=w*2;output.height=(h+22)*4
  hero.root.visible=false
  const results=[]
  for(const [i,ux] of sites.entries()){
    const [id,x,z,ore]=shaftOres.find(([,u,v,name])=>u===ux&&name===['ironOre','mithrilOre','adamantOre','wyrmOre'][i])
    const px=Math.floor(x-2.5)+.5,pz=Math.floor(z)+.5
    if(!mineLine(px,pz,x,z)||!mineWalkable(px,pz))throw Error('No approach '+id)
    resetScene(px,pz)
    const deposit=view.miningModels.find(m=>m.userData.id===id)
    if(!deposit?.visible||deposit.geometry!==deposit.userData.vein)throw Error('Ore hidden '+id)
    for(const a of candidates(multiplayer))if(a.mineSlot&&a.hp>0&&Math.hypot(a.x-x,a.z-z)<25)show(a,px,pz)
    const floor=scene.getObjectByName(mineZones[i].name+' strata')
    let draws=0
    floor.onAfterRender=()=>draws++
    const dwarf=i%2===1
    for(const armed of [false,true]){
      const equipped=armed?{armor:'plate8',helm:'fullHelm8',legs:'legs8',boots:'boots8',cape:'cape8',weapon:'sword8',...(i>=2?{gloves:'gloves8'}:{})}:{armor:'craftedHide3',boots:'boots1',legs:'legs1'}
      const g=multiplayer?guest:game
      Object.assign(g.hero,{equipped,armed,armored:true,style:'melee',inactive:[],hp:100,attack:.52})
      const state=multiplayer?realm.snapshot('inspector',0,false).hero:g.hero
      if(state.equipped.weapon!==equipped.weapon)throw Error('Snapshot gear')
      const avatar=dwarf?makeActor({kind:'hero',trial:true,fitKit:equippedArt(state.equipped)}):liveAlder(state)
      scene.add(avatar.root);avatar.root.position.set(px,0,pz);avatar.root.rotation.y=.48
      for(let step=0;step<9;step++)avatar.update({...state,time:step*.03,dt:.03,attack:.93-step*.055})
      camera.position.set(px-.5,2.34,pz+5.25)
      camera.lookAt(px+1.03,1.18,pz)
      camera.updateMatrixWorld()
      renderer.render(scene,camera)
      if(!floor.material.map?.isCanvasTexture||draws<1||renderer.getContext().getError())throw Error('Floor missing '+id)
      if(dwarf){
        const blade=avatar.reviewParts().weapon
        if(armed&&(!blade?.visible||!blade.getObjectByProperty('isMesh',true)))throw Error('Dwarf grip hidden '+id)
        if(!armed&&blade?.visible)throw Error('Dwarf unarmed weapon visible '+id)
      }else{
        let grip=false
        avatar.root.traverseVisible(n=>{if(n.name==='Alderwatch weapon'&&n.getObjectByProperty('isMesh',true))grip=true})
        if(grip!==armed)throw Error('Human grip visibility '+id)
      }
      const u=armed?w:0,v=i*(h+22)
      ctx.drawImage(renderer.domElement,u,v)
      ctx.fillStyle='#14151e';ctx.fillRect(u,v+h,w,22)
      ctx.fillStyle='#fff2df';ctx.font='13px sans-serif'
      ctx.fillText([multiplayer?'Realm':'Solo',mineZones[i].name,dwarf?'Dwarf':'Human',ore,armed?(i>=2?'Dragonsteel / gloves':'Dragonsteel / bare grip'):'Unarmed'].join(' / '),u+8,v+h+15)
      scene.remove(avatar.root);avatar.dispose()
    }
    results.push({id,ore,x,z,draws,rig:dwarf?'Dwarf':'Human'})
  }
  return results
}
`
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,define:{__STUDIO_FILES__:'[]'}})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:1056,height:1336}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
  await page.goto('http://127.0.0.1:43733/')
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  const report={}
  for(const mode of ['solo','realm']){
    report[mode]=await page.evaluate(mode=>window.capture(mode==='realm'),mode)
    await page.screenshot({path:'../mine-inspection/'+mode+'-player.jpg',quality:94})
  }
  assert.deepEqual(errors,[]);assert.deepEqual(report.solo,report.realm)
  await writeFile('../mine-inspection/player-views.json',JSON.stringify(report,null,2))
  console.log(report.solo)
}finally{await browser.close()}
