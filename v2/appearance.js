import * as T from 'three'
import {makeAlderwatch} from './alderwatch-body.js'
import {appearanceOptions as options,defaultAppearance as base} from './human-look.js'
import {cleanAppearance} from './game.js'
import './appearance.css'

const labels={hair:'Hair style',hairColor:'Hair color',eyes:'Eye color',beard:'Beard',skin:'Skin tone'}
export function mountAppearance(view,game){
  const portrait=document.getElementById('portrait')
  const key='riftmarch.face.'+(game.hero.id||'hero')
  let saved=cleanAppearance(game.hero.appearance)
  try{saved??=cleanAppearance(JSON.parse(localStorage.getItem(key)))}catch{}
  if(saved)view.appearance=saved
  const dialog=document.createElement('dialog')
  dialog.id='face-editor'
  dialog.setAttribute('aria-labelledby','face-title')
  dialog.innerHTML=`<header><h2 id="face-title">Character appearance</h2><button aria-label="Close appearance editor">×</button></header>
    <div class="face-body"><section><div class="face-preview"></div>
      <div class="face-rotate"><button aria-label="Turn left">‹</button><span>Preview</span><button aria-label="Turn right">›</button></div>
    </section><div class="face-options"><div class="face-sex"><button>Male</button><button>Female</button></div></div></div>
    <footer><button>Reset</button><button>Cancel</button><button>Apply look</button></footer>`
  document.body.append(dialog)
  const find=s=>dialog.querySelector(s)
  const choices=[...dialog.querySelectorAll('.face-sex button')]
  const controls={}
  let draft,renderer,actor,rendered,angle=0,queued=false
  const camera=new T.OrthographicCamera(-.3,.3,.33,-.33,.01,12)
  const scene=new T.Scene()
  const lamp=new T.DirectionalLight(0xffe5cb,2.2),rim=new T.DirectionalLight(0xabcfff,1.6)
  lamp.position.set(-3,6,5);rim.position.set(4,3,-2)
  scene.add(new T.HemisphereLight(0xfff8ef,0xa6a0b8,1.55),lamp,rim)
  camera.position.set(0,2.164,5);camera.lookAt(0,2.115,0)
  function paint(){
    queued=false
    if(!dialog.open)return
    if(!renderer){
      renderer=new T.WebGLRenderer({antialias:true,alpha:true})
      renderer.setSize(365,400,false)
      find('.face-preview').append(renderer.domElement)
    }
    // Rotating an existing portrait should not rebuild the skinned mesh.
    if(!actor||Object.keys(base).some(k=>rendered[k]!==draft[k])){
      releasePortrait()
      actor=makeAlderwatch(false,false,draft)
      actor.update({equipped:{},time:0,dt:0})
      rendered={...draft}
      scene.add(actor.root)
    }
    actor.root.rotation.y=angle
    renderer.render(scene,camera)
  }
  function releasePortrait(){
    if(!actor)return
    scene.remove(actor.root)
    actor.dispose()
    actor=null
  }
  dialog.addEventListener('close',releasePortrait)
  function refresh(){
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(draft.sex===i)))
    for(const [k,{range,out}] of Object.entries(controls)){
      range.value=draft[k]
      out.textContent=options[k][draft[k]]
      range.setAttribute('aria-valuetext',out.textContent)
    }
    if(!queued){queued=true;requestAnimationFrame(paint)}
  }
  choices.forEach((b,i)=>b.onclick=()=>{
    if(draft.sex===i)return
    draft.sex=i
    if(i)draft.beard=0
    refresh()
  })
  for(const [k,name] of Object.entries(labels)){
    const label=document.createElement('label')
    label.innerHTML=`<span>${name}</span><output></output><input aria-label="${name}" type="range" min="0" step="1" max="${options[k].length-1}">`
    const range=label.querySelector('input')
    controls[k]={range,out:label.querySelector('output')}
    range.oninput=()=>{draft[k]=+range.value;refresh()}
    find('.face-options').append(label)
  }
  dialog.querySelectorAll('.face-rotate button').forEach((b,i)=>b.onclick=()=>{angle+=(i?1:-1)*Math.PI/4;refresh()})
  const [reset,cancel,apply]=dialog.querySelectorAll('footer button')
  reset.onclick=()=>{draft={...base};angle=0;refresh()}
  cancel.onclick=find('header button').onclick=()=>dialog.close()
  apply.onclick=async()=>{
    const look={...draft}
    if(!game.setAppearance(look)){apply.textContent='Retry save';return}
    const fields=[...dialog.querySelectorAll('button,input')]
    fields.forEach(el=>el.disabled=true)
    apply.textContent='Saving…'
    const matches=()=>Object.keys(look).every(key=>game.hero.appearance?.[key]===look[key])
    const deadline=performance.now()+12000
    while(!matches()&&performance.now()<deadline)await new Promise(resolve=>setTimeout(resolve,50))
    fields.forEach(el=>el.disabled=false)
    if(!matches()){apply.textContent='Retry save';return}
    apply.textContent='Apply look'
    saved=look;view.appearance=saved
    try{localStorage.setItem(key,JSON.stringify(saved))}catch{}
    dialog.close()
  }
  dialog.oncancel=e=>{if(apply.disabled)e.preventDefault()}
  view.editFace=()=>{
    draft={...(saved||base)};angle=0;apply.textContent='Apply look'
    dialog.showModal();refresh()
  }
  portrait.setAttribute('role','button');portrait.tabIndex=0
  portrait.title='Customize character';portrait.setAttribute('aria-label',portrait.title)
  portrait.onclick=view.editFace
  portrait.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();view.editFace()}}
  if(location.hash==='#appearance')view.editFace()
}
