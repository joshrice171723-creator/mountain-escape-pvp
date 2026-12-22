// One room per lobby host. A message is bound to the selected profile on the server.
const loungeModeration=new Map()
const reportLimit=20
function moderationFor(id){
  const key='mountain-escape:lounge:v1:'+String(id)
  if(loungeModeration.has(key))return loungeModeration.get(key)
  const state={key,muted:new Set(),reports:[],temporary:false,revision:0}
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'{}')
    if(Array.isArray(saved?.muted))state.muted=new Set(saved.muted.filter(n=>typeof n==='string'&&n.length))
    if(Array.isArray(saved?.reports))state.reports=saved.reports.filter(r=>r&&typeof r.name==='string'&&typeof r.text==='string'&&typeof r.world==='string'&&typeof r.saved==='string').slice(0,reportLimit)
  }catch{state.temporary=true}
  loungeModeration.set(key,state)
  return state
}
function persistModeration(state){
  state.revision++
  try{
    localStorage.setItem(state.key,JSON.stringify({muted:[...state.muted],reports:state.reports}))
    state.temporary=false
  }catch{state.temporary=true}
}
export function lobbyRoom(dialog,el,button,tabs){
  const toggle=button('Lobby chat',()=>setOpen(room.hidden),'room-toggle')
  const live=el('small','room-count')
  const messages=el('div','room-history')
  messages.setAttribute('role','log')
  messages.setAttribute('aria-label','Lobby messages')
  const input=el('input')
  Object.assign(input,{maxLength:160,autocomplete:'off',placeholder:'Say something…'})
  input.setAttribute('aria-label','Chat message')
  const send=button('Send',null,'room-send')
  send.type='submit'
  const form=el('form','room-compose',input,send)
  const hint=el('div','room-status')
  hint.setAttribute('role','status')
  const close=button('×',()=>setOpen(false),'room-close')
  close.setAttribute('aria-label','Close lobby chat')
  const tools=el('details','room-moderation')
  const summary=el('summary')
  const mutedList=el('div','room-muted-list')
  const reportList=el('div','room-report-list')
  const note=el('div','room-local-note')
  const feedback=el('div','room-local-feedback')
  feedback.setAttribute('role','status')
  feedback.setAttribute('aria-atomic','true')
  const review=el('div','room-review',note,mutedList,reportList)
  review.tabIndex=0
  review.setAttribute('role','region')
  review.setAttribute('aria-label','Muted names and local reports')
  tools.append(summary,review)
  const status=el('div','room-local-status',tools,feedback,hint)
  const room=el('aside','room-panel',el('div','room-heading',el('strong','','Lobby chat'),close),live,messages,status,form)
  const dock=el('div','room-dock',toggle,room)
  dialog.append(dock)
  if(tabs){
    toggle.textContent='Lobby'
    toggle.setAttribute('aria-label','Lobby chat')
    toggle.className='lobby-tab'
    tabs.insertBefore(toggle,tabs.lastElementChild)
    dock.classList.add('in-world')
    room.addEventListener('keydown',e=>e.stopPropagation())
    room.addEventListener('pointerdown',e=>e.stopPropagation())
  }
  dock.hidden=room.hidden=true
  let user,timer,sequence=0,sending=false,last=''
  let moderation,history,shownRevision=-1
  function action(label,description,run){
    const owner=moderation
    const control=button(label,()=>{
      if(owner&&owner===moderation&&user&&!room.hidden)run()
    },'room-local-action')
    control.type='button'
    control.setAttribute('aria-label',description)
    return control
  }
  function localText(tag,text){
    const node=el(tag)
    node.textContent=text
    return node
  }
  function renderTools(){
    mutedList.replaceChildren()
    reportList.replaceChildren()
    if(!moderation){
      summary.textContent='Muted names and local reports'
      note.textContent=''
      shownRevision=-1
      return
    }
    const {muted,reports,temporary,revision}=moderation
    shownRevision=revision
    summary.textContent='Muted ('+muted.size+') · Local reports ('+reports.length+')'
    note.textContent=(temporary?'Storage unavailable. Changes are in memory only and may be lost on reload. ':'')+'For this character only. Reports stay on this device and are never sent. Latest '+reportLimit+' kept.'
    mutedList.append(localText('strong','Muted names'))
    if(!muted.size)mutedList.append(localText('div','No muted names.'))
    for(const name of muted){
      const row=el('div','room-muted-row')
      row.append(localText('span',name),action('Unmute','Unmute '+name,()=>{
        moderation.muted.delete(name)
        changed('Unmuted '+name+'.',true)
      }))
      mutedList.append(row)
    }
    reportList.append(localText('strong','Saved reports'))
    if(!reports.length)reportList.append(localText('div','No saved reports.'))
    else{
      reportList.append(action('Clear reports','Clear all local reports for this character',()=>{
        moderation.reports=[]
        changed('Cleared local reports.',false,true)
      }))
      for(const report of reports){
        const row=el('div','room-report-row')
        row.append(localText('b',report.name+' · '+report.world),localText('div',report.text),localText('small','Saved '+report.saved))
        reportList.append(row)
      }
    }
  }
  function changed(message,filter=false,restoreFocus=false){
    persistModeration(moderation)
    renderTools()
    feedback.textContent=message+(moderation.temporary?' Storage unavailable; changes are in memory only.':'')
    if(filter&&history){last='';update(history)}
    if(filter||restoreFocus)summary.focus()
  }
  function saveReport(m){
    const report={name:String(m.name),text:String(m.text).slice(0,160),world:String(m.world||'Lobby').slice(0,80),saved:new Date().toLocaleString()}
    moderation.reports.unshift(report)
    moderation.reports.length=Math.min(moderation.reports.length,reportLimit)
    changed('Report saved locally for '+report.name+'. Not sent to anyone.')
  }
  tools.addEventListener('toggle',()=>{
    if(tools.open&&moderation&&shownRevision!==moderation.revision)renderTools()
  })
  function setOpen(open){
    toggle.hidden=!tabs&&open
    room.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    if(open){
      if(moderation&&shownRevision!==moderation.revision){
        renderTools()
        if(history){last='';update(history)}
      }
      refresh();input.focus()
    }
    else{clearTimeout(timer);if(!dock.hidden)toggle.focus()}
  }
  function update(data){
    live.textContent=data.online.length+' here · '+data.online.join(', ')
    history=data
    if(moderation&&shownRevision!==moderation.revision)renderTools()
    const list=data.messages.filter(m=>m.name===user.name||!moderation?.muted.has(m.name))
    const stamp=list.length+':'+list.at(-1)?.id+':'+list[0]?.at+':'+(moderation?.revision||0)+':'+user.name
    if(stamp===last)return
    const atEnd=!last||messages.scrollHeight-messages.scrollTop-messages.clientHeight<28
    last=stamp
    const focused=messages.contains(document.activeElement)?document.activeElement.dataset.roomAction:null
    let refocus
    messages.replaceChildren(...list.map(m=>{
      const line=el('div',m.name===user.name?'own':'')
      line.append(localText('em',m.world||'Lobby'),localText('b',m.name+'  '),document.createTextNode(m.text))
      if(moderation&&m.name&&m.name!==user.name){
        const actions=el('span','room-message-actions')
        const mute=action('Mute','Mute '+m.name,()=>{
          moderation.muted.add(m.name)
          changed('Muted '+m.name+'. Unmute under Muted names.',true)
        })
        const report=action('Save report','Save report locally for this message from '+m.name,()=>saveReport(m))
        const key=JSON.stringify([m.id,m.at,m.name,m.text])
        mute.dataset.roomAction='mute:'+key
        report.dataset.roomAction='report:'+key
        if(focused===mute.dataset.roomAction)refocus=mute
        if(focused===report.dataset.roomAction)refocus=report
        actions.append(mute,report)
        line.append(actions)
      }
      return line
    }))
    if(!list.length)messages.append(localText('p',data.messages.length?'All messages are muted.':'No messages yet.'))
    if(atEnd)messages.scrollTop=messages.scrollHeight
    if(refocus)refocus.focus({preventScroll:true})
    else if(focused)summary.focus()
  }
  async function refresh(text){
    if(!user||room.hidden||document.hidden||sending)return
    clearTimeout(timer)
    const id=++sequence
    if(text){sending=true;send.disabled=true}
    try{
      const res=await fetch('/adventure/lounge',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({characterId:user.id,text}),signal:AbortSignal.timeout(6000)})
      const data=await res.json()
      if(sequence!==id)return
      if(!res.ok)throw Error(data.error||'Lobby unavailable.')
      if(data.self)user.name=data.self
      if(text&&input.value.trim()===text)input.value=''
      if(text)last=''
      update(data)
      if(text||hint.dataset.network)hint.textContent=''
      delete hint.dataset.network
    }catch(error){
      if(sequence!==id)return
      hint.textContent=error.message||'Could not reach the lobby.'
      if(!text)hint.dataset.network='1'
    }finally{
      if(sequence===id){
        send.disabled=sending=false
        if(!room.hidden&&!document.hidden)timer=setTimeout(refresh,3000)
      }
    }
  }
  form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(text)refresh(text)}
  room.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();setOpen(false)}}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  return next=>{
    if(next===user||(!tabs&&next?.id===user?.id))return
    user=next
    moderation=next?.id!=null?moderationFor(next.id):null
    history=null
    tools.open=false
    feedback.textContent=''
    renderTools()
    sequence++
    clearTimeout(timer)
    input.value=last=hint.textContent=live.textContent=''
    messages.replaceChildren()
    send.disabled=sending=false
    dock.hidden=!next
    toggle.hidden=false
    room.hidden=true
    toggle.setAttribute('aria-expanded','false')
  }
}
