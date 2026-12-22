import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {makeActor} from './actors.js'
const actor=makeActor(),equipped={}
const mesh=()=>actor.root.children.find(x=>x.isSkinnedMesh)
for(const slot of ['helm','armor','shield','legs','gloves','boots','weapon']){
  for(const n of [3,8]){
    equipped[slot]=(slot==='weapon'?'sword':slot)+n
    const before=mesh()
    actor.update({equipped})
    if(before===mesh())throw Error(slot)
    const after=mesh()
    actor.update({equipped,moving:true,attack:.4})
    if(after!==mesh())throw Error('unnecessary bake')
  }
}
const bundle=await build({stdin:{contents:`
import * as T from 'three'
import {makeActor} from './actors.js'
const r=new T.WebGLRenderer({antialias:true}),s=new T.Scene(),c=new T.OrthographicCamera(-6,6,2.33,-2.33,.1,30)
r.setSize(1200,466);r.setClearColor(0x1c2639);document.body.style.margin=0;document.body.append(r.domElement)
c.position.set(0,3.3,10);c.lookAt(0,1.4,0)
s.add(new T.HemisphereLight(0xfffffa,0xb2bdff,1.75))
const sun=new T.DirectionalLight(0xfff6cb,2);sun.position.set(-3,6,5);s.add(sun)
;[1,3,8,10,12].forEach((n,i)=>{
  const a=makeActor(),equipped={}
  for(const slot of ['helm','armor','legs','boots','gloves'])equipped[slot]=slot+n
  equipped.weapon=['sword1','giltPick','bow8','staff10','greatSword12'][i]
  equipped.shield=['shield1','shield3'][i]
  a.update({equipped,style:['melee','melee','ranged','magic','melee'][i]})
  a.root.position.x=(i-2)*2.29+.18;a.root.rotation.y=i===2?-.93:-.27;s.add(a.root)
})
r.render(s,c)
`,resolveDir:process.cwd()},bundle:true,write:false})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1200,height:466}})
page.on('pageerror',console.error)
await page.addScriptTag({content:bundle.outputFiles[0].text})
await page.screenshot({path:'../gear-preview.png'})
}finally{await browser.close()}
