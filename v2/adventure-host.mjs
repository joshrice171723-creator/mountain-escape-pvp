// Private loopback lobby. Each active host gets one isolated Realm worker.
// The main thread owns lobby membership. Only the active Realm writes a character.
import {cleanAppearance} from './game.js'
import {connectDirectory} from './adventure-directory.mjs'
import {Worker} from 'node:worker_threads'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {join} from 'node:path'
import {mkdirSync} from 'node:fs'

const capacity=5, maxWorlds=4
const modes=new Set(['solo','listed'])
const digest=value=>createHash('sha256').update(value).digest('hex')
const failure=(status,error)=>[status,{},{error}]
const missing=()=>failure(410,'This world closed. Return to the lobby to play again.')
const label=s=>typeof s==='string'?s.trim().replace(/ +/g,' '):''

// One read-only advertisement per open world. Never forward tracker tips,
// target identifiers, precise locations, or spendable balances.
export function advertiseBounties(worlds,w,packet,now=Date.now(),directory){
  if(w.mode!=='listed'||w.closing||!packet?.renown?.bountyPlayers)return
  const local=new Set(packet.renown.bountyPlayers.map(p=>p.name.toLowerCase()))
  const rows=packet.renown.bountyPlayers.filter(p=>p.gold>0)
  const stamp=JSON.stringify(rows.map(p=>[p.name,p.gold,p.online,p.ping?.at]))
  if(!w.board||w.board.stamp!==stamp||now>=w.board.at+30000){
    w.board={at:now,stamp,rows:rows.map(p=>({name:p.name,gold:p.gold,online:p.online,
      ...(p.ping?.until>now?{ping:{x:p.ping.x,z:p.ping.z,region:p.ping.region,at:p.ping.at,until:p.ping.until}}:{})}))}
    directory?.advertise(w.id,w.board)
  }
  const other=directory?.bounties(now)??[]
  for(const peer of worlds.values()){
    if(peer===w||peer.mode!=='listed'||peer.closing||!peer.board||now-peer.board.at>=60000)continue
    for(const row of peer.board.rows){
      const entry={...row}
      if(row.ping?.until>now){entry.world=peer.name;entry.host=peer.host}
      else delete entry.ping
      other.push(entry)
    }
  }
  packet.renown.otherBounties=other.sort((a,b)=>b.gold-a.gold).filter(row=>{
    const name=row.name.toLowerCase()
    if(local.has(name))return false
    local.add(name)
    return true
  })
}

export function adventureHost({folder,entry,cookie,revision,network}){
  const root=join(folder,'adventure')
  mkdirSync(root,{recursive:true})
  const vault=join(root,'travelers.sqlite')
  const db=new DatabaseSync(vault)
  db.exec(`PRAGMA busy_timeout=3000;
    PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS travelers(
      id INTEGER PRIMARY KEY, credential TEXT UNIQUE NOT NULL,
      name TEXT UNIQUE NOT NULL COLLATE NOCASE, home TEXT NOT NULL,
      profile TEXT, lastWorld INTEGER, updated INTEGER, level INTEGER, gold INTEGER);`)
  // Original cookie credentials stay on their original rows. Additional
  // characters have no login credential and belong to exactly one owner.
  db.exec(`CREATE TABLE IF NOT EXISTS companions(
      traveler INTEGER PRIMARY KEY REFERENCES travelers(id), owner INTEGER NOT NULL REFERENCES travelers(id));
    CREATE INDEX IF NOT EXISTS companion_owner ON companions(owner);
    CREATE TABLE IF NOT EXISTS selections(
      owner INTEGER PRIMARY KEY REFERENCES travelers(id), traveler INTEGER NOT NULL REFERENCES travelers(id));`)
  db.exec('CREATE TABLE IF NOT EXISTS initial_looks(traveler INTEGER PRIMARY KEY REFERENCES travelers(id), appearance TEXT NOT NULL)')
  const rememberLook=db.prepare('INSERT INTO initial_looks VALUES(?,?)')
  const readLook=db.prepare('SELECT appearance FROM initial_looks WHERE traveler=?')
  const initialLook=id=>JSON.parse(readLook.get(id)?.appearance??'null')
  const byKey=db.prepare(`SELECT o.id AS owner,t.id,t.name,t.home
    FROM travelers o LEFT JOIN selections s ON s.owner=o.id
    JOIN travelers t ON t.id=coalesce(s.traveler,o.id) WHERE o.credential=?`)
  const owns=db.prepare('SELECT 1 FROM companions WHERE owner=? AND traveler=?')
  const link=db.prepare('INSERT INTO companions(owner,traveler) VALUES(?,?)')
  const choose=db.prepare('INSERT INTO selections(owner,traveler) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET traveler=excluded.traveler')
  const fields=`id,name,home,updated AS savedAt,level,gold,
    json_extract(profile,'$.hero.appearance') AS appearance,
    json_extract(profile,'$.hero.equipped') AS equipped`
  const roster=db.prepare(`SELECT ${fields} FROM travelers
    WHERE id=? OR id IN (SELECT traveler FROM companions WHERE owner=?) ORDER BY id`)
  const create=db.prepare('INSERT INTO travelers(credential,name,home) VALUES(?,?,?)')
  // The old mixed-mode database is retained for Solo. No inventory, progress,
  // world state or listing is copied to a multiplayer character.
  const multiVault=join(root,'hosted.sqlite')
  const hosted=new DatabaseSync(multiVault)
  hosted.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS travelers(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL COLLATE NOCASE, home TEXT NOT NULL, profile TEXT, lastWorld INTEGER, updated INTEGER, level INTEGER, gold INTEGER)')
  const hostedInfo=hosted.prepare(`SELECT ${fields} FROM travelers WHERE id=?`)
  const register=hosted.prepare('INSERT INTO travelers(id,name,home) VALUES (?,?,?) ON CONFLICT(id) DO NOTHING')
  const worlds=new Map(),members=new Map()
  const visits=new Map()
  const directory=network?connectDirectory({...network,revision,identityFile:join(root,'directory.identity'),receive}):null
  let stopping=false
  function listed(){
    return Array.from(worlds.values()).filter(w=>w.mode==='listed'&&!w.closing)
  }
  function publish(){
    directory?.update(listed().map(w=>view(w,null)))
  }
  // A guest belongs to the directory-authenticated peer and character pair.
  // Keep that guest's hosted save on this host. Never accept a supplied save,
  // remote credentials, Solo data, player ID, or a privilege flag.
  async function receive(id,peer,pid,op,data){
    const w=worlds.get(id)
    if(stopping||!w||w.closing||w.mode!=='listed')return missing()
    const credential='peer:'+digest(peer+':'+pid)
    let visitor=byKey.get(credential)
    if(op==='enter'){
      if(w.players.size>=capacity)return failure(409,'This world is full.')
      const name=label(data.name)
      if(!/^[A-Za-z][A-Za-z0-9 ]{2,15}$/.test(name))return failure(400,'Invalid character name.')
      if(!visitor){
        try{create.run(credential,name,'High Pass')}
        catch(error){
          if(error.errcode===2067)return failure(409,'That name is already in use on this host.')
          throw error
        }
        visitor=byKey.get(credential)
        const look=cleanAppearance(data.appearance)
        if(look)rememberLook.run(visitor.id,JSON.stringify(look))
      }
      if(visitor.name!==name||members.has(visitor.id))return failure(409,'This character is already reserved on the host.')
      register.run(visitor.id,visitor.name,'Alderwatch')
      reserve(w,visitor.id)
      return [200,{},{count:w.players.size}]
    }
    if(!visitor||members.get(visitor.id)!==w||!['join','sync','leave'].includes(op))return missing()
    const result=await localSession(w,visitor,op,data)
    return op==='leave'&&result[0]===200?[200,{},{}]:result
  }
  async function enterRemote(p,id){
    const world=directory?.list().find(w=>w.id===id)
    if(!p||!world)return missing()
    if(world.count>=world.capacity)return failure(409,'This world is full.')
    const visit={...world,owner:false,joining:true}
    visits.set(p.id,visit)
    const result=await directory.forward(id,p.id,'enter',{name:p.name,appearance:initialLook(p.id)})
    if(result[0]!==200){
      if(visits.get(p.id)===visit)visits.delete(p.id)
      return result
    }
    visit.joining=false
    visit.count=result[2].count
    return status(p)
  }
  async function remoteSession(p,visit,op,data){
    if(visit.joining)return failure(409,'Waiting for the world.')
    if(op==='lounge'){
      if(!visit.joined)return missing()
      return directory.lounge({name:p.name,owner:p.owner,world:visit.name,text:data.text})
    }
    if(!['join','sync','leave'].includes(op))return failure(409,'Leave the current world first.')
    const result=await directory.forward(visit.id,p.id,op,data)
    if(result[0]===410||(op==='leave'&&[200,503].includes(result[0]))){
      if(visits.get(p.id)===visit)visits.delete(p.id)
      if(op==='leave')return status(p)
    }
    if(op==='join'&&result[0]===200)visit.joined=true
    return result
  }
  function player(req){
    const key=req.headers.cookie?.split(/; */).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)
    return key?byKey.get(digest(key)):undefined
  }
  function view(w,id){
    const owner=w.id===id
    return {id:w.id,name:w.name,host:w.host,count:w.players.size,capacity:w.mode==='solo'?1:capacity,owner,mode:w.mode}
  }
  function summary(row){
    return row?{home:row.home,level:row.level??1,gold:row.gold??0,savedAt:row.savedAt,
      equipped:JSON.parse(row.equipped??'{}'),appearance:JSON.parse(row.appearance??'null')}:null
  }
  function status(p){
    const current=members.get(p?.id)
    const characters=p?roster.all(p.owner,p.owner).map(row=>({
      id:row.id,name:row.name,appearance:initialLook(row.id),solo:summary(row),hosted:summary(hostedInfo.get(row.id))
    })):[]
    const selected=characters.find(c=>c.id===p?.id)
    const save=current?.mode==='listed'?selected.hosted:selected?.solo
    const visit=visits.get(p?.id)
    const publicList=listed().map(w=>view(w,p?.id))
    const remote=directory?.list()||[]
    const away=visit&&(remote.find(w=>w.id===visit.id)||visit)
    return [200,{},{
      selected:selected?.id??null,characters,hostedHome:selected?.hosted?.home,
      player:save?{name:p.name,level:save.level,gold:save.gold,savedAt:save.savedAt,home:save.home}:null,
      current:current&&!current.closing?view(current,p.id):away?{...away,owner:false}:null,
      directory:directory?(directory.ready?'connected':'connecting'):'local',
      worlds:[...publicList,...remote]
    }]
  }
  function addCharacter(req,res,p,name,home,appearance){
    const look=cleanAppearance(appearance)
    if(appearance!==undefined&&!look)return failure(400,'Check your character appearance.')
    if(!/^[A-Za-z][A-Za-z0-9 ]{2,15}$/.test(name))return failure(400,'Choose 3–16 characters. Begin with a letter.')
    const key=randomBytes(32).toString('hex')
    const credential=p?'linked:'+key:digest(key)
    db.exec('BEGIN IMMEDIATE')
    try{
      const id=create.run(credential,name,home).lastInsertRowid
      if(look)rememberLook.run(id,JSON.stringify(look))
      if(p){
        link.run(p.owner,id)
        choose.run(p.owner,id)
      }
      db.exec('COMMIT')
    }catch(error){
      db.exec('ROLLBACK')
      if(error.errcode===2067)return failure(409,'That character name is taken.')
      throw error
    }
    if(!p)res.setHeader('Set-Cookie',cookie+'='+key+'; HttpOnly; SameSite=Strict; Path=/adventure; Max-Age=31536000')
    return p?player(req):byKey.get(credential)
  }

  // Presence and rate limits follow the authenticated profile across switches.
  // Only the selected character's public display name goes to other players.
  const presence=new Map(),lastSent=new Map(),messages=[]
  let nextMessage=0
  function pruneLounge(now){
    for(const [owner,row] of presence)if(now-row.at>=15000)presence.delete(owner)
    for(const [owner,at] of lastSent)if(now-at>=1000)lastSent.delete(owner)
    while(messages.length&&now-messages[0].at>=600000)messages.shift()
  }
  function lounge(p,data){
    // This explicit endpoint is the sole writer. Worker world and party
    // messages never pass through it. A reservation is not a joined player.
    const w=members.get(p.id)
    if(w&&(w.mode!=='listed'||w.closing||w.players.get(p.id)!==0))
      return failure(409,'Lobby chat is available in the lobby or a joined hosted world.')
    if(!w&&data.characterId!==p.id)return failure(409,'Refresh the lobby to chat.')
    if(data.channel!==undefined&&data.channel!=='lobby')
      return failure(400,'Only send Lobby messages here.')
    if(directory)return directory.lounge({name:p.name,owner:p.owner,world:w?.name,text:data.text})
    const at=Date.now()
    pruneLounge(at)
    if(data.text!==undefined){
      const text=typeof data.text==='string'?data.text.trim():''
      if(!text||text.length>160||/[\p{C}\p{Zl}\p{Zp}]/u.test(data.text))
        return failure(400,'Use 1–160 characters on one line.')
      if(lastSent.has(p.owner))return failure(429,'Wait a second before sending another message.')
      lastSent.set(p.owner,at)
      messages.push({id:++nextMessage,name:p.name,text,at,world:w?.name??'Lobby'})
      if(messages.length>40)messages.shift()
    }
    presence.set(p.owner,{name:p.name,at,id:p.id})
    return [200,{},{self:p.name,messages:messages.slice(),online:Array.from(presence.values(),row=>row.name)}]
  }
  function forget(w,id){
    if(members.get(id)===w){
      members.delete(id)
      for(const [owner,row] of presence)if(row.id===id)presence.delete(owner)
    }
    w.players.delete(id)
    publish()
  }
  function reserve(w,id){
    w.players.set(id,Date.now()+90000)
    members.set(id,w)
    publish()
  }
  function start(p,name,mode){
    const solo=mode==='solo'
    const worker=new Worker(entry,{workerData:{kind:'adventure',id:p.id,solo,title:name,vault:solo?vault:multiVault,folder:join(root,(solo?'world-':'hosted-world-')+p.id)}})
    const w={id:p.id,name,host:p.name,mode,worker,players:new Map(),pending:new Map(),next:0}
    w.done=new Promise(resolve=>{
      worker.once('exit',code=>{
        if(worlds.get(w.id)===w)worlds.delete(w.id)
        for(const id of w.players.keys())forget(w,id)
        for(const cb of w.pending.values())cb(missing())
        w.pending.clear()
        resolve(code)
      })
    })
    worker.on('error',err=>console.error('Adventure realm error:',err.message))
    worker.on('message',msg=>{
      if(msg.expired){
        if(w.players.get(msg.expired)===-1)return
        if(msg.expired===w.id)void close(w)
        else forget(w,msg.expired)
        return
      }
      const cb=w.pending.get(msg.n)
      w.pending.delete(msg.n)
      if(cb){
        const reply=JSON.parse(msg.value)
        if(reply[0]===200)advertiseBounties(worlds,w,reply[2]?.state??reply[2],Date.now(),directory)
        cb(reply)
      }
    })
    worlds.set(p.id,w)
    reserve(w,p.id)
  }
  async function request(w,id,op,data){
    if(w.closing)return missing()
    if(w.pending.size>=32)return failure(503,'World is busy. Try again shortly.')
    const n=++w.next
    return new Promise(resolve=>{
      w.pending.set(n,resolve)
      w.worker.postMessage({n,id,op,data})
    })
  }
  function close(w){
    if(!w.closing){
      w.closing=true
      publish()
      w.worker.postMessage({op:'stop'})
    }
    return w.done
  }
  // Restore from disk after an app restart. Never persist an invitation or lease.
  const cleanup=setInterval(()=>{
    pruneLounge(Date.now())
    for(const w of worlds.values()){
      for(const [id,until] of w.players){
        if(until>0&&until<Date.now()){
          if(id===w.id)void close(w)
          else forget(w,id)
        }
      }
    }
  },5000)
  cleanup.unref()

  async function handle(req,res,op,data){
    if(stopping)return missing()
    let p=player(req)
    if(op==='status')return status(p)
    if(data.characterId!==undefined&&data.characterId!==(p?.id??null))
      return failure(409,'Your character changed. Refresh the lobby.')
    if(p&&visits.has(p.id))return remoteSession(p,visits.get(p.id),op,data)
    if(op==='select'||op==='create'||op==='lounge'){
      if(!p&&op!=='create')return failure(401,'Choose a character first.')
      if(op==='lounge')return lounge(p,data)
      if(p&&members.has(p.id))return failure(409,'Leave your world before changing characters.')
      if(op==='select'){
        if(!Number.isSafeInteger(data.id)||(data.id!==p.owner&&!owns.get(p.owner,data.id)))
          return failure(404,'Character unavailable.')
        choose.run(p.owner,data.id)
        p=player(req)
      }else{
        p=addCharacter(req,res,p,label(data.name),'High Pass',data.appearance)
        if(Array.isArray(p))return p
      }
      presence.delete(p.owner)
      return status(p)
    }
    if(op==='start'||op==='enter'){
      if(p&&members.has(p.id))return failure(409,'Leave the current world before entering another.')
      if(op==='enter'&&typeof data.id==='string'&&data.id.startsWith('remote:'))return enterRemote(p,data.id)
      let w
      const title=label(data.world)||(data.mode==='solo'?p?.home:p&&hostedInfo.get(p.id)?.home)||'Alderwatch'
      if(op==='start'){
        if(!modes.has(data.mode)||!/^[A-Za-z][A-Za-z0-9 ]{2,31}$/.test(title))
          return failure(400,'Enter a world name of 3–32 letters, numbers or spaces.')
        if(worlds.size>=maxWorlds)return failure(503,'All local worlds are busy.')
      }else{
        if(!data.code&&worlds.get(data.id)?.mode==='listed')w=worlds.get(data.id)
        if(!w||w.closing)return failure(404,'This world is unavailable. Refresh the list.')
        if(w.players.size>=capacity)return failure(409,'This world is full.')
      }
      if(!p){
        p=addCharacter(req,res,p,label(data.name),data.mode==='solo'?title:'High Pass')
        if(Array.isArray(p))return p
      }
      presence.delete(p.owner)
      if(w||data.mode==='listed')register.run(p.id,p.name,w?'Alderwatch':title)
      if(w)reserve(w,p.id)
      else{
        const store=data.mode==='solo'?db:hosted
        if((data.mode==='solo'?p.home:hostedInfo.get(p.id)?.home)!==title)
          store.prepare('UPDATE travelers SET home=? WHERE id=?').run(title,p.id)
        p.home=title
        start(p,title,data.mode)
      }
      return status(p)
    }
    const w=members.get(p?.id)
    if(!w||w.closing)return missing()
    const result=await localSession(w,p,op,data)
    return op==='leave'&&result[0]===200?status(player(req)):result
  }
  async function localSession(w,p,op,data){
    if(op==='change')return failure(403,'World access is fixed. Solo characters cannot join hosted worlds.')
    if(op==='leave'){
      if(p.id===w.id){
        if(await close(w)!==0)return failure(500,'World stopped unexpectedly. Check the last save.')
      }else{
        const until=w.players.get(p.id)
        if(until<0)return failure(409,'A world change is in progress.')
        w.players.set(p.id,-2)
        const result=await request(w,p.id,op,{})
        if(result[0]!==200){
          if(members.get(p.id)===w)w.players.set(p.id,until)
          return result
        }
        forget(w,p.id)
      }
      return [200,{},{}]
    }
    if(op==='join'){
      if(data.build!==revision)return failure(426,'New game version available. Reload to continue.')
      // Reserve throughout initialization. No second world may write this profile.
      const until=w.players.get(p.id)
      if(until<0)return failure(409,'This character is already entering the world.')
      w.players.set(p.id,-1)
      const result=await request(w,p.id,op,{appearance:initialLook(p.id),gridVersion:data.gridVersion,rulesVersion:data.rulesVersion})
      if(members.get(p.id)===w)w.players.set(p.id,result[0]===200?0:until)
      if(result[0]===200)result[2].sharedLobby=w.mode==='listed'
      return result
    }
    if(op==='sync'&&w.players.get(p.id)===0)return request(w,p.id,op,data)
    return missing()
  }
  return {handle,get directoryReady(){return !!directory?.ready},get active(){return worlds.size>0||visits.size>0},async stop(){
    stopping=true
    clearInterval(cleanup)
    if(directory){
      directory.update([])
      await Promise.allSettled(Array.from(visits,([pid,v])=>directory.forward(v.id,pid,'leave',{})))
      directory.close()
    }
    await Promise.all(Array.from(worlds.values(),close))
    hosted.close()
    db.close()
  }}
}
