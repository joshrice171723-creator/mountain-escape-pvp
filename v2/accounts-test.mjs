import assert from 'node:assert/strict'
import {request} from 'node:http'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

for(const external of [false,true]){
  const folder=mkdtempSync(join(tmpdir(),'rift-accounts-'))
  const port=45000+Math.floor(Math.random()*10000)
  const origin=external?'https://example.test':'http://127.0.0.1:'+port
  const child=spawn(process.execPath,['server.mjs'],{stdio:['ignore','pipe','inherit'],env:{...process.env,
    RIFTMARCH_DATA:folder,RIFTMARCH_PORT:String(port),RIFTMARCH_PUBLIC_ORIGIN:external?origin:'',RIFTMARCH_PRACTICE:'off'}})
  const closed=once(child,'exit')
  async function post(path,cookie='',data={},status=200){
    return new Promise((resolve,reject)=>{
      const req=request({hostname:'127.0.0.1',port,path,method:'POST',headers:{origin,host:new URL(origin).host,cookie,'content-type':'application/json'}},async res=>{
        try{
          let body=''
          for await(const chunk of res)body+=chunk
          assert.equal(res.statusCode,status,path+' '+body.slice(0,100))
          resolve({body:JSON.parse(body),cookie:res.headers['set-cookie']?.[0].split(';')[0]})
        }catch(e){reject(e)}
      })
      req.on('error',reject)
      req.end(JSON.stringify(data))
    })
  }
  try{
    await Promise.race([once(child.stdout,'data'),closed.then(()=>{throw Error('Startup failed')})])
    const guest=(await post('/join','',{},external?401:200)).cookie||''
    await post('/review-ratings',guest,{},403)
    const credentials={username:'Example',password:'test-123456'}
    const first=(await post('/account/register',guest,credentials)).cookie
    const both=[guest,first].filter(Boolean).join('; ')
    assert.deepEqual((await post('/account/status',both)).body,{username:'Example',guest:!external})
    const normal=(await post('/join',both)).body.state
    assert.ok(!normal.testShop&&!normal.testImmortal)
    await post('/account/character',both,{slot:'omni'})
    const omni=(await post('/join',both)).body
    assert.ok(omni.state.testShop&&omni.state.testImmortal)
    assert.equal(omni.state.ownerMobility,true)
    const result=await post('/sync',both,{controller:omni.controller,seq:1,actions:[['ownerMap',0,-20,false]]})
    assert.match(JSON.stringify(result.body.mapTravelMessage||result.body.state?.mapTravelMessage||''),/Map teleport|Nearest open ground/)
    await post('/account/character',both,{slot:'player'})
    await post('/sync',both,{controller:omni.controller,seq:2,actions:[]},409)
    assert.ok(!(await post('/join',both)).body.state.testShop)
    await post('/review-ratings',both,{asset:'helm',name:'Hat',note:'',paint:'',score:7})
    const second=await post('/account/register','',{...credentials,username:'Second'})
    assert.deepEqual((await post('/review-ratings',second.cookie)).body,[])
    await post('/account/logout',both)
    assert.deepEqual((await post('/account/status',both)).body,{username:null,guest:!external})
    await post('/account/login','',{...credentials,password:'incorrect'},401)
    const again=await post('/account/login','',{...credentials,username:'example'})
    assert.equal((await post('/review-ratings',again.cookie)).body[0].score,7)
    await post('/account/register','',credentials,409)
    for(let i=0;i<5;i++)await post('/account/login','',{...credentials,password:'incorrect'},i===4?429:401)
    console.log(external?'Public passed':'Private passed')
  }finally{
    child.kill()
    await closed
    rmSync(folder,{recursive:true,force:true})
  }
}
