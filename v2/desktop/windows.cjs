// Private Windows client. Only packaged game files are served, on loopback.
const {app,BrowserWindow,Menu,dialog,session}=require('electron')
const {fork}=require('node:child_process')
const {readFileSync,mkdirSync}=require('node:fs')
const path=require('node:path')
const title='Mountain Escape PvP'
// A second private test player has a separate browser profile and save vault.
const peer=process.argv.includes('--player-two')
const port=peer?43192:43190
const origin='http://127.0.0.1:'+port
const base=path.join(process.env.LOCALAPPDATA,title)
const home=path.join(base,peer?'Second player':'Windows')
const root=path.join(process.resourcesPath,'game')
const stage=path.join(root,'stage')
const revision=readFileSync(path.join(stage,'private-build.txt'),'utf8').trim()
const profile=path.join(home,'Player')
mkdirSync(profile,{recursive:true})
app.setPath('userData',profile)
app.setAppUserModelId(peer?'MountainEscapePvP.Second':'MountainEscapePvP.Windows')
app.enableSandbox()
let win,host,closing=false,failed=false
function fail(message){
  if(failed||closing)return
  failed=true
  dialog.showErrorBox(title,message)
  app.quit()
}
function stop(){
  if(closing)return
  closing=true
  if(host?.connected)host.send('save-and-stop',e=>{if(e&&host?.connected)host.disconnect()})
  else if(!host)app.quit()
}
function start(){
  Menu.setApplicationMenu(null)
  const ses=session.defaultSession
  ses.setPermissionRequestHandler((_w,_p,respond)=>respond(false))
  ses.setPermissionCheckHandler(()=>false)
  ses.on('will-download',e=>e.preventDefault())
  const allowed=url=>{
    try{
      const u=new URL(url)
      return u.origin===origin&&['/adventure','/adventure/play'].includes(u.pathname)
    }catch{return false}
  }
  ses.webRequest.onBeforeRequest(({url},reply)=>{
    const u=new URL(url)
    reply({cancel:!(u.origin===origin||['data:','blob:','about:'].includes(u.protocol)||
      (u.protocol==='ws:'&&u.host==='127.0.0.1:'+port))})
  })
  const env={...process.env}
  for(const key of Object.keys(env))if(/^(?:RIFT(?:MARCH)?_|NODE_|ELECTRON_)/i.test(key))delete env[key]
  // The lobby key never enters the renderer or the distributed files.
  if(!env.MEP_DIRECTORY_URL)env.MEP_LOCAL_ROOM=path.join(base,'Directory')
  Object.assign(env,{RIFTMARCH_DATA:path.join(home,'Realm'),RIFTMARCH_PORT:String(port),
    RIFTMARCH_ADVENTURE:'on',RIFTMARCH_DEMO_SHOP:'off',RIFT_TEST_OUTPUT:stage})
  host=fork(path.join(root,'server.mjs'),[],{cwd:root,execPath:path.join(root,'node.exe'),
    execArgv:[],env,windowsHide:true,stdio:['ignore','ignore','ignore','ipc']})
  const timeout=setTimeout(()=>fail('The local world did not start. Close the game and try again.'),45000)
  host.once('error',()=>{host=null;clearTimeout(timeout);fail('Could not start the local game. Check the installed game files.')})
  host.once('exit',code=>{
    host=null
    clearTimeout(timeout)
    if(!closing)fail('The local world closed. Check that no other app is using port '+port+'.')
    else{
      if(code!==0)dialog.showErrorBox(title,'The world closed before it could confirm the save.')
      app.quit()
    }
  })
  host.once('message',async info=>{
    clearTimeout(timeout)
    if(closing)return
    if(info?.port!==port||info.ready!==revision)return fail('The game files are from different versions.')
    try{
      win=new BrowserWindow({title:peer?title+' · Player 2':title,
        icon:path.join(__dirname,'shield.png'),width:1360,height:850,minWidth:760,minHeight:480,
        backgroundColor:'#1e1511',show:false,autoHideMenuBar:true,
        webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,
          devTools:false,webviewTag:false,spellcheck:false}})
      const wc=win.webContents
      wc.setWindowOpenHandler(()=>({action:'deny'}))
      for(const event of ['will-navigate','will-redirect'])wc.on(event,(e,url)=>{if(!allowed(url))e.preventDefault()})
      wc.on('before-input-event',(_,key)=>{
        if(key.type==='keyDown'&&!key.isAutoRepeat&&(key.key==='F11'||(key.alt&&key.key==='Enter')))
          win.setFullScreen(!win.isFullScreen())
      })
      wc.on('render-process-gone',()=>fail('The game window stopped. Reopen the game to resume.'))
      win.on('page-title-updated',e=>e.preventDefault())
      win.on('closed',()=>{win=null;app.quit()})
      win.once('ready-to-show',()=>{
        if(process.platform==='win32'){
          try{
            const preference=JSON.parse(readFileSync(path.join(home,'display.json'),'utf8'))
            if(preference.maximized)win.maximize()
            if(preference.fullScreen)win.setFullScreen(true)
          }catch{}
        }
        win?.show()
      })
      win.on('close',()=>{
        try{
          const preference={fullScreen:win.isFullScreen(),maximized:win.isMaximized()}
          require('node:fs').writeFileSync(path.join(home,'display.json'),JSON.stringify(preference))
        }catch{}
      })
      await win.loadURL(origin+'/adventure')
    }catch{fail('The local game window could not open. Check the installed game files.')}
  })
}
if(!app.requestSingleInstanceLock())app.quit()
else{
  app.on('second-instance',()=>{if(win?.isMinimized())win.restore();win?.show();win?.focus()})
  app.on('before-quit',e=>{
    if(!host)return
    e.preventDefault()
    if(closing)return
    session.defaultSession.cookies.flushStore().catch(()=>{}).finally(stop)
  })
  app.whenReady().then(start).catch(()=>fail('Could not open the game. Check your local storage.'))
}
