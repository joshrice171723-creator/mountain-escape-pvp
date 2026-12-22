// Sent via the pinned transport only after an explicit Start. Keep self-contained.
module.exports=async function collect(config,fingerprint,normalize){
  const fs=require('node:fs'),cp=require('node:child_process'),os=require('node:os')
  const crypto=require('node:crypto'),assert=require('node:assert/strict'),zlib=require('node:zlib')
  const {id,expected,rev,driver,catalog,suite,styles,part,replay}=config
  const search=suite==='solo'
  const custom=config.custom==null?null:normalize(config.custom,catalog)
  if(custom)assert(!search&&!replay)
  assert(search||suite==='dungeons')
  assert(/^qa-\d{13}$/.test(id)&&os.hostname()==='e65e68413c84'&&process.cwd()==='/workspace/mep/v2')
  assert(part===undefined||part===suite)
  const root='../game-lab/agent/'+id,dir=part?root+'/'+part:root,script=dir+'/dungeon-driver.mjs'
  const verify=()=>{
    assert.equal(fs.readFileSync('../outputs/private-build.txt','utf8').trim(),rev,'Private revision changed during collection')
    assert.equal(fingerprint(),expected,'Game changed during collection')
  }
  verify()
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  fs.writeFileSync(script,driver,{flag:'wx',mode:0o600})
  const active=new Set()
  let canceled=false
  const stop=()=>{
    canceled=true
    for(const trial of active)trial.kill('SIGKILL')
  }
  const stopped=()=>{
    if(!canceled&&(fs.existsSync(root+'/STOP')||process.stdout.destroyed))stop()
    return canceled
  }
  process.stdout.on('error',stop)
  for(const signal of ['SIGHUP','SIGTERM','SIGINT'])process.once(signal,stop)
  const output=async item=>{
    if(stopped())throw Error('Stopped')
    if(!process.stdout.write(item+'\n'))await require('node:events').once(process.stdout,'drain')
  }
  const jobs=[]
  if(replay!==undefined){
    const {dungeon,size,tactic,seed,style,level,sourceSeq,startingLevels}=replay
    const d=catalog.find(x=>x.dungeon===dungeon)
    assert(d&&Number.isSafeInteger(sourceSeq)&&sourceSeq>=0)
    assert(Number.isInteger(level)&&level>=d.level&&level<=99)
    if(search)assert(size===1&&tactic==='dodge'&&seed===1&&styles.includes(style))
    else {
      assert(style===null&&startingLevels.length===size&&startingLevels[0]===level)
      normalize({dungeon,levels:startingLevels,tactics:[tactic],attempts:seed},catalog)
    }
    jobs.push({d,size,tactic,seed,level,style,startingLevels})
  }else if(custom){
    const d=catalog.find(x=>x.dungeon===custom.dungeon)
    for(let seed=1;seed<=custom.attempts;seed++)for(const tactic of custom.tactics)
      jobs.push({d,size:custom.levels.length,tactic,seed,level:custom.levels[0],style:null,startingLevels:custom.levels})
  }else if(search){
    // A chain has at most one job queued or running. Only its own valid loss
    // can schedule the next level. Earlier required kills remain replay evidence.
    for(const d of catalog)for(const style of styles)
      jobs.push({d,size:1,tactic:'dodge',seed:1,level:d.level,style,seen:new Set()})
  }else{
    for(let seed=1;seed<=16;seed++)for(const d of catalog)for(const size of [1,3,5])
      for(const tactic of ['charge','cover','dodge'])jobs.push({d,size,tactic,seed,level:d.level,style:null})
  }
  const one=({d,size,tactic,seed,level,style,startingLevels=Array(size).fill(level)})=>new Promise(resolve=>{
    const args={suite,dungeon:d.dungeon,size,tactic,seed,style,level,startingLevels}
    const invalid=reason=>({...args,name:d.name,entryLevel:d.level,status:'invalid',reason,bosses:[],frames:[]})
    const file=[d.dungeon,size,tactic,seed,style,level].join('-')
    const child=cp.execFile(process.execPath,[script,JSON.stringify(args)],{
      encoding:'utf8',maxBuffer:96*1024*1024,timeout:180000,killSignal:'SIGKILL',
      env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8',RIFTMARCH_DATA:require('node:path').resolve(dir,'trial-'+file)}
    },(err,stdout)=>{
      active.delete(child)
      if(err)return resolve(invalid(err.code==='ERR_CHILD_PROCESS_STDIO_MAXBUFFER'?'Replay size limit':err.killed?'Trial timed out':'Trial process failed'))
      try{
        const t=JSON.parse(stdout)
        for(const [key,value] of Object.entries(args))assert.deepEqual(t[key],value,'Trial identity mismatch')
        if(t.status==='invalid')return resolve(invalid(t.reason||'Missing evidence'))
        assert(['clear','wipe','stall'].includes(t.status),'Unknown outcome')
        assert(t.entryLevel===d.level&&t.name===d.name&&t.recommended===d.recommended,'Dungeon plan changed')
        assert(t.frames.length>0&&t.frames[0].players.length===size&&t.survivors+t.downs===size,'Missing party evidence')
        assert(t.levels.length===size&&t.levels.every((n,i)=>Number.isInteger(n)&&n>=startingLevels[i]&&n<=99),'Invalid end levels')
        assert(t.loadouts.length===size&&t.loadouts.every((p,i)=>p.level===startingLevels[i]),'Invalid starting levels')
        const mobKey=m=>m.name+' '+m.level
        assert.deepEqual(t.roster.map(mobKey).sort(),d.mobs.filter(m=>!m.wave).map(mobKey).sort(),'Enemy roster changed')
        assert(t.mobs.every(m=>d.mobs.some(x=>mobKey(m)===mobKey(x))),'Unexpected enemy')
        assert(t.bosses.length===d.bosses.length&&new Set(t.bosses.map(b=>b.actorId)).size===d.bosses.length,'Boss count changed')
        for(const [i,b] of d.bosses.entries()){
          const x=t.bosses[i]
          assert(x.id===b.id&&x.name===b.name&&x.level===b.level&&x.floor===b.floor&&x.optional===!!b.optional,'Boss identity changed')
          assert(!x.killed||x.reached&&x.tick>=x.start&&x.killLevels.length===size,'Missing kill evidence')
        }
        if(t.status==='clear'){
          if(d.objective)assert(t.cache&&t.stages.some(x=>x.name===d.objective&&x.done),'Missing Ledger cache')
          else assert(t.survivors>0&&t.bosses.every(b=>b.optional||b.killed),'Missing required kill')
        }else assert(t.status==='wipe'?t.survivors===0:t.survivors>0&&t.routeStall,'Incorrect defeat or stall')
        resolve(t)
      }catch(error){resolve(invalid(error.code==='ERR_ASSERTION'?error.message.split('\n')[0].slice(0,150):'Malformed trial evidence'))}
    })
    active.add(child)
  })
  const width=Math.max(1,Math.min(3,Math.floor(os.availableParallelism()/2)))
  const poll=setInterval(stopped,350)
  let seq=0,consecutiveFailures=0
  try{
    while(jobs.length){
      if(stopped())return
      const group=jobs.splice(0,width)
      const {d,size,seed,level,style,tactic}=group[0]
      await output('NEXT '+JSON.stringify({name:d.name,size,seed,level,style,tactic}))
      if(stopped())return
      const results=await Promise.all(group.map(one))
      if(stopped())return
      verify()
      for(const [i,t] of results.entries()){
        if(stopped())return
        t.runId=id
        if(replay){
          t.retest=true
          t.sourceSeq=replay.sourceSeq
        }else if(search){
          const job=group[i]
          for(const b of t.bosses){
            b.firstKill=b.killed&&!job.seen.has(b.id)
            if(b.firstKill)job.seen.add(b.id)
          }
          if(t.status==='invalid')t.searchEnd='blocked'
          else if(t.status==='clear')t.searchEnd='clear'
          else if(t.level===99)t.searchEnd='ceiling'
          else jobs.push({...job,level:t.level+1})
        }
        t.seq=seq++
        t.hasMap=!!(t.frames.length&&t.map?.tiles?.length)
        const {map,frames,stages,...summary}=t
        const packet=zlib.gzipSync(JSON.stringify(t),{level:3})
        // Use only ASCII on the PowerShell pipe. Check the pairing of
        // a summary and its compressed replay before writing either to disk.
        const record=Buffer.from(JSON.stringify(summary)).toString('base64')
        const digest=crypto.createHash('sha256').update(packet).update(record).digest('hex')
        const encoded=packet.toString('base64')
        for(let p=0;p<encoded.length;p+=24000)await output('DATA '+encoded.slice(p,p+24000))
        await output('SAVE '+digest+' '+record)
        consecutiveFailures=t.status==='invalid'?consecutiveFailures+1:0
        if(!search&&consecutiveFailures>=27)throw Error('Too many invalid trials')
      }
    }
    verify()
    await output('COMPLETE '+seq)
  }finally{
    clearInterval(poll)
    stop()
  }
}
