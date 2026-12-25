const http=require('node:http'),fs=require('node:fs')
const {DatabaseSync}=require('node:sqlite')
const {createHash}=require('node:crypto')
const saves=new DatabaseSync('data/realm.sqlite',{readOnly:true})
saves.exec('PRAGMA busy_timeout=1200')
const lookup=saves.prepare("SELECT id,json_extract(profile,'$.hero.equipped.weapon') weapon,json_extract(profile,'$.hero.hp') hp FROM players WHERE credential=?")
const flags='; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000'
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
 cookies.push('world=home'+flags,'activeSlot='+i+flags,slots[i]?'riftmarch_43218='+slots[i]+flags:'riftmarch_43218=; Path=/; HttpOnly; Max-Age=0')
 return s.writeHead(204,{'Set-Cookie':cookies}).end()
}
http.createServer((r,s)=>{
 s.setHeader('Cache-Control','no-store')
 if(r.headers.host!=='127.0.0.1:43223'||(r.headers.origin&&r.headers.origin!=='http://127.0.0.1:43223'))return s.writeHead(403).end()
 if(r.url==='/characters'||(r.method==='POST'&&r.headers.origin==='http://127.0.0.1:43223'&&/^\/choose\/(new|[0-5])$/.test(r.url))){
  try{return pick(r,s)}catch{return s.writeHead(503).end()}
 }
 if(r.url==='/live')return fetch('http://127.0.0.1:43218/health').then(x=>x.json()).then(x=>s.end(JSON.stringify([{name:'Josh\u2019s World',online:x.online,version:'V.98',url:true}]))).catch(()=>s.end('[]'))
 if(r.url==='/play')return s.writeHead(303,{Location:'http://127.0.0.1:43218/play'}).end()
 if(r.url==='/sky')return s.writeHead(200,{'Content-Type':'image/webp'}).end(fs.readFileSync('sunset.webp'))
 if(r.url!=='/')return s.writeHead(404).end()
 s.writeHead(200,{'Content-Type':'text/html; charset=utf-8','X-Frame-Options':'DENY'})
 s.end(fs.readFileSync('worlds.html','utf8').replace(/<details>.*?<\/details>/,'').replace('Live worlds','Your local world').replace('On iPad, turn sideways and play in Safari. Return with the same browser to keep your character.','Use the browser you first played in to see your saved characters.'))
}).listen(43223,'127.0.0.1')