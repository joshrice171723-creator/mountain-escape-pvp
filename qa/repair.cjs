// Runs only on the pinned host, once per explicit action.
const assert=require('node:assert/strict')
const pageDir='../outputs/', css='skill-book.css'
const fix='\n/* Preserve skill filter words on compact screens. */\n@media (max-width: 960px) { .skill-tools { flex-wrap: wrap } .skill-filters { flex: none; flex-wrap: wrap } .skill-filters button { white-space: nowrap; overflow-wrap: normal } }\n'
const sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const marker=()=>fs.readFileSync(pageDir+'private-build.txt','utf8').trim()
const release=()=>Number(fs.readFileSync(pageDir+'Riftmarch.html','utf8').match(/<!-- private-release: (\d+) -->\s*$/)?.[1])
async function measure(candidate){
 const input=fs.readFileSync('skill-book-test.mjs','utf8').split(' for(const width of [1280,390])')[0]
 assert(input.endsWith('\n')&&input.includes("await page.setContent(")&&!input.includes('const result=await page.evaluate'))
 const prog=input+'\n'+(candidate?'await page.addStyleTag({content:'+JSON.stringify(fix)+'})':'')+`
 const rows=[]
 for(const [width,height] of [[844,390],[390,800],[1280,800]]){
 await page.setViewportSize({width,height})
 await page.evaluate(()=>window.skillsPanel.open('skills'))
 await page.locator('.skill-matrix [data-value=mine]').click()
 rows.push(await page.evaluate(()=>{
 const list=[...document.querySelectorAll('dialog[open] .skill-filters button')]
 const wrap=list.filter(b=>{const r=document.createRange();r.selectNodeContents(b);return r.getClientRects().length>1}).length
 const bad=list.filter(b=>{const r=b.getBoundingClientRect();return r.width<20||r.height<24||r.x<0||r.right>innerWidth||r.bottom>innerHeight||b.scrollWidth>b.clientWidth+1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}).length
 return {width:innerWidth,height:innerHeight,buttons:list.length,wrap,bad}
 }))
 if(width===844)rows.at(-1).photo=(await page.screenshot({type:'jpeg',quality:78})).toString('base64')
 await page.locator('dialog[open] [data-return]').click()
 }
 console.log(JSON.stringify(rows))
 }finally{await browser.close()}
 `
 return JSON.parse(cp.execFileSync('node',['--input-type=module','-'],{input:prog,encoding:'utf8',timeout:95000}).trim())
}
async function processFix(id,op,hash,rev){
 const info=run(id,'identify')
 const old=fs.readFileSync(css,'utf8')
 if(op==='baseline')return {...info,rev:marker(),version:release(),css:sha(old)}
 const check=()=>{assert.equal(fingerprint(),hash);assert.equal(marker(),rev);assert.equal(fs.readFileSync(css,'utf8'),old)}
 check()
 const before=await measure(false)
 if(!before.some(r=>r.wrap>0))return {state:'observed',before}
 const after=await measure(true)
 const valid=before.length===3&&after.length===3&&after.every(r=>r.buttons===3&&!r.bad&&!r.wrap)&&!old.includes(fix)
 const proof={before,after}
 if(op==='inspect'||!valid)return {state:valid?'verified':'check',proof}
 assert.equal(op,'publish')
 const path=require('node:path'),out=path.resolve('../graphics',id),lock='../game-lab/agent-promoting'
 fs.mkdirSync(lock)
 let wrote=false,started=false
 try{
  check()
  const v=release();assert(Number.isInteger(v))
  const next=old+fix
  fs.mkdirSync(out)
  fs.writeFileSync(out+'/original.css',old)
  fs.writeFileSync(css+'.pending',next,{flag:'wx'})
  check();fs.renameSync(css+'.pending',css);wrote=true
  const updated=fingerprint()
  const exec=(args,env=process.env)=>cp.execFileSync('node',args,{timeout:150000,env,encoding:'utf8'})
  exec(['skill-book-test.mjs'])
  exec(['build.mjs'],{...process.env,RIFT_TEST_OUTPUT:out})
  assert.equal(fingerprint(),updated);assert.equal(marker(),rev)
  assert.equal(fs.readFileSync(css,'utf8'),next)
  assert(fs.readFileSync(out+'/Solo.html','utf8').includes('private-release: '+(v+1)+' -->'))
  started=true
  exec(['promote-private.mjs',out])
  const revision=marker()
  assert.equal(release(),v+1)
  for(let i=0;i<12;i++){
   try{
    const r=await fetch('http://127.0.0.1:43160/private-build',{signal:AbortSignal.timeout(2200)})
    if((await r.json()).revision!==revision)throw Error()
    const p=await fetch('http://127.0.0.1:43160/play',{signal:AbortSignal.timeout(5000)})
    if(p.ok&&/no-store/i.test(p.headers.get('cache-control')||'')&&(await p.text()).includes(revision)){
     const entry=new Date().toISOString()+' | QA '+id+' | Owner approved skill-book.css. Private V.'+(v+1)+' '+revision+' verified on /play and /private-build.\n'
     fs.appendFileSync('CHANGELOG.md',entry)
     return {version:v+1,revision,entry,sourceHash:sha(next)}
    }
   }catch{}
   await new Promise(r=>setTimeout(r,2000))
  }
  throw Error('Unconfirmed deployment')
 }finally{
  if(wrote&&!started&&fs.readFileSync(css,'utf8')===old+fix)fs.writeFileSync(css,old)
  fs.rmdirSync(lock)
 }
}
