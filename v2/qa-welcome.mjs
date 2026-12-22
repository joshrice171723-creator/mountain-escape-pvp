import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'rift-test-'))
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43821',RIFTMARCH_PUBLIC_ORIGIN:''},stdio:['ignore','pipe','inherit']})
let b
try{
 await once(child.stdout,'data')
 b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 const p=await b.newPage({viewport:{width:1200,height:720}})
 await p.goto('http://127.0.0.1:43821/welcome',{waitUntil:'networkidle'})
 await p.screenshot({path:'../portal.png',fullPage:true})
 await p.click('a[href="/welcome#armory"]')
 await p.click('#tiers button:first-child')
 assert.equal(await p.textContent('#setName'),'Dragonsteel')
 await p.click('nav .primary')
 await p.waitForFunction(()=>!document.querySelector('#submitBtn').disabled)
 await p.click('#register')
 await p.fill('#username','TrialPlayer')
 await p.fill('#password','test-1234')
 await p.click('#submitBtn')
 await p.waitForSelector('#logout')
 await p.reload()
 await p.waitForSelector('#logout')
 await p.click('#logout')
 await p.waitForSelector('#username')
 await p.setViewportSize({width:390,height:844})
 await p.screenshot({path:'../small.png'})
 await p.fill('#username','trialplayer')
 await p.fill('#password','test-1234')
 await p.click('#submitBtn')
 await p.waitForSelector('#logout')
 assert.equal(await p.textContent('#who'),'TrialPlayer')
 for(const path of ['/guide','/arena','/play'])assert.equal((await p.request.get('http://127.0.0.1:43821'+path)).status(),200)
 console.log('PASS')
}finally{await b?.close();child.kill();await once(child,'exit');rmSync(dir,{recursive:true,force:true})}
