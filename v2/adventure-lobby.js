import './adventure-lobby.css'
import './character-hall.css'
import {appearanceOptions,defaultAppearance} from './human-look.js'
import {characterStage} from './character-stage.js'
import {lobbyRoom} from './lobby-room.js'
import {summitDawn} from './summit-dawn.js'

const modes={solo:'Solo',listed:'Open'}
const marks={
  solo:'M2 20 10 5l4 7 2-4 6 12H2ZM7 11l3 2 2-3',
  invite:'M5 22V3m0 1c6-4 8 3 15 0l-2 5 2 4c-7 3-9-4-15 0',
  listed:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16 8l-2 6-6 2 2-6Z'
}
function el(tag,cls='',...children){
  const node=document.createElement(tag)
  node.className=cls
  node.append(...children)
  return node
}
function button(text,action,cls=''){
  const b=el('button',cls,text)
  b.type='button'
  b.onclick=action
  return b
}
function choice(icon,title,description,action,primary=false){
  const b=button('',action,'route'+(primary?' primary':''))
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+marks[icon]+'"/></svg>'
  b.append(el('span','',el('strong','',title),el('small','',description)))
  return b
}
function field(label,placeholder,value='',max=32){
  const input=el('input')
  Object.assign(input,{placeholder,value,maxLength:max,required:true,autocomplete:'off'})
  const row=el('label','',label,input)
  return {row,input}
}
function panel(lobby){
  const body=el('div','choices')
  const notice=el('div','notice')
  notice.setAttribute('role','status')
  const menu=el('section','adventure',body,notice)
  const dialog=el('dialog',lobby?'adventure-home':'adventure-settings')
  dialog.setAttribute('aria-label',lobby?'Mountain Escape PvP':'World controls')
  dialog.onkeydown=e=>e.stopPropagation()
  let busy=false,listingTimer,listingRevision=0
  dialog.oncancel=e=>{if(lobby||busy)e.preventDefault()}
  document.body.append(dialog)

  function show(...children){
    listingRevision++
    clearInterval(listingTimer)
    notice.textContent=''
    body.replaceChildren(...children)
    dialog.scrollTop=0
    body.querySelector('input,select,button.primary,button')?.focus()
  }
  async function request(path,data={},done){
    if(busy)return
    listingRevision++
    busy=true
    body.inert=true
    notice.textContent=path==='status'?'Checking worlds…':'Saving…'
    let result
    try{
      const res=await fetch('/adventure/'+path,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
        signal:AbortSignal.timeout(15000)
      })
      result=await res.json()
      if(!res.ok)throw Error(result.error||'Please try again.')
    }catch(error){
      notice.textContent=error instanceof TypeError || error instanceof SyntaxError ?
        'Cannot reach the world server. Please try again.' : error.message
      notice.scrollIntoView({block:'nearest'})
      return
    }finally{
      busy=false
      body.inert=false
    }
    notice.textContent=''
    done(result)
  }
  function play(){location.assign('/adventure/play')}

  function current(world,back){
    const {owner,name,mode,count,capacity,host}=world
    const rows=[el('h2','',name),el('small','',modes[mode]+' · '+count+' / '+capacity+' players · Host '+host)]
    if(lobby)rows.push(button('Resume game',play,'primary'))
    rows.push(el('small','',mode==='solo'?'Solo progression stays here.':'Open to players until full.'))
    const leave=owner?'End session':'Leave world'
    rows.push(el('div','pair',button(leave,()=>{
      show(el('h2','',leave+'?'),
        el('p','',owner?'This closes the world for everyone in it.':'You will return to the lobby.'),
        button(leave,()=>request('leave',{},()=>location.replace('/adventure')),'danger'),
        button('Cancel',()=>current(world,back)))
    },'danger'),button(back?'Back':'Close',back||(()=>dialog.close()))))
    show(...rows)
  }

  let face={...defaultAppearance}
  let draft='',query='',previewMode='solo',selected,preview,room,showcase
  const refresh=()=>request('status',{},s=>render(s,'select'))
  function display(player,mode=previewMode){
    if(!showcase)return
    previewMode=mode
    const save=player?.[mode]
    showcase.hidden=false
    showcase.querySelector('.figure-name').textContent=player?.name||'New adventurer'
    showcase.querySelector('.figure-level').textContent=player?
      (save?.savedAt?'Level '+save.level+'  ·  '+save.gold.toLocaleString()+' gold':'New '+(mode==='solo'?'Solo':'multiplayer')+' character'):''
    showcase.querySelector('.figure-mode').hidden=!player
    for(const b of showcase.querySelectorAll('[data-slot]'))b.setAttribute('aria-pressed',String(b.dataset.slot===mode))
    try{
      preview??=characterStage(showcase.querySelector('.figure-stage'))
      preview.focus(false)
      preview.show({...save,appearance:save?.appearance??player?.appearance??(player?defaultAppearance:face)})
    }catch(error){
      console.error('Character preview unavailable',error)
      showcase.querySelector('.figure-level').textContent='Preview unavailable'
    }
  }
  function mountSelection(){
    const stage=el('div','figure-stage')
    const caption=el('div','figure-caption',el('strong','figure-name'),el('span','figure-level'))
    for(const [text,direction] of [['‹',-1],['›',1]]){
      const b=button(text,()=>preview?.rotate(direction*Math.PI/4),'turn')
      b.setAttribute('aria-label',direction<0?'Rotate left':'Rotate right')
      if(direction<0)caption.prepend(b)
      else caption.append(b)
    }
    const tabs=el('div','figure-mode')
    for(const [slot,label] of [['solo','Solo'],['hosted','Multiplayer']]){
      const b=button(label,()=>display(selected,slot))
      b.dataset.slot=slot
      tabs.append(b)
    }
    showcase=el('section','figure-showcase',stage,caption,tabs)
    showcase.hidden=true
    dialog.append(showcase)
    room=lobbyRoom(dialog,el,button)
  }
  function customize(back){
    preview?.focus(true)
    const grid=el('div','look-options')
    const inputs={}
    function update(){
      if(face.sex)face.beard=0
      inputs.beard.disabled=!!face.sex
      for(const [key,select] of Object.entries(inputs))select.selectedIndex=face[key]
      preview?.show({appearance:face})
    }
    for(const [key,title] of Object.entries({sex:'Body',skin:'Skin tone',hair:'Hair',hairColor:'Hair color',eyes:'Eyes',beard:'Beard'})){
      const select=el('select')
      select.name=key
      for(const option of appearanceOptions[key])select.append(el('option','',option))
      select.onchange=()=>{face[key]=select.selectedIndex;update()}
      inputs[key]=select
      grid.append(el('label','',title,select))
    }
    const roll=()=>{
      for(const key of Object.keys(inputs))face[key]=Math.floor(Math.random()*appearanceOptions[key].length)
      update()
    }
    update()
    show(el('h2','','Appearance'),grid,button('Randomize',roll),button('Done',back,'primary'))
  }
  function render(status,screen='worlds'){
    const {current:world,player,worlds,characters=[]}=status
    if(!lobby){
      if(world)current(world)
      else show(el('h2','','Session ended'),button('Return to lobby',()=>location.replace('/adventure')))
      return
    }
    const shared=status.directory==='connected'
    dialog.querySelector('footer').textContent=status.directory==='connecting'?'Connecting to the world list…':
      shared?'Private build  ·  Shared lobby':'Private build  ·  Local worlds'
    selected=characters.find(c=>c.id===status.selected)
    room(world||screen==='create'?null:selected)
    const picker=()=>render(status,'select')
    const home=()=>render(status)
    const create=()=>render(status,'create')
    const identity=el('div','identity',el('strong','',selected?.name||player?.name||''),button('Switch character',picker,'switch'))
    if(world){
      display(selected,world.mode==='solo'?'solo':'hosted')
      show(el('h2','',selected?.name||player.name),choice(world.mode,'Resume game',world.name+' · '+modes[world.mode]+(world.mode==='solo'?'':' · Host · '+world.host+(world.owner?'':' · Saved on host')),play,true),
        button('World controls',()=>current(world,refresh)),button('Refresh',refresh))
      return
    }
    if(!selected||screen==='create'){
      display(null,'solo')
      if(draft)showcase.querySelector('.figure-name').textContent=draft.trim()||'New adventurer'
      const name=field('Character name','Choose a name',draft,16)
      name.input.oninput=()=>{
        draft=name.input.value
        showcase.querySelector('.figure-name').textContent=draft.trim()||'New adventurer'
      }
      const submit=()=>{
        const value=name.input.value.trim()
        if(!/^[A-Za-z][A-Za-z0-9 ]{2,15}$/.test(value)){
          notice.textContent='Start with a letter. Use 3–16 letters, digits or spaces.'
          name.input.focus()
          return
        }
        request('create',{name:value,appearance:face},s=>{draft='';face={...defaultAppearance};render(s)})
      }
      name.input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submit()}}
      show(el('h2','','Create a character'),name.row,
        button('Customize appearance',()=>customize(create)),button('Create character',submit,'primary'),...(selected?[button('Back',picker,'back')]:[]))
      return
    }
    display(selected)
    if(screen==='select'){
      const list=el('div','character-list')
      const footer=button('Enter lobby',()=>request('select',{id:selected.id},s=>render(s)),'primary')
      const choose=c=>{
        selected=c
        display(c)
        room(c.id===status.selected?c:null)
        for(const row of list.children)row.setAttribute('aria-pressed',String(row.dataset.character===String(c.id)))
      }
      for(const c of characters){
        const b=button('',()=>choose(c),'character-row')
        b.dataset.character=c.id
        const crest=el('span','sigil',c.name.charAt(0).toUpperCase())
        const levels=el('small','','Solo '+(c.solo?.level||1)+'  ·  '+(c.hosted?'Multiplayer '+c.hosted.level:'Multiplayer —'))
        b.append(crest,el('span','',el('strong','',c.name),levels))
        b.setAttribute('aria-pressed',String(c.id===selected.id))
        list.append(b)
      }
      show(el('h2','','Choose a character'),list,footer,button('New character',create,'new-character'))
      list.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'})
      return
    }
    function enter(path,data){
      request(path,{...data,characterId:selected.id},play)
    }
    function setup(title,...rows){
      show(el('h2','',title),identity,...rows,button('Back',home,'back'))
      const controls=body.querySelectorAll('input')
      for(const input of controls)input.onkeydown=e=>{
        if(e.key==='Enter'&&!e.isComposing){
          e.preventDefault()
          body.querySelector('button.primary')?.click()
        }
      }
    }
    function start(solo){
      display(selected,solo?'solo':'hosted')
      const w=field('World name','3–32 letters, digits or spaces',(solo?player?.home:status.hostedHome)||(solo?'High Pass':'Alderwatch'))
      setup(solo?'Play solo':'Host a world',w.row,
        el('small','',solo?'Private world. Your Solo gear and levels stay here.':shared?'Anyone in the lobby can join until the world is full.':'Open to players on this host. Uses your multiplayer character.'),
        button(solo?'Enter world':'Start hosting',()=>{
          const world=w.input.value.trim()
          if(!/^[A-Za-z][A-Za-z0-9 ]{2,31}$/.test(world)){
            notice.textContent='World names start with a letter and use 3–32 letters, digits or spaces.'
            w.input.focus()
            return
          }
          enter('start',{world,mode:solo?'solo':'listed'})
        },'primary'))
    }
    function browse(list){
      display(selected,'hosted')
      const filter=field('Listed worlds','Filter by world or host',query)
      const results=el('div','results')
      const counter=el('small','world-count')
      let version='',directory=status.directory,unavailable=false
      const draw=()=>{
        query=filter.input.value
        const open=list.filter(w=>w.count<w.capacity).length
        counter.textContent=unavailable?'World discovery unavailable. Reconnecting…':list.length+' listed  ·  '+open+' open  ·  '+list.reduce((n,w)=>n+w.count,0)+' playing'
        const visible=list.filter(w=>(w.name+' '+w.host).toLowerCase().includes(query.trim().toLowerCase()))
        const next=JSON.stringify([visible,list.length,directory,unavailable,selected.id,selected.name])
        if(next===version)return
        version=next
        results.replaceChildren(...visible.map(w=>{
          const full=w.count>=w.capacity
          const b=choice('listed',w.name,'Host · '+w.host+' · '+w.count+' / '+w.capacity+(full?' · Full':'')+' · Playing as '+selected.name+' · Saved on host',
            ()=>enter('enter',{id:w.id}))
          b.disabled=full
          return b
        }))
        if(!visible.length){
          const message=list.length?'No matches. Try another world or host.':
            unavailable||directory!=='connected'?'Shared world discovery is unavailable. Host and guest must use the same build.':
            'No worlds listed yet. Host and guest must use the same build.'
          results.append(el('small','',message))
        }
      }
      draw()
      filter.input.oninput=draw
      setup('Join a world',el('div','pair',filter.row,button('Refresh',()=>request('status',{},s=>{
        if(s.current||s.selected!==selected.id||s.player?.name!==player?.name)render(s)
        else {list=s.worlds;directory=s.directory;unavailable=false;draw()}
      }))),counter,results,el('small','','Guest progress is saved on the host’s machine, separately from your Solo save.'))
      let loading=false
      listingTimer=setInterval(async()=>{
        if(document.hidden||loading||busy||!results.isConnected)return
        loading=true
        const revision=listingRevision
        const stale=()=>revision!==listingRevision||busy||!results.isConnected
        try{
          const response=await fetch('/adventure/status',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(4500)})
          if(!response.ok)throw Error('World discovery unavailable')
          const latest=await response.json()
          if(stale())return
          if(latest.current||latest.selected!==selected.id){render(latest,'select');return}
          list=latest.worlds
          directory=latest.directory
          unavailable=false
          draw()
        }catch{
          if(!stale()){unavailable=true;draw()}
        }
        finally{loading=false}
      },6000)
      filter.input.onkeydown=null
    }
    show(identity,
      choice('solo','Play solo','Private character and progress.',()=>start(true),true),
      choice('invite','Host a world',shared?'List an open world for up to 5 players':'Up to 5 players on this host',()=>start(false)),
      choice('listed','Join a world',worlds.length?worlds.length+' listed · Browse worlds':'Browse open worlds',()=>browse(worlds)))
  }
  function open(){
    show(button('Retry',refresh),...(!lobby?[button('Close',()=>dialog.close())]:[]))
    if(lobby&&!showcase)mountSelection()
    dialog.showModal()
    refresh()
  }
  return {dialog,menu,open}
}

export function mountAdventureLoad(){
  const hint=el('p','','Connecting to the world…')
  const screen=el('div','adventure-loading',summitDawn(),el('div','',el('h1','','Mountain Escape PvP'),hint))
  screen.setAttribute('role','status')
  document.body.append(screen)
  window.realmStartStage=stage=>{
    if(stage)hint.textContent=stage
    else{screen.remove();cleanup()}
  }
  function cleanup(){
    window.removeEventListener('error',failed)
    window.removeEventListener('unhandledrejection',failed)
    delete window.realmStartStage
  }
  function failed(){
    if(!screen.isConnected)return
    cleanup()
    hint.textContent='The world could not start. Try again or return to the lobby.'
    hint.after(button('Return to lobby',()=>location.replace('/adventure')))
  }
  window.addEventListener('error',failed,{once:true})
  window.addEventListener('unhandledrejection',failed,{once:true})
}
export function mountLobby(){
  const {dialog,menu,open}=panel(true)
  const title=el('h1','','Mountain ',el('br'),'Escape ',el('em','','PvP'))
  const crest=el('div','crest')
  crest.innerHTML='<svg viewBox="0 0 82 34" aria-hidden="true"><path d="M2 31 23 12 30 19 41 3 53 20 60 12 80 31M18 31 30 19M53 20 64 31M34 14 41 18 48 14M38 28l3-4 3 4-3 4Z"/></svg>'
  const note=el('footer','','Private build  ·  Local worlds')
  dialog.append(el('div','camp',el('header','',title,crest),menu,note))
  open()
}
export function mountWorldControls(game,log){
  const settings=document.querySelector('#graphics-panel')
  const {dialog,menu,open}=panel(false)
  dialog.append(menu)
  const target=settings.querySelector('.folio:last-child')||settings
  target.append(button('World controls',open))
  const tabs=document.querySelector('.realmChat .chatTabs')
  if(game.sharedLobby&&tabs){
    const room=lobbyRoom(document.body,el,button,tabs)
    room({name:game.hero.name})
  }
}

