const {DatabaseSync}=require('node:sqlite')
const {createHash,randomBytes}=require('node:crypto')
const {accountService}=require('./accounts.mjs')
const db=new DatabaseSync('site-accounts.sqlite')
db.exec(`PRAGMA busy_timeout=2500; PRAGMA synchronous=FULL;
CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY,credential TEXT UNIQUE,profile TEXT);
CREATE TABLE IF NOT EXISTS roster(owner INTEGER PRIMARY KEY,adventure TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS solo(owner INTEGER,id TEXT PRIMARY KEY,name TEXT COLLATE NOCASE,level INTEGER DEFAULT 1,UNIQUE(owner,name));
CREATE TABLE IF NOT EXISTS active(session TEXT PRIMARY KEY,home TEXT);`)
const hash=x=>createHash('sha256').update(x).digest('hex'),token=()=>randomBytes(32).toString('hex')
const auth=accountService(db,'__Host-mep',true,token,hash)
const links=new Map()
const session=r=>hash(r.headers.cookie?.match(/(?:^|; *)__Host-mep_account=([a-f0-9]{64})(?:;|$)/)?.[1]||'')
const vault=db.prepare('SELECT adventure FROM roster WHERE owner=?')
const selected=db.prepare('SELECT home FROM active WHERE session=?')
function identify(r){
 const user=auth.current(r)
 if(!user)return false
 r.owner=user.owner;r.session=session(r);r.adventure=vault.get(user.owner)?.adventure;r.home=selected.get(r.session)?.home
 return true
}
function track(r,s){
 const key=r.session,set=links.get(key)||new Set()
 links.set(key,set);set.add(s)
 s.once('close',()=>{set.delete(s);if(!set.size)links.delete(key)})
}
function clear(r){
 require("./character-use.cjs").drop(session(r))
 const key=session(r)
 for(const socket of links.get(key)||[])socket.destroy()
 db.prepare('DELETE FROM active WHERE session=?').run(key)
}
const reply=(s,code,value)=>s.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(value))
async function handle(r,s){
 let raw=''
 for await(const b of r){raw+=b;if(raw.length>2048)return reply(s,413,{error:'Request too large.'})}
 const data=JSON.parse(raw)
 if(!data||typeof data!=='object')return reply(s,400,{error:'Invalid request.'})
 if(r.url.startsWith('/account/')){
 if(r.url!=='/account/status')clear(r)
 return auth.handle(r,s,data,auth.current(r),false,reply)
 }
 if(!identify(r))return reply(s,401,{error:'Please log in first.'})
 if(r.url==='/solo/create'){
 const name=typeof data.name==='string'?data.name.trim().replace(/ +/g,' '):''
 if(!/^[a-z][a-z0-9 ]{2,15}$/i.test(name))return reply(s,400,{error:'Use 3–16 letters, numbers or spaces.'})
 if(db.prepare('SELECT count(*) AS n FROM solo WHERE owner=?').get(r.owner).n>=16)return reply(s,409,{error:'All 16 slots are full.'})
 const id=randomBytes(16).toString('hex')
 if(!db.prepare('INSERT OR IGNORE INTO solo(owner,id,name) VALUES(?,?,?)').run(r.owner,id,name).changes)return reply(s,409,{error:'Choose a different character name.'})
 data.selected=id
 }
 const characters=db.prepare('SELECT id,name,level FROM solo WHERE owner=? ORDER BY rowid').all(r.owner)
 return reply(s,200,{characters,selected:data.selected})
}
function capture(r,res){
 const key=res.headers['set-cookie']?.[0]?.match(/^mep_world_43220=([a-f0-9]{64});/)?.[1]
 if(key&&r.url==='/adventure/create'&&res.statusCode===200&&!r.adventure){
 db.prepare('INSERT OR IGNORE INTO roster(owner,adventure) VALUES(?,?)').run(r.owner,key)
 return vault.get(r.owner)?.adventure===key
 }
 return true
}
function useHome(r,key){
 // A suspended browser must not reclaim a character after a transfer.
 db.prepare('DELETE FROM active WHERE home=? AND session<>?').run(key,r.session)
 db.prepare('INSERT OR REPLACE INTO active VALUES(?,?)').run(r.session,key)
}
const owns=(r,id)=>!!db.prepare('SELECT 1 FROM solo WHERE owner=? AND id=?').get(r.owner,id)
setInterval(()=>{for(const [key,group] of links)if(!db.prepare('SELECT 1 FROM logins WHERE credential=? AND expires>?').get(key,Date.now()))for(const s of group)s.destroy()
db.exec('DELETE FROM active WHERE session NOT IN (SELECT credential FROM logins)')},60000).unref()
module.exports={identify,handle,track,capture,useHome,owns}
