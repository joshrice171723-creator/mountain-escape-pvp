// Sent to the pinned game host over stdin. No credential or model text is sent.
const fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto')
const allowed=['combat-styles','prayer','pvp-death','health-scale','dungeon-combat-gates','forge-book','solo-woodland','gear-transfer','market','adventure-characters','adventure-network','gear-storage']
const fingerprint=()=>{
 const h=crypto.createHash('sha256')
 for(const f of fs.readdirSync('.').filter(f=>/\.(?:m?js|css|html|json)$/.test(f)&&fs.statSync(f).isFile()).sort().concat(['../game-lab/astra/drive.mjs'])){
  h.update(f+'\0');h.update(fs.readFileSync(f))
 }
 return h.digest('hex')
}
function run(id,job,expected){
 if(!/^qa-\d{13}$/.test(id)||process.cwd()!='/workspace/mep/v2'||require('node:os').hostname()!=='e65e68413c84')throw Error('host')
 const hash=fingerprint()
 if(job==='identify')return {hash,node:process.version}
 if(hash!==expected)throw Error('changed')
 const m=job.match(/^hunt-(solo|realm)-(balanced|accurate|range|mage|switch)-(1974|3167|5821)$/)
 const d=job.match(/^keep-(20|25|35)-(direct|team)$/)
 if(!allowed.includes(job)&&!m&&!d)throw Error('unknown')
 const root='../game-lab/agent/'+id
 fs.mkdirSync(root,{recursive:true,mode:0o700})
 const file=root+'/'+job
 const env={PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8',MAX_SPEED:'100',POLICY:'ammo',RIFTMARCH_DATA:require('node:path').resolve(file+'-data')}
 let args=[job+'-test.mjs']
 if(job==='adventure-network')args.push('server.mjs','../outputs')
 if(m)args=['../game-lab/astra/drive.mjs',m[1],m[2],m[3],'6',file+'.json']
 if(d){args=['blackpine-party-play.mjs'];Object.assign(env,{LEVEL:d[1],TACTICS:d[2],SEED:'102',SAMPLES:'4',FOOD:'20',TIER:'5'})}
 const res=cp.spawnSync('timeout',['-k','10','360','nice','-n','10','node',...args],{env,encoding:'utf8',maxBuffer:3000000})
 const output=res.stdout||'', log=output+'\n'+(res.stderr||'')
 fs.writeFileSync(file+'.log',log,{mode:0o600})
 if(fingerprint()!==hash)throw Error('changed')
 const safe=t=>!/(token|secret|password|auth|cookie|bearer|credential|sk-|@|https?:|[A-Za-z0-9_=-]{32,})/i.test(t)
 const rows=log.split('\n').filter(l=>l.trim()&&safe(l)).map(l=>l.trim().slice(0,160))
 if(res.status!==0)return {state:'check',exit:res.status,detail:rows.slice(0,6)}
 if(m){
  const r=JSON.parse(fs.readFileSync(file+'.json','utf8'))
  return {state:'observed',sec:r.sec,valid:r.valid,field:r.log[2]?.sec,stop:r.log.at(-1).what,firstKill:r.log.find(l=>l.what.includes(' defeated.'))?.sec??null,combat:r.state.combat,skills:r.state.levels,kills:r.state.kills,deaths:r.deaths,food:r.state.food,gold:r.state.gold,purchases:r.bought.slice(0,5)}
 }
 if(d||job==='combat-styles'){
  const data=output.trim().split('\n').map(l=>JSON.parse(l))
  if(d&&(data.length!==4||data.some(x=>x.stall||x.food?.length!==5)))return {state:'check',detail:'invalid party sample'}
  return {state:'observed',rows:d?data.map(x=>[x.seed,x.win,x.living,x.stage,x.food.reduce((a,b)=>a+b,0),x.levels]):data.map(x=>[x.left,x.right,x.tests,x.wins,x.losses,x.draws,x.stalls])}
 }
 return {state:'passed',detail:rows.slice(0,4)}
}
if(require.main===module) console.log(JSON.stringify(run(...process.argv.slice(2))))
