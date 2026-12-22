// A private Adventure directory. The caller owns the listener and TLS tunnel.
// Only Node hosts connect. Browser cookies, save files and sockets stay local.
import {createServer} from 'node:http'
import {createHash,createPrivateKey,createPublicKey,generateKeyPairSync,randomBytes,sign,timingSafeEqual,verify} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {WebSocket,WebSocketServer} from 'ws'

const maxPacket=4*1024*1024, maxPending=32
const id=n=>Number.isSafeInteger(n)&&n>0
const label=(v,max=16)=>typeof v==='string'&&v.length>=3&&v.length<=max&&/^[A-Za-z][A-Za-z0-9 ]+$/.test(v)
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)
const validKey=k=>typeof k==='string'&&/^[\w.~-]{16,256}$/.test(k)
const validRevision=r=>typeof r==='string'&&/^[\w.-]{1,128}$/.test(r)
const failure=(code,error)=>[code,{},{error}]
const offline=()=>failure(503,'Private directory unavailable. Try again shortly.')
const unavailable=()=>failure(410,'World unavailable. Refresh the list.')
const invalid=()=>failure(400,'Invalid directory request.')
const timeout=op=>op==='join'?90000:20000
const challenge=(nonce,revision)=>Buffer.from('Adventure v1\n'+nonce+'\n'+revision)
const allowed=new Set(['enter','join','sync','leave'])
const route=/^remote:([\w-]{43}):([1-9]\d{0,15})$/
function listings(rows){
  const visible=new Map()
  if(Array.isArray(rows))for(const w of rows){
    if(visible.size>=4)break
    if(w?.mode!=='listed'||!id(w.id)||!label(w.host)||!label(w.name,32)||
        !id(w.count)||!id(w.capacity)||w.count>w.capacity||w.capacity>5)continue
    visible.set(w.id,{id:w.id,name:w.name,host:w.host,count:w.count,capacity:w.capacity,mode:'listed'})
  }
  return [...visible.values()]
}
// Only public snapshot fields enter the directory. A tracking tip, fee,
// account ID or player wallet must never become part of a listing.
function publicRows(rows,now){
  const result=[]
  if(!Array.isArray(rows)||rows.length>5)return result
  for(const r of rows){
    if(!label(r?.name)||!id(r.gold)||typeof r.online!=='boolean')continue
    const row={name:r.name,gold:r.gold,online:r.online},p=r.ping
    if(p&&Number.isSafeInteger(p.at)&&p.at<=now+2000&&p.at>now-60000&&
      id(p.until)&&p.until>now&&p.until<=p.at+180000&&
      Number.isSafeInteger(p.x)&&Math.abs(p.x)<=100000&&Number.isSafeInteger(p.z)&&Math.abs(p.z)<=100000&&
      typeof p.region==='string'&&/^[a-zA-Z][a-zA-Z -]{0,31}$/.test(p.region))
      row.ping={x:p.x,z:p.z,region:p.region,at:p.at,until:p.until}
    result.push(row)
  }
  return result
}
function readBoard(rows,now){
  const active=[]
  for(const {at,name,gold,online,ping,world,host} of rows){
    if(now-at>=60000||at>now+2000)continue
    const row={name,gold,online}
    if(ping?.until>now&&now-ping.at<60000)Object.assign(row,{ping,world,host})
    active.push(row)
  }
  return active
}
function send(ws,packet){
  if(ws.readyState!==WebSocket.OPEN)return false
  const raw=JSON.stringify(packet)
  if(Buffer.byteLength(raw)>maxPacket||ws.bufferedAmount>maxPacket)return false
  ws.send(raw)
  return true
}
// No transport headers or HTTP credentials cross the relay in either direction.
function sanitize(value){
  return JSON.parse(JSON.stringify(value,(key,v)=>/^(?:cookie|set-cookie|authorization|headers|credential|secret|password|__proto__)$/i.test(key)?undefined:v))
}
function result(reply){
  if(!Array.isArray(reply)||!Number.isInteger(reply[0])||reply[0]<200||reply[0]>599||!object(reply[2]))return offline()
  return [reply[0],{},sanitize(reply[2])]
}
function validCall(m){
  return id(m.pid)&&allowed.has(m.op)&&object(m.data)&&Buffer.byteLength(JSON.stringify(m.data))<=32768
}

function chat(room,peer,m,at){
  const {owner,name,world='Lobby'}=m
  if(!id(owner)||!label(name)||!label(world,32))return invalid()
  const key=peer+':'+owner
  prune(room,at)
  if(!room.online.has(key)&&room.online.size>=256)return offline()
  const row=room.online.get(key)??{}
  if(m.text!==undefined){
    const text=typeof m.text==='string'?m.text.trim():''
    if(!text||text.length>160||/[\p{C}\p{Zl}\p{Zp}]/u.test(m.text))return failure(400,'Use 1–160 characters on one line.')
    if(row.sent&&at-row.sent<1000)return failure(429,'Wait a second before sending another message.')
    row.sent=at
    room.messages.push({id:++room.next,name,text,world,at})
    if(room.messages.length>40)room.messages.shift()
  }
  room.online.set(key,{...row,peer,name,at})
  return [200,{},{self:name,online:Array.from(room.online.values(),v=>v.name),messages:room.messages}]
}
function prune(room,at){
  for(const [key,p] of room.online)if(at-p.at>=15000)room.online.delete(key)
  while(room.messages.length&&at-room.messages[0].at>=600000)room.messages.shift()
}

export function directoryServer({key}){
  if(!validKey(key))throw Error('Expected a private directory key.')
  const server=createServer((req,res)=>res.writeHead(404).end())
  const sockets=new WebSocketServer({noServer:true,maxPayload:maxPacket,perMessageDeflate:false})
  const auth=Buffer.from('Bearer '+key),rooms=new Map(),calls=new Map()
  let serial=0
  server.on('upgrade',(req,socket,head)=>{
    const supplied=Buffer.from(req.headers.authorization??'')
    if(req.headers.origin||sockets.clients.size>=32||supplied.length!==auth.length||!timingSafeEqual(auth,supplied))
      return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
    sockets.handleUpgrade(req,socket,head,connect)
  })
  // Flatten other hosts' boards. Never attach routing IDs or identities to
  // unpaid rows. Derive paid world labels from the authenticated listing.
  function publishBoards(room){
    const now=Date.now(),entries=[]
    for(const p of room.peers.values())for(const w of p.worlds){
      const board=p.boards.get(w.id)
      if(!board||now-board.at>=60000)continue
      for(const row of publicRows(board.rows,now)){
        if(row.ping){row.world=w.name;row.host=w.host}
        entries.push({source:p,row:{...row,at:board.at}})
      }
    }
    for(const p of room.peers.values()){
      const rows=p.worlds.length?entries.filter(e=>e.source!==p).map(e=>e.row):[]
      if(!send(p.ws,{type:'bounties',rows}))p.ws.terminate()
    }
  }
  function broadcast(room){
    publishBoards(room)
    const all=[]
    for(const p of room.peers.values())for(const w of p.worlds)all.push({...w,id:'remote:'+p.peer+':'+w.id,owner:false})
    for(const p of room.peers.values()){
      const worlds=all.filter(w=>!w.id.startsWith('remote:'+p.peer+':'))
      if(!send(p.ws,{type:'list',worlds}))p.ws.terminate()
    }
  }
  function settle(n,reply){
    const c=calls.get(n)
    if(!c)return
    calls.delete(n)
    clearTimeout(c.timer)
    c.from.pending--
    c.to.incoming--
    if(!send(c.from.ws,{type:'reply',n:c.request,reply}))c.from.ws.terminate()
  }
  function connect(ws){
    const nonce=randomBytes(32).toString('base64url')
    const deadline=setTimeout(()=>ws.terminate(),8000)
    const p={ws,worlds:[],pending:0,incoming:0,boards:new Map()}
    let room
    ws.alive=true
    ws.on('pong',()=>{ws.alive=true})
    ws.on('error',()=>ws.terminate())
    ws.on('close',()=>{
      clearTimeout(deadline)
      if(!room)return
      room.peers.delete(p.peer)
      for(const [k,row] of room.online)if(row.peer===p.peer)room.online.delete(k)
      for(const [n,c] of calls)if(c.from===p||c.to===p)settle(n,offline())
      if(room.peers.size)broadcast(room)
      else rooms.delete(p.revision)
    })
    ws.on('message',(raw,binary)=>{
      try{
        if(binary)throw Error()
        const m=JSON.parse(raw)
        if(!room){
          if(m.type!=='register'||raw.length>2048||!validRevision(m.revision))throw Error()
          const der=Buffer.from(m.pub,'base64url')
          const pub=createPublicKey({key:der,format:'der',type:'spki'})
          if(pub.asymmetricKeyType!=='ed25519'||!pub.export({format:'der',type:'spki'}).equals(der)||
              !verify(null,challenge(nonce,m.revision),pub,Buffer.from(m.proof,'base64url')))throw Error()
          p.peer=createHash('sha256').update(der).digest('base64url')
          p.revision=m.revision
          if(rooms.get(p.revision)?.peers.has(p.peer))throw Error()
          room=rooms.get(p.revision)??{peers:new Map(),online:new Map(),messages:[],next:0}
          rooms.set(p.revision,room)
          room.peers.set(p.peer,p)
          clearTimeout(deadline)
          send(ws,{type:'ready'})
          broadcast(room)
          return
        }
        if(m.type==='update'&&raw.length<=8192){
          const worlds=listings(m.worlds)
          if(JSON.stringify(worlds)!==JSON.stringify(p.worlds)){
            for(const w of p.worlds)if(!worlds.some(v=>v.id===w.id&&v.name===w.name&&v.host===w.host))p.boards.delete(w.id)
            p.worlds=worlds
            broadcast(room)
          }
          return
        }
        if(m.type==='board'){
          const now=Date.now(),w=p.worlds.find(w=>w.id===m.worldId)
          if(!w||raw.length>4096||!id(m.at)||m.at>now+2000||now-m.at>=60000||
            m.at<p.boards.get(w.id)?.at||!Array.isArray(m.rows)||m.rows.length>w.capacity)return
          const rows=publicRows(m.rows,now)
          p.boards.set(w.id,{at:m.at,rows})
          publishBoards(room)
          return
        }
        if(!id(m.n))throw Error()
        if(m.type==='result'){
          if(calls.get(m.n)?.to===p)settle(m.n,result(m.reply))
          return
        }
        const answer=reply=>send(ws,{type:'reply',n:m.n,reply})
        if(m.type==='lounge'&&raw.length<=8192)return answer(chat(room,p.peer,m,Date.now()))
        if(m.type!=='forward'||!validCall(m))return answer(invalid())
        const match=typeof m.remoteId==='string'&&route.exec(m.remoteId)
        const to=match&&room.peers.get(match[1]),worldId=Number(match?.[2])
        if(!to||to===p||!to.worlds.some(w=>w.id===worldId))return answer(unavailable())
        if(p.pending>=maxPending||to.incoming>=maxPending)return answer(offline())
        const n=++serial
        if(!send(to.ws,{type:'request',n,worldId,peer:p.peer,pid:m.pid,op:m.op,data:sanitize(m.data)}))return answer(offline())
        p.pending++
        to.incoming++
        calls.set(n,{from:p,to,request:m.n,timer:setTimeout(()=>settle(n,offline()),timeout(m.op))})
      }catch{ws.terminate()}
    })
    send(ws,{type:'challenge',nonce})
  }
  const heartbeat=setInterval(()=>{
    for(const room of rooms.values())prune(room,Date.now())
    for(const ws of sockets.clients){
      if(!ws.alive)ws.terminate()
      else{ws.alive=false;ws.ping()}
    }
  },12000)
  heartbeat.unref()
  const stop=server.close.bind(server)
  server.close=callback=>{
    clearInterval(heartbeat)
    for(const ws of sockets.clients)ws.terminate()
    sockets.close()
    return stop(callback)
  }
  return server
}

// A new installation creates exactly one private key. Never replace a damaged
// identity automatically. Hosts use the public fingerprint to own remote saves.
function identity(file){
  if(file){
    try{return createPrivateKey(readFileSync(file))}
    catch(e){if(e.code!=='ENOENT')throw e}
  }
  const {privateKey}=generateKeyPairSync('ed25519')
  if(file)writeFileSync(file,privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx',mode:0o600})
  return privateKey
}
export function connectDirectory({url,key,revision,receive,identityFile}){
  const endpoint=new URL(url)
  if((endpoint.protocol!=='wss:'&&!(endpoint.protocol==='ws:'&&endpoint.hostname==='127.0.0.1'))||
      endpoint.username||endpoint.password||endpoint.search||endpoint.hash||!validKey(key)||!validRevision(revision))
    throw Error('Invalid private directory configuration.')
  const privateKey=identity(identityFile)
  if(privateKey.asymmetricKeyType!=='ed25519')throw Error('Invalid private directory identity.')
  const pub=createPublicKey(privateKey).export({type:'spki',format:'der'}).toString('base64url')
  let ws,ready=false,closed=false,retry,delay=500,visible=[],own=[],serial=0
  let otherBoards=[]
  const boards=new Map()
  const pending=new Map()
  function reset(){
    ready=false
    visible=[]
    otherBoards=[]
    for(const finish of pending.values())finish(offline())
  }
  function connect(){
    const socket=ws=new WebSocket(endpoint,{headers:{Authorization:'Bearer '+key},
      handshakeTimeout:8000,maxPayload:maxPacket,perMessageDeflate:false,followRedirects:false})
    const deadline=setTimeout(()=>socket.terminate(),12000)
    socket.on('error',()=>socket.terminate())
    socket.on('close',()=>{
      clearTimeout(deadline)
      reset()
      if(!closed){
        retry=setTimeout(connect,delay)
        retry.unref()
        delay=Math.min(delay*2,15000)
      }
    })
    socket.on('message',async(raw,binary)=>{
      try{
        if(binary||closed)throw Error()
        const m=JSON.parse(raw)
        if(m.type==='challenge'&&!ready&&typeof m.nonce==='string'&&m.nonce.length===43){
          const proof=sign(null,challenge(m.nonce,revision),privateKey).toString('base64url')
          send(socket,{type:'register',revision,pub,proof})
        }else if(m.type==='ready'&&!ready){
          clearTimeout(deadline)
          ready=true
          delay=500
          send(socket,{type:'update',worlds:own})
          for(const packet of boards.values())if(Date.now()-packet.at<60000)send(socket,packet)
        }else if(ready&&m.type==='bounties'){
          otherBoards=Array.isArray(m.rows)&&m.rows.length<=32*4*5?m.rows:[]
        }else if(ready&&m.type==='list'){
          visible=m.worlds
        }else if(ready&&m.type==='reply'){
          pending.get(m.n)?.(result(m.reply))
        }else if(ready&&m.type==='request'&&id(m.n)&&validCall(m)&&/^[\w-]{43}$/.test(m.peer)){
          let reply=unavailable()
          if(own.some(w=>w.id===m.worldId)&&receive){
            try{reply=result(await receive(m.worldId,m.peer,m.pid,m.op,m.data))}
            catch{reply=offline()}
          }
          if(!send(socket,{type:'result',n:m.n,reply}))send(socket,{type:'result',n:m.n,reply:offline()})
        }else throw Error()
      }catch{socket.terminate()}
    })
  }
  function ask(packet){
    if(!ready||pending.size>=maxPending)return Promise.resolve(offline())
    const n=++serial
    return new Promise(resolve=>{
      const timer=setTimeout(()=>finish(offline()),timeout(packet.op)+3000)
      function finish(reply){
        clearTimeout(timer)
        pending.delete(n)
        resolve(reply)
      }
      pending.set(n,finish)
      try{if(!send(ws,{...packet,n}))finish(offline())}
      catch{finish(invalid())}
    })
  }
  connect()
  return {
    get ready(){return ready},
    update(rows){
      const next=listings(rows)
      if(JSON.stringify(own)===JSON.stringify(next))return
      for(const w of own)if(!next.some(v=>v.id===w.id&&v.name===w.name&&v.host===w.host))boards.delete(w.id)
      if(!next.length)otherBoards=[]
      own=next
      if(ready&&!send(ws,{type:'update',worlds:own}))ws.terminate()
    },
    list(){return visible.map(w=>({...w}))},
    advertise(worldId,{at,rows}){
      if(!own.some(w=>w.id===worldId)||at<boards.get(worldId)?.at)return
      const packet={type:'board',worldId,at,rows:publicRows(rows,Date.now())}
      if(!packet.rows.length&&!boards.get(worldId)?.rows.length)return
      boards.set(worldId,packet)
      if(ready&&!send(ws,packet))ws.terminate()
    },
    bounties(now=Date.now()){return ready&&own.length?readBoard(otherBoards,now):[]},
    lounge({name,owner,text,world}){return ask({type:'lounge',name,owner,text,world})},
    forward(remoteId,pid,op,data={}){
      const packet={type:'forward',remoteId,pid,op,data}
      if(!validCall(packet))return Promise.resolve(invalid())
      packet.data=sanitize(data)
      return ask(packet)
    },
    close(){
      closed=true
      clearTimeout(retry)
      reset()
      ws.terminate()
    }
  }
}

