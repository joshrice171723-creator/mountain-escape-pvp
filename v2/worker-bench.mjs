import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {terrainWorkerDefine} from './terrain-worker-build.mjs'

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:[]})
try{
  const define=await terrainWorkerDefine()
  const results=[]
  for(const mode of ['before','after','blocked']){
    const page=await browser.newPage()
    page.on('pageerror',e=>console.error(e.message))
    const entry=mode==='before'?'pilot-ground-before':'pilot-ground'
    const bundle=await build({entryPoints:[entry+'.js'],bundle:true,write:false,minify:true,
      format:'iife',globalName:'ground',define:mode==='before'?{}:define})
    await page.addScriptTag({content:bundle.outputFiles[0].text})
    const result=await page.evaluate(async mode=>{
      let transferred=0
      window.Worker=class extends Worker{
        constructor(url){
          if(mode==='blocked')throw Error('Worker unavailable')
          super(url)
          this.addEventListener('message',event=>{transferred=event.data.positions?.byteLength||0})
        }
      }
      const now=()=>performance.now(),start=now()
      await ground.prepareTerrain()
      const ready=now(),{positions,indices}=ground.pilotMesh(),end=now()
      function hash(a){
        let value=2166136261
        for(const x of new Uint32Array(a.buffer))value=Math.imul(value^x,16777619)
        return value>>>0
      }
      return {mode,prepareMs:ready-start,meshMs:end-ready,totalMs:end-start,transferred,
        signature:[positions.length,indices.length,hash(positions),hash(indices),ground.pilotGround(-161,-282)]}
    },mode)
    console.log(JSON.stringify(result))
    results.push(result)
    await page.close()
  }
  for(const r of results.slice(1))assert.deepEqual(r.signature,results[0].signature)
  assert.ok(results[1].transferred>0)
  assert.equal(results[2].transferred,0)
}finally{await browser.close()}
