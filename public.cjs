const {directoryServer}=require('./directory.cjs')
// The public protocol marker never grants access to the private desktop directory.
const relay=directoryServer({key:'mep-open-host-v98'})
relay.listen(43222,'127.0.0.1')
const http=require('node:http'),fs=require('node:fs')
const origin=fs.readFileSync('tunnel.log','utf8').match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)[0]
const host=new URL(origin).host,local='127.0.0.1:43218'
const allowed=r=>r.headers.host===host&&(!r.headers.origin||r.headers.origin===origin)
const access=r=>/(^|; )world=home(;|$)/.test(r.headers.cookie||'')
async function status(){
 const r=await fetch('http://'+local+'/health',{signal:AbortSignal.timeout(2200)})
 const v=await r.json()
 if(!r.ok||v.game!=='Riftmarch')throw Error()
 return {name:'Josh\u2019s World',online:v.online,version:'V.98',url:origin+'/enter'}
}
const adventurePort=43220
const gameAddress='127.0.0.1:'+adventurePort
const isGame=r=>r.url.startsWith('/adventure/')
async function worlds(){
 const [home,listed]=await Promise.allSettled([status(),fetch('http://'+gameAddress+'/adventure/status',{method:'POST',headers:{origin:'http://'+gameAddress,'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(3000)}).then(r=>r.json())])
 const rows=home.value?[home.value]:[]
 for(const w of listed.value?.worlds||[]){
   if(w.mode==='solo')continue
   rows.push({name:w.name,host:w.host,online:w.count,capacity:w.capacity,version:'V.98',id:w.id})
 }
 if(!rows.length&&!listed.value)throw Error()
 return rows
}
function headers(r){
 if(isGame(r)){
   const h={host:gameAddress,origin:'http://'+gameAddress,'content-type':'application/json'}
   const token=r.headers.cookie?.match(/(?:^|; *)mep_world_43220=([a-f0-9]{64})(?:;|$)/)
   if(token)h.cookie='mep_world_43220='+token[1]
   return h
 }
 const h={host:local,origin:'http://'+local,'content-type':'application/json'}
 const session=r.headers.cookie?.match(/(?:^|; *)riftmarch_43218=([a-f0-9]{64})(?:;|$)/)
 if(session)h.cookie='riftmarch_43218='+session[1]
 return h
}
const {DatabaseSync}=require('node:sqlite')
const {createHash}=require('node:crypto')
const saves=new DatabaseSync('data/realm.sqlite',{readOnly:true})
saves.exec('PRAGMA busy_timeout=1200')
const lookup=saves.prepare("SELECT id,json_extract(profile,'$.hero.equipped.weapon') weapon,json_extract(profile,'$.hero.hp') hp FROM players WHERE credential=?")
const flags='; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000'
function owned(r){
 const cookies=new Map(Array.from((r.headers.cookie||'').matchAll(/(?:^|; *)(riftmarch_43218|slot[0-5])=([a-f0-9]{64})(?=;|$)/g),m=>[m[1],m[2]]))
 const values=Array.from({length:6},(_,i)=>cookies.get('slot'+i))
 const active=cookies.get('riftmarch_43218')
 if(active&&!values.includes(active)&&values.includes(undefined))values[values.indexOf(undefined)]=active
 return values
}
function pick(r,s){
 const slots=owned(r)
 if(r.url==='/characters'){
 const roster=[]
 for(const [id,key] of slots.entries()){
 if(!key)continue
 const row=lookup.get(createHash('sha256').update(key).digest('hex'))
 if(row)roster.push({id,name:'Traveler '+row.id,detail:[row.hp!=null?row.hp+' HP':'',row.weapon||'Unarmed'].filter(Boolean).join(' · ')})
 }
 return s.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({characters:roster,free:slots.includes(undefined)}))
 }
 const slot=r.url.split('/').pop(),i=slot==='new'?slots.indexOf(undefined):Number(slot)
 if(i<0||(!slots[i]&&slot!=='new'))return s.writeHead(409).end()
 const cookies=slots.flatMap((v,n)=>v?['slot'+n+'='+v+flags]:[])
 cookies.push('world=home'+flags,'activeSlot='+i+flags,slots[i]?'riftmarch_43218='+slots[i]+flags:'riftmarch_43218=; Path=/; HttpOnly; Secure; Max-Age=0')
 return s.writeHead(204,{'Set-Cookie':cookies}).end()
}
const app=http.createServer(async(r,s)=>{
 s.setHeader('Cache-Control','no-store')
 s.setHeader('Referrer-Policy','no-referrer')
 s.setHeader('X-Frame-Options','DENY')
 const stop=(n=403)=>s.writeHead(n).end('Open the world browser at '+origin)
 if(!allowed(r))return stop()
 if(r.method==='GET'&&r.url==='/sky')return s.writeHead(200,{'Content-Type':'image/webp'}).end(fs.readFileSync('sunset.webp'))
 const getPage=r.method==='GET'
 if(getPage&&r.url==='/Host-V98.zip'){
   s.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="Host-V98.zip"','Content-Length':fs.statSync('Host-V98.zip').size})
   const zip=fs.createReadStream('Host-V98.zip')
   s.once('close',()=>zip.destroy());zip.on('error',()=>s.destroy());return zip.pipe(s)
 }
 if(getPage&&(r.url==='/'||r.url==='/worlds'||r.url.startsWith('/visit/')||r.url==='/play'&&!access(r)))
 return s.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync('worlds.html'))
 if(getPage&&(r.url==='/listing'||r.url==='/live')){
 try{const data=await (r.url==='/live'?worlds():status());return s.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data))}catch{return stop(503)}
 }
 if(getPage&&r.url==='/enter')return s.writeHead(303,{Location:'/'}).end()
 if((getPage&&r.url==='/characters')||(r.method==='POST'&&r.headers.origin===origin&&/^\/choose\/(new|[0-5])$/.test(r.url))){
 try{return pick(r,s)}catch{return stop(503)}
 } if(r.url==='/adventure'&&getPage)return s.writeHead(303,{Location:'/'}).end()
 const adventure=isGame(r)
 if(adventure){
   if(!((getPage&&r.url==='/adventure/play')||
     (r.method==='POST'&&r.headers.origin===origin&&r.headers['content-type']==='application/json'&&
     /^\/adventure\/(status|create|select|enter|join|sync|leave|lounge)$/.test(r.url))))return stop()
 }else if(!access(r))return stop()

 const get=r.method==='GET'&&['/','/play','/private-build','/sunset.webp','/favicon.ico'].includes(r.url)
 const post=r.method==='POST'&&r.headers.origin===origin&&['/join','/startup','/sync'].includes(r.url)&&r.headers['content-type']==='application/json'
 if(!adventure&&!get&&!post)return stop(404)
 const req=http.request({host:'127.0.0.1',port:isGame(r)?adventurePort:43218,path:r.url,method:r.method,headers:headers(r)},res=>{
   const out={'Content-Type':res.headers['content-type']||'application/octet-stream'}
   if(res.headers['set-cookie'])out['Set-Cookie']=res.headers['set-cookie'].map(c=>c+'; Secure')
   if(r.url==='/join'&&res.statusCode===200){
     const slot=r.headers.cookie?.match(/(?:^|; *)activeSlot=([0-5])(?:;|$)/)?.[1]
     const key=out['Set-Cookie']?.[0]?.match(/^riftmarch_43218=([a-f0-9]{64})/)?.[1]
     if(slot&&key)out['Set-Cookie'].push('slot'+slot+'='+key+flags)
   }
   s.writeHead(res.statusCode,out);res.pipe(s)
 })
 req.on('error',()=>{if(!s.headersSent)stop(503);else s.destroy()})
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
 if(!allowed(r)||r.headers.origin!==origin||(r.url!=='/adventure/sync'&&(!access(r)||!['/sync','/sync?delta=0'].includes(r.url))))return s.destroy()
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
