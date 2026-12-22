import {scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'

const derive=promisify(scrypt)
const lifetime=30*86400

export function accountService(db,cookie,external,token,hash){
  db.exec(`CREATE TABLE IF NOT EXISTS accounts(
      username TEXT PRIMARY KEY COLLATE NOCASE, player INTEGER UNIQUE NOT NULL, salt TEXT NOT NULL, digest BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS omni_profiles(owner INTEGER PRIMARY KEY, avatar INTEGER UNIQUE NOT NULL);
    CREATE TABLE IF NOT EXISTS logins(
      credential TEXT PRIMARY KEY, player INTEGER NOT NULL, expires INTEGER NOT NULL);`)
  const lookup=db.prepare(`SELECT username,id,profile,a.player AS owner FROM logins l LEFT JOIN omni_profiles o ON o.avatar=l.player JOIN accounts a ON COALESCE(o.owner,l.player)=a.player
    JOIN players p ON p.id=l.player WHERE l.credential=? AND expires>?`)
  const omni=db.prepare('SELECT avatar FROM omni_profiles WHERE owner=?')
  const isOmni=db.prepare('SELECT 1 FROM omni_profiles WHERE avatar=?')
  const member=db.prepare('SELECT 1 FROM accounts WHERE player=?')
  const name=cookie+'_account='
  function key(req){
    const value=req.headers.cookie?.split(/; */).find(c=>c.startsWith(name))?.slice(name.length)
    return value?hash(value):''
  }
  function setCookie(res,value,age){
    res.setHeader('Set-Cookie',name+value+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age+(external?'; Secure':''))
  }
  const attempts=new Map()
  let running=0
  function limited(user){
    const now=Date.now()
    for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k)
    for(const [k,max] of [['*',60],[user,8]]){
      const entry=attempts.get(k)||{until:now+60000,count:0}
      attempts.set(k,entry)
      if(++entry.count>max)return true
    }
    return running>=2
  }
  async function handle(req,res,data,account,guest,reply){
    const fail=(code,error)=>reply(res,code,{error})
    const remove=()=>db.prepare('DELETE FROM logins WHERE credential=? OR expires<=?').run(key(req),Date.now())
    if(req.url==='/account/status')return reply(res,200,{username:account?.username??null,guest})
    if(req.url==='/account/character'){
      if(!account)return fail(401,'Sign in first.')
      if(!['player','omni'].includes(data.slot))return fail(400,'Choose a character.')
      let id=account.owner
      if(data.slot==='omni'){
        id=omni.get(account.owner)?.avatar
        if(!id){
          db.exec('BEGIN IMMEDIATE')
          try{
            id=db.prepare('INSERT INTO players(credential) VALUES(?)').run(hash(token())).lastInsertRowid
            db.prepare('INSERT INTO omni_profiles VALUES(?,?)').run(account.owner,id)
            db.exec('COMMIT')
          }catch(error){db.exec('ROLLBACK');throw error}
        }
      }
      db.prepare('UPDATE logins SET player=? WHERE credential=?').run(id,key(req))
      return reply(res,200,{username:account.username})
    }
    if(req.url==='/account/logout'){
      remove()
      setCookie(res,'',0)
      return reply(res,200,{username:null})
    }
    const register=req.url==='/account/register'
    if(!register&&req.url!=='/account/login')return fail(404,'Unknown request.')
    const {username,password}=data
    if(typeof username!=='string'||!/^\w{3,24}$/.test(username))return fail(400,'Use 3 to 24 letters, digits or underscores.')
    if(typeof password!=='string'||password.length<8||password.length>128)return fail(400,'Use 8 to 128 characters for the password.')
    if(limited(username.toLowerCase()))return fail(429,'Too many attempts. Try again in one minute.')
    const find=db.prepare('SELECT * FROM accounts WHERE username=?')
    const existing=find.get(username)
    const salt=register?token():existing?.salt||token()
    let digest
    running++
    try{digest=await derive(password,salt,32,{N:32768,maxmem:64*1024*1024})}
    finally{running--}
    if(register&&find.get(username))return fail(409,'That username is taken.')
    if(!register&&(!existing||!timingSafeEqual(existing.digest,digest)))return fail(401,'Incorrect username or password.')
    const secret=token()
    db.exec('BEGIN IMMEDIATE')
    try{
      let player=existing?.player
      if(register){
        player=db.prepare('INSERT INTO players(credential) VALUES(?)').run(hash(token())).lastInsertRowid
        db.prepare('INSERT INTO accounts VALUES(?,?,?,?)').run(username,player,salt,digest)
      }
      remove()
      db.prepare('INSERT INTO logins VALUES(?,?,?)').run(hash(secret),player,Date.now()+lifetime*1000)
      db.exec('COMMIT')
    }catch(error){db.exec('ROLLBACK');throw error}
    setCookie(res,secret,lifetime)
    return reply(res,200,{username:existing?.username??username})
  }
  return {current:req=>lookup.get(key(req),Date.now()),isAccount:id=>!!member.get(id)||!!isOmni.get(id),isOmni:id=>!!isOmni.get(id),handle}
}
