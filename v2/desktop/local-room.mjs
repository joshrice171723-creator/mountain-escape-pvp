// Private same-PC world directory. The first local client owns only the
// discovery socket. A surviving client can take it over without ending its world.
import {randomBytes} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync,linkSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {directoryServer} from '../adventure-directory.mjs'

function localKey(folder){
  mkdirSync(folder,{recursive:true,mode:0o700})
  const file=join(folder,'lobby.key')
  try{return readFileSync(file,'utf8')}
  catch(e){if(e.code!=='ENOENT')throw e}
  const temp=file+'.'+randomBytes(8).toString('hex')
  writeFileSync(temp,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
  try{linkSync(temp,file)}
  catch(e){if(e.code!=='EEXIST')throw e}
  finally{unlinkSync(temp)}
  return readFileSync(file,'utf8')
}
export function privateRoom(folder,connected){
  const key=localKey(folder)
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('Invalid local directory configuration')
  const port=47000+parseInt(key.slice(0,4),16)%16000
  const network={key,url:'ws://127.0.0.1:'+port}
  let listener,done=false
  function claim(){
    if(done||listener||connected())return
    const service=directoryServer({key})
    listener=service
    service.on('error',error=>{
      if(listener!==service)return
      listener=null
      service.close()
      if(!done&&error.code!=='EADDRINUSE')console.warn('Local lobby unavailable',error.code)
    })
    service.listen({port,host:'127.0.0.1',exclusive:true})
  }
  claim()
  const retry=setInterval(claim,3500)
  retry.unref()
  return {network,close(){
    done=true
    clearInterval(retry)
    listener?.close()
    listener=null
  }}
}
