import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const dir='../../../ex/'
const bundle=await build({stdin:{contents:fs.readFileSync(dir+'sky.js','utf8'),resolveDir:process.cwd()},plugins:[{name:'film',setup(b){b.onLoad({filter:/aura.js$/},a=>({contents:fs.readFileSync(a.path,'utf8').replace('rise*(kind','rise*.62*(kind')}))}}],bundle:true,write:false})
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage();await p.route('http://127.0.0.1:43138/film',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));await p.goto('http://127.0.0.1:43138/film');p.on('console',m=>{if(m.type()==='log')console.log(m.text())});p.on('pageerror',e=>console.error(e.message));await p.addScriptTag({content:bundle.outputFiles[0].text})
let frame=async t=>Buffer.from(await p.evaluate(t=>window.frame(t),t),'base64')
fs.writeFileSync(dir+'hits.json',JSON.stringify(await p.evaluate(()=>window.sound)))
for(let i of [2,7,4,5,9,3])await p.evaluate(async ([i,data])=>{let im=new Image;im.src='data:image/png;base64,'+data;await im.decode();window.huds[i]=im},[i,fs.readFileSync(dir+'hud'+i+'.png').toString('base64')]);await frame(0);await p.waitForTimeout(1600);for(let t of [3.6,5,7,16,28,53])fs.writeFileSync(dir+t+'.jpg',await frame(t))
if(process.argv[2]){
let ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',dir+'replay.mp4'],{stdio:['pipe','inherit','inherit']})
for(let i=0;i<1440;i++){if(!ff.stdin.write(await frame(i/24)))await once(ff.stdin,'drain');if(i%240===0)console.log(i)}
ff.stdin.end();await once(ff,'exit')}
}finally{await browser.close()}
