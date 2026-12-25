const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto')
const host=fs.readFileSync('tunnel.log','utf8').match(/https:\/\/([a-z0-9-]+\.trycloudflare\.com)/)[1]
const origin='https://'+host,local='127.0.0.1:43218',key=()=>crypto.randomBytes(20).toString('hex')
const invite=key(),entry=key(),test=key(),stamp=Date.now()
let taken=false
fs.writeFileSync('invite.txt',origin+'/visit/'+invite)
fs.writeFileSync('check.txt',test)
const allowed=(r)=>r.headers.host===host&&(!r.headers.origin||r.headers.origin===origin)
function access(r){
 const cookies=Object.fromEntries((r.headers.cookie||'').split(/; */).map(s=>s.split('=')))
 if(cookies.room===test&&fs.existsSync('check.txt')&&Date.now()-stamp<900000)return 'check'
 if(cookies.room===entry)return 'guest'
}
function headers(r){
 const h={host:local,origin:'http://'+local,'content-type':'application/json'}
 const session=r.headers.cookie?.match(/(?:^|; *)riftmarch_43218=([a-f0-9]{64})(?:;|$)/)
 if(session)h.cookie='riftmarch_43218='+session[1]
 return h
}
const app=http.createServer((r,s)=>{
 s.setHeader('Cache-Control','no-store')
 s.setHeader('Referrer-Policy','no-referrer')
 s.setHeader('X-Frame-Options','DENY')
 const stop=(n=403)=>s.writeHead(n).end('Private game. Open your invitation in Safari.')
 if(!allowed(r))return stop()
 if(r.url==='/visit/'+invite&&r.method==='GET'){
   if(access(r))return s.writeHead(303,{Location:'/play'}).end()
   if(taken)return stop()
   return s.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mountain Escape PvP</title><style>body{margin:0;background:radial-gradient(ellipse at top,#264461,#091320 78%);color:#f6e9c7;display:grid;place-items:center;height:100dvh;text-align:center}main{padding:20px}button{font:bold 20px Georgia;background:#edbd69;color:#34220d;border:1px solid #ffdfad;border-radius:8px;padding:14px 32px}p{font:16px system-ui;max-width:30em}</style><main>V.98 · PRIVATE REALM<h1>Mountain Escape PvP</h1><p>Turn your iPad sideways. Use this Safari tab to return to your character.</p><form method="post" action="/enter/${invite}"><button>Join Josh’s world</button></form></main>`)
 }
 if(r.url==='/enter/'+invite&&r.method==='POST'&&r.headers.origin===origin&&!taken){
   taken=true
   return s.writeHead(303,{'Set-Cookie':'room='+entry+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400',Location:'/play'}).end()
 }
 if(!access(r))return stop()
 const get=r.method==='GET'&&['/','/play','/private-build','/sunset.webp','/favicon.ico'].includes(r.url)
 const post=r.method==='POST'&&r.headers.origin===origin&&['/join','/startup','/sync'].includes(r.url)&&r.headers['content-type']==='application/json'
 if(!get&&!post)return stop(404)
 const req=http.request({host:'127.0.0.1',port:43218,path:r.url,method:r.method,headers:headers(r)},res=>{
   const out={'Content-Type':res.headers['content-type']||'application/octet-stream'}
   if(res.headers['set-cookie'])out['Set-Cookie']=res.headers['set-cookie'].map(c=>c+'; Secure')
   s.writeHead(res.statusCode,out);res.pipe(s)
 })
 req.on('error',()=>s.destroy())
 if(r.url==='/join'){
  let raw='';r.on('data',b=>{raw+=b;if(raw.length>400000)r.destroy()})
  r.on('end',()=>{try{const data=JSON.parse(raw);delete data.legacy;req.end(JSON.stringify(data))}catch{req.destroy();s.destroy()}})
 }else r.pipe(req)
})
app.on('upgrade',(r,s,head)=>{
 if(!allowed(r)||r.headers.origin!==origin||!access(r)||!['/sync','/sync?delta=0'].includes(r.url))return s.destroy()
 const h=headers(r)
 Object.assign(h,{connection:'Upgrade',upgrade:'websocket','sec-websocket-key':r.headers['sec-websocket-key'],'sec-websocket-version':'13'})
 const req=http.request({host:'127.0.0.1',port:43218,path:r.url,headers:h})
 req.on('upgrade',(resp,up,extra)=>{
   s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+resp.headers['sec-websocket-accept']+'\r\n\r\n')
   if(extra.length)s.write(extra);if(head.length)up.write(head)
   up.on('error',()=>s.destroy());s.on('close',()=>up.destroy());up.on('close',()=>s.destroy());s.pipe(up).pipe(s)
 })
 req.on('error',()=>s.destroy());s.on('error',()=>req.destroy());req.on('response',()=>s.destroy());req.end()
})
app.listen(43219,'127.0.0.1',()=>console.log('Invite ready'))
