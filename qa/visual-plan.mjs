// Data only until the Desk sends this program to the pinned host on manual Start.
export const visualJobs = [
  {id:'visual-hud', label:'Gameplay, HUD and skill book'}
]

export function visualProgram(jobId, runId, expectedGameHash, {css='',version} = {}) {
  if (jobId !== 'visual-hud' || !/^qa-\d{13}$/.test(runId) || !/^[a-f0-9]{64}$/.test(expectedGameHash))
    throw Error('Invalid visual review request')
  // Apply only a local style sheet to the disposable page. No HTML, URL or imports.
  if (typeof css !== 'string' || Buffer.byteLength(css) > 16384 ||
      /[<\\\0]|@import|\b(?:url|image-set|src)\s*\(/i.test(css.replace(/\/\*[\s\S]*?\*\//g,'')))
    throw Error('Unsupported visual review stylesheet')
  const input = JSON.stringify({job:jobId, runId, expectedGameHash, css, version})
  return ';(' + runVisual.toString() + ')(' + input + ').then(result=>console.log(JSON.stringify(result)),()=>console.log(JSON.stringify({job:"visual-hud",status:"incomplete",summary:"Visual host or cleanup failed.",evidence:{screens:[]},images:[]})))'
}

// The host wrapper verifies the source fingerprint before and after this operation.
async function runVisual({job,runId,expectedGameHash,css,version}) {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path')
  const {spawnSync} = require('node:child_process')
  const screens = [], images = []
  const evidence = {
    screens, candidate:!!css, mode:'Isolated Solo, Normal slot',
    scope:'Emulated Chromium only. Load runs from navigation to first observed world frame. Heap is browser JavaScript only. Frame spikes count rendered intervals above each threshold. Art views are a camera sequence, not a frame-rate benchmark.',
    source:expectedGameHash
  }
  const report = (status,summary) => ({job,status,summary,evidence,images})
  if (process.cwd() !== '/workspace/mep/v2' || os.hostname() !== 'e65e68413c84')
    return report('invalid','Wrong visual review host or working directory.')

  const devices = [
    {id:'desktop', width:1366, height:768, touch:false, hasTouch:false},
    {id:'narrow', width:896, height:640, touch:false, hasTouch:true},
    {id:'tablet', width:1180, height:820, touch:true, hasTouch:true,
      userAgent:'Mozilla/5.0 (iPad; CPU OS 17_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'},
    {id:'phone', width:844, height:390, touch:true, hasTouch:true,
      userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36'}
  ]
  let browser, stage, html, phase = 'prerequisites'
  try {
    const {chromium} = require('playwright-core')
    const executablePath = '/usr/bin/chromium'
    fs.accessSync(executablePath,fs.constants.X_OK)
    stage = fs.mkdtempSync(path.resolve('../graphics',runId+'-visual-'))
    const env = {PATH:process.env.PATH, HOME:stage, LANG:'C.UTF-8',
      RIFT_TEST_OUTPUT:stage,...(Number.isSafeInteger(version)?{RIFT_STAGE_VERSION:String(version)}:{}), RIFTMARCH_DATA:path.join(stage,'data')}
    const invoke = (script,timeout) => spawnSync(process.execPath,[script],
      {env,timeout,encoding:'utf8',maxBuffer:512*1024,killSignal:'SIGKILL'})
    phase = 'isolated build'
    if (invoke('build.mjs',90000).status !== 0) return report('invalid','Isolated Solo build did not finish.')
    const revision = fs.readFileSync(path.join(stage,'private-build.txt'),'utf8').trim()
    html = fs.readFileSync(path.join(stage,'Solo.html'),'utf8')
    if (!/^[a-f0-9-]{36}$/.test(revision) || !html.includes(revision) || !html.includes('<html lang="en" data-mode="solo">'))
      return report('invalid','Missing Solo marker or mismatched temporary build revision.')
    evidence.stageRevision = revision

    // Existing deterministic pose replay includes a legacy negative control.
    phase = 'shadow pose replay'
    const replay = invoke('shadow-pose-test.mjs',20000)
    const pose = replay.stdout?.match(/PASS (\d+) pose changes\. Stale skeleton frames (\d+) before, (\d+) after\./)
    evidence.shadowPose = pose && replay.status === 0
      ? {status:'pass',changes:+pose[1],legacyStale:+pose[2],stale:+pose[3]}
      : {status:/AssertionError/.test(replay.stderr||'')?'fail':'invalid'}

    phase = 'browser startup'
    browser = await chromium.launch({executablePath,headless:true,env,
      args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND']})
    evidence.chromium = browser.version()
    for (const device of devices) {
      const {id,width,height,touch,hasTouch,userAgent} = device
      const screen = {id,width,height,touch,hasTouch,issues:[],findings:[],errors:0,warnings:0,blocked:0}
      screens.push(screen)
      phase = 'isolated browser context'
      const context = await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch,userAgent,
        deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false,offline:true})
      try {
        await inspect(context,screen)
      } catch (error) {
        screen.incomplete = phase
        screen.timeout = error.name === 'TimeoutError'
      } finally {
        await context.close()
      }
      if (screen.blocked) return report('invalid','A blocked network request invalidated the isolated run.')
      if (screen.errors) screen.issues.push('browser-error')
      // Stop early if the browser cannot load the first scene.
      if (!screen.scene && screen.incomplete) break
    }
    if (images.length !== devices.length*2+4 || screens.some(s=>s.incomplete) || evidence.shadowPose.status === 'invalid')
      return report('incomplete','Missing a gameplay view, interaction or shadow replay. See the recorded stage.')
    if (screens.some(s=>JSON.stringify(s.scene)!==JSON.stringify(screens[0].scene)))
      return report('invalid','The camera or player position differed between captures.')
    const affected = screens.filter(s=>s.issues.length).map(s=>s.id)
    if (affected.length || evidence.shadowPose.status === 'fail')
      return report('fail','Review '+[...affected,...(evidence.shadowPose.status==='fail'?['shadow pose']:[])].join(', ')+'.')
    return report('pass','Four Solo views passed the measured layout, interaction and pose checks. Art review remains separate.')
  } catch {
    return report('incomplete','Stopped during '+phase+'.')
  } finally {
    await browser?.close().catch(()=>{})
    if (stage) fs.rmSync(stage,{recursive:true,force:true})
  }

  async function inspect(context,s) {
    // Use the real Solo bundle as in field-interface-test.mjs. No HTTP server,
    // persistent profile, live endpoint or request to an existing realm.
    const page = await context.newPage()
    const url = 'https://fixture.invalid/play?profile=normal'
    page.setDefaultTimeout(15000)
    page.on('pageerror',()=>s.errors++)
    page.on('console',message=>{
      if (message.type()==='error') s.errors++
      if (message.type()==='warning') s.warnings++
    })
    await context.route('**/*',route=>{
      const request = route.request()
      if (request.isNavigationRequest() && request.url().split('#')[0]===url && request.method()==='GET')
        return route.fulfill({contentType:'text/html',body:html})
      s.blocked++
      return route.abort()
    })
    await context.routeWebSocket('**/*',socket=>{s.blocked++;return socket.close()})
    phase = 'Solo first frame'
    await page.goto(url+'#test',{waitUntil:'domcontentloaded',timeout:75000})
    const ready = await page.waitForFunction(()=>window.testGame?.view?.renderer.info.render.calls>0 &&
      !window.realmStartStage && Math.ceil(performance.now()),
      null,{timeout:90000})
    const isolated = await page.evaluate(()=>{
      const {game,view}=window.testGame
      if (game.online || game.testImmortal || document.documentElement.dataset.mode!=='solo') return false
      view.resetCamera()
      if (view.quality!=='low') view.setQuality('low')
      return true
    })
    if (!isolated) throw Error('Wrong mode')
    if (css) await page.addStyleTag({content:css})
    const activate = async selector=>{
      const item=page.locator(selector)
      if (s.touch) await item.tap()
      else await item.click()
    }
    const inventory = s.touch?'#touch-layout [aria-label="inventory"]':'#menus [data-tip="Bag"]'
    const skills = s.touch?'#touch-layout [aria-label="skills"]':'#menus [data-tip="Skills"]'
    phase = 'HUD and camera'
    // Keep the initial HUD in view on all devices. Folded layouts are checked
    // with their panel open separately, so the narrow desktop retains its HUD.
    await page.evaluate(async()=>{await document.fonts.ready})
    Object.assign(s,await page.evaluate(measureHUD,s.touch))
    s.render.loadMs=await ready.jsonValue()
    phase = 'gameplay capture'
    async function capture(label){
      for (const quality of [82,62,42]) {
        const data=await page.screenshot({type:'jpeg',quality,timeout:36000,scale:'css',fullPage:false})
        if (data.length<=450000) {
          images.push({label,base64:data.toString('base64')})
          return
        }
      }
      throw Error('Image exceeds the private evidence size limit.')
    }
    await capture(s.id)
    if (s.id==='desktop') {
      phase = 'desktop resize'
      await page.setViewportSize({width:854,height:530})
      s.resize={id:'desktop-854x530',...await page.evaluate(measureHUD,false)}
      if (s.resize.width!==854 || s.resize.height!==530) throw Error('Viewport mismatch')
      await capture(s.resize.id)
      for (const issue of s.resize.issues) s.issues.push('resize-'+issue)
      await page.setViewportSize({width:s.width,height:s.height})
    }
    phase = 'inventory access'
    if (await page.evaluate(()=>testGame.panels.folded || testGame.panels.tab!=='inventory')) await activate(inventory)
    await page.locator('#field-dock .field-pack').waitFor()
    s.pack=await page.evaluate(()=>{
      const slots=[...document.querySelectorAll('#field-dock .field-pack>*')]
      const misses=slots.filter(el=>{
        const r=el.getBoundingClientRect()
        return !r.width || !r.height || !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      })
      return {slots:slots.length,misses:misses.length,firstMiss:misses.length?slots.indexOf(misses[0])+1:null}
    })
    if (s.pack.slots!==35 || s.pack.misses) s.issues.push('inventory-access')
    if (s.pack.firstMiss) s.findings.unshift({kind:'occluded',selector:'.field-pack > :nth-child('+s.pack.firstMiss+')',rect:[]})
    phase = 'Mining skill book'
    await activate(skills)
    await activate('.skill-matrix button[data-value="mine"]')
    await page.locator('dialog.skill-volume[open]').waitFor()
    const {findings,...book}=await page.evaluate(measureBook)
    s.book=book
    await capture(s.id+'-book')
    s.findings=[...findings,...s.findings].slice(0,24)
    if (book.buttons!==3 || book.bad || book.wrap || book.overflow) s.issues.push('filter-layout')
    phase = 'Mining filters'
    const counts = () => page.evaluate(()=>{
      const rows=[...document.querySelectorAll('.skill-right li')].filter(el=>el.getClientRects().length)
      const pressed=document.querySelector('.skill-filters [aria-pressed="true"]')
      return {total:rows.length,matching:rows.filter(el=>el.classList.contains(pressed?.dataset.show)).length,
        available:pressed?.dataset.show==='available',locked:pressed?.dataset.show==='locked',all:pressed?.dataset.show==='all'}
    })
    const all=await counts()
    await activate('.skill-filters [data-show=available]')
    const available=await counts()
    await activate('.skill-filters [data-show=locked]')
    const locked=await counts()
    const search=page.getByRole('searchbox',{name:'Search requirements'})
    await search.fill('no-matching-mineral-073')
    const empty=await counts()
    await activate('dialog.skill-volume [data-reset]')
    const reset=await counts()
    Object.assign(book,{all:all.total,available:available.total,locked:locked.total,reset:reset.total,
      filtersOK:all.all && available.available && locked.locked && reset.all && available.total>0 && locked.total>0 &&
        available.total+locked.total===all.total && available.total===available.matching && locked.total===locked.matching &&
        !empty.total && reset.total===all.total && await search.inputValue()===''})
    if (!book.filtersOK) s.issues.push('filter-results')
    phase = 'skill book dismissal'
    if (s.touch) await activate('dialog.skill-volume [data-close]')
    else await page.keyboard.press('Escape')
    await page.locator('dialog.skill-volume').waitFor({state:'hidden'})
    if (s.id==='desktop') {
      phase = 'desktop art sequence'
      // Keep the original spawn, HUD and character. Sweep the camera down to player height.
      await activate(inventory)
      s.art=[]
      for (const [label,yaw,pitch,zoom] of [
        ['art-overhead',0,1.34,.84],['art-elevated',.65,.83,1],['art-player',1.3,.25,1.35]
      ]) {
        const frame=await page.evaluate(({yaw,pitch,zoom})=>{
          const {view:v}=window.testGame
          if (v.quality!=='medium') v.setQuality('medium')
          v.yaw=yaw;v.pitch=pitch;v.setZoom(zoom)
          return v.renderer.info.render.frame
        },{yaw,pitch,zoom})
        await page.waitForFunction(previous=>testGame.view.renderer.info.render.frame>=previous+2,frame)
        const sample=await page.evaluate(()=>{
          const {view:v,game:g}=window.testGame, r=v.renderer
          return {x:g.hero.x,z:g.hero.z,yaw:v.yaw,pitch:v.pitch,zoom:v.zoom,frame:r.info.render.frame,
            timeMs:Math.round(performance.now()),quality:v.quality,shadows:r.shadowMap.enabled,
            triangles:r.info.render.triangles,glError:r.getContext().getError()}
        })
        s.art.push({label,...sample})
        if (sample.glError || !sample.triangles) s.issues.push(label+'-render')
        await capture(label)
      }
    }
  }

  // These two functions execute inside the disposable browser. Only known
  // selectors, counts and geometry leave it. Do not forward DOM or log text.
  async function measureHUD(touch) {
    const {view,game}=window.testGame, renderer=view.renderer
    const times=[]
    let frame=renderer.info.render.frame
    const start=performance.now()
    for (let i=0;i<96 && times.length<25 && performance.now()-start<4500;i++) {
      const now=await new Promise(resolve=>requestAnimationFrame(resolve))
      if (renderer.info.render.frame!==frame) { times.push(now);frame=renderer.info.render.frame }
    }
    const intervals=times.slice(1).map((t,i)=>Math.round(t-times[i])).sort((a,b)=>a-b)
    const gl=renderer.getContext(), info=renderer.info.render
    const round=n=>Math.round(n*1000)/1000
    const canvas=renderer.domElement.getBoundingClientRect()
    const scene={x:round(game.hero.x),z:round(game.hero.z),yaw:round(view.yaw),pitch:round(view.pitch),zoom:round(view.zoom)}
    const render={software:!!view.software,quality:view.quality,shadows:renderer.shadowMap.enabled,
      calls:info.calls,triangles:info.triangles,glError:gl.getError(),lost:gl.isContextLost(),
      canvas:[canvas.width,canvas.height].map(Math.round),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      heapMiB:performance.memory?.usedJSHeapSize ? round(performance.memory.usedJSHeapSize/1048576) : null,
      samples:intervals.length,medianFrameMs:intervals[Math.floor(intervals.length/2)]??null,
      p95FrameMs:intervals[Math.ceil(intervals.length*.95)-1]??null,maxFrameMs:intervals.at(-1)??null,
      over50Ms:intervals.filter(n=>n>50).length,over100Ms:intervals.filter(n=>n>100).length}
    const issues=[],findings=[]
    const counts={controls:0,clipped:0,occluded:0,smallTargets:0,unnamed:0,overlaps:0,missing:0}
    const visible=el=>el?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) && el.getBoundingClientRect().width>0
    const root=document.documentElement
    const modeOK=root.classList.contains('touch-play')===touch && root.classList.contains('mobile-device')===touch &&
      Boolean(visible(document.querySelector('.tl-right')))===touch
    if (!modeOK) issues.push('device-mode')
    if (!canvas.width || !canvas.height || !render.calls || !render.triangles || render.glError || render.lost || !intervals.length)
      issues.push('world-render')
    const record=(kind,selector,r)=>{
      counts[kind]++
      if (findings.length<24) findings.push({selector,kind,rect:r?[r.x,r.y,r.width,r.height].map(Math.round):[]})
    }
    const selectors=touch ? ['.tl-left button','.tl-right button','.tl-quick button','.tl-vitals button']
      : ['#menus .menuBtn','#belt .hudSlot','#run','#utilities button','.pack-nav button']
    const required=touch ? ['.tl-right [aria-label="skills"]','.tl-right [aria-label="inventory"]',
      '.tl-left [aria-label="melee"]','.tl-vitals [aria-label^="Health "]','.tl-quick [aria-label="Eat"]']
      : ['#menus [data-tip="Skills"]','#menus [data-tip="Bag"]','#belt .hudSlot','#run']
    for (const selector of ['#miniMap',...required]) {
      if (!visible(document.querySelector(selector))) record('missing',selector)
    }
    const rects=[]
    for (const selector of selectors) for (const el of document.querySelectorAll(selector)) {
      if (!visible(el)) continue
      const r=el.getBoundingClientRect()
      const sel=selector==='#run'?selector:selector+':nth-child('+([...el.parentElement.children].indexOf(el)+1)+')'
      counts.controls++
      if (r.x< -1 || r.y< -1 || r.right>innerWidth+1 || r.bottom>innerHeight+1) record('clipped',sel,r)
      else if (!el.disabled && !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) record('occluded',sel,r)
      if (!(el.getAttribute('aria-label')?.trim() || el.innerText.trim() || el.title || el.getAttribute('aria-labelledby')))
        record('unnamed',sel,r)
      if (r.width<24 || r.height<24) record('smallTargets',sel,r)
      if (rects.some(b=>Math.min(b.right,r.right)-Math.max(b.left,r.left)>2 &&
        Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>2)) record('overlaps',sel,r)
      rects.push(r)
    }
    for (const key of ['clipped','occluded','missing','unnamed','overlaps']) if (counts[key]) issues.push(key)
    return {...counts,width:innerWidth,height:innerHeight,scene,render,modeOK,issues,findings}
  }

  function measureBook() {
    const findings=[]
    const entries=[...document.querySelectorAll('dialog[open] .skill-filters button')]
    const note=(kind,selector,r)=>findings.push({kind,selector,rect:[r.x,r.y,r.width,r.height].map(Math.round)})
    let wrap=0,bad=0,overflow=0
    for (const el of entries) {
      const range=document.createRange(), r=el.getBoundingClientRect()
      const selector='.skill-filters button:nth-child('+([...el.parentElement.children].indexOf(el)+1)+')'
      range.selectNodeContents(el)
      if (range.getClientRects().length>1) {wrap++;note('wrap',selector,r)}
      if (r.width<20 || r.height<24 || r.x<0 || r.y<0 || r.right>innerWidth || r.bottom>innerHeight ||
        el.scrollWidth>el.clientWidth+1 || !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) {
        bad++;note('bad',selector,r)
      }
    }
    for (const selector of ['.skill-volume','.skill-tools','.skill-filters','.skill-right','.skill-toolbar']) {
      const el=document.querySelector(selector)
      if (el && el.scrollWidth>el.clientWidth+1) {overflow++;note('overflow',selector,el.getBoundingClientRect())}
    }
    return {buttons:entries.length,wrap,bad,overflow,findings}
  }
}
