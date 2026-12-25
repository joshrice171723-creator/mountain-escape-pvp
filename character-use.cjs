// One lease per account and character, shared by all website login sessions.
const {randomUUID}=require('node:crypto')
const leases=new Map(),devices=new Map()
function prune(){
 const now=Date.now()
 for(const [k,l] of leases)if(l.until<=now){leases.delete(k);l.socket?.destroy()}
}
setInterval(prune,4000).unref()
const key=(r,id)=>r.owner+':'+id
function list(r){
 prune()
 return [...leases.values()].filter(l=>l.owner===r.owner).map(l=>l.id)
}
function drop(session){
 for(const [k,l] of leases)if(l.session===session){leases.delete(k);l.socket?.destroy()}
 devices.delete(session)
}
function claim(r,id,type,replace=false){
 prune()
 const k=key(r,id)
 const old=leases.get(k)
 if(old&&(!replace||old.type!==type))return null
 const device=leases.get(devices.get(r.session))
 if(type!=='solo'&&device?.session===r.session&&device!==old)return null
 if(old){release(old);if(devices.get(old.session)===k)devices.delete(old.session)}
 const lease={owner:r.owner,session:r.session,id,type,nonce:randomUUID(),until:Date.now()+90000,playing:false}
 leases.set(k,lease)
 if(type!=='solo')devices.set(r.session,k)
 return lease
}
function release(l){
 if(l&&leases.get(l.owner+':'+l.id)===l){leases.delete(l.owner+':'+l.id);l.socket?.destroy()}
}
function current(r,type){
 prune()
 const l=leases.get(devices.get(r.session))
 return l&&l.session===r.session&&l.type===type?l:null
}
function solo(r,id,nonce,end,opening=false){
 prune()
 const l=leases.get(key(r,id))
 if(!l||l.type!=='solo'||l.session!==r.session||l.nonce!==nonce)return false
 if(opening&&l.playing)return false
 if(opening)l.playing=true
 if(end)release(l);else l.until=Date.now()+60000
 return true
}
// A browser may resume after the realm has removed its idle avatar.
function touch(l){
 const now=Date.now()
 if(l.last!=null&&now-l.last>=10000)l.resumeUntil=now+6000
 l.last=now
 l.until=now+120000
}
function bind(l,s){
 if(l.socket&&l.socket!==s)l.socket.destroy()
 l.socket=s
 s.on('data',()=>touch(l))
 s.on('close',()=>{if(l.socket===s){l.socket=null;l.until=Date.now()+120000}})
}
module.exports={touch,kind:(r,id)=>leases.get(key(r,id))?.type,list,drop,claim,release,current,solo,bind}
