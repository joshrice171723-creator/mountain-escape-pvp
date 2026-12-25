const fs=require('fs'),https=require('https')
const origin=new URL(fs.readFileSync('invite.txt','utf8')).origin
let cookie='room='+fs.readFileSync('check.txt','utf8')
function request(path,data){return new Promise((resolve,reject)=>{
 const req=https.request(origin+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json'}},r=>{
 let s='';r.on('data',b=>s+=b);r.on('end',()=>{
 if(r.statusCode!==200)return reject(Error(String(r.statusCode)))
 if(r.headers['set-cookie'])cookie+='; '+r.headers['set-cookie'][0].split(';')[0]
 resolve(JSON.parse(s))
 })
 });req.on('error',reject);req.end(JSON.stringify(data))
})}
;(async()=>{
 const ver={gridVersion:1,rulesVersion:2}
 const j=await request('/join',ver)
 console.log('joined',j.playerId,j.state.hero.name,j.state.rivals.filter(a=>a.player).map(a=>a.name))
 console.log(await (await fetch('http://127.0.0.1:43218/health')).json())
 const s=await request('/sync',{...ver,seq:1,controller:j.controller,actions:[],chatSeen:0})
 console.log('sync',Object.keys(s).slice(0,4))
 const req=https.request(origin+'/sync',{headers:{origin,cookie,connection:'Upgrade',upgrade:'websocket','sec-websocket-key':require('crypto').randomBytes(16).toString('base64'),'sec-websocket-version':'13'}})
 req.on('upgrade',(r,socket)=>{console.log('websocket',r.statusCode);socket.destroy()})
 req.on('response',r=>console.log('status',r.statusCode));req.end()
})().catch(e=>console.log(e.message))
