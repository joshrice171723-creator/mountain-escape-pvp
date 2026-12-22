import {reviewGuide} from './owner-guide.js'
import './owner-review.css'

export function mountOwnerReview(game,view){
  let root,original,active,selected,score,pending,signature
  let filter=''
  const revisit=s=>(s.rating??s.prior)?.score<8
  const matches=s=>filter==='revise'?revisit(s):!filter||s.group===filter
  const titleFor=group=>group==='revise'?'Revisit · 1–7':group||'All groups'
  const guide=reviewGuide(view)
  const drafts=new Map()
  const find=selector=>root.querySelector(selector)
  function create(){
    root=document.createElement('aside')
    root.id='owner-review'
    root.setAttribute('aria-label','Owner reviews')
    root.innerHTML=`
      <button data-action="toggle" aria-controls="owner-card" aria-expanded="false"></button>
      <section id="owner-card" hidden>
        <header>Owner preview <button data-action="toggle" aria-label="Minimize reviews">−</button></header>
        <div class="filters">
          <select class="queue" aria-label="Review queue"></select>
          <label>Tour group <select class="group" aria-label="Tour group"></select></label>
        </div>
        <div class="progress"><span></span><small></small></div>
        <progress aria-label="Saved scores"></progress>
        <p class="empty" hidden>No stops need another review. Select a group to browse its scores.</p>
        <small class="revision"></small>
        <h2></h2>
        <div class="walkthrough" hidden>
          <small class="watch-title"></small>
          <div class="caption" aria-live="polite"></div>
          <div class="playback">
            <button class="primary" data-action="start">Start</button>
            <button data-action="pause">Pause</button>
            <button class="primary" data-action="resume">Resume</button>
            <button data-action="restart">Start over</button>
          </div>
        </div>
        <p class="change"></p><ol></ol>
        <p class="angle"></p><p class="history"></p>
        <div class="departure">
          <button class="primary" data-action="tour">Auto tour</button>
          <button data-action="visit">Jump to review</button>
          <small></small>
        </div>
        <div class="rating">
          <div class="scores" role="group" aria-label="Score from 1 to 10"></div>
          <small>1–3 Rebuild · 4–7 Revise · 8 Keep · 9–10 Reference</small>
          <textarea rows="2" maxlength="240" aria-label="Review note" placeholder="What should change or stay?"></textarea>
          <footer><button class="primary" data-action="save">Save</button>
          <button data-action="later">Later</button><button data-action="next">Next</button>
          <button data-action="return">Return</button></footer>
        </div>
        <output role="status"></output>
      </section>`
    for(let i=1;i<=10;i++){
      const button=document.createElement('button')
      button.textContent=i
      button.onclick=()=>{score=i;edit()}
      find('.scores').append(button)
    }
    find('.queue').onchange=e=>{selected=e.target.value;render()}
    find('.group').onchange=e=>{filter=e.target.value;selected=null;render()}
    find('textarea').oninput=edit
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();expand(false)}
      if(e.target.matches('textarea,select')||e.key==='Escape')e.stopPropagation()
    })
    root.onclick=e=>{
      const action=e.target.dataset.action
      if(action==='toggle'){
        const open=find('section').hidden
        expand(open)
        if(open&&find('.walkthrough').dataset.status==='done')find('.rating').scrollIntoView({block:'nearest'})
      }
      else if(action&&!pending)send(action)
    }
    document.body.append(root)
  }
  function expand(open){
    find('section').hidden=!open
    const bar=find('.walkthrough')
    if(open)find('h2').after(bar)
    else root.append(bar)
    const button=find('button')
    button.hidden=open||!active
    button.setAttribute('aria-expanded',String(open))
    if(!open)button.focus({preventScroll:true})
  }
  function playback(demo){
    const bar=find('.walkthrough')
    bar.hidden=!active||!demo
    if(bar.hidden){delete bar.dataset.status;return}
    const {status,step,total,caption}=demo
    const title=current().title
    if(find('.watch-title').textContent!==title)find('.watch-title').textContent=title
    bar.dataset.status=status
    const toggle=find('button')
    const label=status==='done'?'Walkthrough complete · Show scorecard':'Show scorecard'
    if(toggle.textContent!==label)toggle.textContent=label
    const text=`${step}/${total} · ${caption}`
    if(find('.caption').textContent!==text)find('.caption').textContent=text
    find('[data-action="start"]').hidden=status!=='ready'
    find('[data-action="pause"]').hidden=status!=='playing'
    find('[data-action="resume"]').hidden=status!=='paused'
    find('[data-action="restart"]').hidden=status==='ready'
    if(status==='playing'&&Number.isFinite(demo.yaw))view.yaw=demo.yaw
  }
  function current(){return game.ownerReview.stops.find(s=>s.id===selected)}
  function key(s){return JSON.stringify([s.id,s.revision])}
  function edit(){
    drafts.set(key(current()),{score,note:find('textarea').value})
    controls()
    find('output').textContent='Unsaved changes'
  }
  function controls(){
    for(const b of root.querySelectorAll('.scores button'))b.setAttribute('aria-pressed',String(+b.textContent===score))
    for(const el of root.querySelectorAll('button:not([data-action="toggle"]),textarea,select'))el.disabled=!!pending
    find('[data-action="save"]').disabled=!!pending||!score
    find('[data-action="next"]').disabled=!!pending||!current().rating||drafts.has(key(current()))
  }
  function send(action){
    const s=current()
    if(!s)return
    const saving=action==='save'
    const {yaw,pitch,zoom}=view
    const pose=saving?`yaw ${yaw.toFixed(2)}, pitch ${pitch.toFixed(2)}, zoom ${zoom.toFixed(2)}`:''
    if(!game.socialAction('ownerReview',action,s.id,s.revision,saving?score:null,saving?find('textarea').value:'',pose,filter)){
      find('output').textContent='Connection busy. Try again.'
      return
    }
    pending=action
    controls()
    find('output').textContent=action==='save'?'Saving…':'Waiting for the realm…'
  }
  function render(){
    const {stops,message}=game.ownerReview
    const groups=new Map([['',stops.length],['revise',stops.filter(revisit).length]])
    for(const {group} of stops)if(group)groups.set(group,(groups.get(group)||0)+1)
    if(!groups.has(filter))filter=''
    const group=find('.group'),queue=find('.queue')
    group.replaceChildren(...Array.from(groups,([name,n])=>new Option(`${titleFor(name)} (${n})`,name)))
    group.value=filter
    const list=stops.filter(item=>item.id===active||matches(item))
    const saved=list.filter(item=>item.rating).length
    selected=active||list.find(item=>item.id===selected)?.id||list.find(item=>!item.rating)?.id||list[0]?.id
    const s=current()
    find('.filters').hidden=!!active
    find('.empty').hidden=!!s
    find('.progress span').textContent=active?titleFor(filter):'Queue'
    find('.progress small').textContent=filter==='revise'?`${groups.get('revise')} unresolved`:`${saved} of ${list.length} saved`
    const meter=find('progress')
    meter.hidden=!s||filter==='revise'
    meter.max=list.length||1
    meter.value=saved
    for(const el of root.querySelectorAll('.queue,.revision,h2,.change,ol,.angle,.history'))el.hidden=!s
    find('.departure').hidden=!!active||!s
    find('.rating').hidden=!active
    find('button').hidden=!active||!find('section').hidden
    find('button').textContent=active?'Show scorecard':`Reviews · ${stops.filter(item=>!item.rating).length}/${stops.length} left`
    if(!s){queue.replaceChildren();group.disabled=false;find('output').textContent='';return}
    queue.replaceChildren(...list.map((item,i)=>{
      const result=item.rating?item.rating.score+'/10':item.prior?'Prior '+item.prior.score+'/10':'Unrated'
      return new Option(`${i+1}. ${item.title} · ${result}${drafts.has(key(item))?' · Draft':''}`,item.id)
    }))
    queue.value=s.id
    find('.revision').textContent=[`Stop ${list.indexOf(s)+1}/${list.length}`,s.zone||s.group,s.revision].filter(Boolean).join(' · ')
    find('h2').textContent=s.title
    find('.change').textContent=s.change
    find('ol').replaceChildren(...s.checks.map(text=>{
      const item=document.createElement('li')
      item.textContent=text
      return item
    }))
    find('.angle').textContent=s.reference||'View from the arrival point'
    find('.history').textContent=[s.rating&&`Saved ${s.rating.score}/10${!active&&s.rating.note?' · '+s.rating.note:''}`,s.prior&&`Previous (${s.prior.revision}) · ${s.prior.score}/10 ${s.prior.note||''}`].filter(Boolean).join('\n')
    const tour=find('[data-action="tour"]')
    tour.hidden=filter!=='revise'&&saved===list.length
    find('.departure small').textContent=tour.hidden?'All scores saved. Jump to a stop to update it.':
      filter==='revise'?'Tour scores of 1–7, including prior scores on unrated revisions.':'Auto tour plays unrated stops in this queue. Save to continue.'
    find('[data-action="next"]').hidden=game.ownerReview.touring
    find('[data-action="save"]').textContent=game.ownerReview.touring?'Save & go':'Save'
    const draft=drafts.get(key(s))
    score=draft?.score??s.rating?.score
    find('textarea').value=draft?.note??s.rating?.note??''
    find('output').textContent=draft?'Unsaved changes':message||''
    controls()
  }
  game.onOwnerReview=(state,ack)=>{
    if(!state?.stops?.length){
      guide(null)
      root?.remove()
      root=signature=active=pending=null
      filter=''
      selected=null
      drafts.clear()
      if(original){Object.assign(view,original);original=null}
      return
    }
    const {demo,...card}=state
    const next=JSON.stringify(card)
    if(!ack&&signature===next){playback(demo);return}
    signature=next
    if(!root)create()
    const stop=state.stops.find(s=>s.id===state.active)
    if(stop&&typeof state.filter==='string')filter=state.filter
    guide(stop)
    const rated=state.stops.find(s=>s.id===active)
    if(ack&&pending==='save'&&rated?.rating){
      const stop=rated
      const draft=drafts.get(key(stop))
      if(draft?.score===stop.rating.score&&draft.note.trim()===(stop.rating.note||'').trim())drafts.delete(key(stop))
      try{
        const key='riftmarch-review-history-09'
        const saved=JSON.parse(localStorage.getItem(key)||'{}')
        saved[stop.id+'@'+stop.revision]={title:stop.title,zone:stop.zone,...stop.rating}
        localStorage.setItem(key,JSON.stringify(saved))
      }catch{state.message='Saved in this realm. Local history is unavailable.'}
    }
    const requested=ack&&['visit','tour','next','later','save'].includes(pending)
    const starting=ack&&(['start','restart'].includes(pending)||state.touring&&active!==stop?.id)
    if(ack)pending=null
    if(stop&&active!==stop.id){
      original??={yaw:view.yaw,pitch:view.pitch,zoom:view.zoom,outfitCamera:view.outfitCamera}
      view.resetCamera()
      view.yaw=Math.atan2(stop.x-stop.lookX,stop.z-stop.lookZ)
      if(requested)expand(true)
      find('section').scrollTop=0
    }else if(!stop&&original){
      Object.assign(view,original)
      original=null
      expand(false)
    }
    active=stop?.id
    render()
    playback(demo)
    if(starting&&demo?.status==='playing')expand(false)
    if(ack&&state.message)find('output').textContent=state.message
  }
  game.onOwnerReview(game.ownerReview)
}
