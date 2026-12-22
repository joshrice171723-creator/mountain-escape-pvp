// Local snapshots only. Walk actual files, never follow a path from a manifest.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {closeSync,constants,copyFileSync,lstatSync,mkdirSync,mkdtempSync,mkdtempDisposableSync,openSync,
  readFileSync,readSync,readdirSync,realpathSync,renameSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {isAbsolute,join,normalize,relative,resolve,sep} from 'node:path'
import {createInterface} from 'node:readline/promises'
import {DatabaseSync} from 'node:sqlite'

const check=(ok,message)=>{if(!ok)throw Error(message)}
const busy='Close both game windows and consoles. Wait for game Edge processes to exit. Then try again.'
const invalid='This backup is incomplete or has changed. Choose another snapshot.'
const windows=process.platform==='win32'

export async function recovery(local,ask,mode=''){
  check(['','--windows','--second-player'].includes(mode),'Invalid recovery mode.')
  const packaged=mode!==''
  const second=mode==='--second-player'
  const profileName=packaged?(second?'Second player':'Windows'):'Private'
  const port=packaged?(second?43192:43190):43188
  const running=packaged?'Close both Mountain Escape PvP windows and wait for the game to exit.':busy

function directory(path,create=false){
  if(create&&!lstatSync(path,{throwIfNoEntry:false}))mkdirSync(path)
  const st=lstatSync(path)
  check(st.isDirectory()&&!st.isSymbolicLink()&&relative(realpathSync.native(path),path)==='',
    'Recovery requires a regular local game folder without links.')
  return path
}
function idle(){
  if(!windows)return
  // Electron may still own profile files after its host port closes.
  const exe=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const query=packaged?"Name='Mountain Escape PvP.exe'":'Name=\'msedge.exe\' AND CommandLine LIKE \'%--user-data-dir=%Mountain Escape PvP%Private%Browser%\''
  try{
    execFileSync(exe,['-NoProfile','-NonInteractive','-Command',
      'if (Get-CimInstance Win32_Process -Filter "'+query+'" -ErrorAction Stop) { exit 1 }'],
      {windowsHide:true,stdio:'ignore',timeout:12000})
  }catch{throw Error(running+' Windows must allow the local process check.')}
}

// Digest every relative name, folder and file. Do not expose profile contents in reports.
function snapshot(root,copyTo){
  directory(root)
  const digest=createHash('sha256')
  const chunk=Buffer.alloc(256*1024)
  let size=0
  function visit(relative){
    const from=join(root,relative)
    const to=copyTo&&join(copyTo,relative)
    const st=lstatSync(from)
    check(!st.isSymbolicLink()&&(st.isDirectory()||st.isFile()),'A linked or unsupported save entry was found.')
    if(packaged){
      check(!st.isFile()||st.nlink===1,'A hard-linked save file was found.')
      check(resolve(from).toLowerCase()===realpathSync.native(from).toLowerCase(),'A redirected save entry was found.')
    }
    const type=st.isDirectory()?'folder':'file'
    digest.update(JSON.stringify([type,relative,st.isFile()?st.size:0])+'\n')
    if(st.isDirectory()){
      if(to)mkdirSync(to)
      for(const name of readdirSync(from).sort()){
        check(!/[<>:"|?*\\\x00-\x1F]|[ .]$/.test(name),'Invalid save filename.')
        if(!relative)check((packaged?['Realm','Player','display.json']:['Realm','Browser','Browser2']).includes(name),'Unexpected item in the '+profileName+' folder.')
        visit(join(relative,name))
      }
    }else{
      const fd=openSync(from,'r')
      try{
        let n
        while((n=readSync(fd,chunk,0,chunk.length,null))>0){
          digest.update(chunk.subarray(0,n))
          size+=n
        }
      }finally{closeSync(fd)}
      if(to)copyFileSync(from,to,constants.COPYFILE_EXCL)
    }
  }
  visit('')
  return {hash:digest.digest('hex'),size}
}

function validate(root){
  const folder=join(root,'Realm','adventure')
  function database(file,query){
    const db=new DatabaseSync(file,{readOnly:true})
    try{
      check(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok',invalid)
      return db.prepare(query).get()
    }finally{db.close()}
  }
  if(packaged){
    for(const name of ['travelers.sqlite','hosted.sqlite'])database(join(folder,name),'SELECT id,profile,lastWorld FROM travelers LIMIT 1')
    const worlds=readdirSync(folder).filter(name=>/^(?:hosted-)?world-[1-9]\d*$/.test(name))
    check(worlds.length,'No saved world found. Play and exit before backing up.')
    for(const world of worlds){
      check(database(join(directory(join(folder,world)),'realm.sqlite'),'SELECT 1 FROM world WHERE state IS NOT NULL AND length(state)>0 LIMIT 1'),invalid)
    }
    const player=directory(join(root,'Player'))
    const cookies=[join(player,'Network','Cookies'),join(player,'Cookies')].find(file=>{
      const st=lstatSync(file,{throwIfNoEntry:false})
      return st?.isFile()&&st.nlink===1&&st.size>0
    })
    check(cookies&&database(cookies,"SELECT 1 FROM cookies WHERE length(name)>0 AND (length(value)>0 OR length(encrypted_value)>0) LIMIT 1"),
      'The Electron player cookie store is missing or empty. Keep any existing backups.')
    return
  }
  database(join(folder,'travelers.sqlite'),'SELECT id,profile,lastWorld FROM travelers LIMIT 1')
  const worlds=readdirSync(folder).filter(name=>/^world-[1-9]\d*$/.test(name))
  check(worlds.length,'No saved world found. Play and exit before backing up.')
  for(const world of worlds)database(join(folder,world,'realm.sqlite'),'SELECT state FROM world LIMIT 1')
  for(const name of ['Browser','Browser2']){
    const profile=join(root,name)
    if(name==='Browser2'&&!lstatSync(profile,{throwIfNoEntry:false}))continue
    const present=file=>{
      const st=lstatSync(file,{throwIfNoEntry:false})
      return st?.isFile()&&st.size>0
    }
    check(present(join(profile,'Local State'))&&present(join(profile,'Default','Network','Cookies')),
      'A game Edge profile is incomplete. Keep any existing backups.')
  }
}

const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-')
const format=packaged?'Mountain Escape PvP Electron 1 '+profileName:'Mountain Escape PvP desktop 1'
function seal(output,kind,summary){
  writeFileSync(join(output,'snapshot.json'),JSON.stringify({format,...summary}),{flag:'wx'})
  const name=stamp()+'-'+kind
  renameSync(output,join(output,'..',name))
  return name
}
function staging(folder,callback){
  idle()
  const temp=mkdtempDisposableSync(join(folder,'.stage-'))
  try{return callback(temp.path)}
  finally{temp.remove()}
}
function backup(folder,live,temp){
  const dest=join(temp,profileName)
  const summary=snapshot(live,dest)
  validate(dest)
  check(snapshot(dest).hash===summary.hash&&snapshot(live).hash===summary.hash,invalid)
  idle()
  return seal(temp,'backup',summary)
}

function restore(folder,live,selected,temp){
  const item=directory(join(folder,selected))
  const marker=join(item,'snapshot.json')
  const info=lstatSync(marker)
  check(info.isFile()&&info.size<1024&&(!packaged||info.nlink===1),invalid)
  const manifest=JSON.parse(readFileSync(marker,'utf8'))
  check(manifest.format===format,invalid)
  const dest=join(temp,profileName)
  const summary=snapshot(join(item,profileName),dest)
  check(summary.hash===manifest.hash&&summary.size===manifest.size,invalid)
  validate(dest)
  check(snapshot(dest).hash===summary.hash,invalid)

  // A missing profile or a damaged save must not prevent recovery. Preserve it intact.
  let previous
  if(lstatSync(live,{throwIfNoEntry:false})){
    const original=snapshot(live)
    idle()
    const holder=mkdtempSync(join(folder,'.prior-'))
    const name=seal(holder,'previous',original)
    previous=join(folder,name,profileName)
    renameSync(live,previous)
    console.log('Previous files retained in',name)
  }else idle()
  try{
    if(packaged){
      idle()
      check(!lstatSync(live,{throwIfNoEntry:false}),running)
    }
    renameSync(dest,live)
  }
  catch(error){
    if(previous&&(!packaged||!lstatSync(live,{throwIfNoEntry:false})))renameSync(previous,live)
    throw error
  }
}

async function menu(local,ask){
  check(isAbsolute(local)&&normalize(local)===local&&resolve(local)===local&&
    (!windows||/^[A-Za-z]:\\/.test(local)),'Invalid local application data folder.')
  const root=directory(join(directory(local),'Mountain Escape PvP'))
  const live=join(root,profileName)
  check(!import.meta.dirname.toLowerCase().startsWith((live+sep).toLowerCase()),'Move the game package outside '+profileName+' before using recovery.')
  const folder=directory(join(root,packaged?profileName+' Backups':'Backups'),true)
  if(packaged)console.log('Selected player:',profileName)
  console.log('Save recovery  |  Same PC and Windows account only\nSnapshots in',folder)
  const choice=(await ask('[B] Back up    [R] Restore    [Enter] Cancel   ')).trim().toUpperCase()
  if(choice==='B'){
    console.log(packaged?'Backing up saved worlds and Electron player profile...':'Backing up game worlds and dedicated browser profiles...')
    console.log('Verified backup',staging(folder,temp=>backup(folder,live,temp)))
  }
  if(choice!=='R')return
  const names=readdirSync(folder).filter(name=>/^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z-(backup|previous)$/.test(name)).sort().reverse()
  check(names.length,'No local snapshots found.')
  console.log('Snapshot times are UTC. Previous entries contain files from before a restore.')
  names.forEach((name,i)=>console.log(i+1,name))
  const number=Number(await ask('Snapshot number, or Enter to cancel   '))
  if(!number)return
  check(Number.isSafeInteger(number)&&number>0&&number<=names.length,'Invalid selection.')
  console.log('Restore',names[number-1],packaged?'for '+profileName+' and all its worlds? Current files will be kept.':'for ALL players and worlds? Current files will be kept.')
  if((await ask('Type RESTORE to continue   ')).trim()!=='RESTORE')return
  staging(folder,temp=>restore(folder,live,names[number-1],temp))
  console.log('Restore complete. Check your characters using the original launchers.')
}

// Reserve the host port for the whole transaction. No simultaneous launcher or recovery.
  const lock=createServer(socket=>socket.destroy())
  try{
    lock.listen({host:'127.0.0.1',port,exclusive:true})
    try{await once(lock,'listening')}catch{throw Error(running)}
    idle()
    await menu(local,ask)
  }finally{if(lock.listening)lock.close()}
}

if(import.meta.main){
  const cli=createInterface({input:process.stdin,output:process.stdout})
  try{
    check(windows,'Use this tool from your Windows game folder.')
    check(process.argv.length<=3,'Use only --windows or --second-player.')
    await recovery(process.env.LOCALAPPDATA||'',text=>cli.question(text),process.argv[2]??'')
  }catch(e){
    console.error('Recovery stopped.',e.code||e.message)
    console.error('Keep previous snapshots. Check free space and close both game windows before retrying.')
    process.exitCode=1
  }finally{cli.close()}
}
