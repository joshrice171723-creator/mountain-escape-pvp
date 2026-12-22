// Pure plan generation. Only cloud.runProgram may start these disposable worlds.
import probe from './probe.cjs'

export const socialJobs=[
  {id:'multiplayer-host',area:'multiplayer',label:'Realm hosting, join, synchronization and restart'},
  {id:'multiplayer-trade',area:'multiplayer',label:'Trade confirmation, cancellation and party privacy'},
  {id:'economy-market',area:'economy',label:'Exchange settlement and bounty payments'},
  {id:'economy-supply',area:'economy',label:'Equipment drops, crafting and resource sharing'}
]

// The cloud launcher uses --input-type=commonjs. A file-based Realm Worker must
// not inherit that flag. Start one clean Node process without any login environment.
function launch(job,id,expected,code,sourceHash){
  const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
  const root=path.resolve('../game-lab/agent',id)
  const send=result=>console.log(JSON.stringify(result))
  const issue=(summary,status='invalid')=>({job,status,summary,evidence:{rows:[],limits:[summary],checks:0}})
  let dir,result
  try{
    if(os.hostname()!=='e65e68413c84'||process.cwd()!=='/workspace/mep/v2'||
      process.env.MEP_QA_RUN!==id||process.env.MEP_QA_DIR!==root||fs.realpathSync(root)!==root||
      process.env.RIFTMARCH_DATA!==path.join(root,job+'-data')||sourceHash()!==expected)
      throw Error('Unexpected worker')
    if(fs.existsSync(path.join(root,'STOP')))return send(issue('Stopped before setup.','incomplete'))
    dir=fs.mkdtempSync(path.join(root,job+'-'))
    const child=require('node:child_process').spawnSync(process.execPath,['-e',code],{
      timeout:90000,killSignal:'SIGKILL',encoding:'utf8',maxBuffer:1024*1024,
      env:{HOME:dir,TMPDIR:dir,RIFTMARCH_DATA:dir,LANG:'C.UTF-8',RIFTMARCH_PRACTICE:'off',RIFTMARCH_DEMO_SHOP:'off'}
    })
    if(child.error?.code==='ETIMEDOUT')result=issue('Disposable worker exceeded 90 seconds.','incomplete')
    else if(child.status!==0)result=issue('Disposable worker could not finish.')
    else result=JSON.parse(child.stdout)
    if(sourceHash()!==expected)result=issue('Source changed during observation.')
  }catch{result=issue('Check pinned host, source, run directory and worker output.')}
  finally{
    if(dir)try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:2})}
    catch{result=issue('Disposable world cleanup did not finish.','incomplete')}
  }
  send(result)
}

// Use adventure-host's normal in-process lobby and server.mjs worker. As in
// adventure-characters-test.mjs, cookies remain inside two temporary browsers.
async function hosted({check,limits,section}){
  const {adventureHost}=await import('./adventure-host.mjs')
  const {gridVersion,rulesVersion}=await import('./grid-version.js')
  const delay=require('node:timers/promises').setTimeout
  const revision='qa-local',folder=process.env.RIFTMARCH_DATA
  const open=()=>adventureHost({folder,entry:require('node:path').resolve('server.mjs'),cookie:'fixture',revision})
  limits.push('Two local guests, a clean disconnect and a saved restart. No network listener, public directory, packet loss or crash recovery.')
  let host
  function client(){
    const req={headers:{}},res={setHeader(_,value){req.headers.cookie=value.split(';')[0]}}
    return async(op,data={},want=200)=>{
      section('lobby '+op)
      const [status,,value]=await host.handle(req,res,op,{build:revision,gridVersion,rulesVersion,...data})
      if(status!==want){
        check(op+' response',status,want)
        throw Error('Unexpected response')
      }
      return value
    }
  }
  const owner=client(),guest=client()
  const start=async()=>{
    const {current}=await owner('start',{mode:'listed',world:'Pass Crossing'})
    const first=await owner('join')
    await guest('enter',{id:current.id})
    return {first,second:await guest('join'),id:current.id}
  }
  const sync=(who,session,seq,actions=[],want=200)=>who('sync',{controller:session.controller,seq,actions},want)
  try{
    host=open()
    await owner('create',{name:'Alder'})
    await guest('create',{name:'Birch'})
    const {first,second,id}=await start()
    const peer=second.state.rivals.find(r=>r.id===first.playerId)
    check('Separate guest identities',first.playerId!==second.playerId,true)
    check('Both clients see two players',[(await sync(owner,first,1)).population,second.state.population],[2,2])
    check('Visible host keeps inventory private',!!peer&&!('bag' in peer),true)
    const target=!second.state.running,actions=[['toggleRun']]
    const ack=await sync(guest,second,1,actions)
    check('Accepted sequence',ack.acceptedSeq,1)
    await sync(guest,second,1,actions)
    let packet=ack,seq=1
    const deadline=performance.now()+8000
    while(packet.worldTick<ack.worldTick+2&&performance.now()<deadline){
      await delay(200)
      packet=await sync(guest,second,++seq)
    }
    if(!(packet.worldTick>=ack.worldTick+2))return 'Realm clock did not advance two ticks.'
    check('Retried command toggles running once',packet.running,target)
    await guest('leave')
    check('Guest seat released',(await sync(owner,first,2)).population,1)
    await guest('enter',{id})
    const back=await guest('join')
    check('Guest identity and run setting restored',[back.playerId===second.playerId,back.state.running],[true,target])
    await sync(guest,second,1,[],409)
    check('Old controller rejected and new one usable',(await sync(guest,back,1)).acceptedSeq,1)
    await host.stop()
    host=null
    host=open()
    check('Restart clears reservations',(await guest('status')).current===null,true)
    const restored=await start()
    check('Saved guest survived Realm restart',[restored.second.playerId===second.playerId,restored.second.state.running],[true,target])
    await owner('leave')
    await sync(guest,restored.second,1,[],410)
    check('Closing host releases guest',(await guest('status')).current===null,true)
  }finally{await host?.stop()}
}

async function observe(job,hosted){
  const {isDeepStrictEqual}=require('node:util')
  const evidence={rows:[],limits:[],checks:0}
  const {rows,limits}=evidence
  const send=console.log
  console.log=()=>{} // No raw fixture output, profiles or controller values in reports.
  let status='pass',section='setup'
  function check(name,actual,expected){
    const pass=isDeepStrictEqual(actual,expected)
    rows.push({name,actual,expected,status:pass?'pass':'fail'})
    evidence.checks++
    if(!pass)status='fail'
  }
  async function fixture(name,scope){
    section=name+'-test.mjs'
    const now=Date.now,random=Math.random
    try{
      await import('./'+section)
      rows.push({fixture:section,status:'pass',scope})
      evidence.checks++
    }catch(error){
      const frame=String(error.stack).split('\n').find(s=>s.includes('/'+section+':'))
      const line=frame?.match(/:(\d+):\d+\)?$/)?.[1]
      const issue=error.code==='ERR_ASSERTION'?'Review assertion':'Fixture interrupted'
      rows.push({fixture:section,status:'invalid',scope,line:line?Number(line):undefined,issue})
      status='invalid'
    }finally{Date.now=now;Math.random=random}
  }
  try{
    if(job==='multiplayer-host'){
      const stopped=await hosted({check,limits,section:value=>{section=value}})
      if(stopped){limits.push(stopped);if(status==='pass')status='incomplete'}
    }else{
      limits.push('Each completed fixture counts once. Review any failed assertion against the current rules before attributing a defect.')
      if(job==='multiplayer-trade'){
        limits.push('In-memory Realm with save callbacks. Disk persistence is covered separately by the hosting job.')
        await fixture('social','Offer revisions, double confirmation, balances, missing items, full bags, timeout, party chat and disconnect cancellation')
      }else if(job==='economy-market'){
        limits.push('Fixed prices and balances. No player demand, inflation or gold per hour estimate.')
        await fixture('exchange','Stall rent, board and stall purchases, 50 gold credit after reload, one claim, expiry and trophy resale')
        await fixture('bounty','Eligible payouts, party exclusions, replay protection, tracking cost and expiry')
      }else{
        limits.push('Forced rolls measure table coverage, not observed kill rates, dungeon loot or hourly earnings.')
        await fixture('drops','Bones, supplies, equipment tiers and three relic thresholds')
        await fixture('craft','Fishing, cooking, healing, ore, smelting, fletching, six saved skills and two players sharing a restocking shoal')
        section='drop comparison'
        const {monsterDrops}=await import('./drops.js')
        for(const kind of ['ordinary','training','loot','prize']){
          const actor={species:'wolf',rank:9,x:700,density:{kind}}
          let equipment=0,relics=0
          for(let i=0;i<10000;i++){
            const meta={}
            monsterDrops(actor,()=>(i+.5)/10000,meta)
            if(meta.gear)equipment++
            if(meta.gear==='thornHowl')relics++
          }
          rows.push({kind,species:'wolf',rank:9,x:700,rolls:10000,equipment,relics})
        }
      }
    }
  }catch(error){
    rows.push({section,issue:'Scenario interrupted'})
    if(status!=='fail')status='invalid'
  }
  send(JSON.stringify({job,status,summary:job+' · '+status+' · '+evidence.checks+' completed checks',evidence}))
}

export function socialProgram(jobId,runId,expectedHash){
  if(!socialJobs.some(j=>j.id===jobId)||!/^qa-\d{13}$/.test(runId)||!/^[a-f0-9]{64}$/.test(expectedHash))
    throw Error('Invalid social job, run or source hash')
  const program=';('+observe.toString()+')('+JSON.stringify(jobId)+','+(jobId==='multiplayer-host'?hosted.toString():'null')+')'
  const args=[jobId,runId,expectedHash,program].map(v=>JSON.stringify(v))
  // Keep the same fingerprint algorithm with or without guardedProgram's preamble.
  args.push("()=>{const fs=require('node:fs'),crypto=require('node:crypto');return ("+probe.fingerprint.toString()+")()}")
  return '\n;('+launch.toString()+')('+args.join(',')+');\n'
}
