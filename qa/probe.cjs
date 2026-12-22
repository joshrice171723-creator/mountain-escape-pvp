// QA operations use a fixed allowlist on the pinned game host. Never include a credential.
const fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto')
const qaStage='../graphics/stage-v93-combat'
const allowed=['combat-styles','mastery-progression','prayer','pvp-death','dungeon-combat-gates','forge-book','solo-woodland','gear-transfer','market','adventure-characters','gear-storage']
const fingerprint=(root='.')=>{
 const h=crypto.createHash('sha256')
 const sources=dir=>fs.readdirSync(root+'/'+dir,{withFileTypes:true}).filter(f=>f.isFile()&&/\.(?:[cm]?js|css|html|json)$/.test(f.name)).map(f=>dir+f.name)
 const files=[...sources(''),...sources('ashen-hall/'),'../game-lab/astra/drive.mjs'].sort()
 for(const f of files){h.update(f+'\0');h.update(fs.readFileSync(root+'/'+f))}
 return h.digest('hex')
}
function run(id,job,expected){
 if(!/^qa-\d{13}$/.test(id)||process.cwd()!='/workspace/mep/v2'||require('node:os').hostname()!=='e65e68413c84')throw Error('host')
 const hash=fingerprint()
 if(job==='identify')return {hash,node:process.version}
 if(hash!==expected)throw Error('changed')
 const m=job.match(/^hunt-(solo|realm)-(balanced|accurate|range|mage|switch)-(1974|3167|5821)$/)
 if(!allowed.includes(job)&&!m)throw Error('unknown')
 const root='../game-lab/agent/'+id
 fs.mkdirSync(root,{recursive:true,mode:0o700})
 const file=root+'/'+job
 const env={PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8',MAX_SPEED:'100',POLICY:'ammo',RIFTMARCH_DATA:require('node:path').resolve(file+'-data')}
 let args=[job+'-test.mjs']
 if(m)args=['../game-lab/astra/drive.mjs',m[1],m[2],m[3],'6',file+'.json']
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
 if(job==='combat-styles'){
  const data=output.trim().split('\n').filter(Boolean).map(l=>JSON.parse(l))
  return {state:'observed',rows:data.map(x=>[x.left,x.right,x.tests,x.wins,x.losses,x.draws,x.stalls])}
 }
 return {state:'passed',detail:rows.slice(0,4)}
}
if(require.main===module) throw Error('Use the QA Desk to authorize a run.')
module.exports={fingerprint,allowed,qaStage}
