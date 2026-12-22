// One room per lobby host. A message is bound to the selected profile on the server.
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
  const room=el('aside','room-panel',el('div','room-heading',el('strong','','Lobby chat'),close),live,messages,hint,form)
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
  function setOpen(open){
    toggle.hidden=!tabs&&open
    room.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    if(open){refresh();input.focus()}
    else{clearTimeout(timer);if(!dock.hidden)toggle.focus()}
  }
  function update(data){
    live.textContent=data.online.length+' here · '+data.online.join(', ')
    const list=data.messages
    const stamp=list.length+':'+list.at(-1)?.id+':'+list[0]?.at
    if(stamp===last)return
    const atEnd=!last||messages.scrollHeight-messages.scrollTop-messages.clientHeight<28
    last=stamp
    messages.replaceChildren(...list.map(m=>{
      const line=el('div',m.name===user.name?'own':'')
      line.append(el('em','',m.world||'Lobby'),el('b','',m.name+'  '),document.createTextNode(m.text))
      return line
    }))
    if(!list.length)messages.append(el('p','','No messages yet.'))
    if(atEnd)messages.scrollTop=messages.scrollHeight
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
