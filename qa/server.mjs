import fs from 'node:fs'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFileSync,spawn} from 'node:child_process'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
delete process.env.OPENAI_API_KEY
const host='127.0.0.1',port=48761,origin='http://'+host+':'+port,token=randomUUID()
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''),json=f=>JSON.parse(read(f))
fs.mkdirSync('local',{recursive:true})
const base={charges:json('history/charges.json'),party:json('history/blackpine.json'),systems:json('history/systems.json'),extra:Object.fromEntries(fs.readdirSync('history').filter(f=>/\.md$|^(trials|followup|mechanics)\.json$/.test(f)).map(f=>[f,f.endsWith('json')?json('history/'+f):read('history/'+f)]))}
function state(){
 const ledger=fs.existsSync('ledger.jsonl')?[...new Map(read('ledger.jsonl').trim().split('\n').filter(Boolean).map(s=>{const x=JSON.parse(s);return [x.id,x]})).values()]:[]
 const held=ledger.filter(v=>['reserved','hold'].includes(v.state)).reduce((s,v)=>s+v.cost/1e7,0)
 const remaining=5-.259306-ledger.reduce((s,v)=>s+v.cost/1e7,0)
 const runs=fs.readdirSync('local').filter(f=>/^qa-\d{13}\.json$/.test(f)).sort().reverse().map(f=>json('local/'+f))
 const commit=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8',windowsHide:true}).trim()
 return {...base,token,ledger,held,remaining,paused:json(fs.existsSync('local/settings.json')?'local/settings.json':'settings.json').paused!==false,runs,commit}
}
let working=false
createServer(async(req,res)=>{
 const end=(s,code=200,type='text/plain')=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"});res.end(s)}
 try{
 if(req.headers.host!==host+':'+port)return end('Local access only',403)
 const u=req.url
 if(req.method==='GET'){
 if(u==='/state')return end(JSON.stringify(state()),200,'application/json')
 if(u==='/'||u==='/dash.js')return end(read(u==='/'?'index.html':'dash.js'),200,u==='/'?'text/html':'text/javascript')
 if(/^\/history\/v92-[a-z-]+\.jpg$/.test(u))return end(fs.readFileSync(u.slice(1)),200,'image/jpeg')
 }
 if(u!=='/decision'||req.method!=='POST')return end('Not found',404)
 if(req.headers.origin!==origin||req.headers['x-review']!==token)return end('Forbidden',403)
 let input='';for await(const c of req){input+=c;if(input.length>500)return end('Too large',413)}
 const {id,digest,action}=JSON.parse(input),s=state()
 if(s.paused||working||!['approve','reject'].includes(action)||!/^qa-\d{13}$/.test(id)||!s.runs.some(r=>r.id===id&&r.status==='Awaiting approval'&&r.proposal?.digest===digest))return end('Paused, stale or unavailable',409)
 working=true
 const child=spawn(process.execPath,['agent.mjs',action,id,digest],{windowsHide:true,stdio:'ignore'})
 child.on('close',code=>{working=false;end(code?'Stopped. Check the release record.':action==='approve'?'Published and verified.':'Rejected.',code?409:200)})
 }catch{end('Cannot read or change this record',500)}
}).listen(port,host,()=>console.log(origin))
