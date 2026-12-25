const {directoryServer}=require('./directory.cjs')
// The public protocol marker never grants access to the private desktop directory.
const relay=directoryServer({key:'mep-open-host-v98'})
relay.listen(43222,'127.0.0.1')
const http=require('node:http'),fs=require('node:fs')
const origin=fs.readFileSync('tunnel.log','utf8').match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)[0]
const host=new URL(origin).host,local='127.0.0.1:43218'
const allowed=r=>r.headers.host===host&&(!r.headers.origin||r.headers.origin===origin)
const users=require('./web-identity.cjs')
const access=r=>!!r.home
const use=require('./character-use.cjs')
const conflict=s=>s.writeHead(409,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Character already in game. Refresh the list and select Play here.'}))
const unavailable=s=>s.writeHead(409,{'Content-Type':'text/html; charset=utf-8'}).end('<body style="background:#101b2b;color:wheat;text-align:center;padding:10vh;font:22px Georgia">Character already in game or session expired.<p><a style="color:gold" href="/">Choose another character</a></body>')

// Read the displayed client release once per installed file revision.
const releases=new Map()
function versionOf(file){
 try{
   const {mtimeMs,size}=fs.statSync(file)
   const prior=releases.get(file)
   if(prior?.mtimeMs===mtimeMs&&prior.size===size)return prior.label
   const match=fs.readFileSync(file,'utf8').match(/["']09\.12A\.(\d+)["']/)
   const label=match?'V.'+match[1]:''
   releases.set(file,{mtimeMs,size,label})
   return label
 }catch{return ''}
}
async function status(){
 const r=await fetch('http://'+local+'/health',{signal:AbortSignal.timeout(2200)})
 const v=await r.json()
 if(!r.ok||v.game!=='Riftmarch')throw Error()
 return {name:'Josh\u2019s World',online:v.online,version:versionOf('Riftmarch.html'),url:origin+'/enter'}
}
const adventurePort=43220
const gameAddress='127.0.0.1:'+adventurePort
const isGame=r=>r.url.startsWith('/adventure/')||r.url.startsWith('/move/m')
async function worlds(){
 const [home,listed]=await Promise.allSettled([status(),fetch('http://'+gameAddress+'/adventure/status',{method:'POST',headers:{origin:'http://'+gameAddress,'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(3000)}).then(r=>r.json())])
 const rows=home.value?[home.value]:[]
 for(const w of listed.value?.worlds||[]){
   if(w.mode==='solo')continue
   rows.push({name:w.name,host:w.host,online:w.count,capacity:w.capacity,version:versionOf('MiningUI/Legacy/Riftmarch.html'),id:w.id})
 }
 if(!rows.length&&!listed.value)throw Error()
 return rows
}
function headers(r){
 const game=isGame(r),address=game?gameAddress:local
 const h={host:address,origin:'http://'+address,'content-type':'application/json'}
 if(r.url.endsWith('/sync')&&r.method==='POST'&&/\bgzip\b/.test(r.headers['accept-encoding']||''))h['accept-encoding']='gzip'
 if(game)h['x-game-session']=r.session
 if(game&&r.adventure)h.cookie='mep_world_43220='+r.adventure
 if(!game&&r.home)h.cookie='riftmarch_43218='+r.home
 return h
}
const {DatabaseSync}=require('node:sqlite')
const {createHash}=require('node:crypto')
function openSaves(){const saves=new DatabaseSync('data/realm.sqlite')
saves.exec('PRAGMA busy_timeout=2000;PRAGMA journal_mode=PERSIST;CREATE TABLE IF NOT EXISTS web_names(player INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE COLLATE NOCASE)')
return saves}
const hash=x=>createHash('sha256').update(x).digest('hex')
async function home(r,s,id,move=false){
 const h=headers(r)
 const fail=(code,error)=>s.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify({error}))
 if(!h.cookie)return fail(401,'Choose a multiplayer character.')
 const info=await fetch('http://'+gameAddress+'/adventure/status',{method:'POST',headers:h,body:'{}',signal:AbortSignal.timeout(5000)}).then(x=>x.json())
 const ch=info.characters?.find(c=>c.id===id)
 if(!ch||info.selected!==id||info.current)return fail(409,'Select your character again or leave your current world.')
 const secret=hash('home-v1:'+h.cookie+':'+id)
 const credential=hash(secret)
 for(let attempt=0;;attempt++){
 let saves
 try{
 saves=openSaves()
 const existing=saves.prepare('SELECT w.name FROM players p JOIN web_names w ON w.player=p.id WHERE p.credential=?').get(credential)
 if(existing?.name!==ch.name){
 saves.exec('BEGIN IMMEDIATE')
 try{
 saves.prepare('INSERT OR IGNORE INTO players(credential) VALUES(?)').run(credential)
 const row=saves.prepare('SELECT id FROM players WHERE credential=?').get(credential)
 saves.prepare('INSERT INTO web_names(player,name) VALUES(?,?) ON CONFLICT(player) DO UPDATE SET name=excluded.name').run(row.id,ch.name)
 saves.exec('COMMIT')
 }catch(e){if(saves.isTransaction)try{saves.exec('ROLLBACK')}catch{};throw e}
 }
 break
 }catch(e){
 if(![5,6].includes(e.errcode&255)||attempt>=3)throw e
 }finally{saves?.close()}
 await new Promise(resolve=>setTimeout(resolve,150+attempt*200))
 }
 const lease=use.claim(r,'m'+id,'home',true)
 if(lease)legacy.set(id,true)
 if(!lease)return conflict(s)
 try{users.useHome(r,secret)}catch(e){use.release(lease);throw e}
 s.writeHead(200,{'Content-Type':'application/json'}).end('{}')

}
// A player already in the home world may reconnect while the gateway is updated.
const legacy=new Map()
if(fs.existsSync('web-worlds/adventure/travelers.sqlite')){
const oldVault=new DatabaseSync('web-worlds/adventure/travelers.sqlite',{readOnly:true})
for(const {id} of oldVault.prepare('SELECT id FROM travelers').all())legacy.set(id,true)
oldVault.close()
}
function restoreHome(r){
 if(!r.home||!r.adventure)return
 for(const id of legacy.keys())if(hash('home-v1:mep_world_43220='+r.adventure+':'+id)===r.home){
   const lease=use.claim(r,'m'+id,'home')
   if(lease){lease.playing=true;lease.resumeUntil=Date.now()+15000}
   return lease
 }
}
const app=http.createServer(async(r,s)=>{
 s.setHeader('Cache-Control','no-store')
 s.setHeader('Referrer-Policy','no-referrer')
 s.setHeader('X-Frame-Options','DENY')
 const stop=(n=403)=>s.writeHead(n).end('Open the world browser at '+origin)
 if(!allowed(r))return stop()
 if(r.method==='GET'&&r.url==='/sky')return s.writeHead(200,{'Content-Type':'image/webp'}).end(fs.readFileSync('sunset.webp'))
 const getPage=r.method==='GET'
 if(getPage&&/^\/studio\/studio-[a-z0-9-]+\.glb$/.test(r.url)){
   const asset='../Play/resources/game'+r.url
   if(!fs.existsSync(asset))return stop(404)
   s.writeHead(200,{'Content-Type':'model/gltf-binary'})
   const model=fs.createReadStream(asset);model.on('error',()=>s.destroy());model.pipe(s);return
 }
 if(getPage&&['/sunset.webp','/title.woff2','/Cinzel.txt'].includes(r.url)){
 const path=r.url.slice(1)
 s.writeHead(200,{'Content-Type':path.endsWith('woff2')?'font/woff2':path.endsWith('webp')?'image/webp':'text/plain'})
 fs.createReadStream(path).on('error',()=>s.destroy()).pipe(s);return
 }
 if(getPage&&(['/', '/worlds','/enter','/adventure','/solo'].includes(r.url)||/^\/\?v=\d+$/.test(r.url)||r.url.startsWith('/visit/'))){
   const home=versionOf('Riftmarch.html'),solo=versionOf('Picker/Solo.html')
   const release=home===solo?home:[solo&&'Solo '+solo,home&&'Multiplayer '+home].filter(Boolean).join(' · ')
   return s.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync('lobby.html','utf8').replace('<!--release-->',release))
 }
 if(r.method==='POST'&&/^\/(account\/(login|logout|register|status)|solo\/(create|list))$/.test(r.url)){
 if(r.headers.origin!==origin||r.headers['content-type']!=='application/json')return stop()
 try{return await users.handle(r,s)}catch{return stop(400)}
 }
 if(!users.identify(r))return getPage&&['/play','/adventure/play'].includes(r.url.split('?')[0])?s.writeHead(303,{Location:'/'}).end():s.writeHead(401,{'Content-Type':'application/json'}).end('{"error":"Please log in first."}')
 if(getPage&&r.url==='/Host-V98.zip'){
   s.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="Host-V98.zip"','Content-Length':fs.statSync('Host-V98.zip').size})
   const zip=fs.createReadStream('Host-V98.zip')
   s.once('close',()=>zip.destroy());zip.on('error',()=>s.destroy());return zip.pipe(s)
 }
 if(getPage&&r.url==='/play'&&!access(r))
 return s.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync('lobby.html'))
 if(getPage&&(r.url==='/listing'||r.url==='/live')){
 try{const data=await (r.url==='/live'?worlds():status());return s.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data))}catch{return stop(503)}
 }
 if(getPage&&r.url==='/enter')return s.writeHead(303,{Location:'/#multi'}).end()
 if(getPage&&r.url==='/presence')return s.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(use.list(r)))
 const move=r.url.match(/^\/move\/(m[0-9]{1,12}|[a-f0-9]{32})$/)
 if(move&&r.method==='POST'&&r.headers.origin===origin&&r.headers['content-type']==='application/json'){
   const id=move[1],kind=use.kind(r,id)
   if(!kind&&id.startsWith('m'))return home(r,s,Number(id.slice(1))).catch(()=>conflict(s))
   if(!kind&& !users.owns(r,id))return conflict(s)
   try{
     if(kind==='home')return await home(r,s,Number(id.slice(1)),true)
     if(!kind||kind==='solo'){
       if(!users.owns(r,id))return stop()
       const l=use.claim(r,id,'solo',true)
       if(!l)return conflict(s)
       return s.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({path:'/solo?profile=normal&slot='+id+'&lease='+l.nonce}))
     }
     const info=await fetch('http://'+gameAddress+'/adventure/status',{method:'POST',headers:headers(r),body:'{}',signal:AbortSignal.timeout(5000)}).then(x=>x.json())
     if(!info.current||'m'+info.selected!==id||!use.claim(r,id,kind,true))return conflict(s)
     return s.writeHead(200,{'Content-Type':'application/json'}).end('{"path":"/adventure/play"}')
   }catch{return conflict(s)}
 }
 const pulse=r.url.match(/^\/solo\/presence\/([a-f0-9]{32})\/([a-f0-9-]{36})(\/leave)?$/)
 if(pulse&&r.method==='POST'&&r.headers.origin===origin)return s.writeHead(use.solo(r,pulse[1],pulse[2],!!pulse[3])?204:409).end()
 const solo=r.url.match(/^\/solo\?profile=normal&slot=([a-f0-9]{32})(?:&lease=([a-f0-9-]{36}))?$/)
 if(getPage&&solo){
  if(!users.owns(r,solo[1]))return stop()
  if(!solo[2]){
   const l=use.claim(r,solo[1],'solo')
   if(!l)return unavailable(s)
   return s.writeHead(303,{Location:r.url+'&lease='+l.nonce}).end()
  }
  if(!use.solo(r,solo[1],solo[2],false,true))return unavailable(s)
  s.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
  const file=fs.createReadStream('Picker/Solo.html');file.on('error',()=>s.destroy());file.pipe(s);return
 }
 if(getPage&&r.url==='/solo')return s.writeHead(303,{Location:'/#solo'}).end()
 const match=r.url.match(/^\/adventure\/home\/(\d{1,12})$/)
 if(match&&r.method==='POST'&&r.headers.origin===origin){
   for(let attempt=0;attempt<3;attempt++){
     try{return await home(r,s,Number(match[1]))}catch(e){
       if([5,6].includes(e.errcode)&&attempt<2){await new Promise(resolve=>setTimeout(resolve,180));continue}
       console.warn('Home join failed',e.code||e.name,e.errcode,e.code==='ERR_SQLITE_ERROR'?e.message.slice(0,100):'')
       return s.writeHead(503,{'Content-Type':'application/json'}).end(JSON.stringify({error:e.errcode===5?'World is saving. Tap Join again.':'Could not load your character. Tap Join to retry.'}))
     }
   }
 } if(r.url==='/adventure'&&getPage)return s.writeHead(303,{Location:'/#multi'}).end()
 const adventure=isGame(r)
 if(adventure&&!r.adventure&&!['/adventure/status','/adventure/create'].includes(r.url))return stop()
 if(adventure){
   if(!((getPage&&r.url==='/adventure/play')||
     (r.method==='POST'&&r.headers.origin===origin&&r.headers['content-type']==='application/json'&&
     /^\/adventure\/(status|create|select|enter|join|sync|leave|lounge)$/.test(r.url))))return stop()
 }else if(!access(r))return ['/sync','/join'].includes(r.url)?conflict(s):stop()

 const get=r.method==='GET'&&['/','/play','/private-build','/sunset.webp','/favicon.ico'].includes(r.url)
 const post=r.method==='POST'&&r.headers.origin===origin&&['/join','/startup','/sync'].includes(r.url)&&r.headers['content-type']==='application/json'
 if(!adventure&&!get&&!post)return stop(404)
 const type=adventure?'remote':'home'
 let lease=use.current(r,type),enterBody
 if(r.url==='/adventure/enter'){
   try{
     let raw=''
     for await(const chunk of r){raw+=chunk;if(raw.length>8192)return stop()}
     const data=JSON.parse(raw)
     const info=await fetch('http://'+gameAddress+'/adventure/status',{method:'POST',headers:headers(r),body:'{}'}).then(x=>x.json())
     if(!info.selected||data.characterId!==info.selected)return stop()
     lease=use.claim(r,'m'+info.selected,type,true)
     if(!lease)return conflict(s)
     enterBody=raw
   }catch{return stop(400)}
 }
 if(['/adventure/select','/adventure/create'].includes(r.url)&&use.current(r,'remote'))return conflict(s)
 const joining=r.url==='/join'||r.url==='/adventure/join'
 if(joining){
   if(!lease||(!adventure&&!r.home))return conflict(s)
   const prior=r.headers['x-resume-controller']
   if(prior&&lease.controlHash&&hash(prior)!==lease.controlHash)return conflict(s)
   if(lease.playing&&!(lease.resumeUntil>Date.now())&&!(prior&&lease.controlHash===hash(prior)))return conflict(s)
   lease.playing=true;lease.resumeUntil=0;lease.last=Date.now();lease.until=Date.now()+120000
 }
 if(['/sync','/adventure/sync','/adventure/leave'].includes(r.url)){
   if(!lease&&!adventure)lease=restoreHome(r)
   if(!lease)return conflict(s)
   use.touch(lease)
 }
 // Chrome may discard a background tab and request the entire page again.
 if(getPage&&r.url==='/play'){
   lease??=restoreHome(r)
   if(lease?.playing&&(!lease.last||Date.now()-lease.last>=12000)){
     lease.playing=false
     lease.until=Date.now()+90000
   }
   if(!lease||lease.playing)return s.writeHead(303,{Location:'/#multi'}).end()
 }
 if(getPage&&['/play','/adventure/play'].includes(r.url)&&(!lease||lease.playing))return unavailable(s)
 const req=http.request({host:'127.0.0.1',port:isGame(r)?adventurePort:43218,path:r.url,method:r.method,headers:headers(r)},res=>{
   if((enterBody||joining)&&res.statusCode!==200||r.url==='/adventure/leave'&&res.statusCode===200)use.release(lease)
   if(lease&&r.url.endsWith('/sync')&&res.statusCode===401)lease.resumeUntil=Date.now()+10000
   const out={'Content-Type':res.headers['content-type']||'application/octet-stream'}
   if(res.headers['content-encoding']==='gzip')out['Content-Encoding']='gzip'
   if(r.url==='/join'&&res.statusCode===200){
     let text=''
     res.setEncoding('utf8')
     res.on('data',chunk=>text+=chunk)
     res.on('end',()=>{
       if(use.current(r,'home')!==lease)return conflict(s)
       try{lease.controlHash=hash(JSON.parse(text).controller)}catch{return stop(502)}
       s.writeHead(200,out).end(text)
     })
     return
   }
   if(!users.capture(r,res)){res.resume();return stop(409)}
   if(res.statusCode===200&&['/adventure/status','/adventure/select','/adventure/create'].includes(r.url)&&!use.current(r,'remote')){
     let text='';res.setEncoding('utf8');res.on('data',chunk=>text+=chunk)
     res.on('end',()=>{try{
       const data=JSON.parse(text)
       if(data.current&&use.list(r).includes('m'+data.selected))data.current=null
       s.writeHead(200,out).end(JSON.stringify(data))
     }catch{stop(502)}})
     return
   }
   s.writeHead(res.statusCode,out);res.pipe(s)
 })
 req.on('error',()=>{if(enterBody||joining)use.release(lease);if(!s.headersSent)stop(503);else s.destroy()})
 if(enterBody)return req.end(enterBody)
 if(r.url==='/join'){

  let raw='';r.on('data',b=>{raw+=b;if(raw.length>400000)r.destroy()})
  r.on('end',()=>{try{const data=JSON.parse(raw);delete data.legacy;req.end(JSON.stringify(data))}catch{req.destroy();s.destroy()}})
 }else r.pipe(req)
})
app.on('upgrade',(r,s,head)=>{
 if(r.url==='/world-host'){
   if(!allowed(r)||r.headers.origin||r.headers.upgrade?.toLowerCase()!=='websocket')return s.destroy()
   return relay.emit('upgrade',r,s,head)
 }
 if(!allowed(r)||r.headers.origin!==origin||!users.identify(r)||(r.url!=='/adventure/sync'&&(!access(r)||!['/sync','/sync?delta=0'].includes(r.url))))return s.destroy()
 const lease=use.current(r,isGame(r)?'remote':'home')||(!isGame(r)&&restoreHome(r))
 if(!lease||!lease.playing)return s.destroy()
 use.bind(lease,s)
 users.track(r,s)
 const h=headers(r)
 Object.assign(h,{connection:'Upgrade',upgrade:'websocket','sec-websocket-key':r.headers['sec-websocket-key'],'sec-websocket-version':'13'})
 const req=http.request({host:'127.0.0.1',port:isGame(r)?adventurePort:43218,path:r.url,headers:h})
 req.on('upgrade',(resp,up,extra)=>{
   s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+resp.headers['sec-websocket-accept']+'\r\n\r\n')
   if(extra.length)s.write(extra);if(head.length)up.write(head)
   up.on('error',()=>s.destroy());s.on('close',()=>up.destroy());up.on('close',()=>s.destroy());s.pipe(up).pipe(s)
 })
 req.on('error',()=>s.destroy());s.on('error',()=>req.destroy());req.on('response',()=>s.destroy());req.end()
})
app.listen(43219,'127.0.0.1',()=>console.log('World browser ready'))
